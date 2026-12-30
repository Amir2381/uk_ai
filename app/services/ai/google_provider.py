import math
from typing import Any, Dict, List, Literal, Optional, Tuple

import httpx
from google import genai
from google.genai import errors as genai_errors
from google.genai import types

from app.config import PLACEHOLDER_API_KEYS, settings
from app.services.ai.base import BaseAIProvider, ChatMessage, LLMResponse
from app.services.ai.exceptions import (
    AIConfigurationError,
    AIGeoBlockedError,
    AINetworkError,
    AIProviderUnavailableError,
    AIRateLimitError,
    AIServiceError,
)

TASK_TYPE_MAPPING: Dict[str, str] = {
    "document": "RETRIEVAL_DOCUMENT",
    "query": "RETRIEVAL_QUERY",
}

ROLE_MAPPING: Dict[str, str] = {
    "user": "user",
    "assistant": "model",
}

GEO_KEYWORDS = (
    "location is not supported",
    "country",
    "region",
    "not available in your country",
)

API_KEY_KEYWORDS = (
    "api key",
    "api_key",
    "unauthenticated",
    "invalid credentials",
)

HIGH_DEMAND_KEYWORDS = (
    "high demand",
    "overloaded",
    "service unavailable",
    "temporarily unavailable",
)


def _l2_normalize(vector: List[float]) -> List[float]:
    norm = math.sqrt(sum(value * value for value in vector))
    if norm == 0.0:
        return vector
    return [value / norm for value in vector]


class GoogleAIStudioProvider(BaseAIProvider):
    def __init__(
        self,
        api_key: Optional[str] = None,
        primary_model: Optional[str] = None,
        fallback_model: Optional[str] = None,
        embedding_model: Optional[str] = None,
        embedding_dimensions: Optional[int] = None,
        request_timeout: Optional[int] = None,
        proxy_url: Optional[str] = None,
        client: Optional[Any] = None,
    ) -> None:
        raw_api_key = settings.ai_api_key if api_key is None else api_key
        self.api_key = raw_api_key.strip()
        self.primary_model = (primary_model or settings.ai_primary_model).strip()
        self.fallback_model = (fallback_model or settings.ai_fallback_model).strip()
        self.embedding_model = (embedding_model or settings.ai_embedding_model).strip()
        self.embedding_dimensions = (
            settings.ai_embedding_dimensions
            if embedding_dimensions is None
            else embedding_dimensions
        )
        self.request_timeout = (
            settings.ai_request_timeout if request_timeout is None else request_timeout
        )
        raw_proxy = settings.ai_proxy_url if proxy_url is None else proxy_url
        self.proxy_url = raw_proxy.strip() if raw_proxy and raw_proxy.strip() else None

        if client is not None:
            self._client = client
        else:
            if self.api_key in PLACEHOLDER_API_KEYS:
                raise AIConfigurationError(
                    "کلید AI_API_KEY تنظیم نشده است یا همچنان مقدار پیش‌فرض دارد."
                )
            self._client = self._build_client()

    def _build_client(self) -> genai.Client:
        http_options_kwargs: Dict[str, Any] = {
            "timeout": self.request_timeout * 1000,
        }
        if self.proxy_url:
            http_options_kwargs["client_args"] = {
                "proxy": self.proxy_url,
            }
        return genai.Client(
            api_key=self.api_key,
            http_options=types.HttpOptions(**http_options_kwargs),
        )

    def _map_error(self, exc: Exception) -> Tuple[AIServiceError, bool]:
        if isinstance(exc, AIServiceError):
            return exc, False

        if isinstance(exc, (httpx.TimeoutException, TimeoutError)):
            return (
                AINetworkError(
                    "زمان انتظار برای دریافت پاسخ از سرور هوش مصنوعی به پایان رسید. اتصال VPN یا مقدار AI_REQUEST_TIMEOUT را بررسی کنید."
                ),
                True,
            )

        if isinstance(exc, httpx.ProxyError):
            return (
                AINetworkError(
                    "اتصال از طریق پراکسی به سرویس هوش مصنوعی ناموفق بود. مقدار AI_PROXY_URL را بررسی کنید."
                ),
                False,
            )

        if isinstance(exc, (httpx.ConnectError, httpx.NetworkError, OSError)):
            return (
                AINetworkError(
                    "ارتباط شبکه با سرویس هوش مصنوعی برقرار نشد. اینترنت و وضعیت روشن بودن VPN را بررسی کنید."
                ),
                False,
            )

        if isinstance(exc, genai_errors.APIError):
            code = getattr(exc, "code", None)
            message = str(getattr(exc, "message", "") or exc)
            lower_msg = message.lower()

            if any(keyword in lower_msg for keyword in GEO_KEYWORDS) or code == 403:
                return (
                    AIGeoBlockedError(
                        "دسترسی به سرویس هوش مصنوعی رد شد. این خطا معمولاً به‌دلیل محدودیت موقعیت مکانی (VPN خاموش یا خارج از TUN Mode) یا محدودیت کلید رخ می‌دهد."
                    ),
                    False,
                )

            if code == 401 or (
                code == 400
                and any(keyword in lower_msg for keyword in API_KEY_KEYWORDS)
            ):
                return (
                    AIConfigurationError(
                        "کلید AI_API_KEY نامعتبر است یا دسترسی لازم را ندارد."
                    ),
                    False,
                )

            if code == 429:
                return (
                    AIRateLimitError(
                        "سهمیه رایگان یا محدودیت تعداد درخواست در دقیقه (کد 429) پر شده است."
                    ),
                    True,
                )

            if code == 503 or any(
                keyword in lower_msg for keyword in HIGH_DEMAND_KEYWORDS
            ):
                return (
                    AIProviderUnavailableError(
                        "سرور هوش مصنوعی برای این مدل در حال حاضر شلوغ است (کد 503)."
                    ),
                    True,
                )

            if code in (408, 504) or "timeout" in lower_msg or "deadline" in lower_msg:
                return (
                    AINetworkError(
                        "درخواست به سرویس هوش مصنوعی با اتمام زمان انتظار (Timeout) مواجه شد."
                    ),
                    True,
                )

            if code == 404:
                return (
                    AIServiceError(
                        "مدل هوش مصنوعی درخواست‌شده یافت نشد. نام دقیق مدل را در فایل .env بررسی کنید."
                    ),
                    False,
                )

            if code == 400:
                return (
                    AIServiceError("درخواست ارسالی به سرویس هوش مصنوعی نامعتبر است."),
                    False,
                )

            return (
                AIServiceError(f"خطا در دریافت پاسخ از سرویس هوش مصنوعی (کد {code})."),
                False,
            )

        return (
            AIServiceError("خطای غیرمنتظره در سرویس هوش مصنوعی رخ داد."),
            False,
        )

    def _build_contents(self, messages: List[ChatMessage]) -> List[types.Content]:
        contents: List[types.Content] = []
        for message in messages:
            google_role = ROLE_MAPPING.get(message.role)
            if google_role is None:
                raise AIServiceError(f"نقش پیام نامعتبر است: {message.role}")
            contents.append(
                types.Content(
                    role=google_role,
                    parts=[types.Part.from_text(text=message.content)],
                )
            )
        return contents

    def _generate_with_model(
        self,
        model_id: str,
        contents: List[types.Content],
        config: types.GenerateContentConfig,
    ) -> str:
        response = self._client.models.generate_content(
            model=model_id,
            contents=contents,
            config=config,
        )
        answer_text = (getattr(response, "text", None) or "").strip()
        if not answer_text:
            raise AIServiceError("مدل هوش مصنوعی پاسخ خالی برگرداند.")
        return answer_text

    def generate_chat_response(
        self,
        system_instruction: str,
        messages: List[ChatMessage],
        temperature: float = 0.2,
        max_output_tokens: int = 1024,
    ) -> LLMResponse:
        if not messages:
            raise AIServiceError("لیست پیام‌ها برای ارسال به مدل خالی است.")

        contents = self._build_contents(messages)
        config = types.GenerateContentConfig(
            system_instruction=system_instruction or None,
            temperature=temperature,
            max_output_tokens=max_output_tokens,
        )

        try:
            text = self._generate_with_model(self.primary_model, contents, config)
            return LLMResponse(
                text=text,
                model_used=self.primary_model,
                used_fallback=False,
            )
        except Exception as exc:
            mapped_error, should_fallback = self._map_error(exc)
            can_fallback = (
                should_fallback
                and bool(self.fallback_model)
                and self.fallback_model != self.primary_model
            )
            if not can_fallback:
                raise mapped_error from exc

        try:
            fallback_text = self._generate_with_model(
                self.fallback_model,
                contents,
                config,
            )
            return LLMResponse(
                text=fallback_text,
                model_used=self.fallback_model,
                used_fallback=True,
            )
        except Exception as fallback_exc:
            mapped_fallback_error, _ = self._map_error(fallback_exc)
            raise mapped_fallback_error from fallback_exc

    def embed_text(
        self,
        text: str,
        task_type: Literal["document", "query"] = "query",
    ) -> List[float]:
        cleaned_text = (text or "").strip()
        if not cleaned_text:
            raise AIServiceError("متن ورودی برای ساخت بردار نمی‌تواند خالی باشد.")

        google_task_type = TASK_TYPE_MAPPING.get(task_type)
        if google_task_type is None:
            raise AIServiceError(f"نوع تسک Embedding نامعتبر است: {task_type}")

        config = types.EmbedContentConfig(
            task_type=google_task_type,
            output_dimensionality=self.embedding_dimensions,
        )

        try:
            response = self._client.models.embed_content(
                model=self.embedding_model,
                contents=cleaned_text,
                config=config,
            )
        except Exception as exc:
            mapped_error, _ = self._map_error(exc)
            raise mapped_error from exc

        embeddings = getattr(response, "embeddings", None) or []
        raw_values = embeddings[0].values if embeddings and embeddings[0].values else []
        if not raw_values:
            raise AIServiceError("بردار خروجی مدل Embedding خالی است.")

        float_vector = [float(value) for value in raw_values]
        return _l2_normalize(float_vector)
