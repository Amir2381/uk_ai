from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app import models, schemas

router = APIRouter(prefix="/procedures", tags=["Procedures"])


@router.get("/search", response_model=List[schemas.ProcedureResponse])
def search_procedures(q: str, db: Session = Depends(get_db)):
    search_query = f"%{q}%"
    results = (
        db.query(models.Procedure)
        .filter(models.Procedure.title.ilike(search_query))
        .all()
    )
    return results


@router.get("/category/{category_name}", response_model=List[schemas.ProcedureResponse])
def get_procedures_by_category(category_name: str, db: Session = Depends(get_db)):
    procedures = (
        db.query(models.Procedure)
        .filter(models.Procedure.category == category_name)
        .all()
    )
    if not procedures:
        raise HTTPException(
            status_code=404, detail="No procedures found in this category"
        )
    return procedures
