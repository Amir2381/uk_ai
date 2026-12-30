import sys
from types import SimpleNamespace
from typing import List, Optional

from google.genai import errors as genai_errors

from app.config import settings
from app.database import SessionLocal
from app.services.ai import (
    AIServiceError,
    ChatMessage,
    GoogleAIStudioProvider,
    get_ai_provider,
)
from app.services.rag_service import RetrievedProcedure, retrieve_relevant_procedures

DEFAULT_TOP_K = 3
DEFAULT_MIN_SCORE = 0.35


def configure_console_encoding() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8")
        except Exception:
            pass


def procedure_has_staff(item: RetrievedProcedure, staff_name: str) -> bool:
    for step in item.procedure.steps or []:
        if step.staff and step.staff.name == staff_name:
            return True
    return False


def print_retrieval_results(results: List[RetrievedProcedure]) -> None:
    if not results:
        print("   (هیچ رویه‌ای بالاتر از آستانه min_score برنگشت)")
        return

    for rank, item in enumerate(results, start=1):
        staff_names = []
        for step in item.procedure.steps or []:
            if step.staff and step.staff.name not in staff_names:
                staff_names.append(step.staff.name)
        staff_summary = "، ".join(staff_names) if staff_names else "بدون کارمند مشخص"
        print(
            f"   رتبه {rank}: {item.procedure.title} "
            f"| امتیاز: {item.score:.4f} "
            f"| دسته: {item.procedure.category} "
            f"| مسئولین: {staff_summary}"
        )


class FakeModelsAPI:
    def __init__(
        self,
        primary_model: str,
        fallback_model: str,
        error_code: int,
        error_message: str,
    ) -> None:
        self.primary_model = primary_model
        self.fallback_model = fallback_model
        self.error_code = error_code
        self.error_message = error_message
        self.called_models: List[str] = []

    def generate_content(self, model: str, contents, config=None):
        self.called_models.append(model)
        if model == self.primary_model:
            raise genai_errors.APIError(
                self.error_code,
                {"error": {"message": self.error_message}},
            )
        if model == self.fallback_model:
            return SimpleNamespace(text="پاسخ شبیه‌سازی‌شده از مدل بک‌آپ")
        raise AssertionError(f"Unexpected model called: {model}")


class FakeGenAIClient:
    def __init__(
        self,
        primary_model: str,
        fallback_model: str,
        error_code: int,
        error_message: str,
    ) -> None:
        self.models = FakeModelsAPI(
            primary_model=primary_model,
            fallback_model=fallback_model,
            error_code=error_code,
            error_message=error_message,
        )


def run_single_fallback_case(
    label: str,
    error_code: int,
    error_message: str,
) -> bool:
    fake_client = FakeGenAIClient(
        primary_model=settings.ai_primary_model,
        fallback_model=settings.ai_fallback_model,
        error_code=error_code,
        error_message=error_message,
    )
    provider = GoogleAIStudioProvider(
        api_key="mock-test-key",
        primary_model=settings.ai_primary_model,
        fallback_model=settings.ai_fallback_model,
        client=fake_client,
    )

    response = provider.generate_chat_response(
        system_instruction="شما دستیار دانشگاه هستید.",
        messages=[ChatMessage(role="user", content="سلام")],
    )

    expected_calls = [settings.ai_primary_model, settings.ai_fallback_model]
    passed = (
        response.used_fallback is True
        and response.model_used == settings.ai_fallback_model
        and fake_client.models.called_models == expected_calls
        and bool(response.text)
    )

    status_label = "موفق" if passed else "ناموفق"
    print(f"--- تست شبیه‌سازی {label} (کد {error_code}) ---")
    print(f"   مدل‌های فراخوانی‌شده به ترتیب: {fake_client.models.called_models}")
    print(f"   model_used: {response.model_used}")
    print(f"   used_fallback: {response.used_fallback}")
    print(f"   [{status_label}] نتیجه تست {label}\n")
    return passed


def run_fallback_unit_tests() -> bool:
    print("============================================================")
    print("۲) تست واحد شبیه‌سازی Auto-Fallback در GoogleAIStudioProvider")
    print("============================================================")

    case_503 = run_single_fallback_case(
        label="خطای شلوغی سرور (High Demand)",
        error_code=503,
        error_message="This model is currently experiencing high demand.",
    )
    case_429 = run_single_fallback_case(
        label="خطای سهمیه (Rate Limit)",
        error_code=429,
        error_message="Resource has been exhausted (quota exceeded).",
    )
    return case_503 and case_429


def run_rag_retrieval_tests() -> bool:
    print("============================================================")
    print("۱) تست زنده بازیابی معنایی (Semantic RAG Retrieval)")
    print("============================================================")
    print(
        f"مدل Embedding: {settings.ai_embedding_model} | "
        f"top_k={DEFAULT_TOP_K} | min_score={DEFAULT_MIN_SCORE}\n"
    )

    db = SessionLocal()
    try:
        ai_provider = get_ai_provider()

        relevant_cases = [
            {
                "id": 1,
                "query": "کارت دانشگاهم رو گم کردم چیکار باید بکنم؟",
                "expected_title": "صدور المثنی کارت دانشجویی",
                "expected_staff": None,
            },
            {
                "id": 2,
                "query": "میخوام از دانشگاه فارغ‌التحصیل شم چجوری تسویه کنم؟",
                "expected_title": "تسویه‌حساب فارغ‌التحصیلی",
                "expected_staff": None,
            },
            {
                "id": 3,
                "query": "ساعت کاری خانم کریمی چنده و کجاست؟",
                "expected_title": None,
                "expected_staff": "خانم کریمی",
            },
        ]

        relevant_passed = True
        relevant_top_scores: List[float] = []

        for case in relevant_cases:
            print(f"--- سوال {case['id']}: «{case['query']}» ---")
            results = retrieve_relevant_procedures(
                db=db,
                query=case["query"],
                ai_provider=ai_provider,
                top_k=DEFAULT_TOP_K,
                min_score=DEFAULT_MIN_SCORE,
            )
            print_retrieval_results(results)

            if not results:
                print("   [ناموفق] هیچ نتیجه‌ای پیدا نشد.\n")
                relevant_passed = False
                continue

            top_item = results[0]
            relevant_top_scores.append(top_item.score)

            if case["expected_title"] is not None:
                is_ok = top_item.procedure.title == case["expected_title"]
                expected_desc = f"رتبه ۱ برابر «{case['expected_title']}»"
            else:
                staff_name = case["expected_staff"]
                is_ok = procedure_has_staff(top_item, staff_name)
                expected_desc = f"رتبه ۱ مرتبط با «{staff_name}»"

            if is_ok:
                print(f"   [موفق] {expected_desc} تأیید شد.\n")
            else:
                print(
                    f"   [ناموفق] انتظار می‌رفت {expected_desc} باشد، "
                    f"اما «{top_item.procedure.title}» اول شد.\n"
                )
                relevant_passed = False

        irrelevant_query = "دستور پخت قرمه‌سبزی چیه؟"
        print(f"--- سوال 4 (نامربوط): «{irrelevant_query}» ---")
        filtered_irrelevant = retrieve_relevant_procedures(
            db=db,
            query=irrelevant_query,
            ai_provider=ai_provider,
            top_k=DEFAULT_TOP_K,
            min_score=DEFAULT_MIN_SCORE,
        )
        raw_irrelevant = retrieve_relevant_procedures(
            db=db,
            query=irrelevant_query,
            ai_provider=ai_provider,
            top_k=DEFAULT_TOP_K,
            min_score=0.0,
        )

        print(f"   نتایج فیلترشده (min_score={DEFAULT_MIN_SCORE}):")
        print_retrieval_results(filtered_irrelevant)
        print("   امتیازهای خام (بدون فیلتر، جهت کالیبراسیون فاز ۸):")
        print_retrieval_results(raw_irrelevant)

        irrelevant_top_score: Optional[float] = (
            raw_irrelevant[0].score if raw_irrelevant else None
        )
        min_relevant_score: Optional[float] = (
            min(relevant_top_scores) if relevant_top_scores else None
        )

        irrelevant_passed = False
        if irrelevant_top_score is None:
            irrelevant_passed = True
            print("   [موفق] هیچ برداری برای مقایسه وجود نداشت یا امتیازی ثبت نشد.\n")
        elif min_relevant_score is not None:
            score_gap = min_relevant_score - irrelevant_top_score
            print(
                f"   مقایسه آستانه: کمترین امتیاز رتبه ۱ سوالات مرتبط = {min_relevant_score:.4f} | "
                f"بالاترین امتیاز سوال نامربوط = {irrelevant_top_score:.4f} | "
                f"فاصله (Margin) = {score_gap:.4f}"
            )
            if len(filtered_irrelevant) == 0 or score_gap >= 0.05:
                irrelevant_passed = True
                print("   [موفق] سوال نامربوط به‌وضوح از سوالات دانشگاهی تفکیک شد.\n")
            else:
                print(
                    "   [ناموفق] امتیاز سوال نامربوط بیش از حد به سوالات مرتبط نزدیک است.\n"
                )
        else:
            print("   [ناموفق] به‌دلیل نبود نتیجه مرتبط، مقایسه آستانه ممکن نبود.\n")

        return relevant_passed and irrelevant_passed
    except AIServiceError as exc:
        print(f"[ناموفق] خطای سرویس هوش مصنوعی: {exc.message}\n")
        return False
    finally:
        db.close()


def main() -> int:
    configure_console_encoding()

    rag_ok = run_rag_retrieval_tests()
    fallback_ok = run_fallback_unit_tests()

    print("============================================================")
    print("۳) خلاصه نهایی تست‌های تسک ۷.۲")
    print("============================================================")
    print(f"تست بازیابی معنایی RAG (۴ سوال): {'موفق' if rag_ok else 'ناموفق'}")
    print(
        f"تست شبیه‌سازی Auto-Fallback (کدهای 503 و 429): {'موفق' if fallback_ok else 'ناموفق'}"
    )

    if rag_ok and fallback_ok:
        print("\nهمه تست‌های تسک ۷.۲ با موفقیت کامل پاس شدند!")
        return 0

    print("\nحداقل یکی از تست‌ها ناموفق بود. جزئیات بالا را بررسی کنید.")
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
