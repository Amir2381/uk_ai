from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app import models, schemas
from app.captcha import generate_captcha, verify_and_consume_captcha
from app.database import get_db
from app.security import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.get("/captcha", response_model=schemas.CaptchaResponse)
def get_captcha():
    return generate_captcha()


@router.post("/login", response_model=schemas.TokenResponse)
def login(
    login_data: schemas.LoginRequest,
    db: Session = Depends(get_db),
):
    is_valid_captcha = verify_and_consume_captcha(
        login_data.captcha_id,
        login_data.captcha_code,
    )
    if not is_valid_captcha:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="کد امنیتی نامعتبر یا منقضی شده است.",
        )

    username = login_data.username.strip()
    user = db.query(models.User).filter(models.User.username == username).first()

    if (
        not user
        or not user.is_active
        or not verify_password(login_data.password, user.hashed_password)
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="نام کاربری یا رمز عبور اشتباه است.",
        )

    access_token = create_access_token(
        {
            "sub": user.id,
            "role": user.role,
        }
    )
    return schemas.TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=user,
    )


@router.get("/me", response_model=schemas.UserResponse)
def get_me(current_user: models.User = Depends(get_current_user)):
    return current_user


@router.patch("/me/username", response_model=schemas.UserResponse)
def change_username(
    payload: schemas.ChangeUsernameRequest,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    existing_user = (
        db.query(models.User)
        .filter(
            models.User.username == payload.new_username,
            models.User.id != current_user.id,
        )
        .first()
    )
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="این نام کاربری قبلاً توسط کاربر دیگری انتخاب شده است.",
        )

    current_user.username = payload.new_username
    db.commit()
    db.refresh(current_user)
    return current_user


@router.patch("/me/password", response_model=schemas.UserResponse)
def change_password(
    payload: schemas.ChangePasswordRequest,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="رمز عبور فعلی اشتباه است.",
        )

    current_user.hashed_password = hash_password(payload.new_password)
    current_user.is_default_password = False
    db.commit()
    db.refresh(current_user)
    return current_user
