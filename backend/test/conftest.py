"""
Test fixtures for Qorobi backend.

Strategy:
- Uses SQLite async (in-memory) for test DB — fast, no external deps
- Overrides get_db to use test session
- Overrides get_current_owner to bypass Clerk JWT verification
- Mocks Redis to avoid hitting Upstash during tests
"""
import uuid
from decimal import Decimal
from unittest.mock import AsyncMock, patch

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.db.base_class import Base
from app.models.owner import Owner
from app.models.business import Business, SubscriptionPlan, SubscriptionStatus
from app.models.branch import Branch
from app.models.menu import Category, MenuItem
from app.core.dependencies import get_db, get_current_owner
from app.main import app


# ─── Test DB (SQLite async in-memory) ─────────────────────────────

TEST_DATABASE_URL = "sqlite+aiosqlite:///file::memory:?cache=shared&uri=true"

engine = create_async_engine(TEST_DATABASE_URL, echo=False)
TestSessionLocal = async_sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)


@pytest.fixture(autouse=True)
async def setup_db():
    """Create all tables before each test, drop after."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


async def override_get_db():
    async with TestSessionLocal() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise


# ─── Mock Auth ─────────────────────────────────────────────────────

_test_owner: Owner | None = None


async def override_get_current_owner():
    """Returns the test owner without JWT verification."""
    return _test_owner


# ─── Apply overrides ──────────────────────────────────────────────

app.dependency_overrides[get_db] = override_get_db
app.dependency_overrides[get_current_owner] = override_get_current_owner


# ─── Mock Redis ───────────────────────────────────────────────────

@pytest.fixture(autouse=True)
def mock_clerk_http():
    """Prevent real HTTP calls to Clerk API during tests."""
    with patch("app.services.billing_service.httpx.AsyncClient") as mock_client_cls:
        mock_response = AsyncMock()
        mock_response.status_code = 200
        mock_client_instance = AsyncMock()
        mock_client_instance.__aenter__ = AsyncMock(return_value=mock_client_instance)
        mock_client_instance.__aexit__ = AsyncMock(return_value=False)
        mock_client_instance.patch = AsyncMock(return_value=mock_response)
        mock_client_cls.return_value = mock_client_instance
        yield mock_client_cls


@pytest.fixture(autouse=True)
def mock_redis():
    """Mock Redis so tests don't hit Upstash.

    Patches every module that does `from app.core.redis import get_redis`
    at top level — Python copies the symbol into each module's namespace,
    so patching only `app.core.redis.get_redis` wouldn't catch them.

    The mock returns sensible defaults:
    - `set(key, value, nx=True, ex=N)` returns True (lock acquired)
    - `delete(key)` returns 1 (one key deleted)
    - `rpush` / `lpop` are stubbed for analytics buffering tests

    Individual tests can override per-call return values via
    `mock.set.return_value = ...` etc.
    """
    mock = AsyncMock()
    mock.rpush = AsyncMock(return_value=1)
    mock.lpop = AsyncMock(return_value=None)
    mock.ping = AsyncMock(return_value=True)
    mock.set = AsyncMock(return_value=True)        # SET NX succeeds (no duplicate)
    mock.delete = AsyncMock(return_value=1)        # DEL returns count of removed keys
    with patch("app.core.redis.get_redis", return_value=mock):
        with patch("app.services.analytics_service.get_redis", return_value=mock):
            with patch("app.api.v1.endpoints.webhooks.get_redis", return_value=mock):
                yield mock


# ─── HTTP Client ──────────────────────────────────────────────────

@pytest.fixture
async def client():
    """Async test client for making requests to the app."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


@pytest.fixture
async def db_session():
    """Provide a raw DB session for tests that need direct data setup."""
    async with TestSessionLocal() as session:
        yield session


# ─── Seed Data Fixtures ───────────────────────────────────────────

@pytest.fixture
async def owner():
    """Create and set a test owner as the authenticated user."""
    global _test_owner
    async with TestSessionLocal() as db:
        o = Owner(
            id=uuid.uuid4(),
            clerk_user_id="clerk_test_user_123",
            email="test@qorobi.io",
            full_name="Test Owner",
        )
        db.add(o)
        await db.commit()
        await db.refresh(o)
    _test_owner = o
    yield o
    _test_owner = None


@pytest.fixture
async def other_owner():
    """A second owner for testing ownership isolation."""
    async with TestSessionLocal() as db:
        o = Owner(
            id=uuid.uuid4(),
            clerk_user_id="clerk_other_user_456",
            email="other@qorobi.io",
            full_name="Other Owner",
        )
        db.add(o)
        await db.commit()
        await db.refresh(o)
    return o


@pytest.fixture
async def business(owner):
    """Create a business under the test owner."""
    async with TestSessionLocal() as db:
        b = Business(
            id=uuid.uuid4(),
            owner_id=owner.id,
            name="Test Restaurant",
            subscription_plan=SubscriptionPlan.growth,
            subscription_status=SubscriptionStatus.active,
        )
        db.add(b)
        await db.commit()
        await db.refresh(b)
    return b


@pytest.fixture
async def branch(business):
    """Create a branch under the test business."""
    async with TestSessionLocal() as db:
        br = Branch(
            id=uuid.uuid4(),
            business_id=business.id,
            name="Main Branch",
            slug="test-branch",
            theme_color="#7C3AED",
            currency="THB",
            timezone="Asia/Bangkok",
            is_active=True,
        )
        db.add(br)
        await db.commit()
        await db.refresh(br)
    return br


@pytest.fixture
async def inactive_branch(business):
    """An inactive branch — should not appear in public endpoints."""
    async with TestSessionLocal() as db:
        br = Branch(
            id=uuid.uuid4(),
            business_id=business.id,
            name="Closed Branch",
            slug="closed-branch",
            theme_color="#000000",
            is_active=False,
        )
        db.add(br)
        await db.commit()
        await db.refresh(br)
    return br


@pytest.fixture
async def category(branch):
    """Create a category with multilingual name."""
    async with TestSessionLocal() as db:
        c = Category(
            id=uuid.uuid4(),
            branch_id=branch.id,
            name={"en": "Starters", "th": "อาหารเรียกน้ำย่อย"},
            display_order=0,
            is_active=True,
        )
        db.add(c)
        await db.commit()
        await db.refresh(c)
    return c


@pytest.fixture
async def menu_item(category):
    """Create a menu item with multilingual fields."""
    async with TestSessionLocal() as db:
        item = MenuItem(
            id=uuid.uuid4(),
            category_id=category.id,
            name={"en": "Spring Rolls", "th": "ปอเปี๊ยะทอด"},
            description={"en": "Crispy vegetable rolls", "th": "ปอเปี๊ยะผักกรอบ"},
            price=Decimal("120.00"),
            is_available=True,
            display_order=0,
            prep_time_min=10,
            tags=["vegetarian", "popular"],
            tax_percent=Decimal("7.00"),
        )
        db.add(item)
        await db.commit()
        await db.refresh(item)
    return item
