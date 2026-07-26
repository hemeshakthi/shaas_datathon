"""
Deterministic query functions backing the conversational engine.

Every fact the chatbot can state comes from calling one of these functions —
whether it's answering via the LLM tool-calling path or the rule-based
fallback. Neither path is allowed to state a fact that didn't come from here;
that's what keeps the "no hallucination" guarantee true regardless of which
engine answered.
"""

from __future__ import annotations

import re
from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session

from app.db.models import (
    BnssComplianceItem,
    Case,
    Claim,
    CrimeIncident,
    Location,
    Offender,
    OffenderCaseLink,
    Person,
)
from app.graph.engine import KnowledgeGraphEngine

_STOPWORDS = {
    "the", "a", "an", "is", "was", "why", "how", "what", "who", "did", "does",
    "for", "of", "to", "in", "on", "at", "and", "or", "as", "suspect", "case",
    "claim", "about", "tell", "me", "this", "his", "her", "their", "he", "she",
}


def _tokenize(text: str) -> set:
    return {t for t in re.findall(r"[a-z0-9]+", text.lower()) if t not in _STOPWORDS and len(t) > 2}


def find_claim(db: Session, case_id: int, query: str) -> Optional[int]:
    """Resolve a natural-language reference to a claim id by keyword overlap
    with the claim text and the case's people — not a hardcoded id lookup."""
    claims = db.query(Claim).filter(Claim.case_id == case_id).all()
    people = {p.id: p for p in db.query(Person).filter(Person.case_id == case_id)}
    q_tokens = _tokenize(query)

    best_id, best_score = None, 0
    for claim in claims:
        claim_tokens = _tokenize(claim.text)
        score = len(q_tokens & claim_tokens)
        for person in people.values():
            name_tokens = {t.lower() for t in re.findall(r"[A-Za-z]+", person.name) if len(t) > 2}
            if q_tokens & name_tokens and (name_tokens & claim_tokens):
                score += 3
        if score > best_score:
            best_id, best_score = claim.id, score
    return best_id if best_score > 0 else None


def get_claim_chain(db: Session, case_id: int, claim_id: int) -> Dict[str, Any]:
    engine = KnowledgeGraphEngine(db, case_id)
    chain = engine.get_claim_chain(claim_id)
    if not chain:
        return {"error": f"No claim with id {claim_id} in case {case_id}."}
    return chain


def has_reasoning_ledger(db: Session, case_id: int) -> bool:
    """True if the case has claim/evidence-chain tracking at all. Only the
    flagship FIR 142/2026 case currently carries that depth — the other
    seeded cases have incident/offender/financial facts but no Reasoning
    Ledger, and health/survival scoring is meaningless (not just low) there."""
    return db.query(Claim).filter(Claim.case_id == case_id).count() > 0


def get_case_health(db: Session, case_id: int) -> Dict[str, Any]:
    engine = KnowledgeGraphEngine(db, case_id)
    health = engine.get_case_health(case_id)
    health["claims_tracked"] = has_reasoning_ledger(db, case_id)
    return health


def get_survival_score(db: Session, case_id: int) -> Dict[str, Any]:
    engine = KnowledgeGraphEngine(db, case_id)
    survival = engine.get_survival_score(case_id)
    survival["claims_tracked"] = has_reasoning_ledger(db, case_id)
    return survival


def get_weak_assumptions(db: Session, case_id: int) -> Dict[str, Any]:
    engine = KnowledgeGraphEngine(db, case_id)
    weak = engine.detect_weak_assumptions()
    gaps = [
        {"requirement": i.requirement, "status": i.status.value, "risk_level": i.risk_level.value}
        for i in db.query(BnssComplianceItem)
        .filter(BnssComplianceItem.case_id == case_id, BnssComplianceItem.status.in_(["Delayed", "Missing"]))
        .all()
    ]
    return {"weak_claims": weak, "procedural_gaps": gaps}


def get_case_summary(db: Session, case_id: int) -> Dict[str, Any]:
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        return {"error": f"No case with id {case_id}."}
    incident = db.query(CrimeIncident).filter(CrimeIncident.case_id == case_id).first()
    claims = db.query(Claim).filter(Claim.case_id == case_id).all()
    return {
        "fir_number": case.fir_number,
        "offence": case.offence,
        "status": case.status,
        "district": case.district,
        "station": case.station,
        "day_in_investigation": case.day_in_investigation,
        "case_length_days": case.case_length_days,
        "category": incident.category.value if incident else None,
        "modus_operandi": incident.modus_operandi if incident else None,
        "claims": [
            {"id": c.id, "text": c.text, "status": c.status.value, "confidence_pct": c.confidence_pct}
            for c in claims
        ],
    }


def list_cases(db: Session, limit: int = 30) -> List[Dict[str, Any]]:
    cases = db.query(Case).order_by(Case.id).limit(limit).all()
    out = []
    for case in cases:
        incident = db.query(CrimeIncident).filter(CrimeIncident.case_id == case.id).first()
        out.append({
            "case_id": case.id,
            "fir_number": case.fir_number,
            "offence": case.offence,
            "status": case.status,
            "district": case.district,
            "category": incident.category.value if incident else None,
        })
    return out


def list_locations(db: Session) -> List[str]:
    """Every seeded locality name (e.g. 'Whitefield', 'Peenya') — distinct
    from Case.district, which only tracks the broader Bengaluru East/West/
    South grouping. Used to recognize locality mentions in chat questions
    that the district field alone can't resolve."""
    return [row[0] for row in db.query(Location.name).all()]


def search_cases(
    db: Session,
    category: Optional[str] = None,
    district: Optional[str] = None,
    location: Optional[str] = None,
) -> List[Dict[str, Any]]:
    query = db.query(Case, CrimeIncident).join(CrimeIncident, CrimeIncident.case_id == Case.id)
    if district:
        query = query.filter(Case.district.ilike(f"%{district}%"))
    if category:
        query = query.filter(CrimeIncident.category.ilike(f"%{category}%"))
    if location:
        query = query.join(Location, CrimeIncident.location_id == Location.id).filter(
            Location.name.ilike(f"%{location}%")
        )
    results = query.all()
    return [
        {
            "case_id": case.id,
            "fir_number": case.fir_number,
            "offence": case.offence,
            "status": case.status,
            "district": case.district,
            "category": incident.category.value,
            "modus_operandi": incident.modus_operandi,
        }
        for case, incident in results
    ]


def get_offender_profile(db: Session, name: str) -> Dict[str, Any]:
    offender = db.query(Offender).filter(Offender.name.ilike(f"%{name}%")).first()
    if not offender:
        return {"error": f"No offender found matching '{name}'."}
    links = db.query(OffenderCaseLink, Case).join(Case, OffenderCaseLink.case_id == Case.id).filter(
        OffenderCaseLink.offender_id == offender.id
    ).all()
    return {
        "name": offender.name,
        "age": offender.age,
        "gender": offender.gender.value if offender.gender else None,
        "occupation": offender.occupation,
        "socio_economic_class": offender.socio_economic_class.value if offender.socio_economic_class else None,
        "home_district": offender.home_district,
        "is_migrant": offender.is_migrant,
        "risk_score": offender.risk_score,
        "risk_band": offender.risk_band,
        "case_history": [
            {"fir_number": case.fir_number, "offence": case.offence, "role": link.role_in_case.value}
            for link, case in links
        ],
        "case_count": len(links),
    }
