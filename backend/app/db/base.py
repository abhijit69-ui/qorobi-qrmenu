# This file exists solely for Alembic autogenerate
# It imports all models so Alembic can detect table changes
# Do NOT import this file in your app code — import base_class instead

from app.db.base_class import Base  # noqa: F401
from app.models.owner import Owner  # noqa: F401
from app.models.business import Business  # noqa: F401
from app.models.branch import Branch  # noqa: F401
from app.models.menu import Category, MenuItem  # noqa: F401
from app.models.analytics import AnalyticsScan, AnalyticsItemView  # noqa: F401
from app.models.order import Order, OrderItem  # noqa: F401
from app.models.push_subscription import PushSubscription  # noqa: F401