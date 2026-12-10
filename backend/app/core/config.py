import os
from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]  # .../backend


def normalize_database_url(raw: str) -> str:
    """Clean a pasted URL and force the psycopg v3 driver prefix."""
    url = (raw or "").strip()
    # Neon's "Connect" box can give: psql 'postgresql://...'
    if url.startswith("psql "):
        url = url[5:].strip()
    url = url.strip("'\"").strip()

    if url.startswith("postgres://"):
        url = "postgresql+psycopg://" + url[len("postgres://"):]
    elif url.startswith("postgresql://"):
        url = "postgresql+psycopg://" + url[len("postgresql://"):]
    return url


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    PROJECT_NAME: str = "NATIIR"
    API_V1_PREFIX: str = "/api/v1"
    DATABASE_URL: str = "postgresql+psycopg://natiir:natiir@localhost:5432/natiir"
    SECRET_KEY: str = "change-me-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30

    # M-Pesa Daraja (sandbox)
    MPESA_ENV: str = "sandbox"
    MPESA_CONSUMER_KEY: str = ""
    MPESA_CONSUMER_SECRET: str = ""
    MPESA_SHORTCODE: str = "174379"
    MPESA_PASSKEY: str = ""
    MPESA_CALLBACK_URL: str = "https://your-domain.com/api/v1/payments/callback"

    # Cloudinary (uploads). Leave empty to store files on local disk (dev only).
    CLOUDINARY_CLOUD_NAME: str = ""
    CLOUDINARY_API_KEY: str = ""
    CLOUDINARY_API_SECRET: str = ""
    CLOUDINARY_FOLDER: str = "natiir/properties"

    # On Render set this as JSON, e.g. ["https://your-frontend.onrender.com"]
    CORS_ORIGINS: list[str] = ["http://localhost:5173", "http://localhost:5174"]

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def _clean_database_url(cls, v):
        return normalize_database_url(v)


settings = Settings()

# Render sets RENDER=true. Never allow the localhost default there.
if os.getenv("RENDER") and "localhost" in settings.DATABASE_URL:
    raise RuntimeError(
        "DATABASE_URL is not set for this Render service "
        "(app is falling back to localhost). Add it under Environment."
    )