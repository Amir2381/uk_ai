from typing import List, Literal, Optional
from fastapi import APIRouter, Depends, HTTPException, status as http_status
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload, selectinload

from app import models, schemas
from app.database import get_db
from app.security import get_current_user, require_admin

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.post(
    "/",
    response_model=schemas.IssueReportResponse,
    status_code=http_status.HTTP_201_CREATED,
)
def create_report(
    report_data: schemas.IssueReportCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if report_data.procedure_id is not None:
        procedure = (
            db.query(models.Procedure)
            .filter(models.Procedure.id == report_data.procedure_id)
            .first()
        )
        if not procedure:
            raise HTTPException(
                status_code=http_status.HTTP_404_NOT_FOUND,
                detail="Procedure not found",
            )

    if report_data.staff_id is not None:
        staff = (
            db.query(models.Staff)
            .filter(models.Staff.id == report_data.staff_id)
            .first()
        )
        if not staff:
            raise HTTPException(
                status_code=http_status.HTTP_404_NOT_FOUND,
                detail="Staff member not found",
            )

    new_report = models.IssueReport(
        procedure_id=report_data.procedure_id,
        staff_id=report_data.staff_id,
        user_id=current_user.id,
        report_type=report_data.report_type,
        description=report_data.description,
    )
    db.add(new_report)
    db.commit()
    db.refresh(new_report)

    created_report = (
        db.query(models.IssueReport)
        .options(
            joinedload(models.IssueReport.procedure),
            joinedload(models.IssueReport.staff),
        )
        .filter(models.IssueReport.id == new_report.id)
        .first()
    )
    return created_report


@router.get("/my", response_model=List[schemas.IssueReportResponse])
def get_my_reports(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    reports = (
        db.query(models.IssueReport)
        .options(
            joinedload(models.IssueReport.procedure),
            joinedload(models.IssueReport.staff),
        )
        .filter(models.IssueReport.user_id == current_user.id)
        .order_by(
            models.IssueReport.created_at.desc(),
            models.IssueReport.id.desc(),
        )
        .all()
    )
    return reports


@router.get(
    "/procedure/{procedure_id}",
    response_model=List[schemas.IssueReportResponse],
)
def get_reports_for_procedure(
    procedure_id: int,
    _: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    procedure = (
        db.query(models.Procedure)
        .options(selectinload(models.Procedure.steps))
        .filter(models.Procedure.id == procedure_id)
        .first()
    )
    if not procedure:
        raise HTTPException(
            status_code=http_status.HTTP_404_NOT_FOUND,
            detail="Procedure not found",
        )

    step_staff_ids = [
        step.staff_id for step in procedure.steps if step.staff_id is not None
    ]

    if step_staff_ids:
        target_filter = or_(
            models.IssueReport.procedure_id == procedure_id,
            models.IssueReport.staff_id.in_(step_staff_ids),
        )
    else:
        target_filter = models.IssueReport.procedure_id == procedure_id

    reports = (
        db.query(models.IssueReport)
        .options(
            joinedload(models.IssueReport.procedure),
            joinedload(models.IssueReport.staff),
        )
        .filter(
            models.IssueReport.status.in_(["open", "verified"]),
            target_filter,
        )
        .order_by(
            models.IssueReport.created_at.desc(),
            models.IssueReport.id.desc(),
        )
        .all()
    )
    return reports


@router.get("/", response_model=List[schemas.AdminIssueReportResponse])
def get_all_reports(
    status: Optional[Literal["open", "verified", "resolved"]] = None,
    _: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    query = db.query(models.IssueReport).options(
        joinedload(models.IssueReport.procedure),
        joinedload(models.IssueReport.staff),
        joinedload(models.IssueReport.user),
    )
    if status:
        query = query.filter(models.IssueReport.status == status)

    reports = query.order_by(
        models.IssueReport.created_at.desc(),
        models.IssueReport.id.desc(),
    ).all()
    return reports
