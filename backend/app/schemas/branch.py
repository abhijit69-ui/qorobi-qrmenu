import uuid
from datetime import datetime
from pydantic import BaseModel, field_validator, model_validator
from typing import Any
from app.core.sanitize import sanitize_str


class BranchCreate(BaseModel):
    name: str
    business_id: uuid.UUID
    theme_color: str = "#000000"
    address: str | None = None
    phone: str | None = None
    email: str | None = None
    website: str | None = None
    currency: str = "USD"
    timezone: str = "Asia/Singapore"

    @field_validator("name", "address", "phone", "email", "website", mode="before")
    @classmethod
    def sanitize_text(cls, v: str | None) -> str | None:
        return sanitize_str(v) if isinstance(v, str) else v

    @field_validator("theme_color")
    @classmethod
    def validate_hex_color(cls, v: str) -> str:
        if not v.startswith("#") or len(v) != 7:
            raise ValueError("theme_color must be a valid hex color e.g. #FF5733")
        return v

    @field_validator("currency")
    @classmethod
    def validate_currency(cls, v: str) -> str:
        if len(v) != 3:
            raise ValueError("currency must be a 3-letter ISO code e.g. USD")
        return v.upper()


class BranchUpdate(BaseModel):
    name: str | None = None
    theme_color: str | None = None
    address: str | None = None
    phone: str | None = None
    email: str | None = None
    website: str | None = None
    currency: str | None = None
    timezone: str | None = None
    logo_url: str | None = None
    is_active: bool | None = None
    ordering_enabled: bool | None = None

    @field_validator("name", "address", "phone", "email", "website", mode="before")
    @classmethod
    def sanitize_text(cls, v: str | None) -> str | None:
        return sanitize_str(v) if isinstance(v, str) else v


class BranchResponse(BaseModel):
    id: uuid.UUID
    business_id: uuid.UUID
    name: str
    slug: str
    slug_locked: bool
    logo_url: str | None
    theme_color: str
    address: str | None
    phone: str | None
    email: str | None
    website: str | None
    currency: str
    timezone: str
    is_active: bool
    ordering_enabled: bool
    white_label: bool = False
    kitchen_pin_set: bool = False
    cashier_pin_set: bool = False
    created_at: datetime

    model_config = {"from_attributes": True}

    @model_validator(mode="before")
    @classmethod
    def compute_pin_set_fields(cls, data: Any) -> Any:
        # ORM object path — read attributes, return a plain dict for Pydantic
        if hasattr(data, "__dict__"):
            d = {k: v for k, v in data.__dict__.items() if not k.startswith("_")}
            d.setdefault("kitchen_pin_set", data.kitchen_pin is not None)
            d.setdefault("cashier_pin_set", data.cashier_pin is not None)
            return d
        return data
