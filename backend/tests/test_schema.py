import pytest
from alembic.config import Config
from sqlalchemy import create_engine, inspect
from sqlalchemy.orm import Session

from alembic import command
from scripts.check_schema import check_schema
from scripts.seed_demo import seed
from shared.db_service import database


def test_existing_or_fresh_schema(tmp_path, monkeypatch):
    engine = create_engine("sqlite:///" + (tmp_path / "demo.db").as_posix())
    try:
        with (
            engine.connect() as conn,
            pytest.raises(RuntimeError, match="Missing tables"),
        ):
            check_schema(conn)
        # Existing histories may use custom TiDB DDL. Only exercise the bundled revision.
        from pathlib import Path

        versions = list(Path("alembic/versions").glob("*.py"))
        if len(versions) != 1 or not versions[0].name.startswith("b100f0000001_"):
            pytest.skip("Local migration history preserved")
        monkeypatch.setattr(database, "engine", engine)
        command.upgrade(Config("alembic.ini"), "head")
        assert set(inspect(engine).get_table_names()) == set(
            database.Base.metadata.tables
        ) | {"alembic_version"}
        with Session(engine) as db, db.begin():
            seed(db)
            db.flush()
            check_schema(db.connection())
    finally:
        engine.dispose()
