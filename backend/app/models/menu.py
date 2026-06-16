import uuid
from decimal import Decimal
from sqlalchemy import String, Text, ForeignKey, Boolean, Integer, Numeric, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base_class import Base


class Category(Base):
    __tablename__ = "categories"

    branch_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("branches.id", ondelete="CASCADE"), nullable=False, index=True)
    name: Mapped[dict] = mapped_column(JSON, nullable=False)
    # {"en": "Starters", "th": "อาหารเรียกน้ำย่อย", "ar": "المقبلات"}
    display_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Relationships
    branch: Mapped["Branch"] = relationship(back_populates="categories")
    items: Mapped[list["MenuItem"]] = relationship(back_populates="category", cascade="all, delete-orphan")


class MenuItem(Base):
    __tablename__ = "menu_items"

    category_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("categories.id", ondelete="CASCADE"), nullable=False, index=True)
    name: Mapped[dict] = mapped_column(JSON, nullable=False)
    # {"en": "Grilled Salmon", "th": "แซลมอนย่าง", "ar": "سلمون مشوي"}
    description: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    # {"en": "Fresh atlantic salmon...", "th": "..."}
    price: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    image_url: Mapped[str | None] = mapped_column(String, nullable=True)
    is_available: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    prep_time_min: Mapped[int | None] = mapped_column(Integer, nullable=True)
    tags: Mapped[list | None] = mapped_column(JSON, nullable=True)
    tax_percent: Mapped[Decimal] = mapped_column(Numeric(5, 2), default=0.0, nullable=False)
    deal_price: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    deal_label: Mapped[str | None] = mapped_column(String, nullable=True)
    deal_active: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # Relationships
    category: Mapped["Category"] = relationship(back_populates="items")
    item_views: Mapped[list["AnalyticsItemView"]] = relationship(back_populates="item", cascade="all, delete-orphan")