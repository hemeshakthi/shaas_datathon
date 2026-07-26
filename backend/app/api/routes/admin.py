"""
Institutional / cross-case endpoints: district & station rollups (spec §42),
the synthetic learning patterns (spec §11), a demo-reset used to restore the
seeded baseline after live mutations, and the security audit-log viewer
(spec §10 — governance/traceability).
"""

from typing import List, Optional

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_role
from app.db.models import AuditLogEntry, District, LearningPattern, Officer, Station
from app.db.session import Base, SessionLocal, engine, get_db
from app.seed import seed_analytics, seed_case
from app.services.analytics_service import recompute_all_risk_scores

router = APIRouter(tags=["admin"])

# District/station rollups and demo-reset are oversight/administrative
# actions — restricted to the same roles the frontend's Admin Dashboard
# already gates on, now enforced by the server rather than the UI alone.
_OVERSIGHT_ROLES = ("Admin", "SCRB", "ACP", "DCP")


@router.get("/learning-patterns")
def get_learning_patterns(
    db: Session = Depends(get_db),
    current_user: Officer = Depends(get_current_user),
):
    patterns = db.query(LearningPattern).all()
    return [
        {
            "id": p.id,
            "pattern_text": p.pattern_text,
            "correlation_pct": p.correlation_pct,
            "baseline_pct": p.baseline_pct,
            "sample_size": p.sample_size,
            "is_synthetic": p.is_synthetic_bool,
        }
        for p in patterns
    ]


@router.get("/admin/rollups")
def get_admin_rollups(
    db: Session = Depends(get_db),
    current_user: Officer = Depends(require_role(*_OVERSIGHT_ROLES)),
):
    districts = db.query(District).all()
    stations = db.query(Station).all()

    total_cases = sum(d.pending_cases for d in districts)
    avg_health = (
        round(sum(d.avg_health for d in districts) / len(districts)) if districts else 0
    )
    avg_compliance = (
        round(sum(d.compliance_pct for d in districts) / len(districts)) if districts else 0
    )

    return {
        "totals": {
            "cases": total_cases,
            "avg_health": avg_health,
            "avg_compliance": avg_compliance,
            "districts": len(districts),
            "stations": len(stations),
        },
        "districts": [
            {
                "id": d.id,
                "name": d.name,
                "pending_cases": d.pending_cases,
                "avg_health": d.avg_health,
                "compliance_pct": d.compliance_pct,
            }
            for d in districts
        ],
        "stations": [
            {
                "id": s.id,
                "name": s.name,
                "district_id": s.district_id,
                "pending_cases": s.pending_cases,
                "avg_health": s.avg_health,
                "compliance_pct": s.compliance_pct,
            }
            for s in stations
        ],
    }


@router.post("/admin/reset-demo")
def reset_demo(current_user: Officer = Depends(require_role(*_OVERSIGHT_ROLES))):
    """Drop every table, recreate the schema, and re-run both seed stages."""
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_case.run(db)
        seed_analytics.run(db)
        recompute_all_risk_scores(db)
    finally:
        db.close()
    return {"status": "reseeded", "detail": "Demo baseline restored (single-case + multi-case datasets)."}


@router.get("/admin/audit-log")
def get_audit_log(
    limit: int = 200,
    success: Optional[bool] = None,
    db: Session = Depends(get_db),
    current_user: Officer = Depends(require_role("Admin", "SCRB")),
) -> List[dict]:
    """Security audit trail (spec §10): who accessed/attempted what, and
    whether it was authorized. Restricted to Admin/SCRB oversight roles."""
    query = db.query(AuditLogEntry).order_by(AuditLogEntry.timestamp.desc())
    if success is not None:
        query = query.filter(AuditLogEntry.success == success)
    entries = query.limit(limit).all()
    return [
        {
            "id": e.id,
            "timestamp": e.timestamp.isoformat() if e.timestamp else None,
            "officer_id": e.officer_id,
            "officer_role": e.officer_role,
            "action": e.action,
            "resource": e.resource,
            "success": e.success,
            "detail": e.detail,
        }
        for e in entries
    ]
