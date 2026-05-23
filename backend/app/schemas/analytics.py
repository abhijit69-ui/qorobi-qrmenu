import uuid
from datetime import datetime
from pydantic import BaseModel


class ItemViewPayload(BaseModel):
    branch_id: uuid.UUID
    item_id: uuid.UUID
    visitor_id: str | None = None
    session_id: str | None = None
    language: str | None = None


class ScanSummary(BaseModel):
    date: str
    count: int


class ItemViewSummary(BaseModel):
    item_id: uuid.UUID
    item_name: str
    view_count: int


class LanguageBreakdown(BaseModel):
    language: str
    count: int
    percentage: float


class VisitorSummary(BaseModel):
    total_scans: int
    unique_visitors: int
    returning_visitors: int


class AnalyticsDashboardResponse(BaseModel):
    total_scans: int
    unique_visitors: int
    returning_visitors: int
    scans_last_7_days: list[ScanSummary]
    top_items: list[ItemViewSummary]
    total_item_views: int
    language_breakdown: list[LanguageBreakdown]