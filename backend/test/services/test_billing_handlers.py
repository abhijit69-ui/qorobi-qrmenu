"""Tests for the per-event Paddle webhook handlers (Phase 3b).

These tests use realistic Paddle event payloads (modeled after the docs)
and a live SQLite test DB so we can verify the actual DB mutations each
handler performs.

The signature verifier and dispatch-routing tests live in
`test_billing_service.py`. This file focuses on what each handler writes.

Note on session attachment:
    The `business` fixture creates the row in a separate `AsyncSession` to
    isolate test setup from the assertion path. After the handler commits
    via `db_session`, we use `db_session.get(Business, id)` to re-fetch the
    row through the same session — calling `refresh()` on the fixture's
    instance would raise InvalidRequestError because it's not bound to
    `db_session`.
"""
from __future__ import annotations

import uuid
from datetime import datetime, timezone

import pytest

from app.core.config import settings
from app.models.business import (
    BillingCycle,
    Business,
    SubscriptionPlan,
    SubscriptionStatus,
)
from app.models.branch import Branch
from app.models.menu import MenuItem
from app.services.billing_service import (
    handle_subscription_activated,
    handle_subscription_canceled,
    handle_subscription_created,
    handle_subscription_past_due,
    handle_subscription_paused,
    handle_subscription_resumed,
    handle_subscription_trialing,
    handle_subscription_updated,
    handle_transaction_completed,
    handle_transaction_payment_failed,
)


async def _load(db_session, business_id: uuid.UUID) -> Business:
    """Re-fetch a Business through `db_session` to get a fresh, attached instance."""
    biz = await db_session.get(Business, business_id)
    assert biz is not None, f"Business {business_id} disappeared from DB"
    return biz


# ─── Payload builders ────────────────────────────────────────────────────────
# Reusable factories so each test can express what it cares about (status,
# scheduled_change, trial dates) without re-stating the common 90% of the
# payload.


def _subscription_payload(
    *,
    event_id: str = "evt_test_001",
    event_type: str = "subscription.created",
    business_id: uuid.UUID | None = None,
    paddle_sub_id: str = "sub_01hv8x29kz0t586xy6zn1a62ny",
    paddle_customer_id: str = "ctm_01hv6y1jedq4p1n0yqn5ba3ky4",
    price_id: str | None = None,  # defaults to growth_monthly
    status: str = "trialing",
    trial_ends_at: str | None = "2026-06-09T22:00:00.000Z",
    period_ends_at: str | None = "2026-06-09T22:00:00.000Z",
    scheduled_change: dict | None = None,
) -> dict:
    """Build a realistic subscription.* event payload, modeled after Paddle's docs."""
    custom_data = {"business_id": str(business_id)} if business_id else None
    return {
        "event_id": event_id,
        "event_type": event_type,
        "occurred_at": "2026-05-26T22:00:00.000Z",
        "notification_id": "ntf_test_001",
        "data": {
            "id": paddle_sub_id,
            "status": status,
            "customer_id": paddle_customer_id,
            "currency_code": "USD",
            "items": [{
                "status": "active",
                "quantity": 1,
                "recurring": True,
                "price": {
                    "id": price_id or settings.PADDLE_PRICE_GROWTH_MONTHLY,
                    "product_id": "pro_test",
                    "billing_cycle": {"interval": "month", "frequency": 1},
                },
                "trial_dates": {"starts_at": "2026-05-26T22:00:00.000Z",
                                "ends_at": trial_ends_at} if trial_ends_at else None,
                "next_billed_at": period_ends_at,
            }],
            "current_billing_period": {
                "starts_at": "2026-05-26T22:00:00.000Z",
                "ends_at": period_ends_at,
            } if period_ends_at else None,
            "billing_cycle": {"interval": "month", "frequency": 1},
            "scheduled_change": scheduled_change,
            "custom_data": custom_data,
        },
    }


def _transaction_payload(
    *,
    event_id: str = "evt_txn_001",
    event_type: str = "transaction.completed",
    business_id: uuid.UUID | None = None,
    paddle_sub_id: str | None = "sub_01hv8x29kz0t586xy6zn1a62ny",
    txn_id: str = "txn_01hv8wptq8987qeep44cyrewp9",
) -> dict:
    """Realistic transaction.* event payload."""
    custom_data = {"business_id": str(business_id)} if business_id else None
    return {
        "event_id": event_id,
        "event_type": event_type,
        "occurred_at": "2026-05-26T22:00:00.000Z",
        "notification_id": "ntf_test_002",
        "data": {
            "id": txn_id,
            "status": "completed",
            "subscription_id": paddle_sub_id,
            "customer_id": "ctm_test",
            "billed_at": "2026-05-26T22:00:00.000Z",
            "currency_code": "USD",
            "items": [],
            "custom_data": custom_data,
        },
    }


# ─── subscription.created ────────────────────────────────────────────────────


class TestSubscriptionCreated:
    """Establishing the Business↔Paddle subscription link via custom_data."""

    async def test_links_business_via_custom_data_and_writes_full_state(
        self,
        db_session,
        business,
    ):
        """Trial signup case: business existed pre-checkout; webhook arrives,
        custom_data.business_id binds the Paddle subscription to it."""
        event = _subscription_payload(
            business_id=business.id,
            status="trialing",
            price_id=settings.PADDLE_PRICE_GROWTH_MONTHLY,
        )

        await handle_subscription_created(db_session, event)

        # Reload from DB to verify the commit landed.
        business = await _load(db_session, business.id)

        assert business.paddle_subscription_id == "sub_01hv8x29kz0t586xy6zn1a62ny"
        assert business.paddle_customer_id == "ctm_01hv6y1jedq4p1n0yqn5ba3ky4"
        assert business.paddle_price_id == settings.PADDLE_PRICE_GROWTH_MONTHLY
        assert business.subscription_plan == SubscriptionPlan.growth
        assert business.billing_cycle == BillingCycle.monthly
        assert business.subscription_status == SubscriptionStatus.trialing
        assert business.trial_ends_at is not None
        assert business.current_period_end is not None
        assert business.cancel_at_period_end is False

    async def test_orphaned_event_is_dropped_not_raised(self, db_session):
        """Webhook simulator events have custom_data=null. Handler must log
        and return cleanly — raising would put Paddle into infinite retry."""
        event = _subscription_payload(business_id=None)  # no custom_data

        # Must not raise.
        await handle_subscription_created(db_session, event)

    async def test_resolves_via_paddle_sub_id_when_custom_data_missing(
        self,
        db_session,
        owner,
    ):
        """Defensive fallback: if custom_data is missing but the subscription_id
        already lives on a Business row, we still find it. This handles edge
        cases like resending an event for a sub we already linked."""
        # Create a business with paddle_subscription_id pre-populated
        biz = Business(
            id=uuid.uuid4(),
            owner_id=owner.id,
            name="Pre-linked Biz",
            paddle_subscription_id="sub_already_linked",
            subscription_status=SubscriptionStatus.trialing,
        )
        db_session.add(biz)
        await db_session.commit()

        event = _subscription_payload(
            business_id=None,  # no custom_data
            paddle_sub_id="sub_already_linked",
            status="active",
        )
        await handle_subscription_created(db_session, event)
        await db_session.refresh(biz)
        assert biz.subscription_status == SubscriptionStatus.active

    async def test_unknown_price_id_persisted_but_plan_left_unchanged(
        self,
        db_session,
        business,
    ):
        """If Paddle sends an event for a price we don't have in PADDLE_PRICE_MAP
        (e.g., a stale price), we still record the price_id but skip plan derivation.
        Better than crashing or guessing."""
        original_plan = business.subscription_plan  # growth (from fixture)
        event = _subscription_payload(
            business_id=business.id,
            price_id="pri_not_in_our_catalog",
        )
        await handle_subscription_created(db_session, event)
        business = await _load(db_session, business.id)

        assert business.paddle_price_id == "pri_not_in_our_catalog"
        # Plan unchanged because price_for_plan_id() returned None
        assert business.subscription_plan == original_plan


# ─── subscription.trialing / activated / past_due / paused / resumed ─────────


class TestLinearLifecycleHandlers:
    """The 'thin wrappers around _apply_subscription_state' family.

    Each handler is identical structurally — resolve business, apply state,
    commit. We test the structural contract per event to catch any divergence.
    """

    async def test_trialing_sets_status_and_trial_ends_at(
        self,
        db_session,
        business,
    ):
        event = _subscription_payload(
            event_type="subscription.trialing",
            business_id=business.id,
            status="trialing",
            trial_ends_at="2026-06-09T22:00:00.000Z",
        )
        await handle_subscription_trialing(db_session, event)
        business = await _load(db_session, business.id)
        assert business.subscription_status == SubscriptionStatus.trialing
        # SQLite drops tzinfo on round-trip; compare naive values
        expected = datetime(2026, 6, 9, 22, 0, 0)
        actual = business.trial_ends_at.replace(tzinfo=None) if business.trial_ends_at and business.trial_ends_at.tzinfo else business.trial_ends_at
        assert actual == expected

    async def test_activated_flips_to_active_and_clears_trial(
        self,
        db_session,
        business,
    ):
        # Pre-condition: business is trialing
        business = await _load(db_session, business.id)
        business.subscription_status = SubscriptionStatus.trialing
        business.trial_ends_at = datetime(2026, 6, 9, 22, 0, tzinfo=timezone.utc)
        await db_session.commit()

        event = _subscription_payload(
            event_type="subscription.activated",
            business_id=business.id,
            status="active",
            trial_ends_at=None,  # post-trial: trial_dates is null on items
        )
        await handle_subscription_activated(db_session, event)
        business = await _load(db_session, business.id)
        assert business.subscription_status == SubscriptionStatus.active
        assert business.trial_ends_at is None

    async def test_past_due_records_period_end_for_grace_calculation(
        self,
        db_session,
        business,
    ):
        """current_period_end is the anchor for the 7-day grace clock — must be
        present on past_due events for is_subscription_active() to work."""
        event = _subscription_payload(
            event_type="subscription.past_due",
            business_id=business.id,
            status="past_due",
            period_ends_at="2026-05-26T22:00:00.000Z",
        )
        await handle_subscription_past_due(db_session, event)
        business = await _load(db_session, business.id)
        assert business.subscription_status == SubscriptionStatus.past_due
        assert business.current_period_end is not None

    async def test_paused_flips_status(self, db_session, business):
        event = _subscription_payload(
            event_type="subscription.paused",
            business_id=business.id,
            status="paused",
            period_ends_at=None,  # paused subscriptions have null period
        )
        await handle_subscription_paused(db_session, event)
        business = await _load(db_session, business.id)
        assert business.subscription_status == SubscriptionStatus.paused
        assert business.current_period_end is None

    async def test_resumed_flips_back_to_active(self, db_session, business):
        # Pre-condition: paused
        business = await _load(db_session, business.id)
        business.subscription_status = SubscriptionStatus.paused
        await db_session.commit()

        event = _subscription_payload(
            event_type="subscription.resumed",
            business_id=business.id,
            status="active",
        )
        await handle_subscription_resumed(db_session, event)
        business = await _load(db_session, business.id)
        assert business.subscription_status == SubscriptionStatus.active


# ─── subscription.updated — plan changes + scheduled_change ──────────────────


class TestSubscriptionUpdated:
    """The most complex handler: plan upgrades, scheduled cancels, etc."""

    async def test_plan_change_rederives_plan_and_cycle(
        self,
        db_session,
        business,
    ):
        """User on Growth Monthly upgrades to Pro Annual. The price_id changes,
        and our handler re-derives plan + cycle from PADDLE_PRICE_MAP."""
        # business fixture has plan=growth/cycle=None (no cycle set)
        event = _subscription_payload(
            event_type="subscription.updated",
            business_id=business.id,
            status="active",
            price_id=settings.PADDLE_PRICE_PRO_ANNUAL,
            trial_ends_at=None,
        )
        await handle_subscription_updated(db_session, event)
        business = await _load(db_session, business.id)
        assert business.subscription_plan == SubscriptionPlan.pro
        assert business.billing_cycle == BillingCycle.annual
        assert business.paddle_price_id == settings.PADDLE_PRICE_PRO_ANNUAL

    async def test_scheduled_cancel_sets_cancel_at_period_end(
        self,
        db_session,
        business,
    ):
        """When user clicks 'Cancel' in customer portal, Paddle creates a
        scheduled_change with action=cancel — we surface this so the frontend
        can show 'Cancels on <date>' in the dashboard."""
        event = _subscription_payload(
            event_type="subscription.updated",
            business_id=business.id,
            status="active",
            scheduled_change={
                "action": "cancel",
                "effective_at": "2026-06-26T22:00:00.000Z",
                "resume_at": None,
            },
        )
        await handle_subscription_updated(db_session, event)
        business = await _load(db_session, business.id)
        assert business.cancel_at_period_end is True
        # Status remains active until the effective_at — the user can still use the product.
        assert business.subscription_status == SubscriptionStatus.active

    async def test_scheduled_change_cleared_when_user_un_cancels(
        self,
        db_session,
        business,
    ):
        """If the user re-activates (resumes) before period end, scheduled_change
        becomes null — we must reset cancel_at_period_end to False, otherwise
        the UI would show a misleading 'Cancels on...' badge forever."""
        # Pre-condition: business has cancel_at_period_end=True
        business = await _load(db_session, business.id)
        business.cancel_at_period_end = True
        await db_session.commit()

        event = _subscription_payload(
            event_type="subscription.updated",
            business_id=business.id,
            status="active",
            scheduled_change=None,  # cleared
        )
        await handle_subscription_updated(db_session, event)
        business = await _load(db_session, business.id)
        assert business.cancel_at_period_end is False


# ─── subscription.canceled ───────────────────────────────────────────────────


class TestSubscriptionCanceled:

    async def test_status_canceled_data_preserved(self, db_session, business, branch, menu_item):
        """Critical product invariant: canceling a subscription does NOT delete
        branches, menus, or analytics. Public menu degrades gracefully so
        diners aren't punished by an operator's missed payment."""
        event = _subscription_payload(
            event_type="subscription.canceled",
            business_id=business.id,
            status="canceled",
            period_ends_at=None,  # canceled subs have null period
        )
        await handle_subscription_canceled(db_session, event)
        business = await _load(db_session, business.id)
        branch = await db_session.get(Branch, branch.id)
        menu_item = await db_session.get(MenuItem, menu_item.id)

        assert business.subscription_status == SubscriptionStatus.canceled
        # Data survives.
        assert branch.is_active is True
        assert menu_item.is_available is True


# ─── transaction.completed ───────────────────────────────────────────────────


class TestTransactionCompleted:

    async def test_records_last_payment_at(self, db_session, business):
        event = _transaction_payload(
            business_id=business.id,
            paddle_sub_id="sub_test_active",
        )
        # Make the business resolvable via paddle_subscription_id fallback
        business = await _load(db_session, business.id)
        business.paddle_subscription_id = "sub_test_active"
        await db_session.commit()

        before = datetime.now(timezone.utc)
        await handle_transaction_completed(db_session, event)
        business = await _load(db_session, business.id)
        assert business.last_payment_at is not None
        # Within reasonable bounds — last_payment_at uses datetime.now()
        assert business.last_payment_at >= before

    async def test_lifts_past_due_to_active_on_payment_recovery(
        self,
        db_session,
        business,
    ):
        """The whole point of past-due handling: when a delayed payment finally
        succeeds, we want the subscription back to active immediately —
        Paddle's parallel subscription.activated will confirm, but acting
        on transaction.completed makes recovery faster."""
        business = await _load(db_session, business.id)
        business.subscription_status = SubscriptionStatus.past_due
        business.paddle_subscription_id = "sub_recovering"
        await db_session.commit()

        event = _transaction_payload(
            business_id=business.id,
            paddle_sub_id="sub_recovering",
        )
        await handle_transaction_completed(db_session, event)
        business = await _load(db_session, business.id)
        assert business.subscription_status == SubscriptionStatus.active

    async def test_does_not_touch_status_when_not_past_due(
        self,
        db_session,
        business,
    ):
        """Idempotency check: a transaction.completed on an active subscription
        should NOT reset trial-ends-at or change anything other than last_payment_at."""
        business = await _load(db_session, business.id)
        business.subscription_status = SubscriptionStatus.active
        business.paddle_subscription_id = "sub_active"
        await db_session.commit()

        event = _transaction_payload(
            business_id=business.id,
            paddle_sub_id="sub_active",
        )
        await handle_transaction_completed(db_session, event)
        business = await _load(db_session, business.id)
        assert business.subscription_status == SubscriptionStatus.active


# ─── transaction.payment_failed ──────────────────────────────────────────────


class TestTransactionPaymentFailed:

    async def test_does_not_change_db_state(self, db_session, business):
        """payment_failed is a logging hook — actual state changes flow
        through the parallel subscription.past_due event."""
        original_status = business.subscription_status
        original_last_payment = business.last_payment_at

        event = _transaction_payload(
            event_type="transaction.payment_failed",
            business_id=business.id,
        )
        await handle_transaction_payment_failed(db_session, event)
        business = await _load(db_session, business.id)

        assert business.subscription_status == original_status
        assert business.last_payment_at == original_last_payment


# ─── Cross-cutting: idempotency ──────────────────────────────────────────────


class TestHandlerIdempotency:
    """Same event applied twice should yield the same row state.

    Critical because Paddle retries on transient failures, and our Redis
    idempotency lock has 24h TTL — events older than that could reach handlers
    twice. Handlers must converge to the same state on re-application.
    """

    async def test_subscription_created_is_idempotent(self, db_session, business):
        event = _subscription_payload(business_id=business.id, status="active")

        await handle_subscription_created(db_session, event)
        business = await _load(db_session, business.id)
        first_state = (
            business.paddle_subscription_id,
            business.paddle_price_id,
            business.subscription_plan,
            business.subscription_status,
        )

        await handle_subscription_created(db_session, event)
        business = await _load(db_session, business.id)
        second_state = (
            business.paddle_subscription_id,
            business.paddle_price_id,
            business.subscription_plan,
            business.subscription_status,
        )

        assert first_state == second_state
