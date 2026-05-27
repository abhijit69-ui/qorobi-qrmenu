"""
Background worker that auto-cancels expired orders in Postgres.

Runs every 60 seconds. Marks orders as 'canceled' if:
- status is 'pending_verification' AND expires_at < now()

This is the authoritative cleanup. The cashier service also does lazy
expiry on read, but this ensures orders don't linger if nobody fetches them.
"""
import asyncio
import logging
from datetime import datetime, timezone

from sqlalchemy import update

from app.db.session import AsyncSessionLocal
from app.core import metrics
from app.models.order import Order, OrderStatus

logger = logging.getLogger(__name__)

CLEANUP_INTERVAL_SEC = 60

_running = False


async def cleanup_once() -> int:
    """Cancel all expired pending orders. Returns count of canceled orders."""
    async with AsyncSessionLocal() as db:
        result = await db.execute(
            update(Order)
            .where(
                Order.status == OrderStatus.pending_verification,
                Order.expires_at < datetime.now(timezone.utc),
            )
            .values(status=OrderStatus.canceled)
        )
        await db.commit()
        count = result.rowcount  # type: ignore[assignment]
        if count:
            metrics.incr_orders_expired(count)
        return count


async def cleanup_loop() -> None:
    """Long-running task started at app startup."""
    global _running
    _running = True
    logger.info("Order cleanup loop started (interval=%ds)", CLEANUP_INTERVAL_SEC)

    while _running:
        try:
            count = await cleanup_once()
            if count:
                logger.info("Auto-canceled %d expired orders", count)
        except asyncio.CancelledError:
            raise
        except Exception:
            logger.exception("Error in order cleanup loop")

        try:
            await asyncio.sleep(CLEANUP_INTERVAL_SEC)
        except asyncio.CancelledError:
            raise


def stop_cleanup() -> None:
    global _running
    _running = False
