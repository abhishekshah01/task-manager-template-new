"""Environment-based application settings, loaded from env vars / .env file."""
from pathlib import Path

from pydantic_settings import BaseSettings

# Resolve .env: supervisor CWD is /app/backend, CLI/test CWD is /app
_here = Path(__file__).resolve().parent  # …/app/backend
_env_path = _here / ".env"


class Settings(BaseSettings):
    MONGO_URL: str
    DB_NAME: str
    CORS_ORIGINS: str = "http://localhost:3000,http://localhost:3005"
    RATELIMIT_ENABLED: bool = True
    SECURE_COOKIES: bool = True
    MAX_BODY_SIZE: int = 1_048_576
    EMERGENT_AUTH_URL: str = "https://auth.emergentagent.com"
    SECRET_KEY: str
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7

    class Config:
        env_file = str(_env_path)
        env_file_encoding = "utf-8"


try:
    settings = Settings()
except Exception as exc:
    if "SECRET_KEY" in str(exc):
        raise ValueError(
            "SECRET_KEY environment variable is required but not set. "
            "Set it in backend/.env or as an environment variable."
        ) from exc
    raise
