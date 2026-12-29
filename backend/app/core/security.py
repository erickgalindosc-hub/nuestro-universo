"""Aquí implementaremos hash de contraseñas, sesiones y autorización."""

from datetime import datetime, timedelta, timezone

import jwt
from pwdlib import PasswordHash

from app.core.config import settings


# Administrador de contraseñas con Argon2
password_hash = PasswordHash.recommended()


# Generar hash de una contraseña
def hash_password(password: str) -> str:
    return password_hash.hash(password)


# Verificar una contraseña
def verify_password(
    plain_password: str,
    hashed_password: str
) -> bool:
    return password_hash.verify(
        plain_password,
        hashed_password
    )


# Crear token JWT
def create_access_token(subject: str) -> str:

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=settings.access_token_expire_minutes
    )

    payload = {
        "sub": subject,
        "exp": expire,
        "iat": datetime.now(timezone.utc)
    }

    token = jwt.encode(
        payload,
        settings.secret_key,
        algorithm=settings.algorithm
    )

    return token


# Verificar token JWT
def decode_access_token(token: str) -> dict:

    payload = jwt.decode(
        token,
        settings.secret_key,
        algorithms=[settings.algorithm]
    )

    return payload
