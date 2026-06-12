import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException, status
from app.models.branch import Branch
from app.schemas.branch import BranchCreate, BranchUpdate
from app.utils.slug import generate_slug


async def get_branches_by_business(
    db: AsyncSession,
    business_id: uuid.UUID,
) -> list[Branch]:
    result = await db.execute(
        select(Branch).where(Branch.business_id == business_id)
    )
    return list(result.scalars().all())


async def get_branch_by_id(
    db: AsyncSession,
    branch_id: uuid.UUID,
    business_id: uuid.UUID,
) -> Branch:
    result = await db.execute(
        select(Branch).where(
            Branch.id == branch_id,
            Branch.business_id == business_id,
        )
    )
    branch = result.scalar_one_or_none()
    if not branch:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Branch not found",
        )
    return branch


async def get_branch_by_slug(
    db: AsyncSession,
    slug: str,
) -> Branch | None:
    result = await db.execute(
        select(Branch).where(Branch.slug == slug)
    )
    return result.scalar_one_or_none()


async def create_branch(
    db: AsyncSession,
    payload: BranchCreate,
) -> Branch:
    # Auto-generate slug from business name + branch name
    base_slug = generate_slug(payload.name)
    slug = await _ensure_unique_slug(db, base_slug)

    branch = Branch(
        business_id=payload.business_id,
        name=payload.name,
        slug=slug,
        theme_color=payload.theme_color,
        address=payload.address,
        currency=payload.currency,
        timezone=payload.timezone,
    )
    db.add(branch)
    await db.commit()
    await db.refresh(branch)
    return branch


async def update_branch(
    db: AsyncSession,
    branch: Branch,
    payload: BranchUpdate,
) -> Branch:
    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(branch, field, value)
    await db.commit()
    await db.refresh(branch)
    return branch


async def set_whatsapp_config(
    db: AsyncSession,
    branch: Branch,
    config: dict | None,
) -> Branch:
    """Replace the branch's whatsapp_config. Pass None to clear."""
    branch.whatsapp_config = config
    await db.commit()
    await db.refresh(branch)
    return branch


async def update_slug(
    db: AsyncSession,
    branch: Branch,
    new_slug: str,
) -> Branch:
    if branch.slug_locked:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Slug is locked after first QR download and cannot be changed",
        )

    import re
    new_slug = new_slug.strip().lower()
    if not new_slug or not re.fullmatch(r"[a-z0-9][a-z0-9-]{1,62}[a-z0-9]", new_slug):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Slug must be 3-64 characters, lowercase alphanumeric and hyphens only, cannot start/end with a hyphen",
        )

    # Check uniqueness
    existing = await get_branch_by_slug(db, new_slug)
    if existing and existing.id != branch.id:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This slug is already taken",
        )

    branch.slug = new_slug
    await db.commit()
    await db.refresh(branch)
    return branch


async def lock_slug(
    db: AsyncSession,
    branch: Branch,
) -> Branch:
    """Called when owner downloads QR code for the first time."""
    branch.slug_locked = True
    await db.commit()
    await db.refresh(branch)
    return branch


async def _ensure_unique_slug(
    db: AsyncSession,
    base_slug: str,
) -> str:
    """Appends -2, -3 etc. if slug is already taken."""
    slug = base_slug
    counter = 2
    while True:
        existing = await get_branch_by_slug(db, slug)
        if not existing:
            return slug
        slug = f"{base_slug}-{counter}"
        counter += 1