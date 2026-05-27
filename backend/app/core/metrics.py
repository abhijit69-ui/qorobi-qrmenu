"""
Lightweight in-process metrics. No external dependencies.

Tracks:
- redis_commands: approximate count of Redis commands issued
- sse_connections: currently active SSE connections
- analytics_queue_depth: last known LLEN of analytics lists
- flush_latency_ms: last analytics flush duration
- pg_write_latency_ms: last Postgres bulk-insert duration

All values reset on process restart (intentional — this is observability, not billing).
"""
import time
from dataclasses import dataclass, field


@dataclass
class _Metrics:
    redis_commands: int = 0
    sse_connections: int = 0
    analytics_queue_depth: int = 0
    flush_latency_ms: float = 0.0
    pg_write_latency_ms: float = 0.0
    orders_placed: int = 0
    orders_expired: int = 0


_m = _Metrics()


# ─── Redis command tracking ───────────────────────────────────────

def incr_redis(count: int = 1) -> None:
    _m.redis_commands += count


# ─── SSE connections ──────────────────────────────────────────────

def sse_connect() -> None:
    _m.sse_connections += 1


def sse_disconnect() -> None:
    _m.sse_connections = max(0, _m.sse_connections - 1)


# ─── Analytics queue ──────────────────────────────────────────────

def set_queue_depth(depth: int) -> None:
    _m.analytics_queue_depth = depth


def set_flush_latency(ms: float) -> None:
    _m.flush_latency_ms = round(ms, 2)


def set_pg_write_latency(ms: float) -> None:
    _m.pg_write_latency_ms = round(ms, 2)


# ─── Orders ──────────────────────────────────────────────────────

def incr_orders_placed() -> None:
    _m.orders_placed += 1


def incr_orders_expired(count: int = 1) -> None:
    _m.orders_expired += count


# ─── Snapshot ─────────────────────────────────────────────────────

def snapshot() -> dict:
    return {
        "redis_commands_total": _m.redis_commands,
        "sse_connections_active": _m.sse_connections,
        "analytics_queue_depth": _m.analytics_queue_depth,
        "flush_latency_ms": _m.flush_latency_ms,
        "pg_write_latency_ms": _m.pg_write_latency_ms,
        "orders_placed_total": _m.orders_placed,
        "orders_expired_total": _m.orders_expired,
    }
