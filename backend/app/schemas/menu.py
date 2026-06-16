import uuid
from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, field_validator
from app.core.sanitize import sanitize_dict, sanitize_str


# ─── Category Schemas ─────────────────────────────────────────────

class CategoryCreate(BaseModel):
    branch_id: uuid.UUID
    name: dict                    # {"en": "Starters", "th": "..."}

    @field_validator("name")
    @classmethod
    def must_have_english(cls, v: dict) -> dict:
        v = sanitize_dict(v)
        if "en" not in v or not str(v["en"]).strip():
            raise ValueError("English name ('en') is required")
        return v


class CategoryUpdate(BaseModel):
    name: dict | None = None
    is_active: bool | None = None

    @field_validator("name")
    @classmethod
    def must_have_english(cls, v: dict | None) -> dict | None:
        if v is not None:
            v = sanitize_dict(v)
            if "en" not in v or not str(v["en"]).strip():
                raise ValueError("English name ('en') is required")
        return v


class CategoryReorder(BaseModel):
    ordered_ids: list[uuid.UUID]


class CategoryResponse(BaseModel):
    id: uuid.UUID
    branch_id: uuid.UUID
    name: dict
    display_order: int
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


# ─── Menu Item Schemas ────────────────────────────────────────────

class MenuItemCreate(BaseModel):
    category_id: uuid.UUID
    name: dict                    # {"en": "Grilled Salmon", "th": "..."}
    description: dict | None = None
    price: Decimal
    image_url: str | None = None
    is_available: bool = True
    prep_time_min: int | None = None
    tags: list[str] | None = None
    tax_percent: Decimal = Decimal("0.00")
    deal_price: Decimal | None = None
    deal_label: str | None = None
    deal_active: bool = False

    @field_validator("name")
    @classmethod
    def must_have_english(cls, v: dict) -> dict:
        v = sanitize_dict(v)
        if "en" not in v or not str(v["en"]).strip():
            raise ValueError("English name ('en') is required")
        return v

    @field_validator("description")
    @classmethod
    def sanitize_description(cls, v: dict | None) -> dict | None:
        return sanitize_dict(v) if v is not None else v

    @field_validator("price")
    @classmethod
    def price_must_be_positive(cls, v: Decimal) -> Decimal:
        if v < 0:
            raise ValueError("Price cannot be negative")
        return round(v, 2)

    @field_validator("tax_percent")
    @classmethod
    def tax_must_be_valid(cls, v: Decimal) -> Decimal:
        if not (0 <= v <= 100):
            raise ValueError("tax_percent must be between 0 and 100")
        return v

    @field_validator("deal_price")
    @classmethod
    def deal_price_must_be_positive(cls, v: Decimal | None) -> Decimal | None:
        if v is not None and v <= 0:
            raise ValueError("Deal price must be greater than 0")
        return v


class MenuItemUpdate(BaseModel):
    name: dict | None = None
    description: dict | None = None
    price: Decimal | None = None
    image_url: str | None = None
    is_available: bool | None = None
    prep_time_min: int | None = None
    tags: list[str] | None = None
    tax_percent: Decimal | None = None
    deal_price: Decimal | None = None
    deal_label: str | None = None
    deal_active: bool | None = None

    @field_validator("name")
    @classmethod
    def sanitize_name(cls, v: dict | None) -> dict | None:
        return sanitize_dict(v) if v is not None else v

    @field_validator("description")
    @classmethod
    def sanitize_description(cls, v: dict | None) -> dict | None:
        return sanitize_dict(v) if v is not None else v

    @field_validator("deal_price")
    @classmethod
    def deal_price_must_be_positive(cls, v: Decimal | None) -> Decimal | None:
        if v is not None and v <= 0:
            raise ValueError("Deal price must be greater than 0")
        return v


class MenuItemReorder(BaseModel):
    ordered_ids: list[uuid.UUID]


class MenuItemResponse(BaseModel):
    id: uuid.UUID
    category_id: uuid.UUID
    name: dict
    description: dict | None
    price: Decimal
    image_url: str | None
    is_available: bool
    display_order: int
    prep_time_min: int | None
    tags: list[str] | None
    tax_percent: Decimal
    deal_price: Decimal | None
    deal_label: str | None
    deal_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


# ─── Full Menu Response ───────────────────────────────────────────

class CategoryWithItemsResponse(CategoryResponse):
    items: list[MenuItemResponse] = []


# ─── Public Menu Response (resolved strings, not dicts) ──────────

class PublicMenuItemResponse(BaseModel):
    id: uuid.UUID
    category_id: uuid.UUID
    name: str                  # resolved string, not dict
    description: str | None
    price: Decimal
    image_url: str | None
    is_available: bool
    display_order: int
    prep_time_min: int | None
    tags: list[str] | None
    tax_percent: Decimal
    deal_price: Decimal | None
    deal_label: str | None
    deal_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class PublicCategoryResponse(BaseModel):
    id: uuid.UUID
    branch_id: uuid.UUID
    name: str                  # resolved string, not dict
    display_order: int
    is_active: bool
    created_at: datetime
    items: list[PublicMenuItemResponse] = []

    model_config = {"from_attributes": True}