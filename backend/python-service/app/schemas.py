from pydantic import BaseModel, ConfigDict, Field


class ProductoCreate(BaseModel):
    nombre_producto: str = Field(..., min_length=1, max_length=150)
    descripcion: str = Field(..., min_length=1, max_length=500)
    precio: int = Field(..., ge=0)
    stock: int = Field(..., ge=0)


class ProductoUpdate(BaseModel):
    nombre_producto: str | None = Field(default=None, min_length=1, max_length=150)
    descripcion: str | None = Field(default=None, min_length=1, max_length=500)
    precio: int | None = Field(default=None, ge=0)
    stock: int | None = Field(default=None, ge=0)


class ProductoResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_producto: int
    nombre_producto: str
    descripcion: str
    precio: int
    stock: int
