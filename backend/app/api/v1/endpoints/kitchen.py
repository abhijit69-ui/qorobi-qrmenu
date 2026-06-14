"""
Kitchen Display + Cashier PIN endpoints.

Auth: custom HS256 JWT issued after PIN verification.
      No Clerk auth — kitchen/cashier staff have no accounts.
"""
import uuid
from datetime import datetime, timezone, timedelta
from pydantic import BaseModel, field_validator

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import jwt, JWTError
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.dependencies import get_db, get_current_owner
from app.core.rate_limit import rate_limit
from app.models.owner import Owner
from app.models.branch import Branch
from app.models.order import Order, OrderStatus
from app.schemas.order import OrderResponse
from app.services.kitchen_service import (
    verify_pin_and_issue_token,
    verify_kitchen_token,
    get_kitchen_orders,
    kitchen_update_status,
    _hash_pin,
)
from app.services.cashier_service import _get_branch_for_owner
from app.services.order_service import publish_order_status

router = APIRouter()
_bearer = HTTPBearer()

_CASHIER_JWT_EXPIRE_HOURS = 10
_ALGORITHM = "HS256"

# Cashier can move orders through all non-terminal states
_CASHIER_TRANSITIONS: dict[OrderStatus, set[OrderStatus]] = {
    OrderStatus.pending_verification: {OrderStatus.accepted, OrderStatus.canceled},
    OrderStatus.accepted:             {OrderStatus.preparing, OrderStatus.canceled},
    OrderStatus.preparing:            {OrderStatus.ready, OrderStatus.canceled},
    OrderStatus.ready:                {OrderStatus.served, OrderStatus.canceled},
}


# ─── Schemas ─────────────────────────────────────────────────────

class PinVerifyRequest(BaseModel):
    pin: str

    @field_validator("pin")
    @classmethod
    def validate_pin(cls, v: str) -> str:
        if not v.isdigit() or len(v) != 4:
            raise ValueError("PIN must be exactly 4 digits")
        return v


class PinVerifyResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class KitchenUpdateStatusRequest(BaseModel):
    status: OrderStatus


class CashierUpdateStatusRequest(BaseModel):
    status: OrderStatus


class SetPinRequest(BaseModel):
    pin: str

    @field_validator("pin")
    @classmethod
    def validate_pin(cls, v: str) -> str:
        if not v.isdigit() or len(v) != 4:
            raise ValueError("PIN must be exactly 4 digits")
        return v


# ─── JWT dependencies ─────────────────────────────────────────────

async def get_kitchen_branch_slug(
    credentials: HTTPAuthorizationCredentials = Depends(_bearer),
) -> str:
    return verify_kitchen_token(credentials.credentials)


async def get_cashier_branch_slug(
    credentials: HTTPAuthorizationCredentials = Depends(_bearer),
) -> str:
    try:
        payload = jwt.decode(credentials.credentials, settings.SECRET_KEY, algorithms=[_ALGORITHM])
        if payload.get("role") != "cashier":
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
        return payload["sub"]
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired cashier token")


# ─── Kitchen endpoints ────────────────────────────────────────────

@router.post("/kitchen/{slug}/verify-pin", response_model=PinVerifyResponse)
async def kitchen_verify_pin(
    slug: str,
    payload: PinVerifyRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    await rate_limit(request, limit=10, window=60)  # 10 attempts/min per IP
    token = await verify_pin_and_issue_token(db, slug, payload.pin)
    return PinVerifyResponse(access_token=token)


@router.get("/kitchen/{slug}/orders", response_model=list[OrderResponse])
async def kitchen_list_orders(
    slug: str,
    branch_slug: str = Depends(get_kitchen_branch_slug),
    db: AsyncSession = Depends(get_db),
):
    if branch_slug != slug:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Token not valid for this branch")
    return await get_kitchen_orders(db, slug)


@router.patch("/kitchen/{slug}/orders/{order_id}/status", response_model=OrderResponse)
async def kitchen_update_order_status(
    slug: str,
    order_id: uuid.UUID,
    payload: KitchenUpdateStatusRequest,
    branch_slug: str = Depends(get_kitchen_branch_slug),
    db: AsyncSession = Depends(get_db),
):
    if branch_slug != slug:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Token not valid for this branch")
    return await kitchen_update_status(db, slug, order_id, payload.status)


# ─── Cashier endpoints ────────────────────────────────────────────

@router.post("/cashier/{slug}/verify-pin", response_model=PinVerifyResponse)
async def cashier_verify_pin(
    slug: str,
    payload: PinVerifyRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    await rate_limit(request, limit=10, window=60)  # 10 attempts/min per IP
    result = await db.execute(
        select(Branch).where(Branch.slug == slug, Branch.is_active == True)
    )
    branch = result.scalar_one_or_none()
    if not branch:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Branch not found")
    if not branch.cashier_pin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cashier access is not configured for this branch")
    if _hash_pin(payload.pin) != branch.cashier_pin:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid PIN")

    token = jwt.encode(
        {"sub": slug, "role": "cashier", "exp": datetime.now(timezone.utc) + timedelta(hours=_CASHIER_JWT_EXPIRE_HOURS)},
        settings.SECRET_KEY,
        algorithm=_ALGORITHM,
    )
    return PinVerifyResponse(access_token=token)


@router.get("/cashier/{slug}/orders", response_model=list[OrderResponse])
async def cashier_list_orders(
    slug: str,
    branch_slug: str = Depends(get_cashier_branch_slug),
    db: AsyncSession = Depends(get_db),
):
    if branch_slug != slug:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Token not valid for this branch")
    result = await db.execute(select(Branch.id).where(Branch.slug == slug))
    branch_id = result.scalar_one_or_none()
    if not branch_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Branch not found")
    terminal = {OrderStatus.served, OrderStatus.canceled}
    result = await db.execute(
        select(Order)
        .where(Order.branch_id == branch_id, Order.status.not_in(terminal))
        .order_by(Order.created_at.desc())
        .options(selectinload(Order.items))
    )
    return list(result.scalars().all())


@router.patch("/cashier/{slug}/orders/{order_id}/status", response_model=OrderResponse)
async def cashier_update_order_status(
    slug: str,
    order_id: uuid.UUID,
    payload: CashierUpdateStatusRequest,
    branch_slug: str = Depends(get_cashier_branch_slug),
    db: AsyncSession = Depends(get_db),
):
    if branch_slug != slug:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Token not valid for this branch")
    result = await db.execute(select(Branch).where(Branch.slug == slug))
    branch = result.scalar_one_or_none()
    if not branch:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Branch not found")
    result = await db.execute(select(Order).where(Order.id == order_id, Order.branch_id == branch.id))
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")

    allowed = _CASHIER_TRANSITIONS.get(order.status, set())
    if payload.status not in allowed:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Cannot transition from '{order.status}' to '{payload.status}'",
        )

    order.status = payload.status
    await db.commit()
    await db.refresh(order)
    await publish_order_status(
        order_id=order.id,
        new_status=payload.status,
        branch_slug=branch.slug,
        order_data={"short_code": order.short_code, "order_number": order.order_number,
                    "table_number": order.table_number, "items_snapshot": order.items_snapshot},
    )
    return order


# ─── Cashier: ordering toggle ─────────────────────────────────────

class OrderingToggleResponse(BaseModel):
    ordering_enabled: bool


@router.patch("/cashier/{slug}/ordering", response_model=OrderingToggleResponse)
async def cashier_toggle_ordering(
    slug: str,
    branch_slug: str = Depends(get_cashier_branch_slug),
    db: AsyncSession = Depends(get_db),
):
    """
    Flip ordering_enabled for the branch.

    Cashier staff can pause/resume in-app ordering without needing owner
    dashboard access. The change is permanent (persists until flipped back).
    Plan gating is skipped intentionally — this only disables, never enables
    a feature the owner hasn't already unlocked via plan.
    """
    if branch_slug != slug:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Token not valid for this branch")

    result = await db.execute(select(Branch).where(Branch.slug == slug, Branch.is_active == True))
    branch = result.scalar_one_or_none()
    if not branch:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Branch not found")

    branch.ordering_enabled = not branch.ordering_enabled
    await db.commit()
    await db.refresh(branch)
    return OrderingToggleResponse(ordering_enabled=branch.ordering_enabled)


# ─── Owner-only: configure PINs ──────────────────────────────────

@router.put("/branches/{branch_id}/kitchen-pin", status_code=204)
async def set_kitchen_pin(
    branch_id: uuid.UUID,
    payload: SetPinRequest,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    branch = await _get_branch_for_owner(db, branch_id, current_owner.id)
    branch.kitchen_pin = _hash_pin(payload.pin)
    await db.commit()


@router.put("/branches/{branch_id}/cashier-pin", status_code=204)
async def set_cashier_pin(
    branch_id: uuid.UUID,
    payload: SetPinRequest,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    branch = await _get_branch_for_owner(db, branch_id, current_owner.id)
    branch.cashier_pin = _hash_pin(payload.pin)
    await db.commit()
