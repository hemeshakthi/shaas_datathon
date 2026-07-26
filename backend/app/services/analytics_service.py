"""
Multi-case crime analytics — spec sections 2-8.

Every function here computes over the real relational data seeded by
seed_analytics.py (Offender / OffenderCaseLink / OffenderAssociation /
CrimeIncident / Location / FinancialAccount / Transaction). Nothing is
hand-authored or hardcoded per-entity: scores, clusters, and alerts are all
derived from the rows at query time, and every result carries the factors
or basis that produced it (spec §9 — explainability applies to analytics,
not just the claim/evidence reasoning ledger).

The seeded dataset is small (13 cases, 18 offenders, 7 locations) by
necessity of being a hand-built demo — several functions explicitly note
the sample size alongside any statistic so a low-confidence signal is never
presented with false precision.
"""

from __future__ import annotations

import re
from collections import defaultdict
from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple

import networkx as nx
import numpy as np
from sqlalchemy.orm import Session

from app.db.models import (
    Case,
    Claim,
    ClaimEvidenceLink,
    CrimeCategory,
    CrimeIncident,
    EvidenceItem,
    FinancialAccount,
    Location,
    Offender,
    OffenderAssociation,
    OffenderCaseLink,
    OffenderCaseRole,
    Transaction,
)

# ---------------------------------------------------------------------------
# Section 5: Criminology-based offender profiling & transparent risk scoring
# ---------------------------------------------------------------------------

_CATEGORY_SEVERITY: Dict[str, float] = {
    CrimeCategory.Homicide.value: 10,
    CrimeCategory.OrganizedCrime.value: 9,
    CrimeCategory.KidnappingRansom.value: 9,
    CrimeCategory.Narcotics.value: 8,
    CrimeCategory.Robbery.value: 7,
    CrimeCategory.Assault.value: 6,
    CrimeCategory.FinancialFraud.value: 6,
    CrimeCategory.CyberCrime.value: 5,
    CrimeCategory.Burglary.value: 4,
    CrimeCategory.Theft.value: 3,
}

_ROLE_WEIGHT: Dict[str, float] = {
    OffenderCaseRole.Convicted.value: 1.0,
    OffenderCaseRole.Accused.value: 0.7,
    OffenderCaseRole.Suspect.value: 0.4,
    OffenderCaseRole.Cleared.value: 0.0,
}


def _risk_band(score: float) -> str:
    if score >= 45:
        return "Severe"
    if score >= 25:
        return "High"
    if score >= 10:
        return "Medium"
    return "Low"


def _find_linked_claims(db: Session, offender_name: str) -> List[Dict[str, Any]]:
    """Cross-references the Reasoning Ledger: any claim whose text names this
    offender. Only FIR 142/2026 carries claim-level tracking today, but this
    matches by name rather than a hardcoded case id, so it generalizes to any
    case that gets Reasoning Ledger depth later."""
    name_tokens = {t.lower() for t in re.findall(r"[A-Za-z]+", offender_name) if len(t) > 2}
    if not name_tokens:
        return []
    matches = []
    for claim in db.query(Claim).all():
        claim_tokens = {t.lower() for t in re.findall(r"[A-Za-z]+", claim.text) if len(t) > 2}
        if name_tokens & claim_tokens:
            matches.append({
                "claim_id": claim.id,
                "case_id": claim.case_id,
                "text": claim.text,
                "status": claim.status.value,
                "confidence_pct": claim.confidence_pct,
            })
    return matches


def compute_offender_risk(db: Session, offender: Offender) -> Dict[str, Any]:
    """Every term is returned in `factors` so the score is auditable, not a
    black-box number — this is what makes the profiling explainable rather
    than just a label."""
    links = (
        db.query(OffenderCaseLink, Case, CrimeIncident)
        .join(Case, OffenderCaseLink.case_id == Case.id)
        .outerjoin(CrimeIncident, CrimeIncident.case_id == Case.id)
        .filter(OffenderCaseLink.offender_id == offender.id)
        .all()
    )

    case_factors = []
    raw_case_score = 0.0
    for link, case, incident in links:
        severity = _CATEGORY_SEVERITY.get(incident.category.value, 3) if incident else 3
        role_weight = _ROLE_WEIGHT.get(link.role_in_case.value, 0.4)
        contribution = severity * role_weight
        raw_case_score += contribution
        case_factors.append({
            "fir_number": case.fir_number,
            "category": incident.category.value if incident else None,
            "role": link.role_in_case.value,
            "severity_weight": severity,
            "role_weight": role_weight,
            "contribution": round(contribution, 2),
        })

    case_count = len(links)
    repeat_bonus = min(max(case_count - 1, 0), 5) * 3

    assoc_count = (
        db.query(OffenderAssociation)
        .filter(
            (OffenderAssociation.offender_a_id == offender.id)
            | (OffenderAssociation.offender_b_id == offender.id)
        )
        .filter(OffenderAssociation.relation.in_(["GangAffiliate", "CoAccused"]))
        .count()
    )
    association_bonus = min(assoc_count, 5) * 2

    # Where the Reasoning Ledger has tracked a claim naming this offender,
    # that claim's status/confidence is the most specific signal available —
    # more specific than the generic category/role formula above — so it
    # feeds directly into the score instead of being a separate, silently
    # inconsistent number. A Verified claim raises risk in proportion to its
    # confidence; a Weak claim raises it only a little (it's still an open,
    # uncorroborated lead); a Discarded claim contributes nothing, since that
    # lead was dropped. This is what keeps Offender Profiling, the Reasoning
    # Ledger, and Case Survival Score telling the same story about the same
    # person instead of three different ones.
    linked_claims = _find_linked_claims(db, offender.name)
    reasoning_ledger_bonus = 0.0
    for c in linked_claims:
        if c["status"] == "Verified":
            reasoning_ledger_bonus += c["confidence_pct"] * 0.3
        elif c["status"] == "Weak":
            reasoning_ledger_bonus += c["confidence_pct"] * 0.1
        # Discarded: no contribution — the lead was dropped, not confirmed.

    raw_score = raw_case_score * 2 + repeat_bonus + association_bonus + reasoning_ledger_bonus
    score = round(min(100, raw_score), 1)

    return {
        "offender_id": offender.id,
        "name": offender.name,
        "risk_score": score,
        "risk_band": _risk_band(score),
        "factors": {
            "case_contributions": case_factors,
            "raw_case_score": round(raw_case_score, 2),
            "case_count": case_count,
            "repeat_offender_bonus": repeat_bonus,
            "criminal_association_count": assoc_count,
            "association_bonus": association_bonus,
            "reasoning_ledger_claims": linked_claims,
            "reasoning_ledger_bonus": round(reasoning_ledger_bonus, 2),
            "formula": "score = min(100, raw_case_score*2 + repeat_bonus + association_bonus + "
                       "reasoning_ledger_bonus); raw_case_score = sum(category_severity * "
                       "role_weight) over every linked case; reasoning_ledger_bonus = "
                       "0.3*confidence for Verified claims naming this offender, 0.1*confidence "
                       "for Weak claims, 0 for Discarded",
        },
    }


def recompute_all_risk_scores(db: Session) -> int:
    """Writes the cache columns (Offender.risk_score/risk_band) from a fresh
    computation. Called after seeding; safe to re-run any time the case/link
    data changes since it never trusts the existing cached value as input."""
    offenders = db.query(Offender).all()
    for offender in offenders:
        result = compute_offender_risk(db, offender)
        offender.risk_score = result["risk_score"]
        offender.risk_band = result["risk_band"]
    db.commit()
    return len(offenders)


def list_offender_profiles(db: Session) -> List[Dict[str, Any]]:
    offenders = db.query(Offender).order_by(Offender.risk_score.desc()).all()
    out = []
    for o in offenders:
        case_count = db.query(OffenderCaseLink).filter(OffenderCaseLink.offender_id == o.id).count()
        out.append({
            "offender_id": o.id,
            "name": o.name,
            "age": o.age,
            "gender": o.gender.value if o.gender else None,
            "occupation": o.occupation,
            "socio_economic_class": o.socio_economic_class.value if o.socio_economic_class else None,
            "is_migrant": o.is_migrant,
            "home_district": o.home_district,
            "case_count": case_count,
            "risk_score": o.risk_score,
            "risk_band": o.risk_band,
        })
    return out


def get_offender_profile_detail(db: Session, offender_id: int) -> Dict[str, Any]:
    offender = db.query(Offender).filter(Offender.id == offender_id).first()
    if not offender:
        return {"error": f"No offender with id {offender_id}."}
    result = compute_offender_risk(db, offender)
    result.update({
        "age": offender.age,
        "gender": offender.gender.value if offender.gender else None,
        "education_level": offender.education_level,
        "occupation": offender.occupation,
        "socio_economic_class": offender.socio_economic_class.value if offender.socio_economic_class else None,
        "is_migrant": offender.is_migrant,
        "home_district": offender.home_district,
        "notes": offender.notes,
    })
    return result


# ---------------------------------------------------------------------------
# Section 2: Criminal network & relationship analysis (cross-case)
# ---------------------------------------------------------------------------

def get_offender_network(db: Session) -> Dict[str, Any]:
    offenders = db.query(Offender).all()
    offender_by_id = {o.id: o for o in offenders}

    graph = nx.Graph()
    for o in offenders:
        graph.add_node(o.id)

    edges: List[Dict[str, Any]] = []

    explicit_pairs = set()
    for assoc in db.query(OffenderAssociation).all():
        a, b = assoc.offender_a_id, assoc.offender_b_id
        explicit_pairs.add(frozenset((a, b)))
        case = db.query(Case).filter(Case.id == assoc.case_id).first() if assoc.case_id else None
        edges.append({
            "source": a, "target": b, "type": assoc.relation.value,
            "basis": f"Recorded {assoc.relation.value} tie" + (f" in FIR {case.fir_number}" if case else ""),
        })
        graph.add_edge(a, b, kind=assoc.relation.value)

    # Offenders who share a case but have no explicit recorded association
    # are still a real link worth surfacing — inferred, and labeled as such.
    links_by_case: Dict[int, List[int]] = defaultdict(list)
    for link in db.query(OffenderCaseLink).all():
        links_by_case[link.case_id].append(link.offender_id)

    case_lookup = {c.id: c for c in db.query(Case).all()}
    for case_id, offender_ids in links_by_case.items():
        unique_ids = sorted(set(offender_ids))
        for i in range(len(unique_ids)):
            for j in range(i + 1, len(unique_ids)):
                pair = frozenset((unique_ids[i], unique_ids[j]))
                if pair in explicit_pairs:
                    continue
                explicit_pairs.add(pair)
                case = case_lookup.get(case_id)
                edges.append({
                    "source": unique_ids[i], "target": unique_ids[j], "type": "SharedCase",
                    "basis": f"Co-linked to FIR {case.fir_number}" if case else "Co-linked to same case",
                })
                graph.add_edge(unique_ids[i], unique_ids[j], kind="SharedCase")

    # Organized-group detection: connected components of size >= 3 formed
    # from actual recorded criminal ties (co-accused/gang) only. Inferred
    # SharedCase edges are deliberately excluded here — merely being named
    # alongside someone in one FIR is not evidence of belonging to the same
    # criminal organization, and including it would wrongly fuse unrelated
    # cases together through a single incidentally-shared suspect.
    tie_graph = nx.Graph()
    tie_graph.add_nodes_from(graph.nodes())
    for u, v, data in graph.edges(data=True):
        if data.get("kind") in ("CoAccused", "GangAffiliate"):
            tie_graph.add_edge(u, v)

    groups = []
    for component in nx.connected_components(tie_graph):
        if len(component) >= 3:
            groups.append({
                "offender_ids": sorted(component),
                "names": [offender_by_id[i].name for i in component if i in offender_by_id],
                "size": len(component),
            })

    case_count_map: Dict[int, int] = defaultdict(int)
    for link in db.query(OffenderCaseLink).all():
        case_count_map[link.offender_id] += 1

    repeat_offenders = [
        {"offender_id": oid, "name": offender_by_id[oid].name, "case_count": count}
        for oid, count in case_count_map.items() if count > 1 and oid in offender_by_id
    ]
    repeat_offenders.sort(key=lambda r: -r["case_count"])

    nodes = [
        {
            "id": o.id,
            "label": o.name,
            "risk_band": o.risk_band,
            "case_count": case_count_map.get(o.id, 0),
        }
        for o in offenders
    ]

    return {
        "nodes": nodes,
        "edges": edges,
        "organized_groups": groups,
        "repeat_offenders": repeat_offenders,
        "basis": "Edges are either explicit recorded associations (OffenderAssociation) or "
                 "inferred SharedCase links (two offenders named in the same FIR). Groups are "
                 "connected components of size >= 3 over criminal ties only.",
    }


# ---------------------------------------------------------------------------
# Section 3: Crime pattern & trend analytics
# ---------------------------------------------------------------------------

_STOPWORDS_MO = {"the", "a", "an", "of", "at", "with", "from", "and", "near", "on"}


def _mo_tokens(text: Optional[str]) -> set:
    if not text:
        return set()
    return {t for t in re.findall(r"[a-z]+", text.lower()) if t not in _STOPWORDS_MO and len(t) > 2}


def get_crime_patterns(db: Session) -> Dict[str, Any]:
    incidents = db.query(CrimeIncident, Case, Location).join(
        Case, CrimeIncident.case_id == Case.id
    ).join(Location, CrimeIncident.location_id == Location.id).all()

    total = len(incidents)
    category_counts: Dict[str, int] = defaultdict(int)
    monthly_counts: Dict[str, int] = defaultdict(int)
    weekday_counts: Dict[str, int] = defaultdict(int)
    district_counts: Dict[str, int] = defaultdict(int)
    organized_count = 0

    weekday_names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

    for incident, case, location in incidents:
        category_counts[incident.category.value] += 1
        monthly_counts[incident.occurred_at.strftime("%Y-%m")] += 1
        weekday_counts[weekday_names[incident.occurred_at.weekday()]] += 1
        district_counts[location.district] += 1
        if incident.is_organized_crime:
            organized_count += 1

    # Near-duplicate MO clustering: incidents whose modus_operandi shares >= 2
    # significant tokens are grouped as a recurring pattern.
    incident_list = [(i, c, l) for i, c, l in incidents]
    clusters: List[Dict[str, Any]] = []
    seen_pairs = set()
    for idx_a in range(len(incident_list)):
        inc_a, case_a, loc_a = incident_list[idx_a]
        tokens_a = _mo_tokens(inc_a.modus_operandi)
        if not tokens_a:
            continue
        matched = [(case_a.fir_number, loc_a.name)]
        matched_ids = {inc_a.id}
        for idx_b in range(idx_a + 1, len(incident_list)):
            inc_b, case_b, loc_b = incident_list[idx_b]
            if inc_b.id in matched_ids:
                continue
            tokens_b = _mo_tokens(inc_b.modus_operandi)
            overlap = tokens_a & tokens_b
            if len(overlap) >= 2:
                pair_key = frozenset((inc_a.id, inc_b.id))
                if pair_key in seen_pairs:
                    continue
                seen_pairs.add(pair_key)
                matched.append((case_b.fir_number, loc_b.name))
                matched_ids.add(inc_b.id)
        if len(matched) >= 2:
            clusters.append({
                "shared_tokens": sorted(tokens_a),
                "cases": [{"fir_number": f, "location": l} for f, l in matched],
            })

    # Dedup clusters that are subsets of a larger one (keep the largest per token set)
    unique_clusters = []
    for cl in sorted(clusters, key=lambda c: -len(c["cases"])):
        fir_set = {c["fir_number"] for c in cl["cases"]}
        if any(fir_set <= {c["fir_number"] for c in existing["cases"]} for existing in unique_clusters):
            continue
        unique_clusters.append(cl)

    return {
        "total_incidents": total,
        "category_counts": dict(category_counts),
        "monthly_trend": dict(sorted(monthly_counts.items())),
        "weekday_distribution": dict(weekday_counts),
        "district_hotspots": sorted(
            [{"district": d, "count": c} for d, c in district_counts.items()],
            key=lambda x: -x["count"],
        ),
        "organized_crime_share_pct": round(100 * organized_count / total, 1) if total else 0,
        "recurring_mo_clusters": unique_clusters,
        "sample_size_note": f"Based on {total} seeded incidents — a real deployment would recompute "
                             "these continuously as FIRs are filed; small-N patterns here are illustrative.",
    }


# ---------------------------------------------------------------------------
# Section 4: Sociological crime insights
# ---------------------------------------------------------------------------

def _pearson(x: List[float], y: List[float]) -> Optional[float]:
    if len(x) < 3 or len(set(x)) < 2 or len(set(y)) < 2:
        return None
    return float(np.corrcoef(x, y)[0, 1])


def get_sociological_insights(db: Session) -> Dict[str, Any]:
    locations = db.query(Location).all()
    incident_counts: Dict[int, int] = defaultdict(int)
    for incident in db.query(CrimeIncident).all():
        incident_counts[incident.location_id] += 1

    location_rows = []
    for loc in locations:
        location_rows.append({
            "location": loc.name,
            "district": loc.district,
            "crime_count": incident_counts.get(loc.id, 0),
            "urbanization_index": loc.urbanization_index,
            "literacy_rate": loc.literacy_rate,
            "unemployment_rate": loc.unemployment_rate,
            "migrant_population_pct": loc.migrant_population_pct,
        })

    crime_counts = [r["crime_count"] for r in location_rows]
    correlations = {}
    for indicator in ("urbanization_index", "literacy_rate", "unemployment_rate", "migrant_population_pct"):
        values = [r[indicator] for r in location_rows]
        r = _pearson(crime_counts, values)
        correlations[indicator] = round(r, 2) if r is not None else None

    # Offender demographic breakdown
    offenders = db.query(Offender).all()
    age_bands: Dict[str, int] = defaultdict(int)
    gender_counts: Dict[str, int] = defaultdict(int)
    class_counts: Dict[str, int] = defaultdict(int)
    migrant_count = 0
    for o in offenders:
        if o.age is not None:
            if o.age <= 25:
                band = "18-25"
            elif o.age <= 35:
                band = "26-35"
            elif o.age <= 45:
                band = "36-45"
            else:
                band = "46+"
            age_bands[band] += 1
        if o.gender:
            gender_counts[o.gender.value] += 1
        if o.socio_economic_class:
            class_counts[o.socio_economic_class.value] += 1
        if o.is_migrant:
            migrant_count += 1

    # Socio-economic class vs. crime category crosstab (real signal from the
    # seed: property/organized crime skews Low/LowerMiddle, fraud/cyber skews
    # Middle/UpperMiddle).
    class_by_category: Dict[str, Dict[str, int]] = defaultdict(lambda: defaultdict(int))
    rows = (
        db.query(OffenderCaseLink, Offender, CrimeIncident)
        .join(Offender, OffenderCaseLink.offender_id == Offender.id)
        .join(CrimeIncident, OffenderCaseLink.case_id == CrimeIncident.case_id)
        .all()
    )
    for link, offender, incident in rows:
        cls = offender.socio_economic_class.value if offender.socio_economic_class else "Unknown"
        class_by_category[incident.category.value][cls] += 1

    return {
        "location_indicators": location_rows,
        "correlations_with_crime_count": correlations,
        "correlation_note": f"Pearson r across n={len(locations)} locations — indicative only, "
                             "not statistically significant at this sample size.",
        "offender_age_bands": dict(age_bands),
        "offender_gender": dict(gender_counts),
        "offender_socio_economic_class": dict(class_counts),
        "offender_migrant_share_pct": round(100 * migrant_count / len(offenders), 1) if offenders else 0,
        "socio_economic_class_by_category": {k: dict(v) for k, v in class_by_category.items()},
    }


# ---------------------------------------------------------------------------
# Section 6: Investigator decision support
# ---------------------------------------------------------------------------

def get_similar_cases(db: Session, case_id: int, limit: int = 5) -> Dict[str, Any]:
    target_incident = db.query(CrimeIncident).filter(CrimeIncident.case_id == case_id).first()
    target_case = db.query(Case).filter(Case.id == case_id).first()
    if not target_incident or not target_case:
        return {"error": f"No crime-incident record for case {case_id} (no cross-case profile seeded)."}

    target_tokens = _mo_tokens(target_incident.modus_operandi)
    target_location = db.query(Location).filter(Location.id == target_incident.location_id).first()

    others = (
        db.query(CrimeIncident, Case, Location)
        .join(Case, CrimeIncident.case_id == Case.id)
        .join(Location, CrimeIncident.location_id == Location.id)
        .filter(CrimeIncident.case_id != case_id)
        .all()
    )

    scored = []
    for incident, case, location in others:
        score = 0.0
        reasons = []
        if incident.category == target_incident.category:
            score += 3
            reasons.append(f"same category ({incident.category.value})")
        if target_location and location.district == target_location.district:
            score += 1
            reasons.append(f"same district ({location.district})")
        overlap = target_tokens & _mo_tokens(incident.modus_operandi)
        if overlap:
            score += len(overlap)
            reasons.append(f"shared MO terms: {', '.join(sorted(overlap))}")
        if incident.weapon_used and incident.weapon_used == target_incident.weapon_used:
            score += 1
            reasons.append(f"same weapon ({incident.weapon_used})")
        if score > 0:
            scored.append({
                "fir_number": case.fir_number, "offence": case.offence, "status": case.status,
                "similarity_score": round(score, 1), "reasons": reasons,
            })

    scored.sort(key=lambda r: -r["similarity_score"])

    # Generalized leads: known associates of this case's offenders who are
    # NOT yet linked to this case — a real, checkable investigative lead.
    offender_ids = [
        row.offender_id for row in
        db.query(OffenderCaseLink).filter(OffenderCaseLink.case_id == case_id).all()
    ]
    leads = []
    if offender_ids:
        linked_here = set(offender_ids)
        assoc_rows = db.query(OffenderAssociation).filter(
            (OffenderAssociation.offender_a_id.in_(offender_ids))
            | (OffenderAssociation.offender_b_id.in_(offender_ids))
        ).all()
        offender_lookup = {o.id: o for o in db.query(Offender).all()}
        for assoc in assoc_rows:
            other_id = assoc.offender_b_id if assoc.offender_a_id in linked_here else assoc.offender_a_id
            if other_id in linked_here:
                continue
            other = offender_lookup.get(other_id)
            if other:
                leads.append({
                    "offender_id": other.id, "name": other.name,
                    "relation": assoc.relation.value,
                    "lead": f"{other.name} is a known {assoc.relation.value} of an offender already "
                            f"linked to this case but has not been investigated for it.",
                })

    return {
        "case_fir": target_case.fir_number,
        "similar_cases": scored[:limit],
        "generalized_leads": leads,
        "basis": "Similarity = 3x category match + 1x district match + token-overlap count on modus "
                 "operandi + 1x matching weapon. Leads surface known associates of this case's "
                 "offenders who have no existing link to this case.",
    }


# ---------------------------------------------------------------------------
# Section 7: Financial crime & transaction link analysis
# ---------------------------------------------------------------------------

_STRUCTURING_THRESHOLD = 50000
_STRUCTURING_WINDOW_HOURS = 48
_FANOUT_WINDOW_DAYS = 3
_FANOUT_MIN_RATIO = 0.7


def get_financial_graph(db: Session, case_id: Optional[int] = None) -> Dict[str, Any]:
    query = db.query(Transaction)
    if case_id is not None:
        query = query.filter(Transaction.case_id == case_id)
    transactions = query.order_by(Transaction.occurred_at).all()

    account_ids = set()
    for t in transactions:
        account_ids.add(t.from_account_id)
        account_ids.add(t.to_account_id)
    accounts = {a.id: a for a in db.query(FinancialAccount).filter(FinancialAccount.id.in_(account_ids)).all()}

    flags = _detect_suspicious_patterns(transactions)

    # Where a transaction IS a Reasoning Ledger evidence item (e.g. FIR
    # 142/2026's ransom transfer = Evidence A1, supporting Claim 1), surface
    # that link explicitly rather than leaving it as two coincidentally
    # matching numbers.
    evidence_ids = [t.evidence_item_id for t in transactions if t.evidence_item_id]
    claim_links_by_evidence: Dict[int, Dict[str, Any]] = {}
    if evidence_ids:
        rows = (
            db.query(ClaimEvidenceLink, Claim, EvidenceItem)
            .join(Claim, ClaimEvidenceLink.claim_id == Claim.id)
            .join(EvidenceItem, ClaimEvidenceLink.evidence_id == EvidenceItem.id)
            .filter(ClaimEvidenceLink.evidence_id.in_(evidence_ids))
            .all()
        )
        for link, claim, evidence in rows:
            claim_links_by_evidence[evidence.id] = {
                "claim_id": claim.id,
                "claim_text": claim.text,
                "claim_status": claim.status.value,
                "claim_confidence_pct": claim.confidence_pct,
                "evidence_code": f"{evidence.reliability_grade}{evidence.credibility_grade}",
            }

    nodes = [
        {"id": a.id, "label": a.account_ref, "holder": a.holder_name, "bank": a.bank_name}
        for a in accounts.values()
    ]
    edges = [
        {
            "id": t.id,
            "source": t.from_account_id,
            "target": t.to_account_id,
            "amount": t.amount,
            "occurred_at": t.occurred_at.isoformat(),
            "channel": t.channel,
            "flag_reason": t.flag_reason or flags.get(t.id),
            "reasoning_ledger_link": claim_links_by_evidence.get(t.evidence_item_id) if t.evidence_item_id else None,
        }
        for t in transactions
    ]

    return {
        "nodes": nodes,
        "edges": edges,
        "flagged_transaction_count": sum(1 for e in edges if e["flag_reason"]),
        "basis": "flag_reason is set either at seed time (e.g. a known ransom payment) or by the "
                 "structuring/fan-out detector below — never an unexplained label. Where a "
                 "transaction is itself Reasoning Ledger evidence, reasoning_ledger_link cites the "
                 "exact claim and evidence code it supports.",
    }


def _detect_suspicious_patterns(transactions: List[Transaction]) -> Dict[int, str]:
    flags: Dict[int, str] = {}

    # Structuring: >=3 transfers between the same account pair, each under the
    # threshold, within a rolling window, summing over the threshold.
    by_pair: Dict[Tuple[int, int], List[Transaction]] = defaultdict(list)
    for t in transactions:
        by_pair[(t.from_account_id, t.to_account_id)].append(t)

    for pair, txns in by_pair.items():
        txns.sort(key=lambda t: t.occurred_at)
        under_threshold = [t for t in txns if t.amount < _STRUCTURING_THRESHOLD]
        if len(under_threshold) < 3:
            continue
        window_start = under_threshold[0].occurred_at
        window_txns = [t for t in under_threshold if (t.occurred_at - window_start).total_seconds() <= _STRUCTURING_WINDOW_HOURS * 3600]
        total = sum(t.amount for t in window_txns)
        if len(window_txns) >= 3 and total >= _STRUCTURING_THRESHOLD:
            reason = (f"Structuring suspected: {len(window_txns)} transfers totaling "
                      f"₹{total:,.0f} within {_STRUCTURING_WINDOW_HOURS}h, each under the "
                      f"₹{_STRUCTURING_THRESHOLD:,} reporting threshold.")
            for t in window_txns:
                flags[t.id] = reason

    # Fan-in / fan-out: an account receives from multiple sources, then moves
    # a comparable sum onward within a short window — money passing through.
    inflow_by_account: Dict[int, List[Transaction]] = defaultdict(list)
    outflow_by_account: Dict[int, List[Transaction]] = defaultdict(list)
    for t in transactions:
        inflow_by_account[t.to_account_id].append(t)
        outflow_by_account[t.from_account_id].append(t)

    for account_id, inflows in inflow_by_account.items():
        if len({t.from_account_id for t in inflows}) < 2:
            continue
        total_in = sum(t.amount for t in inflows)
        last_inflow = max(t.occurred_at for t in inflows)
        outflows = [
            t for t in outflow_by_account.get(account_id, [])
            if t.occurred_at >= last_inflow
            and (t.occurred_at - last_inflow).days <= _FANOUT_WINDOW_DAYS
        ]
        for out_t in outflows:
            if out_t.amount >= total_in * _FANOUT_MIN_RATIO:
                reason = (f"Fan-in/fan-out: account received ₹{total_in:,.0f} from "
                          f"{len({t.from_account_id for t in inflows})} sources, then moved "
                          f"₹{out_t.amount:,.0f} onward within {_FANOUT_WINDOW_DAYS} days.")
                flags[out_t.id] = reason
                for t in inflows:
                    flags.setdefault(t.id, reason)

    return flags


# ---------------------------------------------------------------------------
# Section 8: Crime forecasting & early warning
# ---------------------------------------------------------------------------

def get_forecast(db: Session) -> Dict[str, Any]:
    incidents = db.query(CrimeIncident, Location).join(Location, CrimeIncident.location_id == Location.id).all()

    monthly_by_category: Dict[str, Dict[str, int]] = defaultdict(lambda: defaultdict(int))
    district_counts: Dict[str, int] = defaultdict(int)
    district_organized: Dict[str, int] = defaultdict(int)
    for incident, location in incidents:
        month = incident.occurred_at.strftime("%Y-%m")
        monthly_by_category[incident.category.value][month] += 1
        district_counts[location.district] += 1
        if incident.is_organized_crime:
            district_organized[location.district] += 1

    total = len(incidents)
    projections = []
    for category, months in monthly_by_category.items():
        sorted_months = sorted(months.items())
        counts = [c for _, c in sorted_months]
        if len(counts) >= 2:
            x = np.arange(len(counts))
            slope, intercept = np.polyfit(x, counts, 1)
            next_value = max(0, round(float(slope * len(counts) + intercept), 2))
            trend = "rising" if slope > 0.05 else ("falling" if slope < -0.05 else "stable")
        else:
            next_value = counts[0] if counts else 0
            trend = "insufficient data"
        projections.append({
            "category": category,
            "observed_months": len(counts),
            "total_incidents": sum(counts),
            "trend": trend,
            "projected_next_month_count": next_value,
        })
    projections.sort(key=lambda p: -p["total_incidents"])

    # Rule-based early warnings — concentration-based, not fabricated
    # time-series alarms on a dataset this small.
    alerts = []
    for district, count in district_counts.items():
        share = count / total if total else 0
        if share >= 0.2:
            alerts.append({
                "type": "district_concentration",
                "district": district,
                "severity": "High" if share >= 0.3 else "Medium",
                "message": f"{district}: {count} of {total} seeded incidents ({share*100:.0f}%) "
                           f"originate here — a concentration worth targeted patrol/intel focus.",
            })
        organized_here = district_organized.get(district, 0)
        if organized_here >= 2:
            alerts.append({
                "type": "organized_crime_concentration",
                "district": district,
                "severity": "High",
                "message": f"{district}: {organized_here} organized-crime-flagged incidents — "
                           f"possible sustained group activity in this area.",
            })

    patterns = get_crime_patterns(db)
    for cluster in patterns["recurring_mo_clusters"]:
        if len(cluster["cases"]) >= 2:
            fir_list = ", ".join(c["fir_number"] for c in cluster["cases"])
            alerts.append({
                "type": "recurring_mo",
                "severity": "Medium",
                "message": f"Recurring MO across {fir_list} (shared terms: "
                           f"{', '.join(cluster['shared_tokens'])}) — possibly the same actor(s).",
            })

    return {
        "category_projections": projections,
        "early_warning_alerts": alerts,
        "basis": "Projections: linear fit (numpy.polyfit) over monthly incident counts per category — "
                 "low-confidence given the sample size, shown with observed_months so that's explicit. "
                 "Alerts are rule-based (share-of-total concentration, organized-crime count, recurring "
                 "MO overlap), not statistical anomaly detection.",
    }
