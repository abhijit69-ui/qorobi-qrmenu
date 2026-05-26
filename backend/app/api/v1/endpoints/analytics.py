import uuid
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_current_owner, get_db
from app.core.plans import features_for
from app.models.owner import Owner
from app.models.branch import Branch
from app.models.business import Business
from app.schemas.analytics import AnalyticsDashboardResponse
from app.services import analytics_service, menu_service
from sqlalchemy import select

router = APIRouter()

ALLOWED_DAYS = {7, 14, 30, 90}


@router.get("/branch/{branch_id}", response_model=AnalyticsDashboardResponse)
async def get_branch_analytics(
    branch_id: uuid.UUID,
    days: int = Query(default=7, description="Period in days (7/14/30/90)"),
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    await menu_service.verify_branch_ownership(db, branch_id, current_owner.id)

    # Resolve business for plan gating
    result = await db.execute(
        select(Business)
        .join(Branch, Branch.business_id == Business.id)
        .where(Branch.id == branch_id)
    )
    business = result.scalar_one_or_none()
    has_advanced = business and features_for(business).has_advanced_analytics

    # Clamp days: Starter gets max 7, Growth/Pro gets any allowed value
    if not has_advanced:
        days = 7
    elif days not in ALLOWED_DAYS:
        days = 7

    visitor_summary = await analytics_service.get_visitor_summary(db, branch_id)

    # Basic (all plans)
    response = AnalyticsDashboardResponse(
        total_scans=visitor_summary["total_scans"],
        unique_visitors=visitor_summary["unique_visitors"],
        scans_by_period=await analytics_service.get_scans_by_period(db, branch_id, days),
        top_items=await analytics_service.get_top_items(db, branch_id, limit=5 if not has_advanced else 10),
        total_item_views=await analytics_service.get_total_item_views(db, branch_id),
        days=days,
    )

    # Advanced (Growth/Pro only)
    if has_advanced:
        response.returning_visitors = visitor_summary["returning_visitors"]
        response.language_breakdown = await analytics_service.get_language_breakdown(db, branch_id)
        response.peak_hours = await analytics_service.get_peak_hours(db, branch_id, days)
        response.referrer_breakdown = await analytics_service.get_referrer_breakdown(db, branch_id, days)

    return response
