from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app import models, schemas
from app.database import get_db
from app.security import get_current_user

router = APIRouter(
    prefix="/departments",
    tags=["Departments"],
    dependencies=[Depends(get_current_user)],
)


@router.get("/", response_model=List[schemas.DepartmentResponse])
def get_departments(db: Session = Depends(get_db)):
    departments = db.query(models.Department).all()
    return departments


@router.get("/{dept_id}/staff", response_model=List[schemas.StaffResponse])
def get_department_staff(dept_id: int, db: Session = Depends(get_db)):
    staff = db.query(models.Staff).filter(models.Staff.department_id == dept_id).all()
    if not staff:
        raise HTTPException(
            status_code=404, detail="Staff not found for this department"
        )
    return staff
