"""Usuario: email, nombre visible, hash de contraseña, estado y fechas."""
import uuid
from datetime import datetime, timezone
from typing import TYPE_CHECKING

from sqlalchemy import String, Boolean, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.comment import Comment
    from app.models.memory import Memory
    from app.models.space import Space
    from app.models.space_member import SpaceMember


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True,
        default=uuid.uuid4
    )

    name: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    email: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        index=True,
        nullable=False
    )

    password_hash: Mapped[str] = mapped_column(
        String(255),
        nullable=False
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    memberships: Mapped[list["SpaceMember"]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan"
    )

    memories: Mapped[list["Memory"]] = relationship(
        back_populates="author"
    )

    comments: Mapped[list["Comment"]] = relationship(
        back_populates="author"
    )

    created_spaces: Mapped[list["Space"]] = relationship(
        back_populates="creator",
        foreign_keys="Space.created_by_id"
    )