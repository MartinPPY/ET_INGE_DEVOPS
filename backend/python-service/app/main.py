from contextlib import asynccontextmanager
import logging

from fastapi import Depends, FastAPI, HTTPException, status
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.config import settings
from app.database import engine, get_db, init_db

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
    version="0.1.0",
    lifespan=lifespan,
)


@app.get("/", tags=["Info"])
def root():
    return {
        "service": settings.SERVICE_NAME,
        "runtime": "python-fastapi",
        "database": settings.POSTGRES_DB,
        "status": "running",
        "models_status": "pending_table_definitions",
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
