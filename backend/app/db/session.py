import ssl
from urllib.parse import urlparse, urlunparse
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from app.core.config import settings

# Strip query params from the URL; SSL is handled via connect_args.
raw_url = settings.DATABASE_URL.replace("postgresql://", "postgresql+asyncpg://")
parsed = urlparse(raw_url)
DATABASE_URL = urlunparse(parsed._replace(query=""))

ssl_context = ssl.create_default_context()

engine = create_async_engine(
    DATABASE_URL,
    # statement_cache_size=0 disables asyncpg's prepared-statement cache.
    # Required because DATABASE_URL points at Neon's -pooler endpoint
    # (PgBouncer transaction mode), where cached prepared statements break
    # intermittently with "prepared statement does not exist".
    connect_args={"ssl": ssl_context, "statement_cache_size": 0},
    echo=settings.is_dev,
    # pool_pre_ping issues a lightweight SELECT 1 before each checkout to
    # detect stale connections. This catches most post-suspend drops, but
    # there is a small race window on Neon cold-starts where the ping
    # succeeds and the connection dies before the real query executes.
    pool_pre_ping=True,
    pool_size=5,
    max_overflow=10,
    # Recycle connections after 5 minutes — Neon suspends idle computes
    # after 5 min, so any connection older than that is likely dead.
    # Recycling proactively prevents the asyncpg race that causes
    # ConnectionDoesNotExistError on the first request after a cold start.
    pool_recycle=270,  # 4.5 min — slightly under Neon's 5-min suspend window
)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)