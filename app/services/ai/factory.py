from app.config import settings
from app.services.ai.base import BaseAIProvider
from app.services.ai.exceptions import AIConfigurationError
from app.services.ai.google_provider import GoogleAIStudioProvider


def get_ai_provider() -> BaseAIProvider:
    provider_name = settings.ai_provider.strip().lower()
    if provider_name == "google_ai_studio":
        return GoogleAIStudioProvider()
    raise AIConfigurationError(
        f"ارائه‌دهنده هوش مصنوعی پشتیبانی نمی‌شود: {settings.ai_provider}"
    )
