import uuid
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_current_owner, get_db
from app.models.owner import Owner
from app.schemas.business import BusinessCreate, BusinessUpdate, BusinessResponse
from app.services import business_service

router = APIRouter()


@router.get("", response_model=list[BusinessResponse])
async def list_businesses(
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """List all businesses belonging to the current owner."""
    return await business_service.get_businesses_by_owner(db, current_owner.id)


@router.post("", response_model=BusinessResponse, status_code=201)
async def create_business(
    payload: BusinessCreate,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """Create a new business under the current owner."""
    return await business_service.create_business(db, current_owner.id, payload.name)


@router.get("/{business_id}", response_model=BusinessResponse)
async def get_business(
    business_id: uuid.UUID,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    return await business_service.get_business_by_id(db, business_id, current_owner.id)


@router.patch("/{business_id}", response_model=BusinessResponse)
async def update_business(
    business_id: uuid.UUID,
    payload: BusinessUpdate,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    business = await business_service.get_business_by_id(db, business_id, current_owner.id)
    if payload.name:
        business.name = payload.name
    await db.commit()
    await db.refresh(business)
    return business