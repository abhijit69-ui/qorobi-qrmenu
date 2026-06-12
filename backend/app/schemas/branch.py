import re
import uuid
from datetime import datetime
from pydantic import BaseModel, field_validator, model_validator
from typing import Any
from app.core.sanitize import sanitize_str


class WhatsAppConfig(BaseModel):
    """Full config written by the owner — stored in branches.whatsapp_config."""
    enabled: bool = False
    phone_number: str = ""
    greeting: str = ""
    order_types: list[str] = ["dine_in", "takeaway", "delivery"]
    business_hours_enabled: bool = False
    business_hours: dict = {}

    @field_validator("phone_number")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        if v and not re.match(r"^\d{7,15}$", v):
            raise ValueError("phone_number must be 7–15 digits with no spaces or symbols")
        return v

    @field_validator("order_types")
    @classmethod
    def validate_order_types(cls, v: list[str]) -> list[str]:
        allowed = {"dine_in", "takeaway", "delivery"}
        if not v:
            raise ValueError("order_types must contain at least one value")
        invalid = [t for t in v if t not in allowed]
        if invalid:
            raise ValueError(f"Invalid order types: {invalid}. Allowed: dine_in, takeaway, delivery")
        return v


class WhatsAppConfigPublic(BaseModel):
    """Subset of WhatsAppConfig returned in BranchResponse when enabled=True.
    phone_number is included — it is needed client-side to build the wa.me URL.
    """
    enabled: bool
    phone_number: str
    greeting: str
    order_types: list[str]
    business_hours_enabled: bool
    business_hours: dict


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
    whatsapp_config: WhatsAppConfig | None = None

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
    # Included only when enabled=True; None when disabled or not configured
    whatsapp_config: WhatsAppConfigPublic | None = None
    created_at: datetime

    model_config = {"from_attributes": True}

    @model_validator(mode="before")
    @classmethod
    def compute_derived_fields(cls, data: Any) -> Any:
        # ORM object path — read attributes, return a plain dict for Pydantic
        if hasattr(data, "__dict__"):
            d = {k: v for k, v in data.__dict__.items() if not k.startswith("_")}
            d.setdefault("kitchen_pin_set", data.kitchen_pin is not None)
            d.setdefault("cashier_pin_set", data.cashier_pin is not None)
            # Only expose whatsapp_config when enabled=True
            raw = d.get("whatsapp_config")
            if isinstance(raw, dict) and raw.get("enabled"):
                d["whatsapp_config"] = WhatsAppConfigPublic(**raw)
            else:
                d["whatsapp_config"] = None
            return d
        return data
