from sqlalchemy import text

from shared.db_service.database import engine

if __name__ == "__main__":
    with engine.connect() as conn:
        print(
            "TiDB connection successful!",
            conn.execute(text("SELECT DATABASE(),VERSION()")).one(),
        )
