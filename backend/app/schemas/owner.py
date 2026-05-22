import uuid
from datetime import datetime
from pydantic import BaseModel, EmailStr


class OwnerBase(BaseModel):
    email: EmailStr
    full_name: str | None = None


class OwnerCreate(OwnerBase):
    clerk_user_id: str


class OwnerUpdate(BaseModel):
    full_name: str | None = None


class OwnerResponse(OwnerBase):
    id: uuid.UUID
    clerk_user_id: str
    created_at: datetime

    model_config = {"from_attributes": True}