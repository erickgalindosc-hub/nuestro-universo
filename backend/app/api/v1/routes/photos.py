"""Endpoints para administrar las fotografías de los recuerdos."""

import uuid
import logging
from pathlib import Path

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    UploadFile,
    status,
)
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.supabase import supabase
from app.db.session import get_db
from app.models.memory import Memory
from app.models.photo import Photo
from app.models.space_member import SpaceMember
from app.models.user import User
from app.schemas.photo import PhotoResponse


router = APIRouter()
logger = logging.getLogger(__name__)

BUCKET_NAME = "recuerdos"
MAX_FILE_SIZE = 8 * 1024 * 1024
MAX_FILES = 10


def detect_image_type(content: bytes):
    if content.startswith(b"\xff\xd8\xff"):
        return "image/jpeg", ".jpg"

    if content.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png", ".png"

    if (
        len(content) >= 12
        and content[:4] == b"RIFF"
        and content[8:12] == b"WEBP"
    ):
        return "image/webp", ".webp"

    return None, None


def create_photo_url(storage_key: str) -> str:
    result = (
        supabase.storage
        .from_(BUCKET_NAME)
        .create_signed_url(storage_key, 3600)
    )

    url = result.get("signedURL") or result.get("signedUrl")

    if not url:
        raise RuntimeError("No se pudo generar el enlace privado.")

    return url


def get_memory_for_user(
    db: Session,
    current_user: User,
    memory_id: uuid.UUID,
) -> Memory:
    membership = (
        db.query(SpaceMember)
        .filter(SpaceMember.user_id == current_user.id)
        .first()
    )

    if membership is None:
        raise HTTPException(
            status_code=404,
            detail="No perteneces a ningún espacio privado.",
        )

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
            status_code=404,
            detail="No se encontró el recuerdo.",
        )

    return memory


@router.post(
    "/{memory_id}/photos",
    response_model=list[PhotoResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Subir fotografías a un recuerdo",
)
async def upload_photos(
    memory_id: uuid.UUID,
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not files:
        raise HTTPException(
            status_code=400,
            detail="Debes seleccionar al menos una fotografía.",
        )

    if len(files) > MAX_FILES:
        raise HTTPException(
            status_code=400,
            detail=f"Puedes subir máximo {MAX_FILES} fotografías por solicitud.",
        )

    memory = get_memory_for_user(db, current_user, memory_id)
    uploaded_keys: list[str] = []
    created_photos: list[Photo] = []

    try:
        for file in files:
            content = await file.read(MAX_FILE_SIZE + 1)

            if not content:
                raise HTTPException(
                    status_code=400,
                    detail="No puedes subir archivos vacíos.",
                )

            if len(content) > MAX_FILE_SIZE:
                raise HTTPException(
                    status_code=413,
                    detail=f"La fotografía {file.filename} supera los 8 MB.",
                )

            mime_type, extension = detect_image_type(content)

            if mime_type is None:
                raise HTTPException(
                    status_code=415,
                    detail=f"El archivo {file.filename} no es JPEG, PNG o WebP válido.",
                )

            photo_id = uuid.uuid4()
            storage_key = (
                f"memories/{memory.id}/{photo_id}{extension}"
            )

            supabase.storage.from_(BUCKET_NAME).upload(
                storage_key,
                content,
                file_options={
                    "content-type": mime_type,
                    "upsert": "false",
                },
            )
            uploaded_keys.append(storage_key)

            photo = Photo(
                id=photo_id,
                memory_id=memory.id,
                uploaded_by_id=current_user.id,
                original_filename=Path(
                    file.filename or "imagen"
                ).name[:255],
                storage_key=storage_key,
                mime_type=mime_type,
                size_bytes=len(content),
            )

            db.add(photo)
            created_photos.append(photo)

        db.commit()

    except HTTPException:
        db.rollback()
        if uploaded_keys:
            supabase.storage.from_(BUCKET_NAME).remove(uploaded_keys)
        raise

    except Exception as exc:
        logger.exception(
            "Error al subir fotografías para el recuerdo %s",
            memory_id,
        )
        db.rollback()
        if uploaded_keys:
            try:
                supabase.storage.from_(BUCKET_NAME).remove(uploaded_keys)
            except Exception as cleanup_exc:
                raise HTTPException(
                    status_code=502,
                    detail=(
                        "No se pudieron guardar las fotografías "
                        "ni limpiar los archivos subidos."
                    ),
                ) from cleanup_exc

        raise HTTPException(
            status_code=502,
            detail="No se pudieron guardar las fotografías. Inténtalo nuevamente.",
        ) from exc

    for photo in created_photos:
        db.refresh(photo)

    try:
        return [
            {
                "id": str(photo.id),
                "memory_id": str(photo.memory_id),
                "uploaded_by_id": str(photo.uploaded_by_id),
                "original_filename": photo.original_filename,
                "mime_type": photo.mime_type,
                "size_bytes": photo.size_bytes,
                "uploaded_at": photo.uploaded_at,
                "url": create_photo_url(photo.storage_key),
            }
            for photo in created_photos
        ]
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=(
                "Las fotografías se guardaron, pero no se pudieron "
                "generar sus enlaces privados."
            ),
        ) from exc


@router.get(
    "/{memory_id}/photos",
    response_model=list[PhotoResponse],
    summary="Consultar fotografías de un recuerdo",
)
def list_photos(
    memory_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    memory = get_memory_for_user(db, current_user, memory_id)

    photos = (
        db.query(Photo)
        .filter(Photo.memory_id == memory.id)
        .order_by(Photo.uploaded_at.asc())
        .all()
    )

    try:
        return [
            {
                "id": str(photo.id),
                "memory_id": str(photo.memory_id),
                "uploaded_by_id": str(photo.uploaded_by_id),
                "original_filename": photo.original_filename,
                "mime_type": photo.mime_type,
                "size_bytes": photo.size_bytes,
                "uploaded_at": photo.uploaded_at,
                "url": create_photo_url(photo.storage_key),
            }
            for photo in photos
        ]
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail="No se pudieron consultar las fotografías.",
        ) from exc


@router.delete(
    "/photos/{photo_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Eliminar una fotografía",
)
def delete_photo(
    photo_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    membership = (
        db.query(SpaceMember)
        .filter(SpaceMember.user_id == current_user.id)
        .first()
    )

    if membership is None:
        raise HTTPException(
            status_code=404,
            detail="No perteneces a ningún espacio privado.",
        )

    photo = (
        db.query(Photo)
        .join(Memory, Photo.memory_id == Memory.id)
        .filter(
            Photo.id == photo_id,
            Memory.space_id == membership.space_id,
        )
        .first()
    )

    if photo is None:
        raise HTTPException(
            status_code=404,
            detail="No se encontró la fotografía.",
        )

    try:
        supabase.storage.from_(BUCKET_NAME).remove(
            [photo.storage_key]
        )
    except Exception:
        raise HTTPException(
            status_code=502,
            detail="No se pudo eliminar la fotografía del almacenamiento.",
        )

    try:
        db.delete(photo)
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="La fotografía se eliminó del almacenamiento, pero no se pudo actualizar la base de datos.",
        )

    return None
