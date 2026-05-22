from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base_class import Base


class Owner(Base):
    __tablename__ = "owners"

    # Clerk's user ID — this IS the identity, not our UUID
    clerk_user_id: Mapped[str] = mapped_column(String, unique=True, nullable=False, index=True)
    email: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    full_name: Mapped[str | None] = mapped_column(String, nullable=True)

    # Relationships
    businesses: Mapped[list["Business"]] = relationship(back_populates="owner", cascade="all, delete-orphan")