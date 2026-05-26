"""FastAPI dependencies — auth, DB session, subscription gating.

Subscription gating dependencies (`require_active_business`, `require_feature`)
are *defined* here but are not yet applied to any endpoint. Phase 2 of the
Paddle integration plan (see AI_CONTEXT.md → "Implementation Build Order")
wires them onto write endpoints once the webhook flow is end-to-end verified
in sandbox. This intentionally lands last — applying gates before the webhook
handler can populate `subscription_status` would lock developers out of their
own dev environment.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import verify_clerk_token
from app.db.session import AsyncSessionLocal
from app.models.business import Business, SubscriptionStatus
from app.models.owner import Owner
from app.services.owner_service import get_or_create_owner

http_bearer = HTTPBearer()


# ─── DB + auth ───────────────────────────────────────────────────────────────


async def get_db() -> AsyncSession:
    async with AsyncSessionLocal() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def get_current_owner(
    credentials: HTTPAuthorizationCredentials = Depends(http_bearer),
    db: AsyncSession = Depends(get_db),
) -> Owner:
    """
    Main auth dependency. Use this in every protected endpoint.
    1. Verifies the Clerk JWT
    2. Extracts clerk_user_id, email, name from the token
    3. Gets or creates the Owner row in our DB
    Returns the Owner ORM object ready to use.
    """
    payload = await verify_clerk_token(credentials.credentials)

    clerk_user_id: str | None = payload.get("sub")

    if not clerk_user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload",
        )

    # Clerk puts email in different places depending on JWT template.
    # Check all known locations and fall back to None — never empty string.
    raw_email: str | None = (
        payload.get("email")                          # custom JWT template claim
        or payload.get("primary_email_address")       # some Clerk versions
        or (payload.get("email_addresses") or [None])[0]  # array form
        or None
    )
    # Treat blank string the same as missing
    email: str | None = raw_email.strip() if raw_email and raw_email.strip() else None

    if not email:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email not found in token. Ensure your Clerk JWT template includes the email claim.",
        )

    full_name: str | None = payload.get("name") or None

    owner, _ = await get_or_create_owner(
        db=db,
        clerk_user_id=clerk_user_id,
        email=email,
        full_name=full_name,
    )
    return owner


# ─── Subscription gating (defined but not applied — see module docstring) ────

PAST_DUE_GRACE_DAYS = 7
"""How long after `current_period_end` we keep `past_due` businesses writeable.

Paddle's smart dunning retries failing payments automatically; locking the
account on the first decline is hostile UX. Seven days matches Paddle's
default dunning schedule (4 retries over a week before final failure).
"""


def is_subscription_active(business: Business) -> bool:
    """Whether the business currently has full admin write entitlement.

    Returns True for `trialing` and `active`. Returns True for `past_due`
    if we're still inside the grace window. Returns False for anything else
    (incomplete, paused, canceled, or past_due beyond grace).

    `paused` is intentionally treated as no-write: a paused subscription is
    typically merchant-initiated (e.g., they hit cancel-at-period-end and
    Paddle paused billing) and shouldn't keep accumulating new resources.
    """
    s = business.subscription_status

    if s in (SubscriptionStatus.trialing, SubscriptionStatus.active):
        return True

    if s == SubscriptionStatus.past_due:
        # No period end recorded → fail closed. Webhook handlers always set
        # this on transaction.completed, so a missing value indicates a
        # corrupted state.
        if business.current_period_end is None:
            return False
        cutoff = business.current_period_end + timedelta(days=PAST_DUE_GRACE_DAYS)
        return datetime.now(timezone.utc) < cutoff

    return False


def require_active_subscription(business: Business) -> None:
    """Raise 402 if the business does not have an active subscription.

    Call this inline in any write endpoint after resolving the business.
    """
    if not is_subscription_active(business):
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail="Active subscription required. Please subscribe or renew your plan.",
        )


def require_feature(flag: str):
    """FastAPI dependency factory that gates an endpoint by a `PlanFeatures` flag.

    Usage:

        @router.post("/orders")
        async def create_order(
            business: Business = Depends(require_feature("has_ordering")),
        ):
            ...

    The flag name must match a `PlanFeatures` field name exactly (e.g.
    `has_ordering`, `has_white_label`). The dependency raises `HTTP 402
    Payment Required` if the flag is False on the caller's current plan,
    which is the correct semantic for "your plan doesn't include this"
    (vs `403 Forbidden` which implies an authorization error).

    Note: This dependency requires a `Business` resolver to also be wired
    in — Phase 2 will introduce `get_active_business` and
    `get_business_for_owner` that produce the Business from a path
    parameter or from the owner's primary business.
    """
    # Lazy import to avoid loading the plans module unless an endpoint
    # actually uses it (saves ~negligible import cost but keeps this file
    # focused on auth concerns).
    def _check(business: Business) -> Business:
        from app.core.plans import features_for

        feats = features_for(business)
        if not getattr(feats, flag, False):
            raise HTTPException(
                status_code=status.HTTP_402_PAYMENT_REQUIRED,
                detail=f"Your current plan does not include this feature ({flag}).",
            )
        return business

    return _check
