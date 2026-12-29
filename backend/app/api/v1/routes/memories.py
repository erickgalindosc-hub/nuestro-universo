
"""Endpoints para administrar recuerdos del espacio privado."""

from datetime import datetime
from uuid import UUID
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import settings
from app.db.session import get_db
from app.models.memory import Memory
from app.models.space_member import SpaceMember
from app.models.user import User
from app.schemas.memory import (
    MemoryCreate,
    MemoryUpdate,
    MemoryResponse,
)

router = APIRouter()


def get_user_membership(
    db: Session,
    current_user: User,
) -> SpaceMember:
    membership = (
        db.query(SpaceMember)
        .filter(SpaceMember.user_id == current_user.id)
        .first()
    )

    if membership is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No perteneces a ningún espacio privado.",
        )

    return membership


@router.post(
    "",
    response_model=MemoryResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Crear un recuerdo",
)
def create_memory(
    data: MemoryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    membership = get_user_membership(db, current_user)

    memory = Memory(
        space_id=membership.space_id,
        author_id=current_user.id,
        title=data.title.strip(),
        description=data.description,
        place=data.place,
        happened_at=(
            data.happened_at
            if data.happened_at is not None
            else datetime.now(ZoneInfo(settings.timezone))
        ),
    )

    db.add(memory)
    db.commit()
    db.refresh(memory)

    return memory


@router.get(
    "",
    response_model=list[MemoryResponse],
    summary="Consultar todos los recuerdos",
)
def list_memories(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    membership = get_user_membership(db, current_user)

    memories = (
        db.query(Memory)
        .filter(Memory.space_id == membership.space_id)
        .order_by(Memory.happened_at.desc())
        .all()
    )

    return memories


@router.get(
    "/{memory_id}",
    response_model=MemoryResponse,
    summary="Consultar un recuerdo",
)
def get_memory(
    memory_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    membership = get_user_membership(db, current_user)

    memory = (
        db.query(Memory)
        .filter(
            Memory.id == memory_id,
            Memory.space_id == membership.space_id,
        )
        .first()
    )

    if memory is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No se encontró el recuerdo.",
        )

    return memory


@router.patch(
    "/{memory_id}",
    response_model=MemoryResponse,
    summary="Actualizar un recuerdo",
)
def update_memory(
    memory_id: UUID,
    data: MemoryUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    membership = get_user_membership(db, current_user)

    memory = (
        db.query(Memory)
        .filter(
            Memory.id == memory_id,
            Memory.space_id == membership.space_id,
        )
        .first()
    )

    if memory is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No se encontró el recuerdo.",
        )

    changes = data.model_dump(exclude_unset=True)

    if not changes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Debes proporcionar al menos un campo para actualizar.",
        )

    if "title" in changes:
        if changes["title"] is None or not changes["title"].strip():
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="El título no puede estar vacío.",
            )
        changes["title"] = changes["title"].strip()

    for field, value in changes.items():
        setattr(memory, field, value)

    db.commit()
    db.refresh(memory)

    return memory


@router.delete(
    "/{memory_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Eliminar un recuerdo",
)
def delete_memory(
    memory_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    membership = get_user_membership(db, current_user)

    memory = (
        db.query(Memory)
        .filter(
            Memory.id == memory_id,
            Memory.space_id == membership.space_id,
        )
        .first()
    )

    if memory is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No se encontró el recuerdo.",
        )

    db.delete(memory)
    db.commit()

    return None
