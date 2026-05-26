import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from fastapi import HTTPException, status
from app.models.business import Business, SubscriptionStatus
from app.models.branch import Branch


async def get_businesses_by_owner(
    db: AsyncSession,
    owner_id: uuid.UUID,
) -> list[Business]:
    result = await db.execute(
        select(Business).where(Business.owner_id == owner_id)
    )
    return list(result.scalars().all())


async def get_business_by_id(
    db: AsyncSession,
    business_id: uuid.UUID,
    owner_id: uuid.UUID,
) -> Business:
    result = await db.execute(
        select(Business).where(
            Business.id == business_id,
            Business.owner_id == owner_id,
        )
    )
    business = result.scalar_one_or_none()
    if not business:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Business not found",
        )
    return business


async def create_business(
    db: AsyncSession,
    owner_id: uuid.UUID,
    name: str,
) -> Business:
    business = Business(owner_id=owner_id, name=name)
    db.add(business)
    await db.commit()
    await db.refresh(business)
    return business


async def check_branch_limit(
    db: AsyncSession,
    business: Business,
) -> None:
    """
    Raises 403 if the business has hit its plan's branch limit, or if the
    subscription is not in a state that allows new resource creation.

    Past-due / paused / canceled / incomplete businesses cannot create new
    branches even within their plan limit — they must recover their subscription
    first. Existing branches keep working (read-only access is gated separately).
    """
    if business.subscription_status not in (
        SubscriptionStatus.active,
        SubscriptionStatus.trialing,
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Subscription is not active",
        )

    result = await db.execute(
        select(func.count()).where(Branch.business_id == business.id)
    )
    current_count = result.scalar_one()

    if current_count >= business.branch_limit:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Branch limit reached for your plan ({business.branch_limit}). Please upgrade.",
        )