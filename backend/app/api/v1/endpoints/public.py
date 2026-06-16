from fastapi import APIRouter, Request, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import hashlib
import uuid

from app.core.dependencies import get_db
from app.core.rate_limit import rate_limit
from app.services.menu_service import get_full_menu
from app.services.analytics_service import log_scan, log_item_view
from app.schemas.menu import CategoryWithItemsResponse, PublicCategoryResponse
from app.schemas.analytics import ItemViewPayload, ScanPayload
from app.schemas.branch import BranchResponse
from app.schemas.order import PlaceOrderRequest, OrderResponse, OrderStatusResponse
from app.services.branch_service import get_branch_by_slug
from app.services.order_service import place_order
from app.models.order import Order, OrderStatus
from app.models.branch import Branch
from app.models.business import Business
from app.core.plans import PLAN_FEATURES

router = APIRouter()

SUPPORTED_LANGUAGES = {"en", "th", "id", "ms", "vi", "ar"}


def _hash_ip(ip: str) -> str:
    return hashlib.sha256(ip.encode()).hexdigest()[:16]


@router.get("/menu/{slug}", response_model=list[PublicCategoryResponse])
async def get_public_menu(
    slug: str,
    request: Request,
    lang: str = "en",
    db: AsyncSession = Depends(get_db),
):
    """
    Customer-facing menu endpoint. No auth required.
    Accepts ?lang=th for translated menus.

    Note: scan analytics are NOT logged here. They are tracked by a
    client-side beacon (POST /public/analytics/scan) after hydration so
    we get the customer's real IP / User-Agent / Referer instead of
    the SSR runtime's (Vercel edge), and so Next.js's fetch cache on
    this endpoint doesn't suppress scan events.
    """
    await rate_limit(request, limit=120, window=60)  # 120 req/min per IP
    # Fallback to English for unsupported languages
    if lang not in SUPPORTED_LANGUAGES:
        lang = "en"

    branch = await get_branch_by_slug(db, slug)
    if not branch or not branch.is_active:
        raise HTTPException(status_code=404, detail="Menu not found")

    # H5: Gate public menu for canceled/paused/incomplete subscriptions
    from app.models.business import Business, SubscriptionStatus
    biz_result = await db.execute(
        select(Business).where(Business.id == branch.business_id)
    )
    business = biz_result.scalar_one_or_none()
    if business and business.subscription_status in (
        SubscriptionStatus.canceled,
        SubscriptionStatus.paused,
        SubscriptionStatus.incomplete,
    ):
        raise HTTPException(status_code=404, detail="Menu not found")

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
                    "deal_price": item.deal_price,
                    "deal_label": item.deal_label,
                    "deal_active": item.deal_active,
                    "created_at": item.created_at,
                }
                for item in cat.items
            ],
        })

    return result


@router.post("/analytics/item-view", status_code=204)
async def track_item_view(
    payload: ItemViewPayload,
    request: Request,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    await rate_limit(request, limit=300, window=60)  # 300 req/min per IP
    background_tasks.add_task(
        log_item_view,
        payload.branch_id,
        payload.item_id,
        payload.visitor_id,
        payload.session_id,
        payload.language,
    )


@router.post("/analytics/scan", status_code=204)
async def track_scan(
    payload: ScanPayload,
    request: Request,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    """Customer-side scan beacon.

    The frontend fires this once per browsing session per branch (deduped
    in sessionStorage), after hydration. Because the request originates
    from the customer's browser — not the Vercel SSR runtime — IP and
    User-Agent reflect the real customer. Combined with the visitor_id
    and session_id the client persists, this is what lets unique-visitor
    and returning-visitor analytics actually work.

    Returns 204 even on validation error of optional fields — analytics
    must never break the customer's UI.
    """
    await rate_limit(request, limit=30, window=60)  # 30 req/min per IP
    # Validate the branch exists + is active so we don't pollute analytics
    # with rows for nonexistent branches.
    result = await db.execute(
        select(Branch.id, Branch.is_active).where(Branch.id == payload.branch_id)
    )
    row = result.first()
    if row is None or not row.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Branch not found")

    # Real customer IP — the request is now made directly from the browser
    # to the API host, so x-forwarded-for / request.client.host are accurate.
    fallback = request.client.host if request.client else "0.0.0.0"
    client_ip = request.headers.get("x-forwarded-for") or fallback
    ip_hash = _hash_ip(client_ip.split(",")[0].strip())

    background_tasks.add_task(
        log_scan,
        payload.branch_id,
        ip_hash,
        request.headers.get("user-agent", ""),
        payload.visitor_id,
        payload.session_id,
        payload.language,
        # Trust the client's `referrer` (document.referrer) over the Referer
        # header — the cross-origin policy on Vercel may strip the latter.
        payload.referrer or request.headers.get("referer") or None,
    )

@router.get("/branch/{slug}", response_model=BranchResponse)
async def get_public_branch(
    slug: str,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    await rate_limit(request, limit=120, window=60)
    branch = await get_branch_by_slug(db, slug)
    if not branch or not branch.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Menu not found",
        )
    # Resolve white_label from the business plan
    biz_result = await db.execute(select(Business).where(Business.id == branch.business_id))
    business = biz_result.scalar_one_or_none()
    white_label = False
    if business and business.subscription_plan:
        features = PLAN_FEATURES.get(business.subscription_plan)
        white_label = bool(features and features.has_white_label)

    response = BranchResponse.model_validate(branch)
    response.white_label = white_label
    return response


# ─── Ordering ─────────────────────────────────────────────────────

@router.post("/orders", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
async def customer_place_order(
    payload: PlaceOrderRequest,
    request: Request,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    """Customer places an order. No auth required."""
    await rate_limit(request, limit=20, window=60)  # 20 orders/min per IP
    customer_ip = request.headers.get("x-forwarded-for", "").split(",")[0].strip() or request.client.host
    order = await place_order(db, payload, customer_ip=customer_ip)

    # M1: Send order confirmation email (best-effort, non-blocking)
    if payload.customer_email:
        from app.services.email_service import send_order_confirmation
        from app.models.branch import Branch
        branch_result = await db.execute(select(Branch).where(Branch.id == order.branch_id))
        branch = branch_result.scalar_one_or_none()
        if branch:
            background_tasks.add_task(
                send_order_confirmation,
                customer_email=payload.customer_email,
                order_number=order.order_number,
                short_code=order.short_code,
                total_amount=order.total_amount,
                branch_name=branch.name,
                branch_slug=branch.slug,
                items_snapshot=order.items_snapshot,
            )

    return order


@router.get("/orders/{order_id}/status", response_model=OrderStatusResponse)
async def get_order_status(
    order_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
):
    """Customer polls/SSE-tracks their order status. No auth required."""
    result = await db.execute(select(Order).where(Order.id == order_id))
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    return order


@router.get("/orders/code/{short_code}", response_model=OrderStatusResponse)
async def lookup_order_by_code(
    short_code: str,
    db: AsyncSession = Depends(get_db),
):
    """Customer looks up their order by short code. No auth required."""
    result = await db.execute(
        select(Order).where(Order.short_code == short_code.upper())
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    return order



@router.post("/orders/{order_id}/cancel", status_code=status.HTTP_200_OK)
async def customer_cancel_order(
    order_id: uuid.UUID,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """Customer cancels their order. Only allowed while pending_verification."""
    await rate_limit(request, limit=20, window=60)
    result = await db.execute(select(Order).where(Order.id == order_id))
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    if order.status != OrderStatus.pending_verification:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Order can only be canceled before it is accepted",
        )
    order.status = OrderStatus.canceled
    await db.commit()

    from app.services.order_service import publish_order_status
    branch_result = await db.execute(
        select(Branch).where(Branch.id == order.branch_id)
    )
    branch = branch_result.scalar_one_or_none()
    if branch:
        await publish_order_status(order.id, OrderStatus.canceled, branch.slug)

    return {"status": "canceled"}
