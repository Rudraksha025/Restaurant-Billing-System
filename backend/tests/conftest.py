"""Never connect to the configured TiDB database in the unit suite."""

import os
from base64 import b64encode

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

os.environ.update(
    DB_HOST="unused.invalid",
    DB_PASSWORD="unused",
    DB_USER="test",
    DB_NAME="unused",
    DB_PORT="4000",
    DEMO_EMAIL="demo@example.org",
    DEMO_PASSWORD="test-password",
    FRONTEND_URL="http://localhost:5173",
)
from main import app
from scripts.seed_demo import seed
from shared.db_service.database import Base, get_db


@pytest.fixture()
def factory(tmp_path):
    eng = create_engine(
        "sqlite:///" + (tmp_path / "db.sqlite").as_posix(),
        connect_args={"check_same_thread": False},
    )

    @event.listens_for(eng, "connect")
    def constraints(conn, _):
        conn.execute("PRAGMA foreign_keys=ON")

    Base.metadata.create_all(eng)
    sessions = sessionmaker(eng, expire_on_commit=False, autoflush=False)
    with sessions.begin() as db:
        seed(db)
    try:
        yield sessions
    finally:
        eng.dispose()


@pytest.fixture()
def client(factory):
    def test_session():
        with factory.begin() as db:
            yield db

    app.dependency_overrides[get_db] = test_session
    try:
        with TestClient(app, base_url="http://testserver/api/v1/") as c:
            c.headers["Authorization"] = (
                "Basic " + b64encode(b"demo@example.org:test-password").decode()
            )
            yield c
    finally:
        app.dependency_overrides.clear()
