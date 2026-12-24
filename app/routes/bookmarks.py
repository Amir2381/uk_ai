from typing import List
from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session, joinedload

from app import models, schemas
from app.database import get_db
from app.security import get_current_user

router = APIRouter(prefix="/bookmarks", tags=["Bookmarks"])


@router.get("/", response_model=List[schemas.BookmarkResponse])
def get_my_bookmarks(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    bookmarks = (
        db.query(models.UserBookmark)
        .options(joinedload(models.UserBookmark.procedure))
        .filter(models.UserBookmark.user_id == current_user.id)
        .order_by(
            models.UserBookmark.created_at.desc(),
            models.UserBookmark.id.desc(),
        )
        .all()
    )
    return bookmarks


@router.post(
    "/{procedure_id}",
    response_model=schemas.BookmarkResponse,
    status_code=status.HTTP_201_CREATED,
)
def add_bookmark(
    procedure_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    procedure = (
        db.query(models.Procedure).filter(models.Procedure.id == procedure_id).first()
    )
    if not procedure:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Procedure not found",
        )

    existing_bookmark = (
        db.query(models.UserBookmark)
        .options(joinedload(models.UserBookmark.procedure))
        .filter(
            models.UserBookmark.user_id == current_user.id,
            models.UserBookmark.procedure_id == procedure_id,
        )
        .first()
    )
    if existing_bookmark:
        return existing_bookmark

    new_bookmark = models.UserBookmark(
        user_id=current_user.id,
        procedure_id=procedure_id,
    )
    db.add(new_bookmark)
    db.commit()
    db.refresh(new_bookmark)

    created_bookmark = (
        db.query(models.UserBookmark)
        .options(joinedload(models.UserBookmark.procedure))
        .filter(models.UserBookmark.id == new_bookmark.id)
        .first()
    )
    return created_bookmark


@router.delete(
    "/{procedure_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def remove_bookmark(
    procedure_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    bookmark = (
        db.query(models.UserBookmark)
        .filter(
            models.UserBookmark.user_id == current_user.id,
            models.UserBookmark.procedure_id == procedure_id,
        )
        .first()
    )
    if not bookmark:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bookmark not found",
        )

    db.delete(bookmark)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
