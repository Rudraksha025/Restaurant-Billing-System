from functools import lru_cache
from pathlib import Path

from pydantic import EmailStr, Field
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    APP_NAME: str = "Restaurant Billing System"
    APP_ENV: str = "development"
    DEMO_EMAIL: EmailStr
    DEMO_PASSWORD: str = Field(min_length=1, repr=False)
    DB_HOST: str = Field(min_length=1)
    DB_PORT: int = Field(default=4000, ge=1, le=65535)
    DB_USER: str = Field(min_length=1, repr=False)
    DB_PASSWORD: str = Field(min_length=1, repr=False)
    DB_NAME: str = "restaurant_billing"
    DB_SSL_CA: str = "certs/isrgrootx1.pem"
    FRONTEND_URL: str = "http://localhost:5173"

    model_config = SettingsConfigDict(
        env_file=ROOT / ".env",
        env_file_encoding="utf-8-sig",
        extra="ignore",
        hide_input_in_errors=True,
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()
