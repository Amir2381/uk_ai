import sys
import time
from typing import Any, Dict, List, Optional, Set, Tuple

import httpx
from google import genai
from google.genai import errors as genai_errors
from google.genai import types

from app.config import ENV_FILE_PATH, settings

TEST_PROMPT_FA = (
    "در یک جمله کوتاه فارسی بگو چطور می‌توانی به دانشجویان دانشگاه کمک کنی؟"
)
TEST_EMBEDDING_TEXT_FA = "درخواست صدور المثنی کارت دانشجویی و مدارک مورد نیاز آن"


def configure_console_encoding() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8")
        except Exception:
            pass


def normalize_model_id(raw_name: str) -> str:
    cleaned = (raw_name or "").strip()
    if cleaned.startswith("models/"):
        return cleaned[len("models/") :]
    return cleaned


def build_client() -> genai.Client:
    http_options_kwargs: Dict[str, Any] = {
        "timeout": settings.ai_request_timeout * 1000,
    }
    if settings.ai_proxy_url:
        http_options_kwargs["client_args"] = {
            "proxy": settings.ai_proxy_url,
        }
    return genai.Client(
        api_key=settings.ai_api_key,
        http_options=types.HttpOptions(**http_options_kwargs),
    )


def diagnose_exception(exc: Exception) -> Tuple[str, str]:
    if isinstance(exc, (httpx.TimeoutException, TimeoutError)):
        return (
            "خطای Timeout (اتمام زمان انتظار)",
            "پاسخی از سرور گوگل در زمان تعیین‌شده دریافت نشد. اتصال VPN (به‌ویژه حالت TUN Mode) یا مقدار AI_REQUEST_TIMEOUT در فایل .env را بررسی کنید.",
        )

    if isinstance(exc, httpx.ProxyError):
        return (
            "خطای پراکسی (Proxy Error)",
            "اتصال از طریق پراکسی ناموفق بود. مقدار AI_PROXY_URL در فایل .env یا پورت پراکسی سیستم را بررسی کنید.",
        )

    if isinstance(exc, (httpx.ConnectError, httpx.NetworkError, OSError)):
        return (
            "خطای شبکه و اتصال (Network Error)",
            "ارتباط با سرور گوگل برقرار نشد. اینترنت و وضعیت روشن بودن VPN را بررسی کنید.",
        )

    if isinstance(exc, genai_errors.APIError):
        code = getattr(exc, "code", None)
        message = str(getattr(exc, "message", "") or exc)
        lower_msg = message.lower()

        geo_keywords = (
            "location is not supported",
            "country",
            "region",
            "not available in your country",
        )
        if any(keyword in lower_msg for keyword in geo_keywords):
            return (
                f"خطای تحریم جغرافیایی / موقعیت مکانی (کد {code})",
                "آی‌پی فعلی توسط Google AI Studio پشتیبانی نمی‌شود. مطمئن شوید VPN روی کشور مجاز (اروپا/آمریکا) و در حالت TUN Mode فعال است یا AI_PROXY_URL را تنظیم کنید.",
            )

        if code == 403:
            return (
                "خطای دسترسی / تحریم جغرافیایی (کد 403)",
                "دسترسی رد شد. این خطا معمولاً به‌دلیل محدودیت موقعیت مکانی (VPN خاموش یا خارج از TUN Mode) یا محدودیت روی کلید API رخ می‌دهد.",
            )

        api_key_keywords = (
            "api key",
            "api_key",
            "unauthenticated",
            "invalid credentials",
        )
        if code == 401 or (
            code == 400 and any(keyword in lower_msg for keyword in api_key_keywords)
        ):
            return (
                f"خطای کلید API نامعتبر (کد {code})",
                "کلید AI_API_KEY در فایل .env معتبر نیست یا به‌درستی کپی نشده است. کلید را در aistudio.google.com بررسی و در .env اصلاح کنید.",
            )

        if code == 404:
            return (
                "خطای نبود مدل (کد 404)",
                "مدل درخواست‌شده روی این اکانت یا این نسخه API وجود ندارد. نام دقیق مدل را از لیست مدل‌های کشف‌شده برداشته و در .env جایگزین کنید.",
            )

        if code == 429:
            return (
                "خطای محدودیت سهمیه / تعداد درخواست (کد 429)",
                "سهمیه رایگان یا محدودیت درخواست در دقیقه (Rate Limit) پر شده است. یک دقیقه صبر کنید و دوباره امتحان کنید یا مدل دیگری انتخاب کنید.",
            )

        high_demand_keywords = (
            "high demand",
            "overloaded",
            "service unavailable",
            "temporarily unavailable",
        )
        if code == 503 or any(keyword in lower_msg for keyword in high_demand_keywords):
            return (
                f"خطای شلوغی موقت سرور / High Demand (کد {code or 503})",
                "سرورهای گوگل برای این مدل در حال حاضر زیر بار ترافیک سنگین قرار دارند و این خطا موقتی است. چند لحظه بعد دوباره تلاش کنید یا در فایل .env از یک مدل جایگزین استفاده کنید.",
            )

        if code == 400:
            return (
                "خطای درخواست نامعتبر (کد 400)",
                f"درخواست توسط API رد شد. جزئیات سرور: {message}",
            )

        return (
            f"خطای سرور API (کد {code})",
            f"جزئیات دریافتی از سرور: {message}",
        )

    return (
        f"خطای غیرمنتظره ({type(exc).__name__})",
        str(exc),
    )


def print_error_box(title: str, exc: Exception) -> None:
    category, guidance = diagnose_exception(exc)
    print(f"   [ناموفق] {title}")
    print(f"   نوع خطا: {category}")
    print(f"   راهنما: {guidance}")


def check_configuration() -> bool:
    print("============================================================")
    print("۱) بررسی تنظیمات فایل .env و لایه config")
    print("============================================================")
    print(f"مسیر فایل .env: {ENV_FILE_PATH}")
    print(f"وجود فایل .env: {'بله' if ENV_FILE_PATH.exists() else 'خیر'}")
    print(f"ارائه‌دهنده (AI_PROVIDER): {settings.ai_provider}")
    print(f"مدل اصلی (AI_PRIMARY_MODEL): {settings.ai_primary_model}")
    print(f"مدل بک‌آپ (AI_FALLBACK_MODEL): {settings.ai_fallback_model}")
    print(f"مدل Embedding (AI_EMBEDDING_MODEL): {settings.ai_embedding_model}")
    print(
        f"بُعد Embedding (AI_EMBEDDING_DIMENSIONS): {settings.ai_embedding_dimensions}"
    )
    print(f"زمان انتظار (AI_REQUEST_TIMEOUT): {settings.ai_request_timeout} ثانیه")
    print(
        f"پراکسی (AI_PROXY_URL): {settings.ai_proxy_url or 'تنظیم نشده (استفاده از شبکه سیستم/VPN)'}"
    )

    if not settings.is_ai_api_key_configured:
        print(
            "\n[ناموفق] کلید AI_API_KEY در فایل .env تنظیم نشده یا همچنان مقدار پیش‌فرض است."
        )
        print(
            "لطفاً کلید واقعی خود را در فایل .env قرار دهید و دوباره اسکریپت را اجرا کنید."
        )
        return False

    print("وضعیت کلید API: تنظیم شده (برای امنیت چاپ نمی‌شود)")
    print("[موفق] تنظیمات اولیه معتبر هستند.\n")
    return True


def discover_models(client: genai.Client) -> Optional[Dict[str, List[str]]]:
    print("============================================================")
    print("۲) بررسی اتصال و کشف مدل‌های فعال روی اکانت")
    print("============================================================")
    try:
        all_models: List[str] = []
        gemini_fast_models: List[str] = []
        gemma_models: List[str] = []
        embedding_models: List[str] = []

        for model in client.models.list():
            model_id = normalize_model_id(getattr(model, "name", ""))
            if not model_id:
                continue

            all_models.append(model_id)
            lower_id = model_id.lower()
            actions = getattr(model, "supported_actions", None) or []

            is_embedding = "embedContent" in actions or "embedding" in lower_id
            supports_generate = (not actions) or ("generateContent" in actions)

            if is_embedding:
                embedding_models.append(model_id)
            elif "gemma" in lower_id and supports_generate:
                gemma_models.append(model_id)
            elif (
                "gemini" in lower_id
                and ("flash" in lower_id or "lite" in lower_id)
                and supports_generate
            ):
                gemini_fast_models.append(model_id)

        all_models_set: Set[str] = set(all_models)
        gemini_fast_models.sort()
        gemma_models.sort()
        embedding_models.sort()

        print(f"تعداد کل مدل‌های در دسترس روی این اکانت: {len(all_models)}")

        print("\nمدل‌های سبک/فلش خانواده Gemini:")
        if gemini_fast_models:
            for item in gemini_fast_models:
                print(f"  - {item}")
        else:
            print("  (موردی یافت نشد)")

        print("\nمدل‌های خانواده Gemma:")
        if gemma_models:
            for item in gemma_models:
                print(f"  - {item}")
        else:
            print("  (موردی یافت نشد)")

        print("\nمدل‌های خانواده Embedding:")
        if embedding_models:
            for item in embedding_models:
                print(f"  - {item}")
        else:
            print("  (موردی یافت نشد)")

        print("\nتطبیق مدل‌های تنظیم‌شده در فایل .env با مدل‌های واقعی API:")
        fallback_candidates = gemini_fast_models + gemma_models
        checks = [
            ("AI_PRIMARY_MODEL", settings.ai_primary_model, gemini_fast_models),
            ("AI_FALLBACK_MODEL", settings.ai_fallback_model, fallback_candidates),
            ("AI_EMBEDDING_MODEL", settings.ai_embedding_model, embedding_models),
        ]
        for env_key, configured_id, candidates in checks:
            if configured_id in all_models_set:
                print(
                    f"  [تأیید] {env_key} = {configured_id} (دقیقاً در API موجود است)"
                )
            else:
                print(
                    f"  [هشدار] {env_key} = {configured_id} در لیست دقیق API پیدا نشد!"
                )
                if candidates:
                    suggestions = ", ".join(candidates[:5])
                    print(f"          پیشنهادهای جایگزین موجود در API: {suggestions}")
                else:
                    print("          هیچ مدل جایگزینی در این خانواده پیدا نشد.")

        print()
        return {
            "all": all_models,
            "gemini_fast": gemini_fast_models,
            "gemma": gemma_models,
            "embedding": embedding_models,
        }
    except Exception as exc:
        print_error_box("دریافت لیست مدل‌ها از Google AI Studio ناموفق بود", exc)
        print()
        return None


def test_text_model(client: genai.Client, label: str, model_id: str) -> bool:
    print(f"--- تست {label}: {model_id} ---")
    start_time = time.perf_counter()
    try:
        response = client.models.generate_content(
            model=model_id,
            contents=TEST_PROMPT_FA,
        )
        elapsed = time.perf_counter() - start_time
        answer_text = (getattr(response, "text", None) or "").strip()

        if not answer_text:
            print(
                f"   [ناموفق] مدل {model_id} پاسخ خالی برگرداند ({elapsed:.2f} ثانیه).\n"
            )
            return False

        print(f"   [موفق] زمان پاسخ‌گویی (Latency): {elapsed:.2f} ثانیه")
        print(f"   پاسخ مدل: {answer_text}\n")
        return True
    except Exception as exc:
        elapsed = time.perf_counter() - start_time
        print(f"   مدت زمان تا خطا: {elapsed:.2f} ثانیه")
        print_error_box(f"تست مدل {model_id}", exc)
        print()
        return False


def test_embedding_model(client: genai.Client, model_id: str) -> bool:
    print(f"--- تست مدل Embedding: {model_id} ---")
    start_time = time.perf_counter()
    used_custom_dimensions = True

    try:
        response = client.models.embed_content(
            model=model_id,
            contents=TEST_EMBEDDING_TEXT_FA,
            config=types.EmbedContentConfig(
                output_dimensionality=settings.ai_embedding_dimensions,
            ),
        )
    except genai_errors.APIError as exc:
        error_text = str(getattr(exc, "message", "") or exc).lower()
        if getattr(exc, "code", None) == 400 and (
            "dimension" in error_text or "output_dimensionality" in error_text
        ):
            used_custom_dimensions = False
            try:
                response = client.models.embed_content(
                    model=model_id,
                    contents=TEST_EMBEDDING_TEXT_FA,
                )
            except Exception as retry_exc:
                elapsed = time.perf_counter() - start_time
                print(f"   مدت زمان تا خطا: {elapsed:.2f} ثانیه")
                print_error_box(f"تست مدل Embedding ({model_id})", retry_exc)
                print()
                return False
        else:
            elapsed = time.perf_counter() - start_time
            print(f"   مدت زمان تا خطا: {elapsed:.2f} ثانیه")
            print_error_box(f"تست مدل Embedding ({model_id})", exc)
            print()
            return False
    except Exception as exc:
        elapsed = time.perf_counter() - start_time
        print(f"   مدت زمان تا خطا: {elapsed:.2f} ثانیه")
        print_error_box(f"تست مدل Embedding ({model_id})", exc)
        print()
        return False

    elapsed = time.perf_counter() - start_time
    embeddings = getattr(response, "embeddings", None) or []
    vector = embeddings[0].values if embeddings and embeddings[0].values else []
    vector_length = len(vector)

    if vector_length == 0:
        print(f"   [ناموفق] بردار خروجی خالی بود ({elapsed:.2f} ثانیه).\n")
        return False

    print(f"   [موفق] زمان اجرا (Latency): {elapsed:.2f} ثانیه")
    print(f"   طول بردار خروجی (Embedding Dimension): {vector_length}")
    if not used_custom_dimensions:
        print(
            f"   نکته: این مدل تنظیم بُعد دلخواه ({settings.ai_embedding_dimensions}) را پشتیبانی نکرد و با بُعد پیش‌فرض خودش ({vector_length}) اجرا شد."
        )
    print()
    return True


def main() -> int:
    configure_console_encoding()

    if not check_configuration():
        return 1

    client = build_client()
    discovered = discover_models(client)
    if discovered is None:
        print("به‌دلیل خطا در برقراری اتصال اولیه، تست‌های زنده متوقف شدند.")
        return 1

    print("============================================================")
    print("۳) اجرای تست زنده (Smoke Test)")
    print("============================================================")

    primary_ok = test_text_model(
        client,
        label="مدل اصلی (Primary)",
        model_id=settings.ai_primary_model,
    )
    fallback_ok = test_text_model(
        client,
        label="مدل بک‌آپ (Fallback)",
        model_id=settings.ai_fallback_model,
    )
    embedding_ok = test_embedding_model(
        client,
        model_id=settings.ai_embedding_model,
    )

    print("============================================================")
    print("۴) گزارش نهایی تست اتصال هوش مصنوعی")
    print("============================================================")
    print(
        f"مدل اصلی ({settings.ai_primary_model}): {'موفق' if primary_ok else 'ناموفق'}"
    )
    print(
        f"مدل بک‌آپ ({settings.ai_fallback_model}): {'موفق' if fallback_ok else 'ناموفق'}"
    )
    print(
        f"مدل Embedding ({settings.ai_embedding_model}): {'موفق' if embedding_ok else 'ناموفق'}"
    )

    if primary_ok and fallback_ok and embedding_ok:
        print("\nهمه تست‌ها با موفقیت کامل پاس شدند!")
        return 0

    print("\nحداقل یکی از تست‌ها ناموفق بود. پیام راهنمای بالا را بررسی کنید.")
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
