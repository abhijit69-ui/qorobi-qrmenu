"""Billing endpoints — subscription state + Paddle checkout session creation.

GET  /me/billing       → current subscription state + customer portal URL
POST /me/billing/checkout → create a Paddle transaction for Paddle.js overlay

These endpoints are authenticated (Clerk JWT) and scoped to the owner's
first business. Multi-business owners will need a business_id param in the
future; for now the product is single-business-per-owner.
"""
from __future__ import annotations

import logging
import uuid

import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.dependencies import get_current_owner, get_db
from app.models.business import Business, SubscriptionStatus
from app.models.owner import Owner

logger = logging.getLogger(__name__)

router = APIRouter()


# ─── Schemas ─────────────────────────────────────────────────────────────────


class BillingResponse(BaseModel):
    """Current subscription state exposed to the frontend billing page."""

    subscription_plan: str | None
    subscription_status: str
    billing_cycle: str | None
    trial_ends_at: str | None
    current_period_end: str | None
    cancel_at_period_end: bool
    last_payment_at: str | None
    customer_portal_url: str | None


class BillingStatusResponse(BaseModel):
    """Lightweight subscription status check.

    Used by the frontend to poll for "did the Paddle webhook land yet?" right
    after checkout / right before redirecting out of /onboarding. Reading
    directly from our DB bypasses the Clerk session JWT propagation delay
    that otherwise causes the middleware to bounce users back to /subscribe.
    """

    subscription_active: bool
    subscription_status: str
    subscription_plan: str | None


class CheckoutRequest(BaseModel):
    """Frontend sends the desired price_id to start a checkout."""

    price_id: str


class CheckoutResponse(BaseModel):
    """Returns the Paddle transaction ID for Paddle.js overlay."""

    transaction_id: str


# ─── Helpers ─────────────────────────────────────────────────────────────────


async def _get_owner_business(db: AsyncSession, owner: Owner) -> Business:
    """Resolve the owner's business. Raises 404 if none exists."""
    result = await db.execute(
        select(Business).where(Business.owner_id == owner.id).limit(1)
    )
    business = result.scalar_one_or_none()
    if business is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No business found. Create a business first.",
        )
    return business


async def _get_or_create_stub_business(db: AsyncSession, owner: Owner) -> Business:
    """Return the owner's business, creating a stub if none exists yet.

    The stub (name='My Business') is created so the checkout transaction can
    embed custom_data.business_id. Onboarding will update the name/details later.
    """
    result = await db.execute(
        select(Business).where(Business.owner_id == owner.id).limit(1)
    )
    business = result.scalar_one_or_none()
    if business is None:
        business = Business(owner_id=owner.id, name="My Business")
        db.add(business)
        await db.flush()  # populate business.id without committing
    return business


async def _get_customer_portal_url(customer_id: str | None) -> str | None:
    """Fetch a Paddle customer portal session URL via the Paddle REST API.

    Falls back to PADDLE_PORTAL_URL (static portal link) if the API call
    fails or customer_id is not yet set. In production the API call should
    always succeed (returns a short-lived authenticated URL); the fallback
    is a safety net for sandbox or transient failures.
    """
    fallback = settings.PADDLE_PORTAL_URL or None

    if not customer_id:
        return fallback

    url = f"{settings.paddle_api_base_url}/customers/{customer_id}/portal-sessions"
    headers = {
        "Authorization": f"Bearer {settings.PADDLE_API_KEY}",
        "Content-Type": "application/json",
    }

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(url, headers=headers, json={})
            if resp.status_code in (200, 201):
                data = resp.json().get("data", {})
                return data.get("urls", {}).get("general", {}).get("overview") or fallback
            logger.warning(
                "Paddle portal-sessions API returned %d: %s",
                resp.status_code,
                resp.text[:200],
            )
    except httpx.HTTPError as e:
        logger.warning("Paddle portal-sessions API error: %s", e)

    return fallback


# ─── Endpoints ───────────────────────────────────────────────────────────────


@router.get("/me/billing/status", response_model=BillingStatusResponse)
async def get_billing_status(
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """Return subscription active/status flags read directly from the DB.

    The frontend polls this in two places:
      * after the Paddle checkout overlay closes (subscribe page) — to know
        when the `subscription.created/trialing/activated` webhook has run.
      * after `/api/onboarding-complete` (useFinishOnboarding) — to confirm
        we're safe to redirect to `/overview` without bouncing through
        middleware back to `/subscribe`.

    No webhook timing dependency, no Clerk session cookie lag.
    """
    result = await db.execute(
        select(Business).where(Business.owner_id == current_owner.id).limit(1)
    )
    business = result.scalar_one_or_none()
    if business is None:
        return BillingStatusResponse(
            subscription_active=False,
            subscription_status=SubscriptionStatus.incomplete.value,
            subscription_plan=None,
        )

    return BillingStatusResponse(
        subscription_active=business.has_active_subscription,
        subscription_status=business.subscription_status.value,
        subscription_plan=business.subscription_plan.value if business.subscription_plan else None,
    )


@router.get("/me/billing", response_model=BillingResponse)
async def get_billing(
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """Return current subscription state + Paddle customer portal URL."""
    business = await _get_owner_business(db, current_owner)
    portal_url = await _get_customer_portal_url(business.paddle_customer_id)

    return BillingResponse(
        subscription_plan=business.subscription_plan.value if business.subscription_plan else None,
        subscription_status=business.subscription_status.value,
        billing_cycle=business.billing_cycle.value if business.billing_cycle else None,
        trial_ends_at=business.trial_ends_at.isoformat() if business.trial_ends_at else None,
        current_period_end=business.current_period_end.isoformat() if business.current_period_end else None,
        cancel_at_period_end=business.cancel_at_period_end,
        last_payment_at=business.last_payment_at.isoformat() if business.last_payment_at else None,
        customer_portal_url=portal_url,
    )


@router.post("/me/billing/checkout", response_model=CheckoutResponse)
async def create_checkout(
    payload: CheckoutRequest,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """Create a Paddle transaction for the Paddle.js overlay checkout.

    The transaction carries `custom_data.business_id` so that when Paddle
    fires `subscription.created`, the webhook handler can bind the new
    subscription to this business.
    """
    business = await _get_or_create_stub_business(db, current_owner)

    # Prevent double-subscription: if already subscribed, direct to portal.
    if business.subscription_status in (
        SubscriptionStatus.active,
        SubscriptionStatus.trialing,
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Business already has an active subscription. Use the customer portal to manage it.",
        )

    # Commit the stub now so business.id is stable before we embed it in Paddle's custom_data.
    await db.commit()
    await db.refresh(business)

    url = f"{settings.paddle_api_base_url}/transactions"
    headers = {
        "Authorization": f"Bearer {settings.PADDLE_API_KEY}",
        "Content-Type": "application/json",
    }
    body = {
        "items": [{"price_id": payload.price_id, "quantity": 1}],
        "custom_data": {"business_id": str(business.id)},
    }

    # If the business already has a paddle_customer_id, reuse it so Paddle
    # links the new transaction to the existing customer record.
    if business.paddle_customer_id:
        body["customer_id"] = business.paddle_customer_id
    else:
        # Paddle needs at least an email to create a customer inline.
        body["customer"] = {"email": current_owner.email}

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(url, headers=headers, json=body)
    except httpx.HTTPError as e:
        logger.error("Paddle create-transaction API error: %s", e)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Failed to reach payment provider. Please try again.",
        )

    if resp.status_code not in (200, 201):
        logger.error(
            "Paddle create-transaction returned %d: %s",
            resp.status_code,
            resp.text[:300],
        )
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Payment provider rejected the request. Please try again.",
        )

    txn_data = resp.json().get("data", {})
    txn_id = txn_data.get("id")
    if not txn_id:
        logger.error("Paddle create-transaction response missing transaction id: %s", resp.text[:300])
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unexpected response from payment provider.",
        )

    return CheckoutResponse(transaction_id=txn_id)


# ─── Plan change (upgrade/downgrade) ────────────────────────────────────────


class PlanChangeRequest(BaseModel):
    price_id: str


@router.post("/me/billing/change-plan", status_code=200)
async def change_plan(
    payload: PlanChangeRequest,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """Change plan on an existing subscription via Paddle Subscription Update API.

    Uses PATCH /subscriptions/{id} to swap the price. Paddle handles proration
    automatically. The `subscription.updated` webhook syncs the new plan to our DB.
    """
    business = await _get_owner_business(db, current_owner)

    if business.subscription_status not in (
        SubscriptionStatus.active,
        SubscriptionStatus.trialing,
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="No active subscription to change. Subscribe first.",
        )

    # Paddle does not allow swapping price IDs (item replacement) on trialing
    # subscriptions — only quantity updates of existing items are permitted.
    # Trial users must use the customer portal to change plans.
    if business.subscription_status == SubscriptionStatus.trialing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Plan changes during a trial must be made via the customer portal.",
        )

    if not business.paddle_subscription_id:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Subscription not yet linked. Please wait a moment and retry.",
        )

    url = f"{settings.paddle_api_base_url}/subscriptions/{business.paddle_subscription_id}"
    headers = {
        "Authorization": f"Bearer {settings.PADDLE_API_KEY}",
        "Content-Type": "application/json",
    }
    body = {
        "items": [{"price_id": payload.price_id, "quantity": 1}],
        "proration_billing_mode": "prorated_immediately",
    }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.patch(url, headers=headers, json=body)
    except httpx.HTTPError as e:
        logger.error("Paddle update-subscription API error: %s", e)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Failed to reach payment provider. Please try again.",
        )

    if resp.status_code != 200:
        logger.error(
            "Paddle update-subscription returned %d: %s",
            resp.status_code,
            resp.text[:300],
        )
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Payment provider rejected the plan change. Please try again.",
        )

    return {"status": "success", "message": "Plan change submitted. It may take a moment to reflect."}
