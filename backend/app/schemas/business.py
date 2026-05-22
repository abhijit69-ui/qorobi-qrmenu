import uuid
from datetime import datetime
from pydantic import BaseModel
from app.models.business import SubscriptionPlan, SubscriptionStatus


class BusinessCreate(BaseModel):
    name: str


class BusinessUpdate(BaseModel):
    name: str | None = None


class BusinessResponse(BaseModel):
    id: uuid.UUID
    owner_id: uuid.UUID
    name: str
    subscription_plan: SubscriptionPlan
    subscription_status: SubscriptionStatus
    branch_limit: int
    created_at: datetime

    model_config = {"from_attributes": True}