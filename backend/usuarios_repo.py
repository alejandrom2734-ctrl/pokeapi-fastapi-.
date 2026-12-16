from typing import Optional

from backend.database import obtener_conexion


def buscar_por_correo(correo: str) -> Optional[dict]:
    conexion = obtener_conexion()
    try:
        cursor = conexion.execute(
            "SELECT id, nombre, apellido, correo, password_hash FROM usuarios WHERE correo = ?",
            (correo.lower().strip(),),
        )
        fila = cursor.fetchone()
        return dict(fila) if fila else None
    finally:
        conexion.close()


def buscar_por_id(usuario_id: int) -> Optional[dict]:
    conexion = obtener_conexion()
    try:
        cursor = conexion.execute(
            "SELECT id, nombre, apellido, correo FROM usuarios WHERE id = ?",
            (usuario_id,),
        )
        fila = cursor.fetchone()
        return dict(fila) if fila else None
    finally:
        conexion.close()


def crear_usuario(nombre: str, apellido: str, correo: str, password_hash: str) -> dict:
    correo_limpio = correo.lower().strip()
    conexion = obtener_conexion()
    try:
        cursor = conexion.execute(
            """
            INSERT INTO usuarios (nombre, apellido, correo, password_hash)
            VALUES (?, ?, ?, ?)
            """,
            (nombre, apellido, correo_limpio, password_hash),
        )
        conexion.commit()
        nuevo_id = cursor.lastrowid
        return {
            "id": nuevo_id,
            "nombre": nombre,
            "apellido": apellido,
            "correo": correo_limpio,
        }
    finally:
        conexion.close()
