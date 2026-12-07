from contextlib import asynccontextmanager
import logging

from fastapi import Depends, FastAPI, HTTPException, Response, status
from sqlalchemy import select, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.config import settings
from app.database import engine, get_db, init_db
from app.models import Producto
from app.schemas import ProductoCreate, ProductoResponse, ProductoUpdate

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        init_db()
    except SQLAlchemyError as exc:
        logger.warning("No se pudo inicializar la BD al arrancar: %s", exc)
    yield
    engine.dispose()


app = FastAPI(
    title="Python Microservice (ET)",
    version="0.2.0",
    lifespan=lifespan,
)


@app.get("/", tags=["Info"])
def root():
    return {
        "service": settings.SERVICE_NAME,
        "runtime": "python-fastapi",
        "database": settings.POSTGRES_DB,
        "table": "producto",
        "status": "running",
    }


@app.get("/health", tags=["Health"])
def health_check(db: Session = Depends(get_db)):
    try:
        current_db = db.execute(text("SELECT current_database()")).scalar_one()
    except SQLAlchemyError as exc:
        logger.error("Error en health check contra PostgreSQL: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection error",
        ) from exc

    return {
        "status": "ok",
        "service": settings.SERVICE_NAME,
        "database": current_db,
        "connected": True,
    }


@app.get("/productos", response_model=list[ProductoResponse], tags=["Productos"])
def listar_productos(db: Session = Depends(get_db)):
    stmt = select(Producto).order_by(Producto.id_producto)
    return list(db.scalars(stmt).all())


@app.get(
    "/productos/{id_producto}",
    response_model=ProductoResponse,
    tags=["Productos"],
)
def obtener_producto(id_producto: int, db: Session = Depends(get_db)):
    producto = db.get(Producto, id_producto)
    if producto is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Producto {id_producto} no encontrado",
        )
    return producto


@app.post(
    "/productos",
    response_model=ProductoResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Productos"],
)
def crear_producto(payload: ProductoCreate, db: Session = Depends(get_db)):
    producto = Producto(**payload.model_dump())
    db.add(producto)
    db.commit()
    db.refresh(producto)
    return producto


@app.put(
    "/productos/{id_producto}",
    response_model=ProductoResponse,
    tags=["Productos"],
)
def actualizar_producto(
    id_producto: int,
    payload: ProductoUpdate,
    db: Session = Depends(get_db),
):
    producto = db.get(Producto, id_producto)
    if producto is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Producto {id_producto} no encontrado",
        )

    datos = payload.model_dump(exclude_unset=True)
    for campo, valor in datos.items():
        setattr(producto, campo, valor)

    db.commit()
    db.refresh(producto)
    return producto


@app.delete(
    "/productos/{id_producto}",
    status_code=status.HTTP_204_NO_CONTENT,
    tags=["Productos"],
)
def eliminar_producto(id_producto: int, db: Session = Depends(get_db)):
    producto = db.get(Producto, id_producto)
    if producto is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Producto {id_producto} no encontrado",
        )

    db.delete(producto)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
