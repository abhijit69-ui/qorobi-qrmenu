from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_current_owner, get_db
from app.models.owner import Owner
from app.schemas.owner import OwnerResponse, OwnerUpdate

router = APIRouter()


@router.get("/me", response_model=OwnerResponse)
async def get_my_profile(
    current_owner: Owner = Depends(get_current_owner),
):
    """Get the current owner's profile."""
    return current_owner


@router.patch("/me", response_model=OwnerResponse)
async def update_my_profile(
    payload: OwnerUpdate,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """Update name or other profile fields."""
    if payload.full_name is not None:
        current_owner.full_name = payload.full_name

    await db.commit()
    await db.refresh(current_owner)
    return current_owner