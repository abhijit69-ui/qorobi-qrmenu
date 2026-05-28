"""Simple Redis sliding-window rate limiter for public endpoints.

Uses a Redis counter with TTL (fixed-window approximation).
Falls back silently if Redis is unavailable — never blocks legitimate traffic
due to a Redis outage.

Usage:
    from app.core.rate_limit import rate_limit

    @router.get("/menu/{slug}")
    async def get_menu(request: Request, ...):
        await rate_limit(request, limit=60, window=60)  # 60 req/min per IP
"""
from __future__ import annotations

import logging
from fastapi import HTTPException, Request, status

logger = logging.getLogger(__name__)

_RATE_LIMIT_PREFIX = "rl:"


async def rate_limit(request: Request, limit: int, window: int) -> None:
    """Raise HTTP 429 if the caller exceeds `limit` requests per `window` seconds.

    Key is scoped to (IP, path) so different endpoints have independent counters.
    Falls back silently on Redis errors.
    """
    from app.core.redis import get_redis

    ip = (
        request.headers.get("x-forwarded-for", "").split(",")[0].strip()
        or (request.client.host if request.client else "unknown")
    )
    key = f"{_RATE_LIMIT_PREFIX}{ip}:{request.url.path}"

    try:
        redis = get_redis()
        count = await redis.incr(key)
        if count == 1:
            await redis.expire(key, window)
        if count > limit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many requests. Please slow down.",
                headers={"Retry-After": str(window)},
            )
    except HTTPException:
        raise
    except Exception:
        # Redis unavailable — fail open, log warning
        logger.warning("Rate limiter Redis error, skipping check for %s", ip)
