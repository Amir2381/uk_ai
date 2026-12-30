import argparse
import sys

from app.config import settings
from app.database import SessionLocal
from app.services.ai import AIServiceError, get_ai_provider
from app.services.rag_service import sync_procedure_embeddings


def configure_console_encoding() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8")
        except Exception:
            pass


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="ایندکس‌گذاری برداری رویه‌های اداری دانشگاه برای جستجوی معنایی RAG"
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="بازسازی اجباری بردار تمام رویه‌ها حتی بدون تغییر متن",
    )
    return parser.parse_args()


def main() -> int:
    configure_console_encoding()
    args = parse_args()

    print("============================================================")
    print("ایندکس‌گذاری معنایی رویه‌های دانشگاه (RAG Embeddings)")
    print("============================================================")
    print(f"ارائه‌دهنده: {settings.ai_provider}")
    print(f"مدل Embedding: {settings.ai_embedding_model}")
    print(f"بُعد بردار: {settings.ai_embedding_dimensions}")
    print(f"بازسازی اجباری (--force): {'بله' if args.force else 'خیر'}")
    print("------------------------------------------------------------")

    db = SessionLocal()
    try:
        ai_provider = get_ai_provider()
        summary = sync_procedure_embeddings(
            db=db,
            ai_provider=ai_provider,
            force=args.force,
        )
    except AIServiceError as exc:
        print(f"[ناموفق] {exc.message}")
        return 1
    except Exception as exc:
        print(f"[ناموفق] خطای غیرمنتظره هنگام ایندکس‌گذاری: {exc}")
        return 1
    finally:
        db.close()

    print("[موفق] عملیات ایندکس‌گذاری با موفقیت به پایان رسید.")
    print(f"تعداد کل رویه‌ها: {summary['total']}")
    print(f"ایندکس‌شده جدید: {summary['indexed']}")
    print(f"به‌روزرسانی‌شده: {summary['updated']}")
    print(f"بدون تغییر (Skip): {summary['skipped']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
