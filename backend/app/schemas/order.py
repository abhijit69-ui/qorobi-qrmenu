import uuid
from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, field_validator

from app.models.order import OrderStatus


# ─── Request ──────────────────────────────────────────────────────

class OrderItemRequest(BaseModel):
    menu_item_id: uuid.UUID
    quantity: int
    special_instructions: str | None = None

    @field_validator("quantity")
    @classmethod
    def positive_quantity(cls, v: int) -> int:
        if v < 1:
            raise ValueError("quantity must be at least 1")
        return v


class PlaceOrderRequest(BaseModel):
    branch_id: uuid.UUID
    table_number: str | None = None
    items: list[OrderItemRequest]
    special_instructions: str | None = None
    idempotency_key: str | None = None

    @field_validator("items")
    @classmethod
    def non_empty_items(cls, v: list) -> list:
        if not v:
            raise ValueError("order must contain at least one item")
        return v


# ─── Response ─────────────────────────────────────────────────────

class OrderItemSnapshot(BaseModel):
    menu_item_id: uuid.UUID | None
    name: str
    price: Decimal
    quantity: int
    special_instructions: str | None

    model_config = {"from_attributes": True}


class OrderResponse(BaseModel):
    id: uuid.UUID
    branch_id: uuid.UUID
    short_code: str
    order_number: str
    table_number: str | None
    status: OrderStatus
    special_instructions: str | None
    total_amount: Decimal
    items_snapshot: dict
    expires_at: datetime | None
    created_at: datetime

    model_config = {"from_attributes": True}


class OrderStatusResponse(BaseModel):
    """Lightweight response for customer tracking page."""
    id: uuid.UUID
    short_code: str
    status: OrderStatus
    table_number: str | None
    total_amount: Decimal
    items_snapshot: dict
    expires_at: datetime | None
    created_at: datetime

    model_config = {"from_attributes": True}
