from typing import Optional

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.security import decode_token
from app.db.models import Officer
from app.db.session import get_db
from app.services.audit_service import log_audit

security = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
) -> Officer:
    token = credentials.credentials
    token_data = decode_token(token)
    if not token_data or not token_data.username:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
        )

    officer = db.query(Officer).filter(Officer.username == token_data.username).first()
    if not officer:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Officer not found",
        )
    return officer


def require_role(*allowed_roles: str):
    async def check_role(
        current_user: Officer = Depends(get_current_user),
        db: Session = Depends(get_db),
    ) -> Officer:
        if current_user.role.value not in allowed_roles:
            log_audit(
                db, current_user, action="ACCESS_DENIED",
                resource=f"role_required:{','.join(allowed_roles)}",
                success=False,
                detail=f"role={current_user.role.value}",
            )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions",
            )
        return current_user
    return check_role
