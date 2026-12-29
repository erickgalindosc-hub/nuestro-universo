"""Esquemas para crear y aceptar invitaciones privadas."""

from datetime import datetime

from pydantic import BaseModel, EmailStr, Field


class InvitationCreate(BaseModel):
    email: EmailStr


class InvitationCreated(BaseModel):
    invited_email: EmailStr
    token: str
    expires_at: datetime


class InvitationAccept(BaseModel):
    token: str = Field(min_length=32, max_length=128)
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class InvitationAccepted(BaseModel):
    id: str
    name: str
    email: EmailStr
    message: str