"""
Evidence scoring for the Investigation Knowledge Graph.

This module isolates the *reasoning model* from graph plumbing so the logic
that turns raw evidence into a claim-confidence number is explicit, testable,
and fully explainable. Nothing here is hard-coded to the demo case — every
number falls out of the evidence grades and their relations to the claim.

Model summary
-------------
1.  Each evidence item is graded on the NATO Admiralty Code:
        reliability  A..E  (A = completely reliable source)
        credibility  1..5  (1 = confirmed by other sources)
    We map each axis to a weight in (0, 1] and take their product as the
    item's evidentiary weight ``w`` — a low grade on *either* axis drags the
    item down, which mirrors how a court treats a reliable source reporting an
    unconfirmed fact (or vice-versa).

2.  A claim's *support* is aggregated with a noisy-OR:
        P_support = 1 - Π (1 - w_i)
    Independent corroboration therefore compounds (two mediocre sources beat
    one), and the score saturates toward — but never reaches — certainty.

3.  *Contradicting* evidence is aggregated the same way into P_contra and
    discounts the claim multiplicatively, so a single strong contradiction
    (e.g. an A1 alibi) can collapse an otherwise-supported claim.

4.  A *single-source penalty* is applied when a claim rests on fewer than two
    reasonably-reliable (>= grade C) independent items. This is the exact
    failure mode the product is built to surface.

The output is a :class:`ConfidenceBreakdown` so the API/UI can show *why* a
number is what it is, not just the number.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import List, Literal

# --- NATO Admiralty Code weight tables ---------------------------------------
# Capped strictly below 1.0: no single source is ever treated as certain, which
# keeps the noisy-OR from collapsing to a degenerate 100%.
_RELIABILITY_WEIGHT = {"A": 0.90, "B": 0.75, "C": 0.60, "D": 0.40, "E": 0.20}
_CREDIBILITY_WEIGHT = {1: 0.95, 2: 0.80, 3: 0.60, 4: 0.40, 5: 0.20}

# Weight below which an item is too weak to count toward "independent support".
_INDEPENDENT_SUPPORT_MIN_RELIABILITY = "C"
_RELIABILITY_ORDER = ["A", "B", "C", "D", "E"]

# Tunables for the aggregation.
_SINGLE_SOURCE_PENALTY = 0.80   # multiplier when < 2 independent reliable items
_CONTRADICTION_LAMBDA = 0.95    # how hard contradictions bite
_EPISTEMIC_CAP = 0.97           # nothing is ever 100% certain

RelationType = Literal["Supports", "Corroborates", "Contradicts"]


def reliability_weight(grade: str) -> float:
    return _RELIABILITY_WEIGHT.get(grade.upper(), 0.50)


def credibility_weight(grade: int) -> float:
    return _CREDIBILITY_WEIGHT.get(int(grade), 0.50)


def evidence_weight(reliability: str, credibility: int) -> float:
    """Combined evidentiary weight of one item, in (0, 1]."""
    return round(reliability_weight(reliability) * credibility_weight(credibility), 4)


def _is_independent_support(reliability: str) -> bool:
    """True if the item is reliable enough to count as independent support."""
    try:
        return _RELIABILITY_ORDER.index(reliability.upper()) <= _RELIABILITY_ORDER.index(
            _INDEPENDENT_SUPPORT_MIN_RELIABILITY
        )
    except ValueError:
        return False


def _noisy_or(weights: List[float]) -> float:
    """P(at least one true) assuming independence: 1 - Π(1 - w)."""
    product = 1.0
    for w in weights:
        product *= (1.0 - w)
    return 1.0 - product


@dataclass
class EvidenceContribution:
    evidence_id: int
    label: str
    grade: str                # e.g. "A1"
    relation: RelationType
    weight: float
    # Marginal effect of this item on the final confidence, in percentage points.
    marginal_pct: float = 0.0


@dataclass
class ConfidenceBreakdown:
    """Fully-explained confidence result for a single claim."""
    confidence_pct: float
    support_pct: float
    contradiction_pct: float
    single_source_penalty_applied: bool
    independent_support_count: int
    contributions: List[EvidenceContribution] = field(default_factory=list)
    narrative: str = ""

    def as_dict(self) -> dict:
        return {
            "confidence_pct": round(self.confidence_pct, 1),
            "support_pct": round(self.support_pct, 1),
            "contradiction_pct": round(self.contradiction_pct, 1),
            "single_source_penalty_applied": self.single_source_penalty_applied,
            "independent_support_count": self.independent_support_count,
            "contributions": [
                {
                    "evidence_id": c.evidence_id,
                    "label": c.label,
                    "grade": c.grade,
                    "relation": c.relation,
                    "weight": round(c.weight, 3),
                    "marginal_pct": round(c.marginal_pct, 1),
                }
                for c in self.contributions
            ],
            "narrative": self.narrative,
        }


@dataclass
class _RawEvidence:
    evidence_id: int
    label: str
    reliability: str
    credibility: int
    relation: RelationType


def compute_confidence(items: List[_RawEvidence]) -> ConfidenceBreakdown:
    """
    Aggregate a claim's evidence into an explained confidence score.

    ``items`` is the set of evidence linked to one claim, each tagged with its
    relation (Supports / Corroborates / Contradicts).
    """
    supporting: List[EvidenceContribution] = []
    contradicting: List[EvidenceContribution] = []

    for it in items:
        w = evidence_weight(it.reliability, it.credibility)
        contrib = EvidenceContribution(
            evidence_id=it.evidence_id,
            label=it.label,
            grade=f"{it.reliability}{it.credibility}",
            relation=it.relation,
            weight=w,
        )
        if it.relation == "Contradicts":
            contradicting.append(contrib)
        else:
            supporting.append(contrib)

    support_weights = [c.weight for c in supporting]
    contra_weights = [c.weight for c in contradicting]

    p_support = _noisy_or(support_weights)
    p_contra = _noisy_or(contra_weights)

    independent_support = sum(
        1 for it in items
        if it.relation != "Contradicts" and _is_independent_support(it.reliability)
    )
    single_source = independent_support < 2
    penalty = _SINGLE_SOURCE_PENALTY if single_source else 1.0

    confidence = p_support * penalty * (1.0 - _CONTRADICTION_LAMBDA * p_contra)
    confidence = max(0.0, min(_EPISTEMIC_CAP, confidence))

    # Attribute a marginal contribution to each supporting item: how much the
    # final confidence would drop if this one item were removed. Indexing by
    # position avoids the value-identity pitfall when two items share a weight.
    contra_factor = penalty * (1.0 - _CONTRADICTION_LAMBDA * p_contra)
    for idx, c in enumerate(supporting):
        without = _noisy_or(support_weights[:idx] + support_weights[idx + 1:])
        c.marginal_pct = (p_support - without) * contra_factor * 100
    for c in contradicting:
        c.marginal_pct = -(_CONTRADICTION_LAMBDA * c.weight * p_support * penalty) * 100

    narrative = _build_narrative(
        confidence, independent_support, single_source, contradicting
    )

    return ConfidenceBreakdown(
        confidence_pct=confidence * 100,
        support_pct=p_support * 100,
        contradiction_pct=p_contra * 100,
        single_source_penalty_applied=single_source,
        independent_support_count=independent_support,
        contributions=supporting + contradicting,
        narrative=narrative,
    )


def _build_narrative(
    confidence: float,
    independent_support: int,
    single_source: bool,
    contradicting: List[EvidenceContribution],
) -> str:
    parts: List[str] = []
    pct = round(confidence * 100)
    if contradicting:
        strongest = max(contradicting, key=lambda c: c.weight)
        parts.append(
            f"A {strongest.grade}-grade contradiction ({strongest.label}) is discounting this claim"
        )
    if single_source:
        parts.append(
            f"only {independent_support} independent reliable source"
            f"{'s' if independent_support != 1 else ''} — single-source risk, so a "
            f"{int((1 - _SINGLE_SOURCE_PENALTY) * 100)}% corroboration penalty applies"
        )
    else:
        parts.append(f"{independent_support} independent reliable sources corroborate it")

    lead = "Verified" if pct >= 75 else "Weak" if pct >= 30 else "Discarded-tier"
    body = "; ".join(parts) if parts else "no linked evidence"
    return f"{lead} at {pct}% — {body}."


# Convenience factory so callers don't touch the private dataclass.
def raw_evidence(
    evidence_id: int, label: str, reliability: str, credibility: int, relation: str
) -> _RawEvidence:
    rel: RelationType = relation if relation in ("Supports", "Corroborates", "Contradicts") else "Supports"
    return _RawEvidence(evidence_id, label, reliability, credibility, rel)
