# Aplicación Web con FastAPI y PokéAPI (Sección Lunes)

Proyecto desarrollado con FastAPI en el backend, SQLite para la persistencia de usuarios y un frontend minimalista en HTML, CSS y JavaScript. Incluye registro e inicio de sesión con autenticación JWT, rutas protegidas y consulta en tiempo real a la API externa de PokéAPI.

## Integrantes

* José Millán
* Alejandro Avendaño
* Freddy Borjas
* José Mijares
* Miguel Tovar

## Requisitos

* Python 3.10 o superior

## Instalación y ejecución local

1. Clonar el repositorio y entrar en la carpeta del proyecto:

   ```bash
   git clone https://github.com/alejandrom2734-ctrl/pokeapi-fastapi-..git
   cd pokeapi-fastapi-.
   ```

2. Crear y activar el entorno virtual:

   ```bash
   python -m venv venv
   ```

   * En Windows (PowerShell):

     ```powershell
     .\venv\Scripts\Activate.ps1
     ```
   * En Windows (CMD):

     ```cmd
     .\venv\Scripts\activate.bat
     ```
   * En Linux / macOS:

     ```bash
     source venv/bin/activate
     ```

3. Instalar las dependencias:

   ```bash
   pip install -r requirements.txt
   ```

4. Iniciar el servidor de FastAPI:

   ```bash
   uvicorn backend.main:app --reload
   ```

5. Abrir en el navegador:

   * Aplicación web: `http://127.0.0.1:8000`
   * Documentación interactiva (Swagger UI): `http://127.0.0.1:8000/docs`

## Funcionalidades principales

* **Registro de usuarios:** Validación de campos obligatorios, formato de correo y confirmación de contraseña con Pydantic; verificación de correos duplicados y encriptación de contraseñas con `bcrypt`.
* **Inicio de sesión:** Verificación de credenciales contra SQLite y emisión de tokens JWT (`PyJWT`) para proteger las rutas privadas.
* **Consumo de PokéAPI:** Cliente asíncrono con `httpx` para consultar listado y detalles de Pokémon desde el backend.
* **Buscador en tiempo real:** Filtrado por nombre o número de Pokédex desde la interfaz sin recargar la página.

## Rutas principales de la API

* `POST /api/auth/registro` — Registro de nuevos usuarios.
* `POST /api/auth/login` — Inicio de sesión y generación de token JWT.
* `GET /api/auth/perfil` — Datos del usuario autenticado (requiere token).
* `GET /api/pokemon` — Listado paginado de Pokémon desde PokéAPI (requiere token).
* `GET /api/pokemon/buscar?q=` — Búsqueda en tiempo real por nombre o ID (requiere token).