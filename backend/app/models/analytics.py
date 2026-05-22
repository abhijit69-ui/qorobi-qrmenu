import uuid
from datetime import datetime
from sqlalchemy import String, Text, ForeignKey, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base_class import Base


class AnalyticsScan(Base):
    __tablename__ = "analytics_scans"

    branch_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("branches.id", ondelete="CASCADE"), nullable=False, index=True)
    ip_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)   # hashed for privacy
    user_agent: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Relationships
    branch: Mapped["Branch"] = relationship(back_populates="analytics_scans")


class AnalyticsItemView(Base):
    __tablename__ = "analytics_item_views"

    branch_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("branches.id", ondelete="CASCADE"), nullable=False, index=True)
    item_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("menu_items.id", ondelete="CASCADE"), nullable=False, index=True)

    # Relationships
    item: Mapped["MenuItem"] = relationship(back_populates="item_views")