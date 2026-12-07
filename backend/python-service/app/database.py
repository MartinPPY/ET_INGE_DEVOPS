from collections.abc import Generator
import logging

from sqlalchemy import MetaData, create_engine, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import settings

logger = logging.getLogger(__name__)


class Base(DeclarativeBase):
    metadata = MetaData(schema=settings.DB_SCHEMA)


engine = create_engine(
    settings.database_url,
    pool_pre_ping=True,
    future=True,
)

SessionLocal = sessionmaker(
    bind=engine,
    autocommit=False,
    autoflush=False,
    expire_on_commit=False,
)


def init_db() -> None:
    """Inicializa la conexion y prepara el esquema/tablas cuando esten definidos."""
    if settings.DB_SCHEMA and settings.DB_SCHEMA != "public":
        with engine.begin() as conn:
            conn.execute(text(f'CREATE SCHEMA IF NOT EXISTS "{settings.DB_SCHEMA}"'))

    # Importar los modelos aqui una vez que se definan las tablas en app/models.py
    from app import models  # noqa: F401

    Base.metadata.create_all(bind=engine)
    logger.info(
        "Conexion lista con PostgreSQL (BD: %s, esquema: %s)",
        settings.POSTGRES_DB,
        settings.DB_SCHEMA,
    )


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
