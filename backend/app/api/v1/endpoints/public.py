from fastapi import APIRouter, Request, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
import hashlib

from app.core.dependencies import get_db
from app.services.menu_service import get_full_menu
from app.services.analytics_service import log_scan, log_item_view
from app.schemas.menu import CategoryWithItemsResponse
from app.schemas.analytics import ItemViewPayload
from app.services.branch_service import get_branch_by_slug

router = APIRouter()

SUPPORTED_LANGUAGES = {"en", "th", "id", "ms", "vi", "ar"}


def _hash_ip(ip: str) -> str:
    return hashlib.sha256(ip.encode()).hexdigest()[:16]


@router.get("/menu/{slug}", response_model=list[CategoryWithItemsResponse])
async def get_public_menu(
    slug: str,
    request: Request,
    background_tasks: BackgroundTasks,
    lang: str = "en",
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
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Menu not found",
        )

    client_ip = request.headers.get("x-forwarded-for", request.client.host)
    ip_hash = _hash_ip(client_ip.split(",")[0].strip())

    background_tasks.add_task(
        log_scan,
        branch.id,
        ip_hash,
        request.headers.get("user-agent", ""),
        request.headers.get("x-visitor-id"),    # UUID from localStorage
        request.headers.get("x-session-id"),    # UUID from sessionStorage
        lang,
        request.headers.get("referer", ""),
    )

    return await get_full_menu(db, branch.id, lang)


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