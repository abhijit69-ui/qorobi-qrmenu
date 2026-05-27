"""
Kitchen Display endpoints.

Auth: custom HS256 JWT issued after PIN verification.
      No Clerk auth — kitchen staff have no accounts.
"""
import uuid
from pydantic import BaseModel, field_validator

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_db, get_current_owner
from app.models.owner import Owner
from app.models.order import OrderStatus
from app.schemas.order import OrderResponse
from app.services.kitchen_service import (
    verify_pin_and_issue_token,
    verify_kitchen_token,
    get_kitchen_orders,
    kitchen_update_status,
    _hash_pin,
)
from app.services.cashier_service import _get_branch_for_owner

router = APIRouter()
_bearer = HTTPBearer()


# ─── Kitchen JWT dependency ───────────────────────────────────────

async def get_kitchen_branch_slug(
    credentials: HTTPAuthorizationCredentials = Depends(_bearer),
) -> str:
    """Dependency: verifies kitchen JWT and returns the branch slug."""
    return verify_kitchen_token(credentials.credentials)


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


class SetKitchenPinRequest(BaseModel):
    pin: str

    @field_validator("pin")
    @classmethod
    def validate_pin(cls, v: str) -> str:
        if not v.isdigit() or len(v) != 4:
            raise ValueError("PIN must be exactly 4 digits")
        return v


# ─── Endpoints ────────────────────────────────────────────────────

@router.post("/kitchen/{slug}/verify-pin", response_model=PinVerifyResponse)
async def kitchen_verify_pin(
    slug: str,
    payload: PinVerifyRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Kitchen staff enters the 4-digit PIN to get a 24h access token.
    No Clerk auth required — this is the kitchen's own auth flow.
    """
    token = await verify_pin_and_issue_token(db, slug, payload.pin)
    return PinVerifyResponse(access_token=token)


@router.get("/kitchen/{slug}/orders", response_model=list[OrderResponse])
async def kitchen_list_orders(
    slug: str,
    branch_slug: str = Depends(get_kitchen_branch_slug),
    db: AsyncSession = Depends(get_db),
):
    """
    Returns all accepted/preparing/ready orders for the kitchen display.
    Requires valid kitchen JWT scoped to this branch.
    """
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
    """
    Kitchen advances an order: accepted→preparing or preparing→ready.
    Requires valid kitchen JWT scoped to this branch.
    """
    if branch_slug != slug:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Token not valid for this branch")
    return await kitchen_update_status(db, slug, order_id, payload.status)


# ─── Owner-only: configure kitchen PIN ───────────────────────────

@router.put("/branches/{branch_id}/kitchen-pin", status_code=204)
async def set_kitchen_pin(
    branch_id: uuid.UUID,
    payload: SetKitchenPinRequest,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """Owner sets or updates the kitchen display PIN for a branch."""
    branch = await _get_branch_for_owner(db, branch_id, current_owner.id)
    branch.kitchen_pin = _hash_pin(payload.pin)
    await db.commit()
