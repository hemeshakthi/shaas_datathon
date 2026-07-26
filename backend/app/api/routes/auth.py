from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import create_access_token, verify_password
from app.db.models import Officer
from app.db.session import get_db
from app.schemas.auth_schemas import LoginRequest, OfficerResponse, TokenResponse
from app.api.deps import get_current_user

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=TokenResponse)
def login(request: LoginRequest, db: Session = Depends(get_db)):
    officer = db.query(Officer).filter(Officer.username == request.username).first()
    if not officer or not verify_password(request.password, officer.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
        )

    access_token = create_access_token(
        data={"sub": officer.username, "role": officer.role.value}
    )
    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        role=officer.role.value,
        username=officer.username,
    )


@router.get("/me", response_model=OfficerResponse)
def get_me(current_user: Officer = Depends(get_current_user)):
    return current_user
