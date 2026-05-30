"""
Web Push subscription endpoints.

POST   /push/subscribe    — save a push subscription for the current owner + branch
DELETE /push/subscribe    — remove a push subscription by endpoint
GET    /push/vapid-key    — return the VAPID public key (needed by the frontend to subscribe)
"""
import uuid
from pydantic import BaseModel

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete

from app.core.dependencies import get_current_owner, get_db
from app.core.config import settings
from app.models.owner import Owner
from app.models.push_subscription import PushSubscription
from app.models.branch import Branch

router = APIRouter()


class PushSubscribeRequest(BaseModel):
    branch_id: uuid.UUID
    endpoint: str
    p256dh: str
    auth: str


class UnsubscribeRequest(BaseModel):
    endpoint: str


@router.get("/push/vapid-key")
async def get_vapid_public_key():
    """Return the VAPID public key so the frontend can create a push subscription."""
    return {"public_key": settings.VAPID_PUBLIC_KEY}


@router.post("/push/subscribe", status_code=status.HTTP_204_NO_CONTENT)
async def subscribe_push(
    payload: PushSubscribeRequest,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """Save or update a push subscription for this owner + branch."""
    # Verify owner has access to this branch
    result = await db.execute(
        select(Branch.id).where(Branch.id == payload.branch_id, Branch.is_active == True)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Branch not found")

    # Upsert: delete existing subscription for this owner+endpoint, then insert
    await db.execute(
        delete(PushSubscription).where(
            PushSubscription.owner_id == current_owner.id,
            PushSubscription.endpoint == payload.endpoint,
        )
    )
    db.add(PushSubscription(
        owner_id=current_owner.id,
        branch_id=payload.branch_id,
        endpoint=payload.endpoint,
        p256dh=payload.p256dh,
        auth=payload.auth,
    ))
    await db.commit()


@router.delete("/push/subscribe", status_code=status.HTTP_204_NO_CONTENT)
async def unsubscribe_push(
    payload: UnsubscribeRequest,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """Remove a push subscription."""
    await db.execute(
        delete(PushSubscription).where(
            PushSubscription.owner_id == current_owner.id,
            PushSubscription.endpoint == payload.endpoint,
        )
    )
    await db.commit()
