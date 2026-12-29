"""Álbum y relación muchos-a-muchos con recuerdos."""
import uuid
from datetime import datetime, timezone
from typing import TYPE_CHECKING

from sqlalchemy import (
    String,
    Text,
    DateTime,
    ForeignKey,
    UniqueConstraint
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.album_memory import AlbumMemory
    from app.models.photo import Photo
    from app.models.space import Space


class Album(Base):
    __tablename__ = "albums"

    __table_args__ = (
        UniqueConstraint(
            "space_id",
            "title",
            name="uq_album_space_title"
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True,
        default=uuid.uuid4
    )

    space_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("spaces.id", ondelete="CASCADE"),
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

    cover_photo_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("photos.id", ondelete="SET NULL"),
        nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    space: Mapped["Space"] = relationship(
        back_populates="albums"
    )

    memories: Mapped[list["AlbumMemory"]] = relationship(
        back_populates="album",
        cascade="all, delete-orphan"
    )

    cover_photo: Mapped["Photo | None"] = relationship(
        foreign_keys=[cover_photo_id]
    )