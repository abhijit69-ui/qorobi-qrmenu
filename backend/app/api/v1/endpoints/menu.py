import csv
import io
import uuid
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from app.services.storage_service import upload_menu_image

from app.core.dependencies import get_current_owner, get_db, require_active_subscription
from app.models.owner import Owner
from app.schemas.menu import (
    CategoryCreate, CategoryUpdate, CategoryReorder, CategoryResponse,
    MenuItemCreate, MenuItemUpdate, MenuItemReorder,
    MenuItemResponse, CategoryWithItemsResponse,
)
from app.services import menu_service

router = APIRouter()


async def _require_active_sub_for_branch(db: AsyncSession, branch_id: uuid.UUID, owner_id: uuid.UUID) -> None:
    """Resolve business via branch ownership join and enforce active subscription."""
    from app.models.business import Business
    from app.models.branch import Branch
    from sqlalchemy import select

    result = await db.execute(
        select(Business)
        .join(Branch, Branch.business_id == Business.id)
        .where(Branch.id == branch_id, Business.owner_id == owner_id)
    )
    business = result.scalar_one_or_none()
    if business:
        require_active_subscription(business)


async def _get_business_for_branch(db: AsyncSession, branch_id: uuid.UUID, owner_id: uuid.UUID):
    """Return the Business for a branch, verifying ownership. Raises 404 if not found."""
    from app.models.business import Business
    from app.models.branch import Branch
    from sqlalchemy import select

    result = await db.execute(
        select(Business)
        .join(Branch, Branch.business_id == Business.id)
        .where(Branch.id == branch_id, Business.owner_id == owner_id)
    )
    business = result.scalar_one_or_none()
    if not business:
        raise HTTPException(status_code=404, detail="Branch not found")
    require_active_subscription(business)
    return business


# ─── Full menu (admin preview) ────────────────────────────────────

@router.get("/branch/{branch_id}", response_model=list[CategoryWithItemsResponse])
async def get_full_menu(
    branch_id: uuid.UUID,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """Full menu with nested items — used by admin dashboard preview."""
    await menu_service.verify_branch_ownership(db, branch_id, current_owner.id)
    return await menu_service.get_full_menu(db, branch_id)


@router.get("/branch/{branch_id}/export.csv")
async def export_menu_csv(
    branch_id: uuid.UUID,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """Export all menu items as a CSV file."""
    await menu_service.verify_branch_ownership(db, branch_id, current_owner.id)
    categories = await menu_service.get_full_menu(db, branch_id)

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow([
        "category", "name_en", "name_th", "name_id", "name_ms", "name_ar", "name_vi",
        "description_en", "price", "tax_percent", "is_available", "prep_time_min",
        "tags", "image_url",
    ])
    for cat in categories:
        cat_name = cat.name.get("en", "") if isinstance(cat.name, dict) else str(cat.name)
        for item in cat.items:
            name = item.name if isinstance(item.name, dict) else {}
            desc = item.description if isinstance(item.description, dict) else {}
            writer.writerow([
                cat_name,
                name.get("en", ""), name.get("th", ""), name.get("id", ""),
                name.get("ms", ""), name.get("ar", ""), name.get("vi", ""),
                desc.get("en", ""),
                item.price, item.tax_percent,
                item.is_available, item.prep_time_min or "",
                "|".join(item.tags or ""),
                item.image_url or "",
            ])

    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=menu-{branch_id}.csv"},
    )


# ─── Categories ───────────────────────────────────────────────────

@router.get("/branch/{branch_id}/categories", response_model=list[CategoryResponse])
async def list_categories(
    branch_id: uuid.UUID,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    await menu_service.verify_branch_ownership(db, branch_id, current_owner.id)
    return await menu_service.get_categories(db, branch_id)


@router.post("/branch/{branch_id}/categories", response_model=CategoryResponse, status_code=201)
async def create_category(
    branch_id: uuid.UUID,
    payload: CategoryCreate,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    await menu_service.verify_branch_ownership(db, branch_id, current_owner.id)
    await _require_active_sub_for_branch(db, branch_id, current_owner.id)
    payload.branch_id = branch_id
    return await menu_service.create_category(db, payload)


@router.patch("/branch/{branch_id}/categories/{category_id}", response_model=CategoryResponse)
async def update_category(
    branch_id: uuid.UUID,
    category_id: uuid.UUID,
    payload: CategoryUpdate,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    await menu_service.verify_branch_ownership(db, branch_id, current_owner.id)
    await _require_active_sub_for_branch(db, branch_id, current_owner.id)
    category = await menu_service.get_category_by_id(db, category_id, branch_id)
    return await menu_service.update_category(db, category, payload)


@router.delete("/branch/{branch_id}/categories/{category_id}", status_code=204)
async def delete_category(
    branch_id: uuid.UUID,
    category_id: uuid.UUID,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    await menu_service.verify_branch_ownership(db, branch_id, current_owner.id)
    await _require_active_sub_for_branch(db, branch_id, current_owner.id)
    category = await menu_service.get_category_by_id(db, category_id, branch_id)
    await menu_service.delete_category(db, category)


@router.put("/branch/{branch_id}/categories/reorder", response_model=list[CategoryResponse])
async def reorder_categories(
    branch_id: uuid.UUID,
    payload: CategoryReorder,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """
    Send the full list of category IDs in the new order.
    Called after drag-and-drop in the dashboard.
    """
    await menu_service.verify_branch_ownership(db, branch_id, current_owner.id)
    await _require_active_sub_for_branch(db, branch_id, current_owner.id)
    return await menu_service.reorder_categories(db, branch_id, payload.ordered_ids)


# ─── Menu Items ───────────────────────────────────────────────────

@router.get("/branch/{branch_id}/categories/{category_id}/items", response_model=list[MenuItemResponse])
async def list_items(
    branch_id: uuid.UUID,
    category_id: uuid.UUID,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    await menu_service.verify_branch_ownership(db, branch_id, current_owner.id)
    await menu_service.get_category_by_id(db, category_id, branch_id)
    return await menu_service.get_items_by_category(db, category_id)


@router.post("/branch/{branch_id}/categories/{category_id}/items", response_model=MenuItemResponse, status_code=201)
async def create_item(
    branch_id: uuid.UUID,
    category_id: uuid.UUID,
    payload: MenuItemCreate,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    await menu_service.verify_branch_ownership(db, branch_id, current_owner.id)
    business = await _get_business_for_branch(db, branch_id, current_owner.id)
    await menu_service.get_category_by_id(db, category_id, branch_id)
    payload.category_id = category_id
    from app.core.plans import features_for
    feats = features_for(business)
    return await menu_service.create_item(db, payload, item_limit=feats.item_limit, language_limit=feats.language_limit)


@router.patch("/branch/{branch_id}/categories/{category_id}/items/{item_id}", response_model=MenuItemResponse)
async def update_item(
    branch_id: uuid.UUID,
    category_id: uuid.UUID,
    item_id: uuid.UUID,
    payload: MenuItemUpdate,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    await menu_service.verify_branch_ownership(db, branch_id, current_owner.id)
    business = await _get_business_for_branch(db, branch_id, current_owner.id)
    await menu_service.get_category_by_id(db, category_id, branch_id)
    item = await menu_service.get_item_by_id(db, item_id, category_id)
    from app.core.plans import features_for
    feats = features_for(business)
    return await menu_service.update_item(db, item, payload, language_limit=feats.language_limit)


@router.delete("/branch/{branch_id}/categories/{category_id}/items/{item_id}", status_code=204)
async def delete_item(
    branch_id: uuid.UUID,
    category_id: uuid.UUID,
    item_id: uuid.UUID,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    await menu_service.verify_branch_ownership(db, branch_id, current_owner.id)
    await _require_active_sub_for_branch(db, branch_id, current_owner.id)
    await menu_service.get_category_by_id(db, category_id, branch_id)
    item = await menu_service.get_item_by_id(db, item_id, category_id)
    await menu_service.delete_item(db, item)


@router.post("/branch/{branch_id}/categories/{category_id}/items/{item_id}/toggle", response_model=MenuItemResponse)
async def toggle_item_availability(
    branch_id: uuid.UUID,
    category_id: uuid.UUID,
    item_id: uuid.UUID,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """
    Quick toggle for Sold Out / Available.
    No request body needed — just flips the current state.
    """
    await menu_service.verify_branch_ownership(db, branch_id, current_owner.id)
    await _require_active_sub_for_branch(db, branch_id, current_owner.id)
    await menu_service.get_category_by_id(db, category_id, branch_id)
    item = await menu_service.get_item_by_id(db, item_id, category_id)
    return await menu_service.toggle_availability(db, item)


@router.put("/branch/{branch_id}/categories/{category_id}/items/reorder", response_model=list[MenuItemResponse])
async def reorder_items(
    branch_id: uuid.UUID,
    category_id: uuid.UUID,
    payload: MenuItemReorder,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """Send full list of item IDs in new order after drag-and-drop."""
    await menu_service.verify_branch_ownership(db, branch_id, current_owner.id)
    await _require_active_sub_for_branch(db, branch_id, current_owner.id)
    await menu_service.get_category_by_id(db, category_id, branch_id)
    return await menu_service.reorder_items(db, category_id, payload.ordered_ids)

@router.post("/branch/{branch_id}/upload-image")
async def upload_item_image(
    branch_id: uuid.UUID,
    file: UploadFile = File(...),
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """
    Upload a menu item image.
    Returns the URL — frontend stores it when creating/updating an item.
    Upload first, then pass the URL in MenuItemCreate or MenuItemUpdate.
    """
    await menu_service.verify_branch_ownership(db, branch_id, current_owner.id)
    await _require_active_sub_for_branch(db, branch_id, current_owner.id)
    url = await upload_menu_image(file, str(branch_id))
    return {"url": url}