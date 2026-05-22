import asyncio
from logging.config import fileConfig
from urllib.parse import urlparse, urlunparse
import ssl

from sqlalchemy.ext.asyncio import create_async_engine
from alembic import context
from app.core.config import settings
from app.db.base_class import Base
from app.db import base  # noqa: F401 — triggers all model imports for Alembic

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = Base.metadata

# 1. Switch to asyncpg driver
raw_url = settings.DATABASE_URL.replace("postgresql://", "postgresql+asyncpg://")

# 2. Strip ALL query parameters from the URL — asyncpg chokes on libpq params
#    (sslmode, channel_binding, connect_timeout, etc.)
parsed = urlparse(raw_url)
# Rebuild URL with no query string
DATABASE_URL = urlunparse(parsed._replace(query=""))


def run_migrations_offline() -> None:
    context.configure(
        url=DATABASE_URL,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


async def run_migrations_online() -> None:
    # 3. Neon requires SSL — pass it the way asyncpg accepts
    #    ssl.create_default_context() = verify server certs (like sslmode=require/verify-full)
    ssl_context = ssl.create_default_context()
    
    connectable = create_async_engine(
        DATABASE_URL,
        connect_args={"ssl": ssl_context},
    )
    async with connectable.connect() as connection:
        await connection.run_sync(do_run_migrations)
    await connectable.dispose()


def do_run_migrations(connection):
    context.configure(connection=connection, target_metadata=target_metadata)
    with context.begin_transaction():
        context.run_migrations()


def run_async_migrations():
    asyncio.run(run_migrations_online())


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_async_migrations()