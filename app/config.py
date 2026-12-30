import os
from dataclasses import dataclass, field
from pathlib import Path
from typing import Optional

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
ENV_FILE_PATH = BASE_DIR / ".env"

load_dotenv(dotenv_path=ENV_FILE_PATH)

PLACEHOLDER_API_KEYS = {
    "",
    "your_api_key_here",
}


def _get_str_env(name: str, default: str) -> str:
    value = os.getenv(name)
    if value is None:
        return default
    stripped = value.strip()
    return stripped if stripped else default


def _get_optional_env(name: str) -> Optional[str]:
    value = os.getenv(name)
    if value is None:
        return None
    stripped = value.strip()
    return stripped if stripped else None


def _get_int_env(name: str, default: int) -> int:
    raw_value = os.getenv(name)
    if raw_value is None or not raw_value.strip():
        return default
    try:
        parsed = int(raw_value.strip())
    except ValueError as exc:
        raise ValueError(
            f"Environment variable {name} must be an integer, got: {raw_value!r}"
        ) from exc
    if parsed <= 0:
        raise ValueError(
            f"Environment variable {name} must be a positive integer, got: {parsed}"
        )
    return parsed


@dataclass(frozen=True)
class Settings:
    ai_provider: str
    ai_api_key: str = field(repr=False)
    ai_primary_model: str
    ai_fallback_model: str
    ai_embedding_model: str
    ai_embedding_dimensions: int
    ai_request_timeout: int
    ai_base_url: Optional[str] = None
    ai_proxy_url: Optional[str] = None

    @property
    def is_ai_api_key_configured(self) -> bool:
        return self.ai_api_key.strip() not in PLACEHOLDER_API_KEYS


def load_settings() -> Settings:
    return Settings(
        ai_provider=_get_str_env("AI_PROVIDER", "google_ai_studio"),
        ai_api_key=os.getenv("AI_API_KEY", "").strip(),
        ai_primary_model=_get_str_env("AI_PRIMARY_MODEL", "gemini-3.5-flash-lite"),
        ai_fallback_model=_get_str_env("AI_FALLBACK_MODEL", "gemini-3.1-flash-lite"),
        ai_embedding_model=_get_str_env("AI_EMBEDDING_MODEL", "gemini-embedding-2"),
        ai_embedding_dimensions=_get_int_env("AI_EMBEDDING_DIMENSIONS", 768),
        ai_request_timeout=_get_int_env("AI_REQUEST_TIMEOUT", 20),
        ai_base_url=_get_optional_env("AI_BASE_URL"),
        ai_proxy_url=_get_optional_env("AI_PROXY_URL"),
    )


settings = load_settings()
