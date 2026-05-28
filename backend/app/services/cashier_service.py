"""
Cashier order service — order management for the owner/cashier dashboard.

Ownership chain: Owner → Business → Branch → Order
All mutations publish to Redis for real-time SSE delivery.
"""
import uuid
from datetime import datetime, timezone

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from fastapi import HTTPException, status

from app.models.order import Order, OrderStatus
from app.models.branch import Branch
from app.models.business import Business
from app.services.order_service import publish_order_status


# ─── Valid cashier transitions ────────────────────────────────────
# Maps current status → set of statuses the cashier can transition to
_CASHIER_TRANSITIONS: dict[OrderStatus, set[OrderStatus]] = {
    OrderStatus.pending_verification: {OrderStatus.accepted, OrderStatus.canceled},
    OrderStatus.accepted:             {OrderStatus.preparing, OrderStatus.canceled},
    OrderStatus.preparing:            {OrderStatus.ready, OrderStatus.canceled},
    OrderStatus.ready:                {OrderStatus.served, OrderStatus.canceled},
}


# ─── Ownership helpers ────────────────────────────────────────────

async def _get_branch_for_owner(
    db: AsyncSession,
    branch_id: uuid.UUID,
    owner_id: uuid.UUID,
) -> Branch:
    """Verify the branch belongs to this owner. Returns branch or raises 404."""
    result = await db.execute(
        select(Branch)
        .join(Business, Branch.business_id == Business.id)
        .where(Branch.id == branch_id, Business.owner_id == owner_id)
    )
    branch = result.scalar_one_or_none()
    if not branch:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Branch not found")
    return branch


async def _get_order_for_branch(
    db: AsyncSession,
    order_id: uuid.UUID,
    branch_id: uuid.UUID,
) -> Order:
    result = await db.execute(
        select(Order).where(Order.id == order_id, Order.branch_id == branch_id)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    return order


def _auto_expire(order: Order) -> bool:
    """
    Lazy expiry: if a pending_verification order is past its expires_at,
    mark it canceled in-place. Returns True if expired.
    """
    if (
        order.status == OrderStatus.pending_verification
        and order.expires_at
        and datetime.now(timezone.utc) > order.expires_at
    ):
        order.status = OrderStatus.canceled
        return True
    return False


# ─── Read operations ──────────────────────────────────────────────

async def list_orders(
    db: AsyncSession,
    branch_id: uuid.UUID,
    owner_id: uuid.UUID,
    active_only: bool = True,
    limit: int = 50,
    offset: int = 0,
) -> list[Order]:
    """
    List orders for a branch. Applies lazy expiry to pending_verification orders.
    active_only=True returns only non-terminal orders (default for cashier dashboard).
    """
    branch = await _get_branch_for_owner(db, branch_id, owner_id)

    query = (
        select(Order)
        .where(Order.branch_id == branch.id)
        .order_by(Order.created_at.desc())
        .options(selectinload(Order.items))
    )
    if active_only:
        terminal = {OrderStatus.served, OrderStatus.canceled}
        query = query.where(Order.status.not_in(terminal))

    query = query.limit(limit).offset(offset)
    result = await db.execute(query)
    orders = list(result.scalars().all())

    # Apply lazy expiry — commit any that changed
    expired_any = False
    for order in orders:
        if _auto_expire(order):
            expired_any = True
    if expired_any:
        await db.commit()

    return orders


async def get_order_by_short_code(
    db: AsyncSession,
    branch_id: uuid.UUID,
    short_code: str,
    owner_id: uuid.UUID,
) -> Order:
    """Cashier looks up an order by the short code the customer shows them."""
    branch = await _get_branch_for_owner(db, branch_id, owner_id)

    result = await db.execute(
        select(Order)
        .where(Order.branch_id == branch.id, Order.short_code == short_code.upper())
        .options(selectinload(Order.items))
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")

    if _auto_expire(order):
        await db.commit()

    return order


# ─── Write operations ─────────────────────────────────────────────

async def update_order_status(
    db: AsyncSession,
    branch_id: uuid.UUID,
    order_id: uuid.UUID,
    new_status: OrderStatus,
    owner_id: uuid.UUID,
) -> Order:
    """
    Transition an order to a new status. Validates the transition is allowed
    for the cashier role, then publishes to Redis.
    """
    branch = await _get_branch_for_owner(db, branch_id, owner_id)
    order = await _get_order_for_branch(db, order_id, branch.id)

    # Apply lazy expiry first
    if _auto_expire(order):
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Order has expired and was automatically canceled",
        )

    allowed = _CASHIER_TRANSITIONS.get(order.status, set())
    if new_status not in allowed:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Cannot transition from '{order.status}' to '{new_status}' as cashier",
        )

    order.status = new_status
    await db.commit()
    await db.refresh(order)

    # Publish to all relevant SSE channels
    await publish_order_status(
        order_id=order.id,
        new_status=new_status,
        branch_slug=branch.slug,
        order_data={
            "short_code": order.short_code,
            "order_number": order.order_number,
            "table_number": order.table_number,
            "items_snapshot": order.items_snapshot,
        },
    )

    return order
