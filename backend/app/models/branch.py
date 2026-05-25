import uuid
from sqlalchemy import String, ForeignKey, Boolean
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base_class import Base


class Branch(Base):
    __tablename__ = "branches"

    business_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False, index=True)

    name: Mapped[str] = mapped_column(String(255), nullable=False)           # "Orchard Rd"
    slug: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)  # "brew-house-orchard"
    slug_locked: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)        # locks after first QR download

    # Branding
    logo_url: Mapped[str | None] = mapped_column(String, nullable=True)
    theme_color: Mapped[str] = mapped_column(String(7), default="#000000", nullable=False)   # hex color

    # Location info (useful for SEA/UAE multi-branch)
    address: Mapped[str | None] = mapped_column(String(500), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(30), nullable=True)
    email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    website: Mapped[str | None] = mapped_column(String(500), nullable=True)
    currency: Mapped[str] = mapped_column(String(3), default="USD", nullable=False)          # ISO 4217
    timezone: Mapped[str] = mapped_column(String(50), default="Asia/Singapore", nullable=False)

    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Relationships
    business: Mapped["Business"] = relationship(back_populates="branches")
    categories: Mapped[list["Category"]] = relationship(back_populates="branch", cascade="all, delete-orphan")
    analytics_scans: Mapped[list["AnalyticsScan"]] = relationship(back_populates="branch", cascade="all, delete-orphan")