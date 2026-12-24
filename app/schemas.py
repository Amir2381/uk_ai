import re
from datetime import datetime
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, ConfigDict, field_validator, model_validator

ReportType = Literal[
    "staff_absent",
    "location_changed",
    "hours_changed",
    "docs_changed",
    "other",
]


class CaptchaResponse(BaseModel):
    captcha_id: str
    captcha_image: str
    expires_in: int


class LoginRequest(BaseModel):
    username: str
    password: str
    captcha_id: str
    captcha_code: str


class UserResponse(BaseModel):
    id: int
    university_id: str
    username: str
    full_name: str
    role: str
    is_default_password: bool
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class ChangeUsernameRequest(BaseModel):
    new_username: str

    @field_validator("new_username")
    @classmethod
    def validate_new_username(cls, value: str) -> str:
        if any(ch.isspace() for ch in value):
            raise ValueError("نام کاربری نباید شامل فاصله خالی باشد.")
        if len(value) < 4:
            raise ValueError("نام کاربری باید حداقل ۴ کاراکتر باشد.")
        if not re.fullmatch(r"[A-Za-z0-9_.]+", value):
            raise ValueError(
                "نام کاربری فقط می‌تواند شامل حروف انگلیسی، اعداد، زیرخط (_) و نقطه (.) باشد."
            )
        return value


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

    @field_validator("new_password")
    @classmethod
    def validate_new_password(cls, value: str) -> str:
        if len(value) < 6:
            raise ValueError("رمز عبور جدید باید حداقل ۶ کاراکتر باشد.")
        return value

    @model_validator(mode="after")
    def check_passwords_different(self):
        if self.current_password == self.new_password:
            raise ValueError("رمز عبور جدید نباید با رمز عبور فعلی یکسان باشد.")
        return self


class DepartmentBase(BaseModel):
    name: str
    description: Optional[str] = None


class DepartmentResponse(DepartmentBase):
    id: int
    model_config = ConfigDict(from_attributes=True)


class StaffBase(BaseModel):
    name: str
    role: str
    building: str
    floor: Optional[str] = None
    room_number: str
    working_hours: str
    map_coordinates: Optional[Dict[str, Any]] = None
    department_id: int


class StaffResponse(StaffBase):
    id: int
    model_config = ConfigDict(from_attributes=True)


class ProcedureStepBase(BaseModel):
    step_order: int
    title: str
    description: Optional[str] = None
    staff_id: Optional[int] = None


class ProcedureStepResponse(ProcedureStepBase):
    id: int
    procedure_id: int
    staff: Optional[StaffResponse] = None
    model_config = ConfigDict(from_attributes=True)


class ProcedureBase(BaseModel):
    title: str
    category: str
    prerequisites: Dict[str, Any]
    department_id: int
    season_tag: Optional[str] = None
    is_pinned: bool = False


class ProcedureResponse(ProcedureBase):
    id: int
    model_config = ConfigDict(from_attributes=True)


class ProcedureDetailResponse(ProcedureResponse):
    department: Optional[DepartmentResponse] = None
    steps: List[ProcedureStepResponse] = []
    is_bookmarked: bool = False
    model_config = ConfigDict(from_attributes=True)


class BookmarkResponse(BaseModel):
    id: int
    procedure_id: int
    created_at: datetime
    procedure: ProcedureResponse
    model_config = ConfigDict(from_attributes=True)


class CategorySummaryResponse(BaseModel):
    name: str
    procedure_count: int


class IssueReportCreate(BaseModel):
    procedure_id: Optional[int] = None
    staff_id: Optional[int] = None
    report_type: ReportType
    description: Optional[str] = None

    @field_validator("description")
    @classmethod
    def normalize_description(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        stripped = value.strip()
        return stripped if stripped else None

    @model_validator(mode="after")
    def check_at_least_one_target(self):
        if self.procedure_id is None and self.staff_id is None:
            raise ValueError(
                "At least one of procedure_id or staff_id must be provided"
            )
        return self


class IssueReportResponse(BaseModel):
    id: int
    procedure_id: Optional[int] = None
    staff_id: Optional[int] = None
    report_type: str
    description: Optional[str] = None
    status: str
    admin_reply: Optional[str] = None
    replied_at: Optional[datetime] = None
    created_at: datetime
    procedure_title: Optional[str] = None
    staff_name: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


class AdminIssueReportResponse(IssueReportResponse):
    user_id: Optional[int] = None
    reporter_name: Optional[str] = None
    reporter_university_id: Optional[str] = None
    reporter_role: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)
