import os
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional

import bcrypt
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt.exceptions import InvalidTokenError

SECRET_KEY = os.getenv("JWT_SECRET_KEY", "clave-secreta-pokeapi-fastapi-lunes")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

esquema_bearer = HTTPBearer(auto_error=False)


def generar_hash_password(password: str) -> str:
    """Genera un hash seguro con bcrypt a partir de la contraseña en texto plano."""
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")


def verificar_password(password_plano: str, password_hash: str) -> bool:
    """Compara una contraseña en texto plano contra el hash almacenado en SQLite."""
    return bcrypt.checkpw(
        password_plano.encode("utf-8"),
        password_hash.encode("utf-8"),
    )


def crear_token_acceso(
    datos: Dict[str, Any],
    minutos_expiracion: int = ACCESS_TOKEN_EXPIRE_MINUTES,
) -> str:
    """Crea y firma un token JWT con expiración usando PyJWT."""
    payload = datos.copy()
    expiracion = datetime.now(timezone.utc) + timedelta(minutes=minutos_expiracion)
    payload.update({"exp": expiracion})
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def decodificar_token(token: str) -> Dict[str, Any]:
    """Verifica la firma y vigencia del token JWT y retorna su payload."""
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token inválido o expirado",
            headers={"WWW-Authenticate": "Bearer"},
        )


def obtener_usuario_actual(
    credenciales: Optional[HTTPAuthorizationCredentials] = Depends(esquema_bearer),
) -> Dict[str, Any]:
    """Dependencia de FastAPI para proteger rutas mediante Bearer JWT."""
    if credenciales is None or credenciales.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No autenticado: falta el token Bearer",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return decodificar_token(credenciales.credentials)
