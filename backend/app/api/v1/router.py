from fastapi import APIRouter

from app.api.v1.routes.health import router as health_router
from app.api.v1.routes.auth import router as auth_router
from app.api.v1.routes.invitations import router as invitations_router
from app.api.v1.routes.spaces import router as spaces_router
from app.api.v1.routes.memories import router as memories_router
from app.api.v1.routes.photos import router as photos_router

api_router = APIRouter()

api_router.include_router(
    health_router,
    tags=["Health"],
)

api_router.include_router(
    auth_router,
    prefix="/auth",
    tags=["Authentication"],
)

api_router.include_router(
    invitations_router,
    prefix="/invitations",
    tags=["Invitations"],
)

api_router.include_router(
    spaces_router,
    prefix="/spaces",
    tags=["Spaces"],
)

api_router.include_router(
    memories_router,
    prefix="/memories",
    tags=["Memories"],
)

api_router.include_router(
    photos_router,
    prefix="/memories",
    tags=["Photos"],
)