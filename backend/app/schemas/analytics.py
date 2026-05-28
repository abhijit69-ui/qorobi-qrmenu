import uuid
from datetime import datetime
from pydantic import BaseModel


class ItemViewPayload(BaseModel):
    branch_id: uuid.UUID
    item_id: uuid.UUID
    visitor_id: str | None = None
    session_id: str | None = None
    language: str | None = None


class ScanPayload(BaseModel):
    """Client-side scan beacon payload.

    Posted by the public menu page once per browsing session (per branch),
    after hydration. Lets us capture the customer's real visitor_id /
    session_id (which only exist client-side) while the backend reads the
    real customer IP / User-Agent / Referer from the actual HTTP request.

    All fields except branch_id are optional — beacons should never fail.
    """

    branch_id: uuid.UUID
    visitor_id: str | None = None
    session_id: str | None = None
    language: str | None = None
    referrer: str | None = None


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


class PeakHour(BaseModel):
    hour: int
    count: int


class ReferrerBreakdown(BaseModel):
    referrer: str
    count: int
    percentage: float


class AnalyticsDashboardResponse(BaseModel):
    total_scans: int
    unique_visitors: int
    returning_visitors: int | None = None  # None = gated (Starter)
    scans_by_period: list[ScanSummary]
    top_items: list[ItemViewSummary]
    total_item_views: int
    language_breakdown: list[LanguageBreakdown] | None = None  # None = gated
    peak_hours: list[PeakHour] | None = None  # None = gated
    referrer_breakdown: list[ReferrerBreakdown] | None = None  # None = gated
    days: int  # which period was requested