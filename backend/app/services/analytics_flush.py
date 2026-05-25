"""
Background worker that drains analytics events from Redis and bulk-inserts
them into Postgres.

Design:
- Runs as an asyncio task in the same process as FastAPI (lifespan-managed)
- Polls every FLUSH_INTERVAL_SEC seconds
- Pops up to BATCH_SIZE events atomically (LPOP key count)
- Bulk-inserts via SQLAlchemy `add_all` in a single transaction
- On DB failure, logs and continues — events for that batch are lost
  (acceptable for analytics; not for financial data)

For multi-worker deployments LPOP(count) is atomic so workers won't
double-process the same event.
"""
import asyncio
import json
import logging
import uuid
from datetime import datetime

from app.core.redis import get_redis
from app.db.session import AsyncSessionLocal
from app.models.analytics import AnalyticsScan, AnalyticsItemView
from app.services.analytics_service import SCANS_KEY, ITEM_VIEWS_KEY

logger = logging.getLogger(__name__)

FLUSH_INTERVAL_SEC = 5
BATCH_SIZE = 500

_running = False


def _parse_scan(data: dict) -> AnalyticsScan:
    return AnalyticsScan(
        branch_id=uuid.UUID(data["branch_id"]),
        ip_hash=data.get("ip_hash"),
        user_agent=data.get("user_agent"),
        visitor_id=data.get("visitor_id"),
        session_id=data.get("session_id"),
        language=data.get("language"),
        referrer=data.get("referrer"),
        created_at=datetime.fromisoformat(data["created_at"]),
    )


def _parse_item_view(data: dict) -> AnalyticsItemView:
    return AnalyticsItemView(
        branch_id=uuid.UUID(data["branch_id"]),
        item_id=uuid.UUID(data["item_id"]),
        visitor_id=data.get("visitor_id"),
        session_id=data.get("session_id"),
        language=data.get("language"),
        created_at=datetime.fromisoformat(data["created_at"]),
    )


async def _flush_batch(redis_key: str, parser) -> int:
    """
    Pop a batch from Redis and bulk-insert into Postgres.
    Returns the number of rows inserted.
    """
    redis = get_redis()
    raw = await redis.lpop(redis_key, BATCH_SIZE)

    if not raw:
        return 0

    # LPOP with count=1 may return a single string; with count>1 it returns a list
    if isinstance(raw, str):
        raw = [raw]

    rows = []
    for item in raw:
        try:
            rows.append(parser(json.loads(item)))
        except Exception:
            logger.exception("Failed to parse analytics event: %s", item)
            continue

    if not rows:
        return 0

    try:
        async with AsyncSessionLocal() as db:
            db.add_all(rows)
            await db.commit()
        return len(rows)
    except Exception:
        logger.exception("Bulk insert of %d analytics rows failed", len(rows))
        return 0


async def flush_once() -> tuple[int, int]:
    """Single flush pass — useful for graceful shutdown."""
    scans = await _flush_batch(SCANS_KEY, _parse_scan)
    views = await _flush_batch(ITEM_VIEWS_KEY, _parse_item_view)
    return scans, views


async def flush_loop() -> None:
    """Long-running task started at app startup."""
    global _running
    _running = True
    logger.info("Analytics flush loop started (interval=%ds, batch=%d)",
                FLUSH_INTERVAL_SEC, BATCH_SIZE)

    while _running:
        try:
            scans, views = await flush_once()
            if scans or views:
                logger.debug("Flushed %d scans, %d item views", scans, views)
        except asyncio.CancelledError:
            raise
        except Exception:
            logger.exception("Unexpected error in flush loop")

        try:
            await asyncio.sleep(FLUSH_INTERVAL_SEC)
        except asyncio.CancelledError:
            raise


def stop_flush() -> None:
    global _running
    _running = False
