import uuid
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_current_owner, get_db
from app.models.owner import Owner
from app.schemas.analytics import AnalyticsDashboardResponse
from app.services import analytics_service, menu_service

router = APIRouter()


@router.get("/branch/{branch_id}", response_model=AnalyticsDashboardResponse)
async def get_branch_analytics(
    branch_id: uuid.UUID,
    current_owner: Owner = Depends(get_current_owner),
    db: AsyncSession = Depends(get_db),
):
    await menu_service.verify_branch_ownership(db, branch_id, current_owner.id)

    visitor_summary = await analytics_service.get_visitor_summary(db, branch_id)

    return AnalyticsDashboardResponse(
        total_scans=visitor_summary["total_scans"],
        unique_visitors=visitor_summary["unique_visitors"],
        returning_visitors=visitor_summary["returning_visitors"],
        scans_last_7_days=await analytics_service.get_scans_last_7_days(db, branch_id),
        top_items=await analytics_service.get_top_items(db, branch_id),
        total_item_views=await analytics_service.get_total_item_views(db, branch_id),
        language_breakdown=await analytics_service.get_language_breakdown(db, branch_id),
    )