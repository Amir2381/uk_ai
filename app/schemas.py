from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Dict, Any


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


class ProcedureResponse(ProcedureBase):
    id: int
    model_config = ConfigDict(from_attributes=True)


class ProcedureDetailResponse(ProcedureResponse):
    department: Optional[DepartmentResponse] = None
    steps: List[ProcedureStepResponse] = []
    model_config = ConfigDict(from_attributes=True)
