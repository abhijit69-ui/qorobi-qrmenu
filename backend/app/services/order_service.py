"""
Order service — place order, short code generation, Redis event publishing.
"""
import uuid
import random
import string
import json
from datetime import datetime, timezone, timedelta
from decimal import Decimal

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from fastapi import HTTPException, status

from app.models.order import Order, OrderItem, OrderStatus
from app.models.branch import Branch
from app.models.menu import MenuItem, Category
from app.schemas.order import PlaceOrderRequest
from app.core.redis import get_redis
from app.core import metrics

_SHORT_CODE_CHARS = string.ascii_uppercase + string.digits  # A-Z 0-9
MAX_ACTIVE_ORDERS_PER_IP = 10  # per IP per branch


# ─── Short code ───────────────────────────────────────────────────

async def _generate_short_code(db: AsyncSession, branch_id: uuid.UUID) -> str:
    """
    Generates a unique 5-char alphanumeric code scoped to this branch.
    Retries on collision (extremely rare with 36^5 = 60M combinations).
    """
    for _ in range(10):
        code = "".join(random.choices(_SHORT_CODE_CHARS, k=5))
        # Check uniqueness within this branch (active orders only)
        result = await db.execute(
            select(Order.id).where(
                Order.branch_id == branch_id,
                Order.short_code == code,
                Order.status.in_([
                    OrderStatus.pending_verification,
                    OrderStatus.accepted,
                    OrderStatus.preparing,
                    OrderStatus.ready,
                ]),
            )
        )
        if result.scalar_one_or_none() is None:
            return code
    raise RuntimeError("Failed to generate unique short code after 10 attempts")


async def _next_order_number(db: AsyncSession, branch_id: uuid.UUID, branch_slug: str) -> str:
    """
    Sequential order number per branch: SLUG-0001, SLUG-0002, ...
    Uses COUNT query — never loads order rows into memory.
    """
    result = await db.execute(
        select(func.count()).select_from(Order).where(Order.branch_id == branch_id)
    )
    count = result.scalar_one()
    prefix = branch_slug[:4].upper()
    return f"{prefix}-{count + 1:04d}"


# ─── Place order ──────────────────────────────────────────────────

async def place_order(
    db: AsyncSession,
    payload: PlaceOrderRequest,
    customer_ip: str | None = None,
) -> Order:
    # 1. Load branch and verify ordering is enabled
    result = await db.execute(select(Branch).where(Branch.id == payload.branch_id))
    branch = result.scalar_one_or_none()
    if not branch or not branch.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Branch not found")
    if not branch.ordering_enabled:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Ordering is not enabled for this branch")

    # C3: Verify the branch's business plan includes ordering
    from app.models.business import Business
    from app.core.plans import features_for
    biz_result = await db.execute(
        select(Business).where(Business.id == (
            select(Branch.business_id).where(Branch.id == payload.branch_id).scalar_subquery()
        ))
    )
    business = biz_result.scalar_one_or_none()
    if business and not features_for(business).has_ordering:
        raise HTTPException(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail="Ordering requires a Growth or Pro plan.")

    # 1b. Rate limit: max active orders per IP per branch
    if customer_ip:
        active_statuses = [
            OrderStatus.pending_verification,
            OrderStatus.accepted,
            OrderStatus.preparing,
            OrderStatus.ready,
        ]
        count_result = await db.execute(
            select(func.count()).select_from(Order).where(
                Order.branch_id == payload.branch_id,
                Order.customer_ip == customer_ip,
                Order.status.in_(active_statuses),
            )
        )
        active_count = count_result.scalar_one()
        if active_count >= MAX_ACTIVE_ORDERS_PER_IP:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many active orders. Please wait for your current orders to be completed.",
            )

    # 1c. Idempotency: reject duplicate submission
    if payload.idempotency_key:
        existing = await db.execute(
            select(Order).where(
                Order.branch_id == payload.branch_id,
                Order.idempotency_key == payload.idempotency_key,
            )
        )
        existing_order = existing.scalar_one_or_none()
        if existing_order:
            return existing_order

    # 2. Load and validate all requested menu items in one query
    item_ids = [i.menu_item_id for i in payload.items]
    result = await db.execute(
        select(MenuItem)
        .join(Category, MenuItem.category_id == Category.id)
        .where(
            MenuItem.id.in_(item_ids),
            Category.branch_id == payload.branch_id,
            Category.is_active == True,
        )
    )
    db_items: dict[uuid.UUID, MenuItem] = {item.id: item for item in result.scalars().all()}

    # Validate all items exist and are available
    for req_item in payload.items:
        item = db_items.get(req_item.menu_item_id)
        if not item:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Item {req_item.menu_item_id} not found in this branch's menu",
            )
        if not item.is_available:
            name = item.name.get("en") or next(iter(item.name.values()), str(item.id))
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"'{name}' is currently unavailable",
            )

    # 3. Build items snapshot and calculate total
    snapshot_items = []
    total = Decimal("0.00")
    for req_item in payload.items:
        item = db_items[req_item.menu_item_id]
        name = item.name.get("en") or next(iter(item.name.values()), "")
        line_total = item.price * (1 + item.tax_percent / 100) * req_item.quantity
        total += line_total
        snapshot_items.append({
            "menu_item_id": str(req_item.menu_item_id),
            "name": name,
            "price": str(item.price),
            "quantity": req_item.quantity,
            "special_instructions": req_item.special_instructions,
            "tax_percent": str(item.tax_percent),
        })

    # 4. Generate identifiers
    short_code = await _generate_short_code(db, payload.branch_id)
    order_number = await _next_order_number(db, payload.branch_id, branch.slug)
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=branch.order_expiry_minutes)

    # 5. Persist order
    order = Order(
        branch_id=payload.branch_id,
        short_code=short_code,
        order_number=order_number,
        table_number=payload.table_number,
        status=OrderStatus.pending_verification,
        special_instructions=payload.special_instructions,
        total_amount=total,
        items_snapshot={"items": snapshot_items},
        expires_at=expires_at,
        customer_ip=customer_ip,
        idempotency_key=payload.idempotency_key,
    )
    db.add(order)

    order_items = [
        OrderItem(
            order=order,
            menu_item_id=req_item.menu_item_id,
            name=db_items[req_item.menu_item_id].name.get("en") or "",
            price=db_items[req_item.menu_item_id].price,
            quantity=req_item.quantity,
            special_instructions=req_item.special_instructions,
        )
        for req_item in payload.items
    ]
    db.add_all(order_items)
    await db.commit()
    await db.refresh(order)

    # 6. Publish to Redis for real-time cashier dashboard + push notification
    await _publish_new_order(order, branch.slug)
    await _send_new_order_push(db, order, branch.name)

    return order


# ─── Redis publish ────────────────────────────────────────────────

async def _publish_new_order(order: Order, branch_slug: str) -> None:
    """Publish new order event to branch channel for cashier SSE."""
    try:
        redis = get_redis()
        payload = json.dumps({
            "event": "new_order",
            "order_id": str(order.id),
            "short_code": order.short_code,
            "order_number": order.order_number,
            "table_number": order.table_number,
            "total_amount": str(order.total_amount),
            "items_snapshot": order.items_snapshot,
            "special_instructions": order.special_instructions,
            "expires_at": order.expires_at.isoformat() if order.expires_at else None,
            "created_at": order.created_at.isoformat(),
        })
        await redis.publish(f"branch:{branch_slug}:orders", payload)
        metrics.incr_redis()
        metrics.incr_orders_placed()
    except Exception:
        # Non-fatal — order is saved, real-time delivery is best-effort
        pass


async def publish_order_status(
    order_id: uuid.UUID,
    new_status: OrderStatus,
    branch_slug: str,
    order_data: dict | None = None,
) -> None:
    """
    Publish status change to:
    - order:{id}:status       → customer tracking page
    - branch:{slug}:orders    → cashier dashboard (all status changes)
    - branch:{slug}:kitchen   → kitchen display (accepted/preparing/ready only)
    """
    try:
        redis = get_redis()
        now = datetime.now(timezone.utc).isoformat()

        status_payload = json.dumps({
            "event": "status_update",
            "order_id": str(order_id),
            "status": new_status.value,
            "updated_at": now,
        })

        # Always notify customer and cashier
        await redis.publish(f"order:{order_id}:status", status_payload)
        await redis.publish(f"branch:{branch_slug}:orders", status_payload)

        # Notify kitchen for statuses it cares about
        kitchen_statuses = {OrderStatus.accepted, OrderStatus.preparing, OrderStatus.ready, OrderStatus.canceled}
        if new_status in kitchen_statuses:
            kitchen_payload = json.dumps({
                "event": "order_update",
                "order_id": str(order_id),
                "status": new_status.value,
                "updated_at": now,
                **(order_data or {}),
            })
            await redis.publish(f"branch:{branch_slug}:kitchen", kitchen_payload)
            metrics.incr_redis(3)
        else:
            metrics.incr_redis(2)

    except Exception:
        pass



async def _send_new_order_push(db: AsyncSession, order: Order, branch_name: str) -> None:
    """Send push notification to branch owners for a new order. Best-effort."""
    try:
        from app.services.push_service import send_push_to_branch
        item_count = len(order.items_snapshot.get("items", []))
        body = f"Order #{order.short_code} · {item_count} item{'s' if item_count != 1 else ''} · {order.total_amount}"
        await send_push_to_branch(db, order.branch_id, f"New order — {branch_name}", body)
    except Exception:
        pass
