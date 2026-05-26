"""Business model — owns subscription state synced from Paddle Billing webhooks.

Subscription state machine:

    incomplete (default for new businesses, pre-checkout)
        │
        │   user completes Paddle checkout
        ▼
    trialing ─────► active
                   ▲    │
       (resume)    │    │   payment fails
       paused ◄────┤    ▼
                   │   past_due ── 7d grace ──► canceled (effective)
                   │    │
                   │    │   payment recovers
                   └────┘

All transitions other than `incomplete → trialing/active` are driven exclusively
by Paddle webhook events. The DB is a denormalized cache; Paddle is the source of
truth. See `app/services/billing_service.py` for the event → state mapping.
"""

import uuid
from datetime import datetime
from sqlalchemy import Boolean, DateTime, Enum as SAEnum, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base_class import Base
import enum


class SubscriptionPlan(str, enum.Enum):
    """Plan tier. Drives feature flags and per-resource limits.

    Source of truth for limits/features: `app/core/plans.py::PLAN_FEATURES`.
    """
    starter = "starter"   # 1 branch,  50 items,  3 langs — $9/mo
    growth = "growth"     # 3 branches, unlimited, 6 langs, ordering, kitchen — $19/mo
    pro = "pro"           # 10 branches, white-label, custom domains, RBAC — $39/mo


class SubscriptionStatus(str, enum.Enum):
    """Lifecycle state. Mirrors Paddle's vocabulary 1:1, plus `incomplete`.

    Gating semantics:
        incomplete, canceled         → no admin write access, public menu degraded
        paused                        → no admin write access, public menu degraded
        past_due                      → admin write allowed for 7-day grace, then locked
        trialing, active              → full admin write access, public menu active
    """
    incomplete = "incomplete"   # business created, no subscription started yet
    trialing = "trialing"       # Paddle: in free trial period
    active = "active"           # Paddle: paid + current
    past_due = "past_due"       # Paddle: payment failed, dunning in progress
    paused = "paused"           # Paddle: subscription paused by customer or merchant
    canceled = "canceled"       # Paddle: subscription canceled


class BillingCycle(str, enum.Enum):
    monthly = "monthly"
    annual = "annual"


class Business(Base):
    __tablename__ = "businesses"

    owner_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("owners.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)

    # ─── Subscription ────────────────────────────────────────────────────────
    # Plan is nullable: NULL means no plan selected yet (pre-checkout).
    # Once a Paddle subscription is created, plan + cycle are derived from
    # paddle_price_id via PADDLE_PRICE_MAP in app/core/plans.py.
    subscription_plan: Mapped[SubscriptionPlan | None] = mapped_column(
        SAEnum(SubscriptionPlan, name="subscriptionplan"),
        nullable=True,
    )
    subscription_status: Mapped[SubscriptionStatus] = mapped_column(
        SAEnum(SubscriptionStatus, name="subscriptionstatus"),
        default=SubscriptionStatus.incomplete,
        server_default=SubscriptionStatus.incomplete.value,
        nullable=False,
    )
    billing_cycle: Mapped[BillingCycle | None] = mapped_column(
        SAEnum(BillingCycle, name="billingcycle"),
        nullable=True,
    )

    # ─── Paddle identifiers ──────────────────────────────────────────────────
    # All nullable: populated by webhook handlers when the subscription is created.
    paddle_customer_id: Mapped[str | None] = mapped_column(String, nullable=True, index=True)
    paddle_subscription_id: Mapped[str | None] = mapped_column(String, nullable=True, index=True)
    paddle_price_id: Mapped[str | None] = mapped_column(String, nullable=True)

    # ─── Lifecycle timestamps (timezone-aware UTC) ───────────────────────────
    trial_ends_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    current_period_end: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    cancel_at_period_end: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        server_default="false",
        nullable=False,
    )
    last_payment_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    # ─── Helpers (kept thin; rich feature-flag logic lives in core/plans.py) ─
    @property
    def has_active_subscription(self) -> bool:
        """True if the business is in a state that allows admin writes.

        `past_due` is treated as active for the 7-day grace window — the
        7-day cutoff check happens in `app/core/dependencies.py::get_active_business`,
        which compares `current_period_end` against now.
        """
        return self.subscription_status in {
            SubscriptionStatus.trialing,
            SubscriptionStatus.active,
            SubscriptionStatus.past_due,
        }

    @property
    def branch_limit(self) -> int:
        """Branch limit for the current plan. Returns 0 if no plan selected.

        Thin shortcut over `app.core.plans.features_for(self).branch_limit`.
        Imported lazily to avoid the model ↔ plans circular dependency
        (plans.py imports `SubscriptionPlan` from this module). Most callers
        should prefer `features_for(business)` directly when they need richer
        feature flags than just branch limit.
        """
        from app.core.plans import features_for  # lazy: avoids circular import
        return features_for(self).branch_limit

    # Relationships
    owner: Mapped["Owner"] = relationship(back_populates="businesses")
    branches: Mapped[list["Branch"]] = relationship(
        back_populates="business",
        cascade="all, delete-orphan",
    )
