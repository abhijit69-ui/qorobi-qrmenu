import uuid
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr


class OwnerBase(BaseModel):
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None


class OwnerCreate(OwnerBase):
    clerk_user_id: str


class OwnerUpdate(BaseModel):
    full_name: Optional[str] = None


class OwnerResponse(OwnerBase):
    id: uuid.UUID
    clerk_user_id: str
    created_at: datetime

    model_config = {"from_attributes": True}