"""
Redis connection management using a shared connection pool.

We use the connection pool (not raw connections) so that all parts
of the app share the same TCP connections. Upstash free tier has
limited concurrent connections, so this is important.
"""
import logging
from redis.asyncio import Redis, ConnectionPool

from app.core.config import settings

logger = logging.getLogger(__name__)

_pool: ConnectionPool | None = None


def get_redis() -> Redis:
    """
    Returns a Redis client using the shared connection pool.
    Lazy-initializes the pool on first call.
    """
    global _pool
    if _pool is None:
        _pool = ConnectionPool.from_url(
            settings.REDIS_URL,
            max_connections=20,
            decode_responses=True,  # auto-decode bytes -> str
            socket_timeout=5,
            socket_connect_timeout=5,
            retry_on_timeout=True,
        )
        logger.info("Redis connection pool initialized")
    return Redis(connection_pool=_pool)


async def close_redis() -> None:
    """Close all pooled connections — call during app shutdown."""
    global _pool
    if _pool is not None:
        await _pool.disconnect()
        _pool = None
        logger.info("Redis connection pool closed")


async def ping() -> bool:
    """Health check — returns True if Redis is reachable."""
    try:
        redis = get_redis()
        return await redis.ping()  # pyrefly: ignore
    except Exception as e:
        logger.warning("Redis ping failed: %s", e)
        return False
