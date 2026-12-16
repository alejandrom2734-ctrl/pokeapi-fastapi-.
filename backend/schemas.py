from typing import Optional
from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator


class UsuarioRegistro(BaseModel):
    nombre: str = Field(..., min_length=2, max_length=100)
    apellido: str = Field(..., min_length=2, max_length=100)
    correo: EmailStr
    password: str = Field(..., min_length=6, max_length=72)
    confirmar_password: str = Field(..., min_length=6, max_length=72)

    @field_validator("nombre", "apellido")
    @classmethod
    def validar_texto_no_vacio(cls, valor: str) -> str:
        limpio = valor.strip()
        if len(limpio) < 2:
            raise ValueError("El campo debe tener al menos 2 caracteres válidos.")
        return limpio

    @model_validator(mode="after")
    def validar_passwords_iguales(self) -> "UsuarioRegistro":
        if self.password != self.confirmar_password:
            raise ValueError("Las contraseñas no coinciden")
        return self


class UsuarioLogin(BaseModel):
    correo: EmailStr
    password: str = Field(..., min_length=1, max_length=72)


class UsuarioRespuesta(BaseModel):
    id: int
    nombre: str
    apellido: str
    correo: EmailStr


class TokenRespuesta(BaseModel):
    access_token: str
    token_type: str = "bearer"
    usuario: Optional[UsuarioRespuesta] = None
