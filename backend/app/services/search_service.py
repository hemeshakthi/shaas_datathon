from typing import Any, Dict, List

from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.db.models import Claim, ClaimEvidenceLink, Document, EvidenceItem, TimelineEvent


def search_evidence(query: str, db: Session, case_id: int) -> Dict[str, Any]:
    query_lower = query.lower()

    # Search evidence items
    evidence_results = (
        db.query(EvidenceItem)
        .filter(
            EvidenceItem.case_id == case_id,
            or_(
                EvidenceItem.description.ilike(f"%{query}%"),
                EvidenceItem.type.ilike(f"%{query}%"),
            ),
        )
        .all()
    )

    # Search documents
    document_results = (
        db.query(Document)
        .filter(
            Document.case_id == case_id,
            or_(
                Document.title.ilike(f"%{query}%"),
                Document.type.ilike(f"%{query}%"),
            ),
        )
        .all()
    )

    # Search timeline
    timeline_results = (
        db.query(TimelineEvent)
        .filter(
            TimelineEvent.case_id == case_id,
            or_(
                TimelineEvent.title.ilike(f"%{query}%"),
                TimelineEvent.description.ilike(f"%{query}%"),
            ),
        )
        .all()
    )

    # Search claims
    claim_results = (
        db.query(Claim)
        .filter(
            Claim.case_id == case_id,
            Claim.text.ilike(f"%{query}%"),
        )
        .all()
    )

    results = []

    # Add evidence results with claim links
    for ev in evidence_results:
        # Find which claims this evidence supports
        claim_links = (
            db.query(ClaimEvidenceLink, Claim)
            .join(Claim)
            .filter(ClaimEvidenceLink.evidence_id == ev.id)
            .all()
        )
        claim_info = " | ".join([f"Claim {c[1].id} ({c[1].status.value})" for c in claim_links])

        results.append(
            {
                "type": "evidence",
                "id": ev.id,
                "title": f"{ev.type.value} — Day {ev.day_logged}",
                "description": ev.description,
                "detail": f"Reliability: {ev.reliability_grade}, Credibility: {ev.credibility_grade}",
                "claims": claim_info if claim_info else None,
            }
        )

    # Add document results
    for doc in document_results:
        results.append(
            {
                "type": "document",
                "id": doc.id,
                "title": doc.title,
                "description": doc.type.value,
                "detail": f"Related to case evidence",
            }
        )

    # Add timeline results
    for event in timeline_results:
        results.append(
            {
                "type": "timeline",
                "id": event.id,
                "title": f"{event.title} — Day {event.day}",
                "description": event.description,
                "detail": f"Investigation Day {event.day}",
            }
        )

    # Add claim results
    for claim in claim_results:
        results.append(
            {
                "type": "claim",
                "id": claim.id,
                "title": f"Claim {claim.id}: {claim.text[:80]}",
                "description": f"Status: {claim.status.value} ({claim.confidence_pct}%)",
                "detail": f"Confidence: {claim.confidence_pct}%",
            }
        )

    return {
        "query": query,
        "total_results": len(results),
        "results": results,
    }
