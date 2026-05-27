from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.owner import Owner
from app.schemas.owner import OwnerCreate


async def get_owner_by_clerk_id(
    db: AsyncSession,
    clerk_user_id: str
) -> Owner | None:
    result = await db.execute(
        select(Owner).where(Owner.clerk_user_id == clerk_user_id)
    )
    return result.scalar_one_or_none()


async def get_or_create_owner(
    db: AsyncSession,
    clerk_user_id: str,
    email: str,
    full_name: str | None = None,
) -> tuple[Owner, bool]:
    owner = await get_owner_by_clerk_id(db, clerk_user_id)
    if owner:
        return owner, False

    # Fallback: same email, different clerk_user_id (re-registered account)
    result = await db.execute(select(Owner).where(Owner.email == email))
    owner = result.scalar_one_or_none()
    if owner:
        owner.clerk_user_id = clerk_user_id
        if full_name:
            owner.full_name = full_name
        await db.commit()
        await db.refresh(owner)
        return owner, False

    owner = Owner(clerk_user_id=clerk_user_id, email=email, full_name=full_name)
    db.add(owner)
    await db.commit()
    await db.refresh(owner)
    return owner, True