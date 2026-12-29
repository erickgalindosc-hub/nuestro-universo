
from datetime import datetime

from pydantic import BaseModel, EmailStr


class SpaceMemberSummary(BaseModel):
    id: str
    name: str
    email: EmailStr
    role: str


class SpaceMeResponse(BaseModel):
    id: str
    name: str
    created_at: datetime
    my_role: str
    members: list[SpaceMemberSummary]
