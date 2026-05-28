"""
Cashier / owner order management endpoints.

All routes require Clerk auth (owner = cashier, Option A).
Ownership is verified per-request: owner → business → branch → order.
"""
import uuid
from pydantic import BaseModel

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_current_owner, get_db
from app.models.owner import Owner
from app.models.order import OrderStatus
from app.schemas.order import OrderResponse
from app.services.cashier_service import (
    list_orders,
    get_order_by_short_code,
    update_order_status,
)

router = APIRouter()


class UpdateOrderStatusRequest(BaseModel):
    status: OrderStatus


@router.get("/branches/{branch_id}/orders", response_model=list[OrderResponse])
async def cashier_list_orders(
    branch_id: uuid.UUID,
    active_only: bool = Query(default=True, description="If true, excludes served/canceled orders"),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """List orders for the cashier dashboard. Applies lazy expiry on read."""
    return await list_orders(db, branch_id, current_owner.id, active_only, limit=limit, offset=offset)


@router.get("/branches/{branch_id}/orders/code/{short_code}", response_model=OrderResponse)
async def cashier_get_order_by_code(
    branch_id: uuid.UUID,
    short_code: str,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """Look up an order by the short code the customer shows at the counter."""
    return await get_order_by_short_code(db, branch_id, short_code, current_owner.id)


@router.patch("/branches/{branch_id}/orders/{order_id}/status", response_model=OrderResponse)
async def cashier_update_order_status(
    branch_id: uuid.UUID,
    order_id: uuid.UUID,
    payload: UpdateOrderStatusRequest,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """
    Transition an order status. Validates allowed cashier transitions:
      pending_verification → accepted | canceled
      accepted             → preparing | canceled
      preparing            → ready | canceled
      ready                → served | canceled
    """
    return await update_order_status(
        db, branch_id, order_id, payload.status, current_owner.id
    )
