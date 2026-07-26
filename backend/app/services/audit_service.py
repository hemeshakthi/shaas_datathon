"""
Security/access audit trail (spec §10) — distinct from ActivityLogEntry,
which is an investigator's case-diary, not an access-control record.
"""

from typing import Optional

from sqlalchemy.orm import Session

from app.db.models import AuditLogEntry, Officer


def log_audit(
    db: Session,
    officer: Optional[Officer],
    action: str,
    resource: Optional[str] = None,
    success: bool = True,
    detail: Optional[str] = None,
) -> None:
    entry = AuditLogEntry(
        officer_id=officer.id if officer else None,
        officer_role=officer.role.value if officer else None,
        action=action,
        resource=resource,
        success=success,
        detail=detail,
    )
    db.add(entry)
    db.commit()
