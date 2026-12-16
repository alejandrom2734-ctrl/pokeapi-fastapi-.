from fastapi import APIRouter, Depends, Query

from backend.pokeapi_service import buscar_pokemon_api, obtener_lista_pokemon
from backend.security import obtener_usuario_actual

router = APIRouter(prefix="/api/pokemon", tags=["PokéAPI"])


@router.get("")
async def listar_pokemon(
    limite: int = Query(12, ge=1, le=24),
    offset: int = Query(0, ge=0),
    usuario: dict = Depends(obtener_usuario_actual),
):
    resultados = await obtener_lista_pokemon(limite=limite, offset=offset)
    return {
        "total": len(resultados),
        "resultados": resultados,
    }


@router.get("/buscar")
async def buscar_pokemon(
    q: str = Query("", max_length=50),
    usuario: dict = Depends(obtener_usuario_actual),
):
    resultados = await buscar_pokemon_api(q)
    return {
        "termino": q.strip(),
        "total": len(resultados),
        "resultados": resultados,
    }