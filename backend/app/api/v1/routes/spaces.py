
"""Consultas del espacio privado del usuario."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.space import Space
from app.models.space_member import SpaceMember
from app.models.user import User
from app.schemas.space import SpaceMeResponse

router = APIRouter()


@router.get(
    "/me",
    response_model=SpaceMeResponse,
    summary="Consultar mi espacio privado",
)
def get_my_space(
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

    space = db.get(Space, membership.space_id)

    if space is None:
        raise HTTPException(
            status_code=404,
            detail="No se encontró tu espacio privado.",
        )

    members = (
        db.query(SpaceMember, User)
        .join(User, User.id == SpaceMember.user_id)
        .filter(SpaceMember.space_id == space.id)
        .order_by(SpaceMember.joined_at)
        .all()
    )

    return {
        "id": str(space.id),
        "name": space.name,
        "created_at": space.created_at,
        "my_role": membership.role,
        "members": [
            {
                "id": str(member.id),
                "name": user.name,
                "email": user.email,
                "role": member.role,
            }
            for member, user in members
        ],
    }
