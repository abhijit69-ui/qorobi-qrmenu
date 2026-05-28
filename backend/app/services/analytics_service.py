"""
Analytics service.

Write path:
  log_scan / log_item_view  →  Redis list  →  (flush worker)  →  Postgres bulk insert

Fallback: if Redis is unavailable, write directly to Postgres so we never lose data.

Read path: aggregate queries hit Postgres directly (Redis is write-only buffer).
"""
import json
import logging
import uuid
from datetime import datetime, timezone, timedelta

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, distinct

from app.core.redis import get_redis
from app.core import metrics
from app.db.session import AsyncSessionLocal
from app.models.analytics import AnalyticsScan, AnalyticsItemView
from app.models.menu import MenuItem

logger = logging.getLogger(__name__)

# Redis list keys — the flush worker reads from these
SCANS_KEY = "analytics:scans"
ITEM_VIEWS_KEY = "analytics:item_views"

# ─── Dedup window ─────────────────────────────────────────────────
# One scan per (branch, visitor) is counted within this window.
# Picked at 30 minutes to absorb:
#   • page reloads & soft navigations (language switch, query-param changes)
#   • the same diner reopening the tab after a brief detour
#   • client-side dedup gaps (sessionStorage cleared, multiple tabs, etc.)
# Short enough that a customer scanning the same QR for a new visit later
# in the day still registers as a fresh scan.
SCAN_DEDUP_TTL_SECONDS = 1800
SCAN_DEDUP_KEY_PREFIX = "scan-dedup:"


# ─── Write events ─────────────────────────────────────────────────

async def log_scan(
    branch_id: uuid.UUID,
    ip_hash: str,
    user_agent: str,
    visitor_id: str | None = None,
    session_id: str | None = None,
    language: str | None = None,
    referrer: str | None = None,
) -> None:
    """
    Buffer a scan event. Writes to Redis (fast), falls back to direct
    DB write if Redis is unavailable.

    Server-side dedup: collapses repeated scans from the same visitor on
    the same branch within `SCAN_DEDUP_TTL_SECONDS` into a single recorded
    scan. The client also dedups via sessionStorage, but that storage is
    fragile (cleared on tab close, separate per-tab, lost in incognito),
    so the authoritative dedup lives here. Falls back to ip_hash when the
    client didn't send a visitor_id (e.g., localStorage disabled).
    """
    # ── Dedup gate ────────────────────────────────────────────────
    # SET NX with TTL: only the first call within the window acquires the
    # key; subsequent calls return False and we skip the write. On any
    # Redis error we fail open (record the scan) — over-counting briefly
    # during a Redis outage is better than under-counting silently.
    dedup_id = visitor_id or ip_hash
    dedup_key = f"{SCAN_DEDUP_KEY_PREFIX}{branch_id}:{dedup_id}"
    try:
        redis = get_redis()
        acquired = await redis.set(
            dedup_key, "1", nx=True, ex=SCAN_DEDUP_TTL_SECONDS
        )
        metrics.incr_redis()
        if not acquired:
            return  # already counted within the dedup window
    except Exception as e:
        logger.debug("Scan dedup check failed, proceeding without dedup: %s", e)
    event = {
        "branch_id": str(branch_id),
        "ip_hash": ip_hash,
        "user_agent": user_agent,
        "visitor_id": visitor_id,
        "session_id": session_id,
        "language": language,
        "referrer": referrer,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    try:
        redis = get_redis()
        await redis.rpush(SCANS_KEY, json.dumps(event))
        metrics.incr_redis()
    except Exception as e:
        logger.warning("Redis push failed for scan, falling back to DB: %s", e)
        await _write_scan_direct(event)


async def log_item_view(
    branch_id: uuid.UUID,
    item_id: uuid.UUID,
    visitor_id: str | None = None,
    session_id: str | None = None,
    language: str | None = None,
) -> None:
    """
    Buffer an item view event. Writes to Redis (fast), falls back to direct
    DB write if Redis is unavailable.
    """
    event = {
        "branch_id": str(branch_id),
        "item_id": str(item_id),
        "visitor_id": visitor_id,
        "session_id": session_id,
        "language": language,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    try:
        redis = get_redis()
        await redis.rpush(ITEM_VIEWS_KEY, json.dumps(event))
        metrics.incr_redis()
    except Exception as e:
        logger.warning("Redis push failed for item view, falling back to DB: %s", e)
        await _write_item_view_direct(event)


# ─── Direct DB fallback writers (used when Redis is unavailable) ──

async def _write_scan_direct(event: dict) -> None:
    """Last-resort path: direct DB write when Redis is down."""
    try:
        async with AsyncSessionLocal() as db:
            scan = AnalyticsScan(
                branch_id=uuid.UUID(event["branch_id"]),
                ip_hash=event.get("ip_hash"),
                user_agent=event.get("user_agent"),
                visitor_id=event.get("visitor_id"),
                session_id=event.get("session_id"),
                language=event.get("language"),
                referrer=event.get("referrer"),
                created_at=datetime.fromisoformat(event["created_at"]),
            )
            db.add(scan)
            await db.commit()
    except Exception:
        logger.exception("Direct DB write failed for scan event")


async def _write_item_view_direct(event: dict) -> None:
    """Last-resort path: direct DB write when Redis is down."""
    try:
        async with AsyncSessionLocal() as db:
            view = AnalyticsItemView(
                branch_id=uuid.UUID(event["branch_id"]),
                item_id=uuid.UUID(event["item_id"]),
                visitor_id=event.get("visitor_id"),
                session_id=event.get("session_id"),
                language=event.get("language"),
                created_at=datetime.fromisoformat(event["created_at"]),
            )
            db.add(view)
            await db.commit()
    except Exception:
        logger.exception("Direct DB write failed for item view event")


# ─── Read aggregates ──────────────────────────────────────────────

async def get_total_scans(
    db: AsyncSession,
    branch_id: uuid.UUID,
) -> int:
    result = await db.execute(
        select(func.count()).where(AnalyticsScan.branch_id == branch_id)
    )
    return result.scalar_one()


async def get_visitor_summary(
    db: AsyncSession,
    branch_id: uuid.UUID,
) -> dict:
    """Unique vs returning visitors based on visitor_id."""
    total = await get_total_scans(db, branch_id)

    unique_result = await db.execute(
        select(func.count(distinct(AnalyticsScan.visitor_id)))
        .where(
            AnalyticsScan.branch_id == branch_id,
            AnalyticsScan.visitor_id.isnot(None),
        )
    )
    unique = unique_result.scalar_one()

    # Returning = visitor_ids that appear more than once
    subq = (
        select(AnalyticsScan.visitor_id)
        .where(
            AnalyticsScan.branch_id == branch_id,
            AnalyticsScan.visitor_id.isnot(None),
        )
        .group_by(AnalyticsScan.visitor_id)
        .having(func.count() > 1)
        .subquery()
    )
    returning_result = await db.execute(select(func.count()).select_from(subq))
    returning = returning_result.scalar_one()

    return {
        "total_scans": total,
        "unique_visitors": unique,
        "returning_visitors": returning,
    }


async def get_scans_last_7_days(
    db: AsyncSession,
    branch_id: uuid.UUID,
) -> list[dict]:
    seven_days_ago = datetime.now(timezone.utc) - timedelta(days=7)
    result = await db.execute(
        select(
            func.date(AnalyticsScan.created_at).label("date"),
            func.count().label("count"),
        )
        .where(
            AnalyticsScan.branch_id == branch_id,
            AnalyticsScan.created_at >= seven_days_ago,
        )
        .group_by(func.date(AnalyticsScan.created_at))
        .order_by(func.date(AnalyticsScan.created_at))
    )
    return [{"date": str(row.date), "count": row.count} for row in result.all()]


async def get_scans_by_period(
    db: AsyncSession,
    branch_id: uuid.UUID,
    days: int = 7,
) -> list[dict]:
    """Daily scan counts for the given period (7/14/30/90 days)."""
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    result = await db.execute(
        select(
            func.date(AnalyticsScan.created_at).label("date"),
            func.count().label("count"),
        )
        .where(
            AnalyticsScan.branch_id == branch_id,
            AnalyticsScan.created_at >= cutoff,
        )
        .group_by(func.date(AnalyticsScan.created_at))
        .order_by(func.date(AnalyticsScan.created_at))
    )
    return [{"date": str(row.date), "count": row.count} for row in result.all()]


async def get_peak_hours(
    db: AsyncSession,
    branch_id: uuid.UUID,
    days: int = 30,
) -> list[dict]:
    """Scan count grouped by hour of day (0-23). Uses last N days of data."""
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    result = await db.execute(
        select(
            func.extract("hour", AnalyticsScan.created_at).label("hour"),
            func.count().label("count"),
        )
        .where(
            AnalyticsScan.branch_id == branch_id,
            AnalyticsScan.created_at >= cutoff,
        )
        .group_by(func.extract("hour", AnalyticsScan.created_at))
        .order_by(func.extract("hour", AnalyticsScan.created_at))
    )
    return [{"hour": int(row.hour), "count": row.count} for row in result.all()]


async def get_referrer_breakdown(
    db: AsyncSession,
    branch_id: uuid.UUID,
    days: int = 30,
) -> list[dict]:
    """Top referrer sources. Groups by referrer domain, last N days."""
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    result = await db.execute(
        select(
            AnalyticsScan.referrer,
            func.count().label("count"),
        )
        .where(
            AnalyticsScan.branch_id == branch_id,
            AnalyticsScan.created_at >= cutoff,
            AnalyticsScan.referrer.isnot(None),
            AnalyticsScan.referrer != "",
        )
        .group_by(AnalyticsScan.referrer)
        .order_by(func.count().desc())
        .limit(10)
    )
    rows = result.all()
    total = sum(r.count for r in rows) or 1
    return [
        {
            "referrer": row.referrer or "Direct / QR",
            "count": row.count,
            "percentage": round((row.count / total) * 100, 1),
        }
        for row in rows
    ]


async def get_top_items(
    db: AsyncSession,
    branch_id: uuid.UUID,
    limit: int = 10,
) -> list[dict]:
    # Step 1 — aggregate by item_id only, no name in GROUP BY
    counts_result = await db.execute(
        select(
            AnalyticsItemView.item_id,
            func.count().label("view_count"),
        )
        .where(AnalyticsItemView.branch_id == branch_id)
        .group_by(AnalyticsItemView.item_id)
        .order_by(func.count().desc())
        .limit(limit)
    )
    rows = counts_result.all()

    if not rows:
        return []

    # Step 2 — fetch names for those item_ids in one query
    item_ids = [row.item_id for row in rows]
    names_result = await db.execute(
        select(MenuItem.id, MenuItem.name)
        .where(MenuItem.id.in_(item_ids))
    )
    names_map = {
        row.id: (
            row.name.get("en", "") if isinstance(row.name, dict)
            else str(row.name)
        )
        for row in names_result.all()
    }

    # Step 3 — combine, preserving order from Step 1
    return [
        {
            "item_id": row.item_id,
            "item_name": names_map.get(row.item_id, "Unknown"),
            "view_count": row.view_count,
        }
        for row in rows
    ]


async def get_total_item_views(
    db: AsyncSession,
    branch_id: uuid.UUID,
) -> int:
    result = await db.execute(
        select(func.count()).where(AnalyticsItemView.branch_id == branch_id)
    )
    return result.scalar_one()


async def get_language_breakdown(
    db: AsyncSession,
    branch_id: uuid.UUID,
) -> list[dict]:
    """Shows which languages customers are browsing in."""
    total_result = await db.execute(
        select(func.count())
        .where(
            AnalyticsScan.branch_id == branch_id,
            AnalyticsScan.language.isnot(None),
        )
    )
    total = total_result.scalar_one() or 1  # avoid division by zero

    result = await db.execute(
        select(
            AnalyticsScan.language,
            func.count().label("count"),
        )
        .where(
            AnalyticsScan.branch_id == branch_id,
            AnalyticsScan.language.isnot(None),
        )
        .group_by(AnalyticsScan.language)
        .order_by(func.count().desc())
    )
    return [
        {
            "language": row.language,
            "count": row.count,
            "percentage": round((row.count / total) * 100, 1),
        }
        for row in result.all()
    ]
