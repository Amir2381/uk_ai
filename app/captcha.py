import base64
import hmac
import secrets
import time
import uuid
from typing import Dict, Tuple

CAPTCHA_TTL_SECONDS = 300
MAX_CAPTCHA_STORE_SIZE = 2000

_captcha_store: Dict[str, Tuple[str, float]] = {}
_rng = secrets.SystemRandom()

_DIGIT_TRANSLATION = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")
_DIGIT_COLORS = ("#1e3a8a", "#0f172a", "#1d4ed8", "#334155", "#1e293b")


def _cleanup_store(now: float) -> None:
    expired_keys = [
        key for key, (_, expires_at) in _captcha_store.items() if now >= expires_at
    ]
    for key in expired_keys:
        _captcha_store.pop(key, None)

    while len(_captcha_store) >= MAX_CAPTCHA_STORE_SIZE:
        oldest_key = next(iter(_captcha_store))
        _captcha_store.pop(oldest_key, None)


def _normalize_digits(value: str) -> str:
    return value.translate(_DIGIT_TRANSLATION).strip()


def _build_svg_image(code: str) -> str:
    width = 180
    height = 56

    curve_count = _rng.choice((2, 3))
    curves = []
    for _ in range(curve_count):
        y1 = _rng.randint(10, height - 10)
        cx = _rng.randint(45, width - 45)
        cy = _rng.randint(6, height - 6)
        y2 = _rng.randint(10, height - 10)
        stroke = _rng.choice(("#cbd5e1", "#bfdbfe", "#cbd5e1"))
        curves.append(
            f'<path d="M 8 {y1} Q {cx} {cy} {width - 8} {y2}" '
            f'fill="none" stroke="{stroke}" stroke-width="1.5" opacity="0.65" />'
        )

    digits = []
    for index, digit in enumerate(code):
        x = 28 + index * 31 + _rng.randint(-3, 3)
        y = 37 + _rng.randint(-4, 4)
        angle = _rng.randint(-12, 12)
        color = _rng.choice(_DIGIT_COLORS)
        digits.append(
            f'<text x="{x}" y="{y}" fill="{color}" font-size="28" '
            f'font-weight="700" font-family="ui-monospace, Consolas, monospace" '
            f'text-anchor="middle" transform="rotate({angle} {x} {y})">{digit}</text>'
        )

    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" '
        f'viewBox="0 0 {width} {height}">'
        f"<defs>"
        f'<linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">'
        f'<stop offset="0%" stop-color="#f8fafc" />'
        f'<stop offset="100%" stop-color="#eff6ff" />'
        f"</linearGradient>"
        f"</defs>"
        f'<rect width="{width}" height="{height}" rx="10" fill="url(#bg)" '
        f'stroke="#e2e8f0" stroke-width="1" />'
        f'{"".join(curves)}'
        f'{"".join(digits)}'
        f"</svg>"
    )
    encoded = base64.b64encode(svg.encode("utf-8")).decode("ascii")
    return f"data:image/svg+xml;base64,{encoded}"


def generate_captcha() -> Dict[str, object]:
    now = time.monotonic()
    _cleanup_store(now)

    code = "".join(secrets.choice("0123456789") for _ in range(5))
    captcha_id = str(uuid.uuid4())
    _captcha_store[captcha_id] = (code, now + CAPTCHA_TTL_SECONDS)

    return {
        "captcha_id": captcha_id,
        "captcha_image": _build_svg_image(code),
        "expires_in": CAPTCHA_TTL_SECONDS,
    }


def verify_and_consume_captcha(captcha_id: str, user_code: str) -> bool:
    if not captcha_id or not user_code:
        return False

    entry = _captcha_store.pop(captcha_id, None)
    if entry is None:
        return False

    expected_code, expires_at = entry
    if time.monotonic() >= expires_at:
        return False

    normalized_code = _normalize_digits(user_code)
    return hmac.compare_digest(expected_code, normalized_code)
