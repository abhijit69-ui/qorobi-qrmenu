"""Paddle webhook event handling — signature verification + per-event handlers.

This module is the bridge between Paddle (source of truth for subscription state)
and our `Business` rows. The HTTP layer in `app/api/v1/endpoints/webhooks.py`
handles transport, signature, and idempotency; this module handles the business
logic of mapping each Paddle event type to a DB mutation.

Architecture:
    - All `subscription.*` handlers funnel through `_apply_subscription_state()`,
      which writes the entire subscription state from the event payload. Paddle
      sends the complete current state in every event, so this approach is
      idempotent and resilient to out-of-order delivery.
    - `transaction.completed` updates last_payment_at and lifts past_due if
      payment recovers. The parallel `subscription.*` event Paddle fires
      alongside is responsible for the full status update.
    - `transaction.payment_failed` logs only — the parallel `subscription.past_due`
      event drives the status flip.

Business-row resolution:
    Paddle events arrive without our internal Business UUID. We resolve which
    row to update via two strategies, in order:
      1. `data.custom_data.business_id` — set at checkout creation. Authoritative
         when present (only missing for events not originating from our flow,
         e.g., Paddle's webhook simulator).
      2. `data.id` lookup against `Business.paddle_subscription_id` — works for
         all subscription events after the first `subscription.created`.
      3. `data.subscription_id` lookup — used by transaction.* events.
    If none resolve, log error and return (do NOT raise — Paddle's retry would
    just repeat the same orphaned event).
"""
from __future__ import annotations

import hashlib
import hmac
import logging
import time
import uuid
from datetime import datetime, timezone
from typing import Any, Awaitable, Callable

import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.plans import plan_for_price_id
from app.models.business import Business, SubscriptionStatus
from app.models.owner import Owner

logger = logging.getLogger(__name__)


# ─── Signature verification ──────────────────────────────────────────────────
# Paddle sends a `Paddle-Signature` header in the format `ts=<unix>;h1=<hex>`.
# We HMAC-SHA256 the timestamp + ":" + raw body, using the destination's
# endpoint secret as the HMAC key, and timing-safely compare the result to h1.

REPLAY_TOLERANCE_SECONDS = 300  # 5 minutes — matches Paddle's recommended tolerance
"""How far apart Paddle's timestamp and our clock can be before we reject.

Paddle's official guidance is 5 seconds. We may temporarily widen this in
local dev (clock drift on Windows, ngrok latency spikes) via the
`tolerance_seconds` parameter on `verify_paddle_signature`. Production
should always use the default.
"""


def verify_paddle_signature(
    raw_body: bytes,
    signature_header: str | None,
    secret: str,
    *,
    tolerance_seconds: int = REPLAY_TOLERANCE_SECONDS,
) -> bool:
    """Verify a Paddle webhook signature.

    Returns True if and only if:
      1. The header is well-formed (`ts=<int>;h1=<hex>`)
      2. The timestamp is within `tolerance_seconds` of now (replay protection)
      3. The HMAC-SHA256 of `f"{ts}:{raw_body_str}"` matches `h1`,
         using `secret` as the HMAC key

    All comparisons are timing-safe. Returns False (never raises) for any
    malformed input — the caller treats False uniformly as 401.

    `raw_body` MUST be the exact bytes Paddle sent — no JSON parsing, no
    re-encoding, no whitespace changes. Even one byte off and the signature
    won't match.
    """
    if not signature_header or ";" not in signature_header:
        logger.debug("Paddle signature missing or malformed: %r", signature_header)
        return False

    parts = signature_header.split(";")
    if len(parts) != 2:
        logger.debug("Paddle signature wrong segment count: %r", signature_header)
        return False

    ts_part, h1_part = parts
    if not ts_part.startswith("ts=") or not h1_part.startswith("h1="):
        logger.debug("Paddle signature segments mislabeled: %r", signature_header)
        return False

    timestamp_str = ts_part[3:]
    received_signature = h1_part[3:]

    try:
        event_time = int(timestamp_str)
    except ValueError:
        logger.debug("Paddle signature timestamp not an integer: %r", timestamp_str)
        return False

    now = int(time.time())
    if abs(now - event_time) > tolerance_seconds:
        logger.warning(
            "Paddle webhook timestamp outside tolerance: event=%d now=%d delta=%d",
            event_time,
            now,
            now - event_time,
        )
        return False

    try:
        body_str = raw_body.decode("utf-8")
    except UnicodeDecodeError:
        logger.debug("Paddle webhook body not valid UTF-8")
        return False

    signed_payload = f"{timestamp_str}:{body_str}"
    computed_signature = hmac.new(
        secret.encode("utf-8"),
        signed_payload.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    return hmac.compare_digest(computed_signature, received_signature)


# ─── Event payload helpers ───────────────────────────────────────────────────
# Pure functions over `event_data` dicts. Defensive against missing/malformed
# fields — Paddle's spec is documented but we don't trust the event shape
# blindly; events from the simulator can have null fields that real events fill.


def _parse_iso_datetime(value: Any) -> datetime | None:
    """Parse Paddle's RFC 3339 datetime strings to timezone-aware datetimes.

    Returns None for None/empty/malformed input — callers treat None as
    "field not present yet". Paddle uses 'Z' suffix; we replace with '+00:00'
    for fromisoformat compatibility on Python <3.11 (defensive even on 3.13).
    """
    if not isinstance(value, str) or not value:
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None


def _first_price_id(data: dict[str, Any]) -> str | None:
    """The price ID of the first item — our canonical plan price.

    Paddle subscriptions can have multiple items (base + add-ons). We sell
    a single plan per subscription, so item[0] is always the plan price.
    Add-on support would need to differentiate by product_id.
    """
    items = data.get("items") or []
    if not items:
        return None
    first = items[0]
    if not isinstance(first, dict):
        return None
    price = first.get("price") or {}
    price_id = price.get("id")
    return price_id if isinstance(price_id, str) else None


def _trial_ends_at(data: dict[str, Any]) -> datetime | None:
    """Trial end timestamp from the first item, or None when not in trial.

    `trial_dates` is null on items that aren't on trial — typical for non-trial
    subscriptions and for subscriptions whose trial has converted to active.
    """
    items = data.get("items") or []
    if not items:
        return None
    first = items[0]
    if not isinstance(first, dict):
        return None
    trial_dates = first.get("trial_dates")
    if not isinstance(trial_dates, dict):
        return None
    return _parse_iso_datetime(trial_dates.get("ends_at"))


def _current_period_end(data: dict[str, Any]) -> datetime | None:
    """Subscription's current billing period end. Null for paused/canceled."""
    period = data.get("current_billing_period")
    if not isinstance(period, dict):
        return None
    return _parse_iso_datetime(period.get("ends_at"))


def _custom_business_id(data: dict[str, Any]) -> uuid.UUID | None:
    """Extract our internal `business_id` from event's `custom_data`, if present.

    `custom_data` is null for events not originating from our checkout flow
    (notably the webhook simulator). Returns None for missing or malformed.
    """
    custom = data.get("custom_data")
    if not isinstance(custom, dict):
        return None
    raw_id = custom.get("business_id")
    if not isinstance(raw_id, str):
        return None
    try:
        return uuid.UUID(raw_id)
    except ValueError:
        logger.warning("custom_data.business_id is not a valid UUID: %r", raw_id)
        return None


def _map_paddle_status(status_str: Any) -> SubscriptionStatus | None:
    """Map Paddle's status string to our enum.

    Paddle uses identical labels to our enum (we adopted Paddle's vocabulary
    intentionally), so this is essentially a typed validation: returns None
    for unrecognized values rather than raising, so a future Paddle status
    we don't know about doesn't break the handler.
    """
    if not isinstance(status_str, str):
        return None
    try:
        return SubscriptionStatus(status_str)
    except ValueError:
        logger.warning("Unrecognized Paddle subscription status: %r", status_str)
        return None


# ─── Clerk metadata helper ────────────────────────────────────────────────────


async def _set_clerk_subscription_active(clerk_user_id: str) -> None:
    """Set publicMetadata.subscriptionActive = true on the Clerk user.

    Called after subscription.created / trialing / activated so the middleware
    lets the user past /subscribe and into /onboarding.
    Best-effort: logs on failure but never raises (webhook must return 200).
    """
    url = f"https://api.clerk.com/v1/users/{clerk_user_id}/metadata"
    headers = {
        "Authorization": f"Bearer {settings.CLERK_SECRET_KEY}",
        "Content-Type": "application/json",
    }
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.patch(url, headers=headers, json={"public_metadata": {"subscriptionActive": True}})
            if resp.status_code not in (200, 204):
                logger.warning(
                    "Clerk metadata update failed: status=%d body=%s",
                    resp.status_code,
                    resp.text[:200],
                )
    except httpx.HTTPError as e:
        logger.warning("Clerk metadata update HTTP error: %s", e)


# ─── Business-row resolution ─────────────────────────────────────────────────


async def _resolve_business(
    db: AsyncSession,
    event: dict[str, Any],
) -> Business | None:
    """Find the Business row this event refers to.

    Resolution order:
      1. custom_data.business_id — explicit binding set at checkout creation.
         Authoritative when present.
      2. paddle_subscription_id (data.id for sub.* events, data.subscription_id
         for txn.* events) — works for follow-up events after the initial
         `subscription.created` populates the column.

    Returns None if no row resolves. Caller logs and returns 200 — the
    alternative (raise → 5xx → infinite retry) is worse than dropping a
    truly orphaned event (e.g., simulator-generated, manual API call).
    """
    data = event.get("data") or {}
    event_type: str = event.get("event_type", "")

    # 1. Explicit binding via custom_data.
    business_id = _custom_business_id(data)
    if business_id is not None:
        result = await db.execute(
            select(Business).where(Business.id == business_id)
        )
        business = result.scalar_one_or_none()
        if business is not None:
            return business
        logger.warning(
            "Event %s referenced custom_data.business_id=%s but no Business row found",
            event.get("event_id"),
            business_id,
        )
        # Fall through to subscription-id lookup as a last resort.

    # 2. Subscription-ID lookup. Different field per event family.
    if event_type.startswith("subscription."):
        paddle_sub_id = data.get("id")
    elif event_type.startswith("transaction."):
        paddle_sub_id = data.get("subscription_id")
    else:
        paddle_sub_id = None

    if isinstance(paddle_sub_id, str) and paddle_sub_id:
        result = await db.execute(
            select(Business).where(Business.paddle_subscription_id == paddle_sub_id)
        )
        business = result.scalar_one_or_none()
        if business is not None:
            return business

    return None


# ─── Shared state-applier ────────────────────────────────────────────────────


async def _apply_subscription_state(
    business: Business,
    data: dict[str, Any],
) -> None:
    """Write the full subscription state from an event payload onto a Business.

    All `subscription.*` events include the complete current subscription
    state, so any of them can bring our DB into sync. This makes us resilient
    to out-of-order delivery (rare but possible) and concentrates the
    field-mapping logic in one place.

    Idempotent: re-running with the same payload yields the same row state.
    Caller is responsible for db.commit() so multi-step handlers can batch
    writes inside a single transaction.
    """
    business.paddle_subscription_id = data.get("id") or business.paddle_subscription_id
    business.paddle_customer_id = data.get("customer_id") or business.paddle_customer_id

    # Plan + cycle from the canonical (first) price. plan_for_price_id() returns
    # None for unknown IDs — we still persist the price_id but skip the derivation.
    price_id = _first_price_id(data)
    if price_id is not None:
        business.paddle_price_id = price_id
        derived = plan_for_price_id(price_id)
        if derived is not None:
            business.subscription_plan, business.billing_cycle = derived

    # Status — only update if Paddle sent a recognized value.
    new_status = _map_paddle_status(data.get("status"))
    if new_status is not None:
        business.subscription_status = new_status

    # Lifecycle dates. Always overwrite — Paddle's value is canonical.
    business.trial_ends_at = _trial_ends_at(data)
    business.current_period_end = _current_period_end(data)

    # Cancel-at-period-end intent. `scheduled_change.action == 'cancel'` means
    # the user has clicked cancel but the subscription remains active until
    # the period ends. Frontend uses this to show the "Cancels on <date>" badge.
    scheduled = data.get("scheduled_change")
    business.cancel_at_period_end = bool(
        isinstance(scheduled, dict) and scheduled.get("action") == "cancel"
    )


# ─── Subscription event handlers (8) ─────────────────────────────────────────
# Most are thin wrappers around `_apply_subscription_state`. The shared shape
# is intentional: Paddle's events all carry the full state, so our handlers
# don't need event-type-specific field plucking.


async def handle_subscription_created(db: AsyncSession, event: dict[str, Any]) -> None:
    """First lifecycle event for a subscription. Establishes the Business↔Paddle link.

    The `custom_data.business_id` binding is critical here — without it, the
    subscription would be orphaned. Logs a clear error and returns 200 if the
    binding is missing; this prevents a Paddle retry loop on a checkout that
    bypassed our /me/billing/checkout endpoint (e.g., manual API tests).
    """
    business = await _resolve_business(db, event)
    if business is None:
        logger.error(
            "subscription.created could not resolve a Business — orphaned subscription. "
            "event_id=%s subscription_id=%s. "
            "This typically means custom_data.business_id was missing (e.g., webhook "
            "simulator or manual checkout outside our /me/billing/checkout endpoint).",
            event.get("event_id"),
            (event.get("data") or {}).get("id"),
        )
        return

    await _apply_subscription_state(business, event["data"])
    await db.commit()
    logger.info(
        "subscription.created: linked business=%s plan=%s cycle=%s status=%s",
        business.id,
        business.subscription_plan,
        business.billing_cycle,
        business.subscription_status,
    )
    # Unlock the middleware gate so the user can proceed to /onboarding.
    owner_result = await db.execute(select(Owner).where(Owner.id == business.owner_id))
    owner = owner_result.scalar_one_or_none()
    if owner:
        await _set_clerk_subscription_active(owner.clerk_user_id)


async def handle_subscription_trialing(db: AsyncSession, event: dict[str, Any]) -> None:
    """Subscription entered trial state. Confirms trialing status + trial_ends_at."""
    business = await _resolve_business(db, event)
    if business is None:
        logger.warning("subscription.trialing — no business resolved (orphaned event)")
        return
    await _apply_subscription_state(business, event["data"])
    await db.commit()
    owner_result = await db.execute(select(Owner).where(Owner.id == business.owner_id))
    owner = owner_result.scalar_one_or_none()
    if owner:
        await _set_clerk_subscription_active(owner.clerk_user_id)
        # M1: Send trial warning email (best-effort)
        if business.trial_ends_at and owner.email:
            try:
                from app.services.email_service import send_trial_ending_warning
                plan_name = business.subscription_plan.value.capitalize() if business.subscription_plan else "Trial"
                send_trial_ending_warning(
                    owner_email=owner.email,
                    owner_name=owner.full_name,
                    trial_ends_at=business.trial_ends_at.strftime("%B %d, %Y"),
                    plan_name=plan_name,
                )
            except Exception:
                pass


async def handle_subscription_activated(db: AsyncSession, event: dict[str, Any]) -> None:
    """Trial converted to paid, or subscription resumed from a non-active state."""
    business = await _resolve_business(db, event)
    if business is None:
        logger.warning("subscription.activated — no business resolved")
        return
    await _apply_subscription_state(business, event["data"])
    await db.commit()
    logger.info("subscription.activated: business=%s now active", business.id)
    owner_result = await db.execute(select(Owner).where(Owner.id == business.owner_id))
    owner = owner_result.scalar_one_or_none()
    if owner:
        await _set_clerk_subscription_active(owner.clerk_user_id)


async def handle_subscription_updated(db: AsyncSession, event: dict[str, Any]) -> None:
    """Subscription mutated — plan change, scheduled cancel/pause/resume, etc.

    The same state-applier handles all of these because Paddle resends the
    full current state. Plan upgrades/downgrades flow through the price_id
    → (plan, cycle) derivation in `_apply_subscription_state`.
    """
    business = await _resolve_business(db, event)
    if business is None:
        logger.warning("subscription.updated — no business resolved")
        return
    await _apply_subscription_state(business, event["data"])
    await db.commit()


async def handle_subscription_past_due(db: AsyncSession, event: dict[str, Any]) -> None:
    """Payment failed. Status flips to past_due; 7-day grace begins.

    `is_subscription_active()` in dependencies.py compares
    `current_period_end + 7 days` to now to determine if writes are still
    allowed. We don't change `current_period_end` here — Paddle keeps it
    pointing at the period that failed to renew, and the grace clock runs
    from that timestamp.
    """
    business = await _resolve_business(db, event)
    if business is None:
        logger.warning("subscription.past_due — no business resolved")
        return
    await _apply_subscription_state(business, event["data"])
    await db.commit()
    logger.info(
        "subscription.past_due: business=%s entering 7-day grace from period_end=%s",
        business.id,
        business.current_period_end,
    )


async def handle_subscription_paused(db: AsyncSession, event: dict[str, Any]) -> None:
    """Subscription paused (merchant- or customer-initiated)."""
    business = await _resolve_business(db, event)
    if business is None:
        logger.warning("subscription.paused — no business resolved")
        return
    await _apply_subscription_state(business, event["data"])
    await db.commit()


async def handle_subscription_resumed(db: AsyncSession, event: dict[str, Any]) -> None:
    """Subscription resumed from paused state."""
    business = await _resolve_business(db, event)
    if business is None:
        logger.warning("subscription.resumed — no business resolved")
        return
    await _apply_subscription_state(business, event["data"])
    await db.commit()


async def handle_subscription_canceled(db: AsyncSession, event: dict[str, Any]) -> None:
    """Subscription canceled. Status moves to canceled.

    Crucially: we do NOT delete branches/menus/data. Public menus still
    render (in degraded mode) so that diners aren't punished by a missed
    payment. The owner can re-subscribe and pick up where they left off.
    See `is_subscription_active()` in dependencies.py for write-gating semantics.
    """
    business = await _resolve_business(db, event)
    if business is None:
        logger.warning("subscription.canceled — no business resolved")
        return
    await _apply_subscription_state(business, event["data"])
    await db.commit()
    logger.info(
        "subscription.canceled: business=%s — data preserved, write access blocked",
        business.id,
    )


# ─── Transaction event handlers (2) ──────────────────────────────────────────


async def handle_transaction_completed(db: AsyncSession, event: dict[str, Any]) -> None:
    """Payment successfully captured. Records last_payment_at + recovers past_due.

    Paddle fires this alongside (NOT instead of) any subscription-state events
    triggered by the same payment. So:
      - Initial trial signup: subscription.created + transaction.completed
      - Renewal: subscription.updated + transaction.completed
      - Past-due recovery: subscription.activated + transaction.completed
    The subscription-side handler is responsible for the canonical state.
    Here we only mark "money received" and lift past_due if it was set.
    """
    business = await _resolve_business(db, event)
    if business is None:
        logger.warning("transaction.completed — no business resolved")
        return

    business.last_payment_at = datetime.now(timezone.utc)

    # Past-due recovery: if a payment lands while we're past_due, lift it back
    # to active immediately. Paddle's parallel subscription.activated will
    # re-confirm this, but acting on the txn event makes the recovery faster
    # for consumers reading the row in the few seconds between events.
    if business.subscription_status == SubscriptionStatus.past_due:
        business.subscription_status = SubscriptionStatus.active

    await db.commit()


async def handle_transaction_payment_failed(
    db: AsyncSession,
    event: dict[str, Any],
) -> None:
    """Payment attempt failed.

    We deliberately do NOT flip status here — Paddle fires `subscription.past_due`
    in parallel, which is the canonical signal. Logging the txn-level failure
    helps debugging dunning issues but doesn't drive state.
    """
    data = event.get("data") or {}
    logger.info(
        "transaction.payment_failed: txn=%s subscription=%s — awaiting subscription.past_due",
        data.get("id"),
        data.get("subscription_id"),
    )


# ─── Event registry + dispatcher ─────────────────────────────────────────────

EventHandler = Callable[[AsyncSession, dict[str, Any]], Awaitable[None]]

EVENT_HANDLERS: dict[str, EventHandler] = {
    # Subscription lifecycle (8)
    "subscription.created":   handle_subscription_created,
    "subscription.trialing":  handle_subscription_trialing,
    "subscription.activated": handle_subscription_activated,
    "subscription.updated":   handle_subscription_updated,
    "subscription.past_due":  handle_subscription_past_due,
    "subscription.paused":    handle_subscription_paused,
    "subscription.resumed":   handle_subscription_resumed,
    "subscription.canceled":  handle_subscription_canceled,
    # Transaction lifecycle (2)
    "transaction.completed":      handle_transaction_completed,
    "transaction.payment_failed": handle_transaction_payment_failed,
}


async def dispatch_event(db: AsyncSession, event: dict[str, Any]) -> None:
    """Route a verified, deduplicated Paddle event to its handler.

    Unknown event types are logged and silently dropped — Paddle may deliver
    events we haven't subscribed to, and we should never 500 the webhook.
    """
    event_type = event.get("event_type")
    handler = EVENT_HANDLERS.get(event_type or "")

    if handler is None:
        logger.info("Paddle event type not registered, ignoring: %s", event_type)
        return

    await handler(db, event)
