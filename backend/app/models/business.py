import uuid
from sqlalchemy import String, ForeignKey, Integer, Enum as SAEnum
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base_class import Base
import enum


class SubscriptionPlan(str, enum.Enum):
    starter = "starter"       # 1 branch  — $9/mo
    growth = "growth"         # 3 branches — $19/mo
    pro = "pro"               # 10 branches — $39/mo
    business = "business"     # unlimited  — $79/mo


class SubscriptionStatus(str, enum.Enum):
    trial = "trial"
    active = "active"
    canceled = "canceled"
    past_due = "past_due"


PLAN_BRANCH_LIMITS = {
    SubscriptionPlan.starter: 1,
    SubscriptionPlan.growth: 3,
    SubscriptionPlan.pro: 10,
    SubscriptionPlan.business: 999,
}


class Business(Base):
    __tablename__ = "businesses"

    owner_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("owners.id", ondelete="CASCADE"), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)

    # Subscription
    subscription_plan: Mapped[SubscriptionPlan] = mapped_column(SAEnum(SubscriptionPlan), default=SubscriptionPlan.starter, nullable=False)
    subscription_status: Mapped[SubscriptionStatus] = mapped_column(SAEnum(SubscriptionStatus), default=SubscriptionStatus.trial, nullable=False)
    stripe_customer_id: Mapped[str | None] = mapped_column(String, nullable=True)
    stripe_subscription_id: Mapped[str | None] = mapped_column(String, nullable=True)

    @property
    def branch_limit(self) -> int:
        return PLAN_BRANCH_LIMITS[self.subscription_plan]

    # Relationships
    owner: Mapped["Owner"] = relationship(back_populates="businesses")
    branches: Mapped[list["Branch"]] = relationship(back_populates="business", cascade="all, delete-orphan")