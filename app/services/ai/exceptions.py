class AIServiceError(Exception):
    def __init__(
        self,
        message: str = "خطا در ارتباط با سرویس هوش مصنوعی رخ داد.",
    ) -> None:
        super().__init__(message)
        self.message = message


class AIConfigurationError(AIServiceError):
    def __init__(
        self,
        message: str = "تنظیمات سرویس هوش مصنوعی معتبر نیست یا کلید API تنظیم نشده است.",
    ) -> None:
        super().__init__(message)


class AINetworkError(AIServiceError):
    def __init__(
        self,
        message: str = "خطا در ارتباط شبکه با سرویس هوش مصنوعی رخ داد. اتصال اینترنت و VPN را بررسی کنید.",
    ) -> None:
        super().__init__(message)


class AIGeoBlockedError(AIServiceError):
    def __init__(
        self,
        message: str = "دسترسی به سرویس هوش مصنوعی از موقعیت مکانی فعلی مسدود است. وضعیت VPN را بررسی کنید.",
    ) -> None:
        super().__init__(message)


class AIRateLimitError(AIServiceError):
    def __init__(
        self,
        message: str = "محدودیت سهمیه یا تعداد درخواست به سرویس هوش مصنوعی پر شده است.",
    ) -> None:
        super().__init__(message)


class AIProviderUnavailableError(AIServiceError):
    def __init__(
        self,
        message: str = "سرویس هوش مصنوعی در حال حاضر شلوغ یا موقتاً خارج از دسترس است.",
    ) -> None:
        super().__init__(message)
