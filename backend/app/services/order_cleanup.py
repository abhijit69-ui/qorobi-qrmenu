"""
Background worker that auto-cancels expired orders in Postgres.

Runs every 15 minutes. Marks orders as 'canceled' if:
- status is 'pending_verification' AND expires_at < now()

This is a backstop only. The cashier service does lazy expiry on read
(list, short-code lookup, status transitions), so any order a human
actually looks at is corrected immediately. This sweep only catches
orders nobody ever fetches again. The long interval lets Neon's compute
auto-suspend (it suspends after 5 min of zero activity), keeping us
within the free CU-hour allowance.
"""
import asyncio
import logging
from datetime import datetime, timezone

from sqlalchemy import update

from app.db.session import AsyncSessionLocal
from app.core import metrics
from app.models.order import Order, OrderStatus

logger = logging.getLogger(__name__)

CLEANUP_INTERVAL_SEC = 3600  # 1 hour — backstop only; lazy expiry on read handles the live path.
# Hourly (not 15-min) so Neon's compute stays idle long enough to auto-suspend
# after its 5-min window, keeping us inside the free CU-hour allowance.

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
