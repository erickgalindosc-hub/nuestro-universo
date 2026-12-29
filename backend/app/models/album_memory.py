from sqlalchemy import ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship
import uuid
from typing import TYPE_CHECKING

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.album import Album
    from app.models.memory import Memory


class AlbumMemory(Base):
    __tablename__ = "album_memories"

    album_id: Mapped["uuid.UUID"] = mapped_column(
        ForeignKey("albums.id", ondelete="CASCADE"),
        primary_key=True
    )

    memory_id: Mapped["uuid.UUID"] = mapped_column(
        ForeignKey("memories.id", ondelete="CASCADE"),
        primary_key=True
    )

    album: Mapped["Album"] = relationship(
        back_populates="memories"
    )

    memory: Mapped["Memory"] = relationship(
        back_populates="album_links"
    )