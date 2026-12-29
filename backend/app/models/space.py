"""Espacio privado compartido por los dos miembros."""
import uuid
from datetime import datetime, timezone
from typing import TYPE_CHECKING

from sqlalchemy import String, DateTime, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.album import Album
    from app.models.memory import Memory
    from app.models.space_member import SpaceMember
    from app.models.user import User


class Space(Base):
    __tablename__ = "spaces"

    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True,
        default=uuid.uuid4
    )

    name: Mapped[str] = mapped_column(
        String(100),
        default="Nuestro Universo",
        nullable=False
    )

    created_by_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    creator: Mapped["User"] = relationship(
        back_populates="created_spaces",
        foreign_keys=[created_by_id]
    )

    members: Mapped[list["SpaceMember"]] = relationship(
        back_populates="space",
        cascade="all, delete-orphan"
    )

    memories: Mapped[list["Memory"]] = relationship(
        back_populates="space",
        cascade="all, delete-orphan"
    )

    albums: Mapped[list["Album"]] = relationship(
        back_populates="space",
        cascade="all, delete-orphan"
    )