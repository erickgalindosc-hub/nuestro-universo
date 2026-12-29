
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.v1.router import api_router


app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    description="Espacio privado de recuerdos compartidos."
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_credentials=True,
    allow_methods=[
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS"
    ],
    allow_headers=[
        "Authorization",
        "Content-Type"
    ],
)


app.include_router(
    api_router,
    prefix=settings.api_v1_prefix
)


@app.get("/")
def root():
    return {
        "message": "Nuestro Universo API",
        "docs": "/docs"
    }
