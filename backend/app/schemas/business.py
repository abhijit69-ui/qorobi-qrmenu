import uuid
from datetime import datetime
from pydantic import BaseModel
from app.models.business import BillingCycle, SubscriptionPlan, SubscriptionStatus


class BusinessCreate(BaseModel):
    name: str


class BusinessUpdate(BaseModel):
    name: str | None = None


class BusinessResponse(BaseModel):
    """Business shape exposed to authenticated owners.

    Intentionally omits Paddle identifiers (paddle_customer_id, paddle_subscription_id,
    paddle_price_id) — those are server-only. The frontend gets the customer-portal
    URL via a dedicated billing endpoint, never raw IDs.
    """

    id: uuid.UUID
    owner_id: uuid.UUID
    name: str

    # Subscription state (synced from Paddle webhooks)
    subscription_plan: SubscriptionPlan | None
    subscription_status: SubscriptionStatus
    billing_cycle: BillingCycle | None

    # Lifecycle timestamps — frontend uses these for trial countdowns,
    # "next billing date" badges, and "subscription canceled, ends on …" banners.
    trial_ends_at: datetime | None
    current_period_end: datetime | None
    cancel_at_period_end: bool
    last_payment_at: datetime | None

    # Convenience: derived branch limit (drives "Add branch" gating in the UI).
    # Frontend will read richer feature flags from a plan-features endpoint in Phase 1.
    branch_limit: int

    created_at: datetime

    model_config = {"from_attributes": True}
