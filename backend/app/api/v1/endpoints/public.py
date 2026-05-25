from fastapi import APIRouter, Request, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
import hashlib

from app.core.dependencies import get_db
from app.services.menu_service import get_full_menu
from app.services.analytics_service import log_scan, log_item_view
from app.schemas.menu import CategoryWithItemsResponse, PublicCategoryResponse
from app.schemas.analytics import ItemViewPayload
from app.schemas.branch import BranchResponse
from app.services.branch_service import get_branch_by_slug

router = APIRouter()

SUPPORTED_LANGUAGES = {"en", "th", "id", "ms", "vi", "ar"}


def _hash_ip(ip: str) -> str:
    return hashlib.sha256(ip.encode()).hexdigest()[:16]


@router.get("/menu/{slug}", response_model=list[PublicCategoryResponse])
async def get_public_menu(
    slug: str,
    request: Request,
    background_tasks: BackgroundTasks,
    lang: str = "en",
    preview: bool = False,
    db: AsyncSession = Depends(get_db),
):
    """
    Customer-facing menu endpoint. No auth required.
    Accepts ?lang=th for translated menus.
    All analytics logged in background — never blocks response.
    """
    # Fallback to English for unsupported languages
    if lang not in SUPPORTED_LANGUAGES:
        lang = "en"

    branch = await get_branch_by_slug(db, slug)
    if not branch or not branch.is_active:
        raise HTTPException(status_code=404, detail="Menu not found")

    # Only log analytics for real customer visits
    if not preview:
        fallback = request.client.host if request.client else "0.0.0.0"
        client_ip = request.headers.get("x-forwarded-for") or fallback
        ip_hash = _hash_ip(client_ip.split(",")[0].strip())
        background_tasks.add_task(
            log_scan,
            branch.id,
            ip_hash,
            request.headers.get("user-agent", ""),
            request.headers.get("x-visitor-id"),
            request.headers.get("x-session-id"),
            lang,
            request.headers.get("referer", ""),
        )

    categories = await get_full_menu(db, branch.id)

    # Translate AFTER ORM fetch, build plain dicts for Pydantic
    # Never mutate ORM objects — build new dicts instead
    def resolve(d: dict | str | None, language: str) -> str:
        if isinstance(d, str):
            return d
        if not d:
            return ""
        return d.get(language) or d.get("en") or ""

    result = []
    for cat in categories:
        result.append({
            "id": cat.id,
            "branch_id": cat.branch_id,
            "name": resolve(cat.name, lang),
            "display_order": cat.display_order,
            "is_active": cat.is_active,
            "created_at": cat.created_at,
            "items": [
                {
                    "id": item.id,
                    "category_id": item.category_id,
                    "name": resolve(item.name, lang),
                    "description": resolve(item.description, lang) or None,
                    "price": item.price,
                    "image_url": item.image_url,
                    "is_available": item.is_available,
                    "display_order": item.display_order,
                    "prep_time_min": item.prep_time_min,
                    "tags": item.tags,
                    "tax_percent": item.tax_percent,
                    "created_at": item.created_at,
                }
                for item in cat.items
            ],
        })

    return result


@router.post("/analytics/item-view", status_code=204)
async def track_item_view(
    payload: ItemViewPayload,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    background_tasks.add_task(
        log_item_view,
        payload.branch_id,
        payload.item_id,
        payload.visitor_id,
        payload.session_id,
        payload.language,
    )

@router.get("/branch/{slug}", response_model=BranchResponse)
async def get_public_branch(
    slug: str,
    db: AsyncSession = Depends(get_db),
):
    branch = await get_branch_by_slug(db, slug)
    if not branch or not branch.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Menu not found",
        )
    return branch