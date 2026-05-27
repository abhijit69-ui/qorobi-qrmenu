"""
SSE (Server-Sent Events) endpoints backed by Redis Pub/Sub.

Each SSE connection gets its own dedicated Redis connection (not from the
shared pool) because a subscribed connection is blocked and cannot be reused.
The connection is always closed when the client disconnects.

Channels:
  branch:{slug}:orders   → cashier dashboard (new orders)
  branch:{slug}:kitchen  → kitchen display (accepted orders + status changes)
  order:{id}:status      → customer tracking page (their order's status)
"""
import asyncio
import logging
from typing import AsyncGenerator

from fastapi import APIRouter, Request, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import Depends

from app.core.redis import get_pubsub_redis
from app.core import metrics
from app.core.dependencies import get_db
from app.models.branch import Branch
from app.models.order import Order

logger = logging.getLogger(__name__)
router = APIRouter()

# SSE keepalive interval in seconds — prevents proxies/ngrok from closing idle connections
_KEEPALIVE_INTERVAL = 25


async def _sse_stream(request: Request, channel: str) -> AsyncGenerator[str, None]:
    """
    Core SSE generator. Subscribes to a Redis Pub/Sub channel and yields
    events to the client. Sends a keepalive comment every 25s to prevent
    proxy/ngrok timeouts. Cleans up the Redis connection on disconnect.
    """
    redis_client = await get_pubsub_redis()
    pubsub = redis_client.pubsub()

    try:
        await pubsub.subscribe(channel)
        logger.debug("SSE client subscribed to %s", channel)
        metrics.sse_connect()

        yield "data: {\"event\": \"connected\"}\n\n"

        last_keepalive = asyncio.get_event_loop().time()

        while True:
            if await request.is_disconnected():
                break

            message = await pubsub.get_message(ignore_subscribe_messages=True, timeout=1.0)

            if message and message["type"] == "message":
                yield f"data: {message['data']}\n\n"
                last_keepalive = asyncio.get_event_loop().time()
            elif asyncio.get_event_loop().time() - last_keepalive >= _KEEPALIVE_INTERVAL:
                yield ": keepalive\n\n"
                last_keepalive = asyncio.get_event_loop().time()

    except asyncio.CancelledError:
        pass
    except Exception as e:
        logger.warning("SSE stream error on channel %s: %s", channel, e)
    finally:
        metrics.sse_disconnect()
        try:
            await pubsub.unsubscribe(channel)
            await pubsub.aclose()
        except Exception:
            pass
        try:
            await redis_client.aclose()
        except Exception:
            pass
        logger.debug("SSE client disconnected from %s", channel)


def _sse_response(request: Request, channel: str) -> StreamingResponse:
    return StreamingResponse(
        _sse_stream(request, channel),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",   # disable nginx buffering
            "Connection": "keep-alive",
        },
    )


# ─── Endpoints ────────────────────────────────────────────────────

@router.get("/sse/branch/{slug}/orders")
async def sse_branch_orders(
    slug: str,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """
    Cashier dashboard — streams new orders and status changes for a branch.
    No auth here: protected by the cashier being logged in on the frontend
    (Clerk session). The slug is not secret but the data is only useful
    to someone already on the cashier dashboard.
    
    TODO: Add Clerk auth dependency in Step 4 when cashier endpoints are built.
    """
    branch = await db.execute(select(Branch).where(Branch.slug == slug, Branch.is_active == True))
    if not branch.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Branch not found")

    return _sse_response(request, f"branch:{slug}:orders")


@router.get("/sse/branch/{slug}/kitchen")
async def sse_branch_kitchen(
    slug: str,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """
    Kitchen display — streams accepted orders and kitchen status changes.
    Protected by PIN on the frontend (verified separately in Step 5).
    """
    branch = await db.execute(select(Branch).where(Branch.slug == slug, Branch.is_active == True))
    if not branch.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Branch not found")

    return _sse_response(request, f"branch:{slug}:kitchen")


@router.get("/sse/order/{order_id}/status")
async def sse_order_status(
    order_id: str,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """
    Customer tracking page — streams status updates for a specific order.
    No auth — order_id (UUID) is the only secret needed.
    """
    result = await db.execute(select(Order.id).where(Order.id == order_id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")

    return _sse_response(request, f"order:{order_id}:status")
