from pydantic import BaseModel, EmailStr, Field, model_validator


class UsuarioRegistro(BaseModel):
    nombre: str = Field(..., min_length=2, max_length=50)
    apellido: str = Field(..., min_length=2, max_length=50)
    correo: EmailStr
    password: str = Field(..., min_length=6, max_length=72)
    confirmar_password: str = Field(..., min_length=6, max_length=72)

    @model_validator(mode="after")
    def validar_datos(self):
        self.nombre = self.nombre.strip()
        self.apellido = self.apellido.strip()

        if not self.nombre or not self.apellido:
            raise ValueError("El nombre y el apellido son obligatorios")

        if self.password != self.confirmar_password:
            raise ValueError("Las contraseñas no coinciden")

        return self


class UsuarioLogin(BaseModel):
    correo: EmailStr
    password: str = Field(..., min_length=1)


class UsuarioRespuesta(BaseModel):
    id: int
    nombre: str
    apellido: str
    correo: EmailStr


class RegistroRespuesta(BaseModel):
    mensaje: str
    usuario: UsuarioRespuesta


class TokenRespuesta(BaseModel):
    access_token: str
    token_type: str = "bearer"
    usuario: UsuarioRespuesta
