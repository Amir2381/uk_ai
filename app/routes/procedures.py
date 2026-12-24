from datetime import datetime
from typing import List, Literal, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import case, func, or_
from sqlalchemy.orm import Session, joinedload, selectinload

from app import models, schemas
from app.database import get_db
from app.security import get_current_user

router = APIRouter(
    prefix="/procedures",
    tags=["Procedures"],
    dependencies=[Depends(get_current_user)],
)


def get_current_season() -> str:
    current_month = datetime.now().month
    if current_month in (2, 9, 10):
        return "start_of_semester"
    if current_month in (1, 6, 7):
        return "end_of_semester"
    return "all_year"


@router.get("/search", response_model=List[schemas.ProcedureResponse])
def search_procedures(q: str, db: Session = Depends(get_db)):
    search_query = f"%{q}%"
    results = (
        db.query(models.Procedure)
        .filter(models.Procedure.title.ilike(search_query))
        .all()
    )
    return results


@router.get("/categories", response_model=List[schemas.CategorySummaryResponse])
def get_categories_summary(db: Session = Depends(get_db)):
    rows = (
        db.query(
            models.Procedure.category.label("name"),
            func.count(models.Procedure.id).label("procedure_count"),
        )
        .filter(models.Procedure.category.isnot(None))
        .group_by(models.Procedure.category)
        .order_by(
            func.count(models.Procedure.id).desc(),
            models.Procedure.category.asc(),
        )
        .all()
    )
    return [
        schemas.CategorySummaryResponse(
            name=row.name,
            procedure_count=row.procedure_count,
        )
        for row in rows
    ]


@router.get("/trending", response_model=List[schemas.ProcedureResponse])
def get_trending_procedures(
    season: Optional[
        Literal["start_of_semester", "end_of_semester", "all_year"]
    ] = None,
    db: Session = Depends(get_db),
):
    active_season = season if season else get_current_season()
    season_match_priority = case(
        (models.Procedure.season_tag == active_season, 0),
        else_=1,
    )
    procedures = (
        db.query(models.Procedure)
        .filter(
            or_(
                models.Procedure.season_tag == active_season,
                models.Procedure.is_pinned.is_(True),
            )
        )
        .order_by(
            season_match_priority,
            models.Procedure.is_pinned.desc(),
            models.Procedure.id.asc(),
        )
        .all()
    )
    return procedures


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


@router.get("/{procedure_id}", response_model=schemas.ProcedureDetailResponse)
def get_procedure_detail(
    procedure_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    procedure = (
        db.query(models.Procedure)
        .options(
            joinedload(models.Procedure.department),
            selectinload(models.Procedure.steps).joinedload(models.ProcedureStep.staff),
        )
        .filter(models.Procedure.id == procedure_id)
        .first()
    )
    if not procedure:
        raise HTTPException(status_code=404, detail="Procedure not found")

    is_bookmarked = (
        db.query(models.UserBookmark.id)
        .filter(
            models.UserBookmark.user_id == current_user.id,
            models.UserBookmark.procedure_id == procedure.id,
        )
        .first()
        is not None
    )

    detail = schemas.ProcedureDetailResponse.model_validate(procedure)
    return detail.model_copy(update={"is_bookmarked": is_bookmarked})
