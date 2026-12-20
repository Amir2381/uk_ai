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
    created_at: datetime
    procedure_title: Optional[str] = None
    staff_name: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)
