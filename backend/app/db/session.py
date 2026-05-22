import ssl
from urllib.parse import urlparse, urlunparse
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from app.core.config import settings

# Same fix as env.py — strip query params, handle SSL manually
raw_url = settings.DATABASE_URL.replace("postgresql://", "postgresql+asyncpg://")
parsed = urlparse(raw_url)
DATABASE_URL = urlunparse(parsed._replace(query=""))

ssl_context = ssl.create_default_context()

engine = create_async_engine(
    DATABASE_URL,
    connect_args={"ssl": ssl_context},
    echo=settings.is_dev,
    pool_pre_ping=True,
    pool_size=5,
    max_overflow=10,
)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)