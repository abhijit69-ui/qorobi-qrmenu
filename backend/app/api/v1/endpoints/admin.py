"""Internal admin endpoints — platform-wide metrics and business overview.

Gated by ADMIN_EMAILS env var (comma-separated list of allowed emails).
Returns 403 for any authenticated user not in the list.
"""
from __future__ import annotations

import logging
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.config import settings
from app.core.dependencies import get_current_owner, get_db
from app.models.owner import Owner
from app.models.business import Business, SubscriptionStatus, SubscriptionPlan
from app.models.branch import Branch
from app.models.order import Order

router = APIRouter()
logger = logging.getLogger(__name__)


def _require_admin(owner: Owner) -> None:
    allowed = {e.strip().lower() for e in settings.ADMIN_EMAILS.split(",") if e.strip()}
    if not allowed or owner.email.lower() not in allowed:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")


@router.get("/admin/stats")
async def admin_stats(
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """Platform-wide stats for internal monitoring."""
    _require_admin(current_owner)

    total_businesses = (await db.execute(select(func.count()).select_from(Business))).scalar_one()
    total_branches = (await db.execute(select(func.count()).select_from(Branch))).scalar_one()
    total_orders = (await db.execute(select(func.count()).select_from(Order))).scalar_one()

    # Subscription breakdown
    sub_counts: dict[str, int] = {}
    rows = await db.execute(
        select(Business.subscription_status, func.count())
        .group_by(Business.subscription_status)
    )
    for status_val, count in rows.all():
        sub_counts[status_val.value if hasattr(status_val, "value") else str(status_val)] = count

    plan_counts: dict[str, int] = {}
    rows = await db.execute(
        select(Business.subscription_plan, func.count())
        .where(Business.subscription_plan.isnot(None))
        .group_by(Business.subscription_plan)
    )
    for plan_val, count in rows.all():
        plan_counts[plan_val.value if hasattr(plan_val, "value") else str(plan_val)] = count

    return {
        "total_businesses": total_businesses,
        "total_branches": total_branches,
        "total_orders": total_orders,
        "subscription_status_breakdown": sub_counts,
        "plan_breakdown": plan_counts,
    }


@router.get("/admin/businesses")
async def admin_list_businesses(
    limit: int = 50,
    offset: int = 0,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    """List all businesses with subscription state."""
    _require_admin(current_owner)

    result = await db.execute(
        select(Business, Owner)
        .join(Owner, Business.owner_id == Owner.id)
        .order_by(Business.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    rows = result.all()

    return [
        {
            "id": str(biz.id),
            "name": biz.name,
            "owner_email": owner.email,
            "subscription_plan": biz.subscription_plan.value if biz.subscription_plan else None,
            "subscription_status": biz.subscription_status.value,
            "paddle_subscription_id": biz.paddle_subscription_id,
            "created_at": biz.created_at.isoformat(),
        }
        for biz, owner in rows
    ]
