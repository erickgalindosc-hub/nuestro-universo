
"""Esquemas para consultar fotografías de los recuerdos."""

from datetime import datetime

from pydantic import BaseModel


class PhotoResponse(BaseModel):
    id: str
    memory_id: str
    uploaded_by_id: str
    original_filename: str
    mime_type: str
    size_bytes: int
    uploaded_at: datetime
    url: str
