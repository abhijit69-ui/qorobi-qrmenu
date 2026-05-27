"""
Kitchen Display service.

Auth flow:
  1. Kitchen staff hits POST /kitchen/{slug}/verify-pin with the 4-digit PIN
  2. Server verifies PIN against branch.kitchen_pin (hashed)
  3. Returns a short-lived HS256 JWT scoped to that branch slug
  4. Kitchen Display uses that JWT as Bearer token for subsequent requests

Kitchen can only transition: accepted → preparing → ready
"""
import uuid
from datetime import datetime, timezone, timedelta

from jose import jwt, JWTError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from fastapi import HTTPException, status
import hashlib

from app.models.order import Order, OrderStatus
from app.models.branch import Branch
from app.core.config import settings
from app.services.order_service import publish_order_status

_KITCHEN_JWT_EXPIRE_HOURS = 24
_ALGORITHM = "HS256"

# Kitchen can only move orders forward through kitchen statuses
_KITCHEN_TRANSITIONS: dict[OrderStatus, set[OrderStatus]] = {
    OrderStatus.accepted:  {OrderStatus.preparing},
    OrderStatus.preparing: {OrderStatus.ready},
}

# Statuses visible on the kitchen display
_KITCHEN_VISIBLE = {OrderStatus.accepted, OrderStatus.preparing, OrderStatus.ready}


# ─── PIN helpers ─────────────────────────────────────────────────

def _hash_pin(pin: str) -> str:
    return hashlib.sha256(pin.encode()).hexdigest()


# ─── JWT helpers ─────────────────────────────────────────────────

def _issue_kitchen_token(branch_slug: str) -> str:
    payload = {
        "sub": branch_slug,
        "role": "kitchen",
        "exp": datetime.now(timezone.utc) + timedelta(hours=_KITCHEN_JWT_EXPIRE_HOURS),
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=_ALGORITHM)


def verify_kitchen_token(token: str) -> str:
    """Verify kitchen JWT and return branch_slug. Raises 401 if invalid."""
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[_ALGORITHM])
        if payload.get("role") != "kitchen":
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
        return payload["sub"]  # branch_slug
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired kitchen token")


# ─── Service functions ────────────────────────────────────────────

async def verify_pin_and_issue_token(
    db: AsyncSession,
    slug: str,
    pin: str,
) -> str:
    """Verify the 4-digit PIN for a branch and return a kitchen JWT."""
    result = await db.execute(
        select(Branch).where(Branch.slug == slug, Branch.is_active == True)
    )
    branch = result.scalar_one_or_none()
    if not branch:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Branch not found")

    if not branch.kitchen_pin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Kitchen display is not configured for this branch",
        )

    if _hash_pin(pin) != branch.kitchen_pin:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid PIN")

    return _issue_kitchen_token(slug)


async def get_kitchen_orders(
    db: AsyncSession,
    slug: str,
) -> list[Order]:
    """Return all active kitchen-visible orders for a branch, oldest first."""
    result = await db.execute(
        select(Branch.id).where(Branch.slug == slug)
    )
    branch_id = result.scalar_one_or_none()
    if not branch_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Branch not found")

    result = await db.execute(
        select(Order)
        .where(
            Order.branch_id == branch_id,
            Order.status.in_(_KITCHEN_VISIBLE),
        )
        .order_by(Order.created_at.asc())  # oldest first — most urgent at top
        .options(selectinload(Order.items))
    )
    return list(result.scalars().all())


async def kitchen_update_status(
    db: AsyncSession,
    slug: str,
    order_id: uuid.UUID,
    new_status: OrderStatus,
) -> Order:
    """Kitchen staff advances an order: accepted→preparing or preparing→ready."""
    result = await db.execute(
        select(Branch).where(Branch.slug == slug)
    )
    branch = result.scalar_one_or_none()
    if not branch:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Branch not found")

    result = await db.execute(
        select(Order).where(Order.id == order_id, Order.branch_id == branch.id)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")

    allowed = _KITCHEN_TRANSITIONS.get(order.status, set())
    if new_status not in allowed:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Kitchen cannot transition from '{order.status}' to '{new_status}'",
        )

    order.status = new_status
    await db.commit()
    await db.refresh(order)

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
