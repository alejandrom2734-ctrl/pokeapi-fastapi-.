from fastapi import APIRouter, Depends, HTTPException, status

from backend.schemas import (
    RegistroRespuesta,
    TokenRespuesta,
    UsuarioLogin,
    UsuarioRegistro,
    UsuarioRespuesta,
)
from backend.security import (
    crear_token_acceso,
    encriptar_password,
    obtener_usuario_actual,
    verificar_password,
)
from backend.usuarios_repo import buscar_por_correo, buscar_por_id, crear_usuario

router = APIRouter(prefix="/api/auth", tags=["Autenticación"])


@router.post(
    "/registro",
    response_model=RegistroRespuesta,
    status_code=status.HTTP_201_CREATED,
)
def registrar_usuario(datos: UsuarioRegistro):
    correo_normalizado = datos.correo.lower().strip()

    if buscar_por_correo(correo_normalizado):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ya existe un usuario registrado con este correo electrónico",
        )

    hash_pwd = encriptar_password(datos.password)
    usuario = crear_usuario(
        nombre=datos.nombre,
        apellido=datos.apellido,
        correo=correo_normalizado,
        password_hash=hash_pwd,
    )

    return {
        "mensaje": "Usuario registrado correctamente",
        "usuario": usuario,
    }


@router.post("/login", response_model=TokenRespuesta)
def iniciar_sesion(credenciales: UsuarioLogin):
    usuario = buscar_por_correo(credenciales.correo)

    if not usuario or not verificar_password(
        credenciales.password, usuario["password_hash"]
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Correo electrónico o contraseña incorrectos",
        )

    token = crear_token_acceso(usuario["id"], usuario["correo"])

    return {
        "access_token": token,
        "token_type": "bearer",
        "usuario": {
            "id": usuario["id"],
            "nombre": usuario["nombre"],
            "apellido": usuario["apellido"],
            "correo": usuario["correo"],
        },
    }


@router.get("/perfil", response_model=UsuarioRespuesta)
def obtener_perfil(actual: dict = Depends(obtener_usuario_actual)):
    usuario = buscar_por_id(actual["id"])
    if not usuario:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuario no encontrado",
        )
    return usuario
