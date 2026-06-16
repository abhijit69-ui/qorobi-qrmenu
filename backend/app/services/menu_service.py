import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from fastapi import HTTPException, status

from app.models.menu import Category, MenuItem
from app.models.branch import Branch
from app.schemas.menu import (
    CategoryCreate, CategoryUpdate,
    MenuItemCreate, MenuItemUpdate,
)


# ─── Ownership helper ─────────────────────────────────────────────

async def verify_branch_ownership(
    db: AsyncSession,
    branch_id: uuid.UUID,
    owner_id: uuid.UUID,
) -> Branch:
    """
    Confirms the branch belongs to the owner.
    Used before any menu operation to enforce ownership.
    """
    from app.models.business import Business
    result = await db.execute(
        select(Branch)
        .join(Business, Branch.business_id == Business.id)
        .where(
            Branch.id == branch_id,
            Business.owner_id == owner_id,
        )
    )
    branch = result.scalar_one_or_none()
    if not branch:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Branch not found",
        )
    return branch


# ─── Category service ─────────────────────────────────────────────

async def get_categories(
    db: AsyncSession,
    branch_id: uuid.UUID,
) -> list[Category]:
    result = await db.execute(
        select(Category)
        .where(Category.branch_id == branch_id)
        .order_by(Category.display_order)
    )
    return list(result.scalars().all())


async def get_category_by_id(
    db: AsyncSession,
    category_id: uuid.UUID,
    branch_id: uuid.UUID,
) -> Category:
    result = await db.execute(
        select(Category).where(
            Category.id == category_id,
            Category.branch_id == branch_id,
        )
    )
    category = result.scalar_one_or_none()
    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Category not found",
        )
    return category


async def create_category(
    db: AsyncSession,
    payload: CategoryCreate,
) -> Category:
    # New category goes to the end of the list
    result = await db.execute(
        select(Category)
        .where(Category.branch_id == payload.branch_id)
        .order_by(Category.display_order.desc())
    )
    last = result.scalars().first()
    next_order = (last.display_order + 1) if last else 0

    category = Category(
        branch_id=payload.branch_id,
        name=payload.name,
        display_order=next_order,
    )
    db.add(category)
    await db.commit()
    await db.refresh(category)
    return category


async def update_category(
    db: AsyncSession,
    category: Category,
    payload: CategoryUpdate,
) -> Category:
    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(category, field, value)
    await db.commit()
    await db.refresh(category)
    return category


async def delete_category(
    db: AsyncSession,
    category: Category,
) -> None:
    await db.delete(category)
    await db.commit()


async def reorder_categories(
    db: AsyncSession,
    branch_id: uuid.UUID,
    ordered_ids: list[uuid.UUID],
) -> list[Category]:
    """
    Receives a list of category IDs in the new order.
    Updates display_order for each one.
    """
    result = await db.execute(
        select(Category).where(Category.branch_id == branch_id)
    )
    categories = {c.id: c for c in result.scalars().all()}

    if set(ordered_ids) != set(categories.keys()):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="ordered_ids must contain all category IDs for this branch",
        )

    for index, cat_id in enumerate(ordered_ids):
        categories[cat_id].display_order = index

    await db.commit()
    return sorted(categories.values(), key=lambda c: c.display_order)


# ─── Menu Item service ────────────────────────────────────────────

async def get_items_by_category(
    db: AsyncSession,
    category_id: uuid.UUID,
) -> list[MenuItem]:
    result = await db.execute(
        select(MenuItem)
        .where(MenuItem.category_id == category_id)
        .order_by(MenuItem.display_order)
    )
    return list(result.scalars().all())


async def get_item_by_id(
    db: AsyncSession,
    item_id: uuid.UUID,
    category_id: uuid.UUID,
) -> MenuItem:
    result = await db.execute(
        select(MenuItem).where(
            MenuItem.id == item_id,
            MenuItem.category_id == category_id,
        )
    )
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Menu item not found",
        )
    return item


def _check_language_limit(name: dict, description: dict | None, language_limit: int) -> None:
    """Raise 402 if the item uses more languages than the plan allows."""
    langs = set(name.keys())
    if description:
        langs |= set(description.keys())
    if len(langs) > language_limit:
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail=f"Your plan allows up to {language_limit} language(s). Upgrade to add more.",
        )


async def create_item(
    db: AsyncSession,
    payload: MenuItemCreate,
    item_limit: int | None = None,
    language_limit: int | None = None,
) -> MenuItem:
    # C1: Enforce item_limit
    if item_limit is not None:
        count_result = await db.execute(
            select(func.count())
            .select_from(MenuItem)
            .join(Category, MenuItem.category_id == Category.id)
            .where(Category.branch_id == (
                select(Category.branch_id)
                .where(Category.id == payload.category_id)
                .scalar_subquery()
            ))
        )
        current_count = count_result.scalar_one()
        if current_count >= item_limit:
            raise HTTPException(
                status_code=status.HTTP_402_PAYMENT_REQUIRED,
                detail=f"Item limit reached ({item_limit}). Upgrade your plan to add more items.",
            )

    # C2: Enforce language_limit
    if language_limit is not None:
        _check_language_limit(payload.name, payload.description, language_limit)

    # New item goes to the end of its category
    result = await db.execute(
        select(MenuItem)
        .where(MenuItem.category_id == payload.category_id)
        .order_by(MenuItem.display_order.desc())
    )
    last = result.scalars().first()
    next_order = (last.display_order + 1) if last else 0

    item = MenuItem(
        category_id=payload.category_id,
        name=payload.name,
        description=payload.description,
        price=payload.price,
        image_url=payload.image_url,
        is_available=payload.is_available,
        prep_time_min=payload.prep_time_min,
        tags=payload.tags,
        tax_percent=payload.tax_percent,
        display_order=next_order,
        deal_price=payload.deal_price,
        deal_label=payload.deal_label,
        deal_active=payload.deal_active,
    )
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


async def update_item(
    db: AsyncSession,
    item: MenuItem,
    payload: MenuItemUpdate,
    language_limit: int | None = None,
) -> MenuItem:
    # C2: Enforce language_limit on update
    if language_limit is not None:
        new_name = payload.name if payload.name is not None else item.name
        new_desc = payload.description if payload.description is not None else item.description
        _check_language_limit(new_name, new_desc, language_limit)

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(item, field, value)
    await db.commit()
    await db.refresh(item)
    return item


async def delete_item(
    db: AsyncSession,
    item: MenuItem,
) -> None:
    await db.delete(item)
    await db.commit()


async def toggle_availability(
    db: AsyncSession,
    item: MenuItem,
) -> MenuItem:
    """Flip is_available — called from the quick-toggle button in the dashboard."""
    item.is_available = not item.is_available
    await db.commit()
    await db.refresh(item)
    return item


async def reorder_items(
    db: AsyncSession,
    category_id: uuid.UUID,
    ordered_ids: list[uuid.UUID],
) -> list[MenuItem]:
    result = await db.execute(
        select(MenuItem).where(MenuItem.category_id == category_id)
    )
    items = {i.id: i for i in result.scalars().all()}

    if set(ordered_ids) != set(items.keys()):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="ordered_ids must contain all item IDs for this category",
        )

    for index, item_id in enumerate(ordered_ids):
        items[item_id].display_order = index

    await db.commit()
    return sorted(items.values(), key=lambda i: i.display_order)


async def get_full_menu(
    db: AsyncSession,
    branch_id: uuid.UUID,
) -> list[Category]:
    """
    Returns active categories with their items eagerly loaded.
    Used by the admin dashboard to get accurate item counts.
    selectinload fetches all items in one extra query — no N+1,
    no lazy-load, no greenlet errors.
    """
    result = await db.execute(
        select(Category)
        .where(
            Category.branch_id == branch_id,
            Category.is_active == True,
        )
        .options(selectinload(Category.items))
        .order_by(Category.display_order)
    )
    return list(result.scalars().all())