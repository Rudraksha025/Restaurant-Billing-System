"""Read-only check of the configured database. Does not stamp Alembic."""

from sqlalchemy import inspect, select, text

from shared.db_service.database import Base, ca_path, engine
from src.models import RestaurantSettings


def check_schema(conn):
    inspector = inspect(conn)
    tables = set(inspector.get_table_names())
    missing = set(Base.metadata.tables) - tables
    if missing:
        raise RuntimeError("Missing tables: " + ", ".join(sorted(missing)))
    for name, table in Base.metadata.tables.items():
        columns = {c["name"] for c in inspector.get_columns(name)}
        absent = set(table.columns.keys()) - columns
        if absent:
            raise RuntimeError(f"{name} missing columns: {sorted(absent)}")
    if (
        conn.scalar(select(RestaurantSettings.id).where(RestaurantSettings.id == 1))
        is None
    ):
        raise RuntimeError(
            "Missing restaurant settings. Check the target and run python -m scripts.seed_demo if this is your demo database."
        )
    print("Verified 9 tables, expected columns and restaurant settings.")


def main():
    if not ca_path.is_file():
        raise SystemExit("Check DB_SSL_CA. Certificate not found.")
    with engine.connect() as conn:
        print("Connected to", conn.scalar(text("SELECT DATABASE()")))
        check_schema(conn)


if __name__ == "__main__":
    main()
