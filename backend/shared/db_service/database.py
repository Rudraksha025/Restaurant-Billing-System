from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.engine import URL
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from src.config.env_var import ROOT, get_settings

settings = get_settings()
database_url = URL.create(
    "mysql+pymysql",
    username=settings.DB_USER,
    password=settings.DB_PASSWORD,
    host=settings.DB_HOST,
    port=settings.DB_PORT,
    database=settings.DB_NAME,
    query={"charset": "utf8mb4"},
)
ca_path = ROOT / Path(settings.DB_SSL_CA)
engine = create_engine(
    database_url,
    pool_pre_ping=True,
    pool_recycle=1200,
    pool_size=4,
    max_overflow=4,
    hide_parameters=True,
    connect_args=dict(
        ssl_ca=str(ca_path),
        ssl_verify_cert=True,
        ssl_verify_identity=True,
        connect_timeout=10,
        read_timeout=20,
        write_timeout=20,
    ),
)


class Base(DeclarativeBase):
    pass


SessionLocal = sessionmaker(bind=engine, expire_on_commit=False, autoflush=False)


def get_db():
    # A single transaction per API request. Commit before the HTTP response is sent.
    with SessionLocal.begin() as session:
        yield session
