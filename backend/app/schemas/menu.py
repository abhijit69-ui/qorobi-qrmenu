import uuid
from datetime import datetime
from pydantic import BaseModel, field_validator


# ─── Category Schemas ────────────────────────────────────────────

class CategoryCreate(BaseModel):
    branch_id: uuid.UUID
    name: str


class CategoryUpdate(BaseModel):
    name: str | None = None
    is_active: bool | None = None


class CategoryReorder(BaseModel):
    """List of category IDs in the new desired order."""
    ordered_ids: list[uuid.UUID]


class CategoryResponse(BaseModel):
    id: uuid.UUID
    branch_id: uuid.UUID
    name: str
    display_order: int
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


# ─── Menu Item Schemas ────────────────────────────────────────────

class MenuItemCreate(BaseModel):
    category_id: uuid.UUID
    name: str
    description: str | None = None
    price: float
    image_url: str | None = None
    is_available: bool = True
    prep_time_min: int | None = None
    tags: list[str] | None = None
    tax_percent: float = 0.0

    @field_validator("price")
    @classmethod
    def price_must_be_positive(cls, v: float) -> float:
        if v < 0:
            raise ValueError("Price cannot be negative")
        return round(v, 2)

    @field_validator("tax_percent")
    @classmethod
    def tax_must_be_valid(cls, v: float) -> float:
        if not (0 <= v <= 100):
            raise ValueError("tax_percent must be between 0 and 100")
        return v


class MenuItemUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    price: float | None = None
    image_url: str | None = None
    is_available: bool | None = None
    prep_time_min: int | None = None
    tags: list[str] | None = None
    tax_percent: float | None = None


class MenuItemReorder(BaseModel):
    """List of item IDs in the new desired order."""
    ordered_ids: list[uuid.UUID]


class MenuItemResponse(BaseModel):
    id: uuid.UUID
    category_id: uuid.UUID
    name: str
    description: str | None
    price: float
    image_url: str | None
    is_available: bool
    display_order: int
    prep_time_min: int | None
    tags: list[str] | None
    tax_percent: float
    created_at: datetime

    model_config = {"from_attributes": True}


# ─── Full Menu Response (used by public endpoint) ─────────────────

class CategoryWithItemsResponse(CategoryResponse):
    """Category with its items nested inside — used for public menu."""
    items: list[MenuItemResponse] = []