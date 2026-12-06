from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Dict, Any


class ProcedureBase(BaseModel):
    title: str
    category: str
    prerequisites: Dict[str, Any]
    department_id: int


class ProcedureResponse(ProcedureBase):
    id: int
    model_config = ConfigDict(from_attributes=True)


class StaffBase(BaseModel):
    name: str
    role: str
    building: str
    room_number: str
    working_hours: str
    department_id: int


class StaffResponse(StaffBase):
    id: int
    model_config = ConfigDict(from_attributes=True)


class DepartmentBase(BaseModel):
    name: str
    description: Optional[str] = None


class DepartmentResponse(DepartmentBase):
    id: int
    model_config = ConfigDict(from_attributes=True)
