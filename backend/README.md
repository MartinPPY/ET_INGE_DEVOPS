# Backend — Microservicios (Python + Node.js)

Esta carpeta contiene los dos microservicios del proyecto y su configuración de Docker Compose para levantarlos junto a PostgreSQL en desarrollo local.

## Servicios

| Servicio | Stack | Puerto | Endpoints principales |
| :--- | :--- | :---: | :--- |
| `python-service` | Python 3.12 + FastAPI + SQLAlchemy | `8001` | `GET /`, `GET /health`, CRUD `/productos` |
| `node-service` | Node.js 22 + Express + `pg` | `8002` | `GET /`, `GET /health`, CRUD `/productos`, `GET /productos/resumen` |
| `postgres` | PostgreSQL 17 (`ETTRANSVERSAL`) | `5432` | Base de datos compartida por ambos servicios |

## Base de datos (`ETTRANSVERSAL`)

Tabla principal: **`producto`**

| Campo | Tipo | Descripción |
| :--- | :--- | :--- |
| `id_producto` | `INTEGER` (PK, autoincremental) | Identificador único del producto |
| `nombre_producto` | `VARCHAR(150)` | Nombre del producto |
| `descripcion` | `VARCHAR(500)` | Descripción del producto |
| `precio` | `INTEGER` | Precio unitario (`>= 0`) |
| `stock` | `INTEGER` | Stock disponible (`>= 0`) |

## Configuración y ejecución local

1. Crear el archivo `.env` a partir de la plantilla (el archivo `.env` está excluido en `.gitignore`):
   ```powershell
   Copy-Item .env.example .env
   ```
2. Levantar los contenedores desde la carpeta `backend/`:
   ```powershell
   docker compose up --build -d
   ```
3. Verificar salud y conexión a `ETTRANSVERSAL`:
   ```powershell
   Invoke-RestMethod http://localhost:8001/health
   Invoke-RestMethod http://localhost:8002/health
   ```

## Pruebas rápidas de `/productos`

```powershell
# Crear un producto en python-service (8001)
Invoke-RestMethod -Method Post -Uri http://localhost:8001/productos -ContentType application/json -Body '{"nombre_producto":"Teclado Mecanico","descripcion":"Switch red RGB","precio":49990,"stock":15}'

# Listar productos desde node-service (8002)
Invoke-RestMethod http://localhost:8002/productos

# Consultar resumen agregado del inventario desde node-service (8002)
Invoke-RestMethod http://localhost:8002/productos/resumen
```

Para detener y limpiar los contenedores locales:

```powershell
docker compose down
```
