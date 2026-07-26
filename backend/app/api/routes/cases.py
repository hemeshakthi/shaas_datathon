from collections import Counter
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_role
from app.db.models import (
    ActivityLogEntry,
    BnssComplianceItem,
    Case,
    Claim,
    ClaimEvidenceLink,
    Document,
    EvidenceItem,
    LearningPattern,
    Notification,
    Officer,
    OfficerRole,
    Person,
    TimelineEvent,
)
from app.db.session import get_db
from app.graph.engine import KnowledgeGraphEngine
from app.services.audit_service import log_audit
from app.services.chat_tools import list_cases as _list_cases
from app.services.search_service import search_evidence
from app.services.review_service import generate_post_investigation_review
from app.schemas.case_schemas import (
    CaseHealthResponse,
    CaseResponse,
    ClaimChainResponse,
    ClaimResponse,
    CaseSurvivalResponse,
    EvidenceLinkResponse,
)

# Every route on this router requires a valid officer session (spec §10) —
# previously these endpoints had no auth dependency at all, so the frontend's
# role-based hiding was cosmetic only. Route-specific role restrictions are
# layered on top via require_role() below where the data is sensitive enough
# to need more than "any authenticated officer".
router = APIRouter(
    prefix="/cases", tags=["cases"], dependencies=[Depends(get_current_user)]
)


def _require_case(case_id: int, db: Session) -> Case:
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    return case


@router.get("")
def list_cases(db: Session = Depends(get_db)):
    """All cases across the multi-FIR dataset — the picker the new
    cross-case analytics pages (decision support, financial link analysis)
    use, since those operate on any case, not just the flagship FIR."""
    return _list_cases(db, limit=100)


@router.get("/{case_id}", response_model=CaseResponse)
def get_case(case_id: int, db: Session = Depends(get_db)):
    return _require_case(case_id, db)


@router.get("/{case_id}/claims", response_model=List[ClaimResponse])
def get_case_claims(
    case_id: int,
    db: Session = Depends(get_db),
    current_user: Officer = Depends(get_current_user),
):
    claims = db.query(Claim).filter(Claim.case_id == case_id).all()
    # Court role sees the read-only verified-claims view (spec §31) — enforced
    # here, not just filtered client-side, since the API is the real boundary.
    if current_user.role == OfficerRole.Court:
        claims = [c for c in claims if c.status.value == "Verified"]
    return claims


@router.get("/{case_id}/claims/{claim_id}/chain", response_model=ClaimChainResponse)
def get_claim_chain(
    case_id: int,
    claim_id: int,
    db: Session = Depends(get_db),
    current_user: Officer = Depends(get_current_user),
):
    claim = db.query(Claim).filter(Claim.id == claim_id, Claim.case_id == case_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    if current_user.role == OfficerRole.Court and claim.status.value != "Verified":
        log_audit(
            db, current_user, action="ACCESS_DENIED",
            resource=f"claim_chain:{claim_id}", success=False,
            detail="Court role attempted to view a non-Verified claim chain",
        )
        raise HTTPException(status_code=403, detail="Court role can only view Verified claims")

    engine = KnowledgeGraphEngine(db, case_id)
    chain = engine.get_claim_chain(claim_id)
    if not chain:
        raise HTTPException(status_code=404, detail="Chain not found")
    return chain


@router.get("/{case_id}/health", response_model=CaseHealthResponse)
def get_case_health(case_id: int, db: Session = Depends(get_db)):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    engine = KnowledgeGraphEngine(db, case_id)
    health = engine.get_case_health(case_id)
    return health


@router.get("/{case_id}/survival", response_model=CaseSurvivalResponse)
def get_case_survival(case_id: int, db: Session = Depends(get_db)):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    engine = KnowledgeGraphEngine(db, case_id)
    survival = engine.get_survival_score(case_id)
    return survival


@router.get("/{case_id}/timeline")
def get_timeline(case_id: int, db: Session = Depends(get_db)):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    events = db.query(TimelineEvent).filter(TimelineEvent.case_id == case_id).order_by(TimelineEvent.day).all()
    return [
        {
            "id": e.id,
            "day": e.day,
            "title": e.title,
            "description": e.description,
            "confidence_delta": e.confidence_delta,
        }
        for e in events
    ]


@router.get("/{case_id}/bnss-compliance")
def get_bnss_compliance(case_id: int, db: Session = Depends(get_db)):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    items = db.query(BnssComplianceItem).filter(BnssComplianceItem.case_id == case_id).all()
    return [
        {
            "id": i.id,
            "requirement": i.requirement,
            "status": i.status.value,
            "detail": i.detail,
            "risk_level": i.risk_level.value,
        }
        for i in items
    ]


@router.get("/{case_id}/post-investigation-review")
def get_post_investigation_review(case_id: int, db: Session = Depends(get_db)):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    review = generate_post_investigation_review(db, case_id)
    return review


@router.get("/{case_id}/search")
def search_case(case_id: int, q: str, db: Session = Depends(get_db)):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    results = search_evidence(q, db, case_id)
    return results


@router.post("/{case_id}/evidence", response_model=EvidenceLinkResponse)
def add_evidence(
    case_id: int,
    evidence_id: int,
    claim_id: int,
    relation: str = "Corroborates",
    db: Session = Depends(get_db),
    current_user: Officer = Depends(
        require_role("Inspector", "ACP", "DCP", "SCRB", "Admin", "Forensics")
    ),
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    evidence = db.query(EvidenceItem).filter(EvidenceItem.id == evidence_id).first()
    if not evidence:
        raise HTTPException(status_code=404, detail="Evidence not found")

    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    engine = KnowledgeGraphEngine(db, case_id)
    result = engine.add_evidence_and_repropagate(evidence_id, claim_id, relation)
    log_audit(
        db, current_user, action="ADD_EVIDENCE",
        resource=f"case:{case_id}:evidence:{evidence_id}->claim:{claim_id}",
        success=True,
    )
    return result


@router.get("/{case_id}/copilot")
def get_copilot_suggestions(case_id: int, db: Session = Depends(get_db)):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    engine = KnowledgeGraphEngine(db, case_id)

    weak_claims = db.query(Claim).filter(
        Claim.case_id == case_id,
        Claim.confidence_pct < 60,
    ).all()

    compliance_gaps = db.query(BnssComplianceItem).filter(
        BnssComplianceItem.case_id == case_id,
        BnssComplianceItem.status.in_(['Delayed', 'Missing']),
    ).all()

    suggestions = []

    for claim in weak_claims:
        suggestions.append({
            "type": "weak_assumption",
            "title": f"Weak Assumption: {claim.text[:60]}...",
            "detail": f"{claim.confidence_pct}% confidence (below 60% threshold)",
            "priority": "high",
            "action": f"Review evidence chain for Claim {claim.id}",
        })

    for item in compliance_gaps:
        suggestions.append({
            "type": "compliance_gap",
            "title": f"BNSS Gap: {item.requirement}",
            "detail": f"Status: {item.status.value}, Risk: {item.risk_level.value}",
            "priority": "medium" if item.risk_level.value == "Medium" else "high",
            "action": f"Address {item.requirement} immediately",
        })

    if case.day_in_investigation >= case.case_length_days - 10:
        suggestions.append({
            "type": "upcoming_deadline",
            "title": f"Case deadline approaching (Day {case.case_length_days})",
            "detail": f"Currently at Day {case.day_in_investigation}",
            "priority": "high",
            "action": "Prepare final chargesheet or closure memo",
        })

    return {
        "case_id": case_id,
        "suggestions": suggestions,
        "summary": f"{len(suggestions)} actionable items",
    }


# ---------------------------------------------------------------------------
# Read endpoints backing the data-view screens. Every row comes straight from
# the seeded tables — no client-side mock arrays.
# ---------------------------------------------------------------------------

@router.get("/{case_id}/evidence")
def get_evidence(case_id: int, db: Session = Depends(get_db)):
    """
    Full evidence rows for the Evidence Viewer (spec §14): every item logged
    against the case, with its reliability/credibility grade, the officer who
    logged it, its raw metadata (frame detections, IMEI, etc. where present),
    and every claim it's linked to — so the generic viewer can render a
    "linked claim" chip without a second round trip.
    """
    _require_case(case_id, db)
    items = db.query(EvidenceItem).filter(EvidenceItem.case_id == case_id).all()

    links = (
        db.query(ClaimEvidenceLink, Claim)
        .join(Claim, ClaimEvidenceLink.claim_id == Claim.id)
        .filter(Claim.case_id == case_id)
        .all()
    )
    claims_by_evidence: dict[int, list[dict]] = {}
    for link, claim in links:
        claims_by_evidence.setdefault(link.evidence_id, []).append({
            "id": claim.id,
            "text": claim.text,
            "status": claim.status.value,
            "relation": link.relation.value,
        })

    return [
        {
            "id": e.id,
            "type": e.type.value,
            "description": e.description,
            "day_logged": e.day_logged,
            "officer": e.officer.name if e.officer else None,
            "reliability_grade": e.reliability_grade,
            "credibility_grade": e.credibility_grade,
            "file_ref": e.file_ref,
            "metadata": e.metadata_json,
            "linked_claims": claims_by_evidence.get(e.id, []),
        }
        for e in sorted(items, key=lambda e: e.day_logged)
    ]


@router.get("/{case_id}/documents")
def get_documents(case_id: int, db: Session = Depends(get_db)):
    _require_case(case_id, db)
    docs = db.query(Document).filter(Document.case_id == case_id).all()
    return [
        {
            "id": d.id,
            "title": d.title,
            "type": d.type.value,
            "file_ref": d.file_ref,
            "related_claim_id": d.related_claim_id,
        }
        for d in docs
    ]


@router.get("/{case_id}/notifications")
def get_notifications(case_id: int, db: Session = Depends(get_db)):
    _require_case(case_id, db)
    notes = (
        db.query(Notification)
        .filter(Notification.case_id == case_id)
        .order_by(Notification.created_day)
        .all()
    )
    return [
        {
            "id": n.id,
            "message": n.message,
            "type": n.type.value,
            "day": n.created_day,
            "read": n.read_bool,
        }
        for n in notes
    ]


@router.get("/{case_id}/activity")
def get_activity(case_id: int, db: Session = Depends(get_db)):
    _require_case(case_id, db)
    entries = (
        db.query(ActivityLogEntry)
        .filter(ActivityLogEntry.case_id == case_id)
        .order_by(ActivityLogEntry.timestamp)
        .all()
    )
    return [
        {
            "id": e.id,
            "timestamp": e.timestamp.isoformat(),
            "officer": e.officer.name if e.officer else "Unknown",
            "officer_id": e.officer_id,
            "action": e.action_text,
        }
        for e in entries
    ]


@router.get("/{case_id}/people")
def get_people(case_id: int, db: Session = Depends(get_db)):
    _require_case(case_id, db)
    people = db.query(Person).filter(Person.case_id == case_id).all()
    return [
        {
            "id": p.id,
            "name": p.name,
            "role": p.role.value,
            "detail": p.detail,
            "status": p.status.value,
        }
        for p in people
    ]


@router.get("/{case_id}/network")
def get_network(case_id: int, db: Session = Depends(get_db)):
    _require_case(case_id, db)
    engine = KnowledgeGraphEngine(db, case_id)
    return engine.get_network()


@router.get("/{case_id}/weak-assumptions")
def get_weak_assumptions(case_id: int, db: Session = Depends(get_db)):
    _require_case(case_id, db)
    engine = KnowledgeGraphEngine(db, case_id)
    weak = engine.detect_weak_assumptions()
    gaps = [
        {
            "requirement": i.requirement,
            "status": i.status.value,
            "detail": i.detail,
            "risk_level": i.risk_level.value,
        }
        for i in db.query(BnssComplianceItem)
        .filter(
            BnssComplianceItem.case_id == case_id,
            BnssComplianceItem.status.in_(["Delayed", "Missing"]),
        )
        .all()
    ]
    return {"weak_claims": weak, "procedural_gaps": gaps}


@router.get("/{case_id}/analytics")
def get_analytics(case_id: int, db: Session = Depends(get_db)):
    """Aggregate metrics for the analytics screen, computed from case rows."""
    case = _require_case(case_id, db)
    engine = KnowledgeGraphEngine(db, case_id)

    evidence = db.query(EvidenceItem).filter(EvidenceItem.case_id == case_id).all()
    claims = db.query(Claim).filter(Claim.case_id == case_id).all()
    evidence_by_type = Counter(e.type.value for e in evidence)
    grade_dist = Counter(f"{e.reliability_grade}{e.credibility_grade}" for e in evidence)

    health = engine.get_case_health(case_id)
    survival = engine.get_survival_score(case_id)

    return {
        "case_age": {
            "current": case.day_in_investigation,
            "length": case.case_length_days,
        },
        "evidence_by_type": dict(evidence_by_type),
        "grade_distribution": dict(grade_dist),
        "claim_status_counts": dict(Counter(c.status.value for c in claims)),
        "claim_confidence": [
            {"id": c.id, "text": c.text, "status": c.status.value,
             "confidence": c.confidence_pct}
            for c in claims
        ],
        "health": health,
        "survival": survival,
    }
