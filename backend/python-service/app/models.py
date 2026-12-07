"""
Modelos de base de datos para python-service (BD: ETTRANSVERSAL).

PENDIENTE: Definir aqui los nombres de las tablas y sus campos cuando se
acuerde el modelo de datos del proyecto.

Ejemplo de referencia (SQLAlchemy 2.0):

from sqlalchemy import Integer, String
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base

class NombreTabla(Base):
    __tablename__ = "nombre_tabla_pendiente"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    campo_ejemplo: Mapped[str] = mapped_column(String(120), nullable=False)
"""
