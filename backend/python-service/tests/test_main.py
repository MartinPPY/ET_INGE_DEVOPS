import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import main as app_main
from app.config import settings
from app.database import Base, get_db


@pytest.fixture()
def client(monkeypatch):
    sqlite_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
        execution_options={"schema_translate_map": {settings.DB_SCHEMA: None}},
    )
    TestingSessionLocal = sessionmaker(
        bind=sqlite_engine,
        autocommit=False,
        autoflush=False,
        expire_on_commit=False,
    )
    Base.metadata.create_all(bind=sqlite_engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    monkeypatch.setattr(app_main, "init_db", lambda: None)
    app_main.app.dependency_overrides[get_db] = override_get_db

    with TestClient(app_main.app) as test_client:
        yield test_client

    app_main.app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=sqlite_engine)
    sqlite_engine.dispose()


def test_root_returns_service_metadata(client):
    response = client.get("/")
    assert response.status_code == 200
    body = response.json()
    assert body["runtime"] == "python-fastapi"
    assert body["table"] == "producto"
    assert body["status"] == "running"


def test_health_ok_when_database_responds(monkeypatch):
    class FakeResult:
        def scalar_one(self):
            return "ettransversal"

    class FakeSession:
        def execute(self, _query):
            return FakeResult()

    def override_get_db():
        yield FakeSession()

    monkeypatch.setattr(app_main, "init_db", lambda: None)
    app_main.app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app_main.app) as test_client:
            response = test_client.get("/health")
    finally:
        app_main.app.dependency_overrides.clear()

    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    assert response.json()["database"] == "ettransversal"
    assert response.json()["connected"] is True


def test_health_returns_503_on_database_error(monkeypatch):
    class FailingSession:
        def execute(self, _query):
            raise SQLAlchemyError("connection refused")

    def override_get_db():
        yield FailingSession()

    monkeypatch.setattr(app_main, "init_db", lambda: None)
    app_main.app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app_main.app) as test_client:
            response = test_client.get("/health")
    finally:
        app_main.app.dependency_overrides.clear()

    assert response.status_code == 503


def test_productos_crud_lifecycle(client):
    assert client.get("/productos").json() == []

    payload = {
        "nombre_producto": "Teclado Mecanico",
        "descripcion": "Switch red RGB",
        "precio": 49990,
        "stock": 15,
    }
    created = client.post("/productos", json=payload)
    assert created.status_code == 201
    item = created.json()
    product_id = item["id_producto"]
    assert item["nombre_producto"] == payload["nombre_producto"]
    assert item["precio"] == 49990
    assert item["stock"] == 15

    fetched = client.get(f"/productos/{product_id}")
    assert fetched.status_code == 200
    assert fetched.json()["id_producto"] == product_id

    updated = client.put(f"/productos/{product_id}", json={"precio": 44990, "stock": 10})
    assert updated.status_code == 200
    assert updated.json()["precio"] == 44990
    assert updated.json()["stock"] == 10

    deleted = client.delete(f"/productos/{product_id}")
    assert deleted.status_code == 204
    assert client.get(f"/productos/{product_id}").status_code == 404


def test_create_producto_rejects_invalid_payload(client):
    invalid_payload = {
        "nombre_producto": "",
        "descripcion": "Sin nombre",
        "precio": -100,
        "stock": -1,
    }
    response = client.post("/productos", json=invalid_payload)
    assert response.status_code == 422


def test_missing_producto_returns_404(client):
    assert client.get("/productos/9999").status_code == 404
    assert client.put("/productos/9999", json={"stock": 5}).status_code == 404
    assert client.delete("/productos/9999").status_code == 404
