import asyncio
from typing import List, Optional

import httpx
from fastapi import HTTPException, status

POKEAPI_BASE_URL = "https://pokeapi.co/api/v2"
_indice_pokemon_cache: List[dict] = []

TIPOS_ES = {
    "normal": "Normal",
    "fire": "Fuego",
    "water": "Agua",
    "electric": "Eléctrico",
    "grass": "Planta",
    "ice": "Hielo",
    "fighting": "Lucha",
    "poison": "Veneno",
    "ground": "Tierra",
    "flying": "Volador",
    "psychic": "Psíquico",
    "bug": "Bicho",
    "rock": "Roca",
    "ghost": "Fantasma",
    "dragon": "Dragón",
    "dark": "Siniestro",
    "steel": "Acero",
    "fairy": "Hada",
}


def formatear_pokemon(data: dict) -> dict:
    sprites = data.get("sprites", {})
    artwork = sprites.get("other", {}).get("official-artwork", {}).get("front_default")
    imagen = artwork or sprites.get("front_default") or ""

    stats_mapa = {
        item["stat"]["name"]: item["base_stat"] for item in data.get("stats", [])
    }

    tipos = [
        TIPOS_ES.get(t["type"]["name"], t["type"]["name"].capitalize())
        for t in data.get("types", [])
    ]

    return {
        "id": data["id"],
        "nombre": data["name"].capitalize(),
        "imagen": imagen,
        "tipos": tipos,
        "altura_m": round(data.get("height", 0) / 10, 1),
        "peso_kg": round(data.get("weight", 0) / 10, 1),
        "stats": {
            "hp": stats_mapa.get("hp", 0),
            "ataque": stats_mapa.get("attack", 0),
            "defensa": stats_mapa.get("defense", 0),
            "velocidad": stats_mapa.get("speed", 0),
        },
    }


async def _obtener_detalle(
    cliente: httpx.AsyncClient, identificador: str
) -> Optional[dict]:
    respuesta = await cliente.get(f"{POKEAPI_BASE_URL}/pokemon/{identificador}")
    if respuesta.status_code == 404:
        return None
    respuesta.raise_for_status()
    return formatear_pokemon(respuesta.json())


async def _cargar_indice(cliente: httpx.AsyncClient) -> List[dict]:
    global _indice_pokemon_cache
    if not _indice_pokemon_cache:
        resp = await cliente.get(f"{POKEAPI_BASE_URL}/pokemon?limit=1025")
        resp.raise_for_status()
        _indice_pokemon_cache = resp.json().get("results", [])
    return _indice_pokemon_cache


async def obtener_lista_pokemon(limite: int = 12, offset: int = 0) -> List[dict]:
    try:
        async with httpx.AsyncClient(timeout=12.0) as cliente:
            resp = await cliente.get(
                f"{POKEAPI_BASE_URL}/pokemon",
                params={"limit": limite, "offset": offset},
            )
            resp.raise_for_status()
            resultados = resp.json().get("results", [])

            tareas = [_obtener_detalle(cliente, item["name"]) for item in resultados]
            detalles = await asyncio.gather(*tareas)
            return [p for p in detalles if p is not None]
    except httpx.HTTPError:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="No fue posible conectar con PokéAPI en este momento",
        )


async def buscar_pokemon_api(termino: str) -> List[dict]:
    consulta = termino.strip().lower()
    if not consulta:
        return await obtener_lista_pokemon(12, 0)

    try:
        async with httpx.AsyncClient(timeout=12.0) as cliente:
            if consulta.isdigit():
                detalle = await _obtener_detalle(cliente, str(int(consulta)))
                return [detalle] if detalle else []

            indice = await _cargar_indice(cliente)
            empiezan = [p["name"] for p in indice if p["name"].startswith(consulta)]
            contienen = [
                p["name"]
                for p in indice
                if consulta in p["name"] and not p["name"].startswith(consulta)
            ]
            coincidencias = (empiezan + contienen)[:12]

            if not coincidencias:
                return []

            tareas = [_obtener_detalle(cliente, nombre) for nombre in coincidencias]
            detalles = await asyncio.gather(*tareas)
            return [p for p in detalles if p is not None]
    except httpx.HTTPError:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Error al consultar datos en tiempo real desde PokéAPI",
        )