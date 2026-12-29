"""Recuerdo: autor, título, lugar, descripción, fecha del recuerdo."""
import uuid
from datetime import datetime, timezone
from typing import TYPE_CHECKING

from sqlalchemy import (
    String,
    Text,
    DateTime,
    ForeignKey
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.album_memory import AlbumMemory
    from app.models.photo import Photo
    from app.models.space import Space
    from app.models.user import User


class Memory(Base):
    __tablename__ = "memories"

    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True,
        default=uuid.uuid4
    )

    space_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("spaces.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    author_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False
    )

    title: Mapped[str] = mapped_column(
        String(150),
        nullable=False
    )

    description: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    place: Mapped[str | None] = mapped_column(
        String(200),
        nullable=True
    )

    happened_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    space: Mapped["Space"] = relationship(
        back_populates="memories"
    )

    author: Mapped["User"] = relationship(
        back_populates="memories"
    )

    photos: Mapped[list["Photo"]] = relationship(
        back_populates="memory",
        cascade="all, delete-orphan"
    )

    album_links: Mapped[list["AlbumMemory"]] = relationship(
        back_populates="memory",
        cascade="all, delete-orphan"
    )