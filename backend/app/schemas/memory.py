
"""Esquemas para crear, actualizar y consultar recuerdos."""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class MemoryCreate(BaseModel):
    title: str = Field(min_length=1, max_length=150)
    description: str | None = Field(default=None, max_length=10000)
    place: str | None = Field(default=None, max_length=200)
    happened_at: datetime | None = None


class MemoryUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=150)
    description: str | None = Field(default=None, max_length=10000)
    place: str | None = Field(default=None, max_length=200)
    happened_at: datetime | None = None


class MemoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    space_id: UUID
    author_id: UUID
    title: str
    description: str | None
    place: str | None
    happened_at: datetime
    created_at: datetime
    updated_at: datetime
