import uuid
import enum
from datetime import datetime
from decimal import Decimal
from sqlalchemy import String, Text, ForeignKey, Integer, Numeric, Enum as SAEnum, JSON, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base_class import Base


class OrderStatus(str, enum.Enum):
    pending_verification = "pending_verification"   # placed, awaiting cashier
    accepted = "accepted"                           # cashier confirmed payment
    preparing = "preparing"                         # kitchen working on it
    ready = "ready"                                 # ready for pickup/serving
    served = "served"                               # delivered to customer
    canceled = "canceled"                           # rejected or expired


class Order(Base):
    __tablename__ = "orders"

    branch_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("branches.id", ondelete="CASCADE"), nullable=False, index=True)
    short_code: Mapped[str] = mapped_column(String(10), nullable=False, index=True)   # e.g. "A7K29" — human-readable
    order_number: Mapped[str] = mapped_column(String(20), nullable=False)              # e.g. "TBH-0042" — sequential
    table_number: Mapped[str | None] = mapped_column(String(50), nullable=True)
    status: Mapped[OrderStatus] = mapped_column(SAEnum(OrderStatus, name="orderstatus"), default=OrderStatus.pending_verification, nullable=False)
    special_instructions: Mapped[str | None] = mapped_column(Text, nullable=True)
    total_amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    items_snapshot: Mapped[dict] = mapped_column(JSON, nullable=False)                # frozen copy at order time
    customer_ip: Mapped[str | None] = mapped_column(String(45), nullable=True, index=True)  # IPv4 or IPv6
    idempotency_key: Mapped[str | None] = mapped_column(String(64), nullable=True, index=True)
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True, index=True)  # auto-cancel deadline

    # Relationships
    branch: Mapped["Branch"] = relationship(back_populates="orders")
    items: Mapped[list["OrderItem"]] = relationship(back_populates="order", cascade="all, delete-orphan")


class OrderItem(Base):
    __tablename__ = "order_items"

    order_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True)
    menu_item_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("menu_items.id", ondelete="SET NULL"), nullable=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)        # snapshot at order time
    price: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False) # snapshot at order time
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    special_instructions: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Relationships
    order: Mapped["Order"] = relationship(back_populates="items")
