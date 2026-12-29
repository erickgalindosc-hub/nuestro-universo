"""Creación y aceptación de invitaciones privadas."""

import hashlib
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.security import hash_password
from app.db.session import get_db
from app.models.invitation import Invitation
from app.models.space import Space
from app.models.space_member import SpaceMember
from app.models.user import User
from app.schemas.invitation import (
    InvitationAccept,
    InvitationAccepted,
    InvitationCreate,
    InvitationCreated,
)

router = APIRouter()


def hash_invitation_token(token: str) -> str:
    """Genera el hash SHA-256 del token de invitación."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


@router.post(
    "",
    response_model=InvitationCreated,
    status_code=status.HTTP_201_CREATED,
    summary="Crear invitación privada",
)
def create_invitation(
    data: InvitationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    email = str(data.email).strip().lower()

    if email == current_user.email.lower():
        raise HTTPException(
            status_code=400,
            detail="No puedes invitar tu propio correo electrónico.",
        )

    membership = (
        db.query(SpaceMember)
        .filter(
            SpaceMember.user_id == current_user.id,
            SpaceMember.role == "owner",
        )
        .first()
    )

    if membership is None:
        raise HTTPException(
            status_code=403,
            detail="Solo el propietario puede crear invitaciones.",
        )

    space = (
        db.query(Space)
        .filter(Space.id == membership.space_id)
        .with_for_update()
        .first()
    )

    if space is None:
        raise HTTPException(
            status_code=404,
            detail="No se encontró el espacio privado.",
        )

    member_count = (
        db.query(func.count(SpaceMember.id))
        .filter(SpaceMember.space_id == space.id)
        .scalar()
    )

    if member_count >= 2:
        raise HTTPException(
            status_code=409,
            detail="El espacio ya tiene sus dos integrantes.",
        )

    existing_user = (
        db.query(User)
        .filter(func.lower(User.email) == email)
        .first()
    )

    if existing_user is not None:
        raise HTTPException(
            status_code=409,
            detail="Ya existe una cuenta con ese correo electrónico.",
        )

    now = datetime.now(timezone.utc)

    pending_invitation = (
        db.query(Invitation)
        .filter(
            Invitation.space_id == space.id,
            func.lower(Invitation.invited_email) == email,
            Invitation.used_at.is_(None),
            Invitation.expires_at > now,
        )
        .first()
    )

    if pending_invitation is not None:
        raise HTTPException(
            status_code=409,
            detail="Ya existe una invitación pendiente para ese correo.",
        )

    raw_token = secrets.token_urlsafe(32)
    token_hash = hash_invitation_token(raw_token)
    expires_at = now + timedelta(hours=48)

    invitation = Invitation(
        space_id=space.id,
        created_by_id=current_user.id,
        invited_email=email,
        token_hash=token_hash,
        expires_at=expires_at,
    )

    db.add(invitation)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="No se pudo crear la invitación. Inténtalo nuevamente.",
        )

    return InvitationCreated(
        invited_email=email,
        token=raw_token,
        expires_at=expires_at,
    )


@router.post(
    "/accept",
    response_model=InvitationAccepted,
    status_code=status.HTTP_201_CREATED,
    summary="Aceptar invitación privada",
)
def accept_invitation(
    data: InvitationAccept,
    db: Session = Depends(get_db),
):
    email = str(data.email).strip().lower()
    token_hash = hash_invitation_token(data.token)

    invitation = (
        db.query(Invitation)
        .filter(Invitation.token_hash == token_hash)
        .with_for_update()
        .first()
    )

    if invitation is None:
        raise HTTPException(
            status_code=404,
            detail="La invitación no existe o el token es incorrecto.",
        )

    now = datetime.now(timezone.utc)

    if invitation.used_at is not None:
        raise HTTPException(
            status_code=409,
            detail="Esta invitación ya fue utilizada.",
        )

    if invitation.expires_at <= now:
        raise HTTPException(
            status_code=410,
            detail="La invitación ha vencido.",
        )

    if invitation.invited_email.lower() != email:
        raise HTTPException(
            status_code=403,
            detail="El correo no coincide con el destinatario de la invitación.",
        )

    space = (
        db.query(Space)
        .filter(Space.id == invitation.space_id)
        .with_for_update()
        .first()
    )

    if space is None:
        raise HTTPException(
            status_code=404,
            detail="El espacio al que pertenece la invitación no existe.",
        )

    member_count = (
        db.query(func.count(SpaceMember.id))
        .filter(SpaceMember.space_id == space.id)
        .scalar()
    )

    if member_count >= 2:
        raise HTTPException(
            status_code=409,
            detail="El espacio ya tiene sus dos integrantes.",
        )

    existing_user = (
        db.query(User)
        .filter(func.lower(User.email) == email)
        .first()
    )

    if existing_user is not None:
        raise HTTPException(
            status_code=409,
            detail="Ya existe una cuenta con ese correo electrónico.",
        )

    new_user = User(
        name=data.name.strip(),
        email=email,
        password_hash=hash_password(data.password),
        is_active=True,
    )

    db.add(new_user)

    try:
        db.flush()

        membership = SpaceMember(
            space_id=space.id,
            user_id=new_user.id,
            role="member",
        )

        db.add(membership)
        invitation.used_at = now

        db.commit()
        db.refresh(new_user)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="No se pudo completar el registro. Verifica los datos e inténtalo nuevamente.",
        )

    return InvitationAccepted(
        id=str(new_user.id),
        name=new_user.name,
        email=new_user.email,
        message="¡Bienvenida a Nuestro Universo!",
    )