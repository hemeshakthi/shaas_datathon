"""
Investigation Knowledge Graph engine.

Unlike a flat query layer, this builds an in-memory NetworkX ``MultiDiGraph``
of the case — people, claims, evidence and the typed edges between them — and
then *reasons over that graph*: claim confidence is aggregated from the evidence
sub-graph via :mod:`app.graph.scoring`, weak assumptions are found by inspecting
each claim's support neighbourhood, and case-level health/survival roll those
per-claim results up. Every number returned carries the breakdown that produced
it, so the UI can always answer "why?".
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional

import networkx as nx
from sqlalchemy.orm import Session

from app.db.models import (
    BnssComplianceItem,
    Claim,
    ClaimEvidenceLink,
    ClaimStatus,
    EvidenceItem,
    Person,
    RiskLevel,
    TimelineEvent,
)
from app.graph import scoring


class KnowledgeGraphEngine:
    # Node-id helpers keep the string scheme in one place.
    @staticmethod
    def claim_node(cid: int) -> str:
        return f"claim_{cid}"

    @staticmethod
    def evidence_node(eid: int) -> str:
        return f"evidence_{eid}"

    @staticmethod
    def person_node(pid: int) -> str:
        return f"person_{pid}"

    def __init__(self, db: Session, case_id: int):
        self.db = db
        self.case_id = case_id
        self.graph = nx.MultiDiGraph()
        self._build_graph()

    # -- graph construction ---------------------------------------------------

    def _build_graph(self) -> None:
        """Materialise the case as a typed directed graph."""
        self._evidence: Dict[int, EvidenceItem] = {
            e.id: e
            for e in self.db.query(EvidenceItem).filter(EvidenceItem.case_id == self.case_id)
        }
        self._claims: Dict[int, Claim] = {
            c.id: c for c in self.db.query(Claim).filter(Claim.case_id == self.case_id)
        }

        for person in self.db.query(Person).filter(Person.case_id == self.case_id):
            self.graph.add_node(
                self.person_node(person.id), kind="person", id=person.id,
                name=person.name, role=person.role.value, status=person.status.value,
            )

        for ev in self._evidence.values():
            self.graph.add_node(
                self.evidence_node(ev.id), kind="evidence", id=ev.id,
                label=ev.description[:60], type=ev.type.value,
                reliability=ev.reliability_grade, credibility=ev.credibility_grade,
                weight=scoring.evidence_weight(ev.reliability_grade, ev.credibility_grade),
                day_logged=ev.day_logged,
            )

        for claim in self._claims.values():
            self.graph.add_node(
                self.claim_node(claim.id), kind="claim", id=claim.id,
                text=claim.text, status=claim.status.value, confidence=claim.confidence_pct,
            )

        # Typed claim -> evidence edges carry the relation used by the scorer.
        links = (
            self.db.query(ClaimEvidenceLink)
            .join(Claim, ClaimEvidenceLink.claim_id == Claim.id)
            .filter(Claim.case_id == self.case_id)
            .all()
        )
        for link in links:
            self.graph.add_edge(
                self.claim_node(link.claim_id),
                self.evidence_node(link.evidence_id),
                relation=link.relation.value,
            )

    def _claim_evidence(self, claim_id: int) -> List[scoring.RawEvidence]:
        """Read a claim's evidence out of the graph as scorer inputs."""
        items: List[scoring.RawEvidence] = []
        node = self.claim_node(claim_id)
        if node not in self.graph:
            return items
        for _, ev_node, data in self.graph.out_edges(node, data=True):
            ev = self.graph.nodes[ev_node]
            if ev.get("kind") != "evidence":
                continue
            items.append(
                scoring.raw_evidence(
                    ev["id"], ev["label"], ev["reliability"], ev["credibility"],
                    data.get("relation", "Supports"),
                )
            )
        return items

    # -- claim-level reasoning ------------------------------------------------

    def compute_confidence(self, claim_id: int) -> scoring.ConfidenceBreakdown:
        """Model confidence for a claim, aggregated from its evidence sub-graph."""
        return scoring.compute_confidence(self._claim_evidence(claim_id))

    def get_claim_chain(self, claim_id: int) -> Dict[str, Any]:
        claim = self._claims.get(claim_id)
        if not claim:
            return {}

        breakdown = self.compute_confidence(claim_id)
        # marginal_pct per evidence id, for the "what each item contributes" view.
        marginals = {c.evidence_id: c.marginal_pct for c in breakdown.contributions}

        evidence_items = []
        for _, ev_node, data in self.graph.out_edges(self.claim_node(claim_id), data=True):
            ev = self.graph.nodes[ev_node]
            evidence_items.append({
                "id": ev["id"],
                "description": self._evidence[ev["id"]].description,
                "type": ev["type"],
                "reliability": ev["reliability"],
                "credibility": ev["credibility"],
                "weight": round(ev["weight"], 3),
                "relation": data.get("relation", "Supports"),
                "day_logged": ev["day_logged"],
                "marginal_pct": round(marginals.get(ev["id"], 0.0), 1),
            })
        # Strongest evidence first; contradictions (negative marginal) sink last.
        evidence_items.sort(key=lambda e: (e["marginal_pct"] >= 0, e["weight"]), reverse=True)

        return {
            "claim_id": claim.id,
            "claim_text": claim.text,
            "claim_status": claim.status.value,
            "confidence": claim.confidence_pct,          # curated/stored value
            "model_confidence": round(breakdown.confidence_pct, 1),  # recomputed
            "reasoning": breakdown.narrative,
            "support_pct": round(breakdown.support_pct, 1),
            "contradiction_pct": round(breakdown.contradiction_pct, 1),
            "single_source": breakdown.single_source_penalty_applied,
            "evidence": evidence_items,
        }

    def detect_weak_assumptions(self) -> List[Dict[str, Any]]:
        """
        A claim is a weak assumption when the graph shows it leaning on a single
        independent source (or is otherwise sub-threshold) while still 'live'
        (not already Discarded).
        """
        weak: List[Dict[str, Any]] = []
        for cid, claim in self._claims.items():
            if claim.status.value == "Discarded":
                continue
            b = self.compute_confidence(cid)
            if b.single_source_penalty_applied or b.confidence_pct < 60:
                weak.append({
                    "claim_id": cid,
                    "text": claim.text,
                    "status": claim.status.value,
                    "stored_confidence": claim.confidence_pct,
                    "model_confidence": round(b.confidence_pct, 1),
                    "independent_support_count": b.independent_support_count,
                    "reason": b.narrative,
                })
        return weak

    # -- case-level roll-ups --------------------------------------------------

    def get_case_health(self, case_id: int) -> Dict[str, float]:
        """
        Five transparent, data-derived sub-scores. Each is a real measurement of
        the case graph, not a magic constant.
        """
        evidence = list(self._evidence.values())
        claims = list(self._claims.values())
        live_claims = [c for c in claims if c.status.value != "Discarded"]

        # 1. Evidence quality — mean evidentiary weight of the evidence base.
        if evidence:
            evidence_health = 100 * sum(
                scoring.evidence_weight(e.reliability_grade, e.credibility_grade) for e in evidence
            ) / len(evidence)
        else:
            evidence_health = 0.0

        # 2. Witness corroboration — share of witness items attached to a claim
        #    that also has independent non-witness support.
        witness_items = [e for e in evidence if e.type.value == "Witness"]
        if witness_items:
            corroborated = sum(1 for e in witness_items if self._witness_is_corroborated(e.id))
            witness_health = 100 * corroborated / len(witness_items)
        else:
            witness_health = 100.0

        # 3. Procedural — start at 100, subtract for each open BNSS risk.
        procedural_health = self._procedural_health(case_id)

        # 4. Timeline progress — share of claims that reached resolution.
        if claims:
            resolved = sum(1 for c in claims if c.resolved_day is not None)
            timeline_health = 100 * resolved / len(claims)
        else:
            timeline_health = 0.0

        # 5. Confidence — mean model confidence across still-live claims.
        if live_claims:
            confidence_health = sum(
                self.compute_confidence(c.id).confidence_pct for c in live_claims
            ) / len(live_claims)
        else:
            confidence_health = 0.0

        overall = (
            0.25 * evidence_health
            + 0.15 * witness_health
            + 0.20 * procedural_health
            + 0.10 * timeline_health
            + 0.30 * confidence_health
        )

        return {
            "evidence": round(evidence_health),
            "witness": round(witness_health),
            "procedural": round(procedural_health),
            "timeline": round(timeline_health),
            "confidence": round(confidence_health),
            "overall": round(overall),
        }

    def _witness_is_corroborated(self, evidence_id: int) -> bool:
        """True if a witness item's claim has independent non-witness support."""
        ev_node = self.evidence_node(evidence_id)
        for claim_node, _, _ in self.graph.in_edges(ev_node, data=True):
            for _, sibling_node, _ in self.graph.out_edges(claim_node, data=True):
                if sibling_node == ev_node:
                    continue
                sib = self.graph.nodes.get(sibling_node, {})
                if sib.get("kind") == "evidence" and sib.get("type") != "Witness":
                    if scoring._is_independent_support(sib.get("reliability", "E")):
                        return True
        return False

    def _procedural_health(self, case_id: int) -> float:
        items = self.db.query(BnssComplianceItem).filter(
            BnssComplianceItem.case_id == case_id
        ).all()
        score = 100.0
        for it in items:
            if it.status.value == "Done":
                continue
            if it.risk_level == RiskLevel.High:
                score -= 20
            elif it.risk_level == RiskLevel.Medium:
                score -= 10
            else:
                score -= 5
        return max(0.0, score)

    def get_survival_score(self, case_id: int) -> Dict[str, Any]:
        """
        Courtroom-survival estimate: the mean confidence of the case's verified
        spine, dragged down by unresolved weak claims and open high-risk
        procedural gaps. The reasoning string is assembled from live data.
        """
        claims = list(self._claims.values())
        verified = [c for c in claims if c.status.value == "Verified"]
        weak = [c for c in claims if c.status.value == "Weak"]

        verified_conf = (
            sum(self.compute_confidence(c.id).confidence_pct for c in verified) / len(verified)
            if verified else 0.0
        )
        weak_penalty = 12 * len(weak)

        high_risk_gaps = self.db.query(BnssComplianceItem).filter(
            BnssComplianceItem.case_id == case_id,
            BnssComplianceItem.risk_level == RiskLevel.High,
            BnssComplianceItem.status != "Done",
        ).count()
        gap_penalty = 8 * high_risk_gaps

        survival = max(0.0, min(100.0, verified_conf - weak_penalty - gap_penalty))

        reasoning_parts = [
            f"{len(verified)} of {len(claims)} claims are Verified "
            f"(mean model confidence {round(verified_conf)}%)",
        ]
        if weak:
            reasoning_parts.append(
                f"{len(weak)} single-source claim{'s' if len(weak) != 1 else ''} "
                f"still open (−{weak_penalty}%)"
            )
        if high_risk_gaps:
            reasoning_parts.append(
                f"{high_risk_gaps} unresolved high-risk BNSS gap"
                f"{'s' if high_risk_gaps != 1 else ''} (−{gap_penalty}%)"
            )
        fsl = self._fsl_turnaround(case_id)
        if fsl is not None:
            reasoning_parts.append(f"FSL turnaround was {fsl} days")

        return {
            "score": round(survival),
            "reasoning": "; ".join(reasoning_parts) + ".",
            "verified_claims": len(verified),
            "weak_claims": len(weak),
            "high_risk_gaps": high_risk_gaps,
        }

    def _fsl_turnaround(self, case_id: int) -> Optional[int]:
        """Derive FSL lab turnaround from the timeline instead of hard-coding it."""
        events = self.db.query(TimelineEvent).filter(
            TimelineEvent.case_id == case_id
        ).all()
        dispatch_day = next(
            (e.day for e in events
             if "fsl" in (e.title + e.description).lower()
             and ("dispatch" in (e.title + e.description).lower()
                  or "sample" in (e.title + e.description).lower())),
            None,
        )
        return_day = next(
            (e.day for e in events
             if "fsl" in (e.title + e.description).lower()
             and ("return" in (e.title + e.description).lower()
                  or "report" in (e.title + e.description).lower())),
            None,
        )
        if dispatch_day is not None and return_day is not None and return_day >= dispatch_day:
            return return_day - dispatch_day
        return None

    # -- network view ---------------------------------------------------------

    def get_network(self) -> Dict[str, Any]:
        """
        Serialise the graph for the force-directed network view. In addition to
        the stored claim->evidence edges we derive person->claim "subject_of"
        edges by matching a person's name against each claim's text, so the
        people in the case are actually connected to the reasoning about them.
        """
        nodes = []
        for node_id, data in self.graph.nodes(data=True):
            nodes.append({
                "id": node_id,
                "kind": data.get("kind"),
                "label": data.get("name") or data.get("text") or data.get("label"),
                "status": data.get("status"),
                "confidence": data.get("confidence"),
                "type": data.get("type"),
                "weight": data.get("weight"),
                "reliability": data.get("reliability"),
                "credibility": data.get("credibility"),
            })
        edges = [
            {"source": u, "target": v, "relation": d.get("relation", "linked")}
            for u, v, d in self.graph.edges(data=True)
        ]

        # Derive person -> claim edges from name mentions.
        people = self.db.query(Person).filter(Person.case_id == self.case_id).all()
        for person in people:
            # "Ravi Kumar, 29" -> surname/first tokens before the comma.
            base_name = person.name.split(",")[0].strip()
            tokens = [t for t in base_name.split() if len(t) > 1]
            for claim in self._claims.values():
                text = claim.text.lower()
                if any(tok.lower() in text for tok in tokens):
                    edges.append({
                        "source": self.person_node(person.id),
                        "target": self.claim_node(claim.id),
                        "relation": "subject_of",
                    })
                    break

        return {"nodes": nodes, "edges": edges}

    # -- mutation: add evidence and re-propagate ------------------------------

    def add_evidence_and_repropagate(
        self, evidence_id: int, claim_id: int, relation: str = "Corroborates"
    ) -> Dict[str, Any]:
        """
        Link an evidence item to a claim, then recompute confidence + case health
        through the same model — the live-cascade the demo hinges on.
        """
        ev = self.db.query(EvidenceItem).filter(EvidenceItem.id == evidence_id).first()
        claim = self.db.query(Claim).filter(Claim.id == claim_id).first()
        if not ev or not claim:
            return {"error": "Evidence or Claim not found"}

        old_confidence = claim.confidence_pct
        old_health = self.get_case_health(claim.case_id)

        self.db.add(ClaimEvidenceLink(
            claim_id=claim_id, evidence_id=evidence_id, relation=relation,
        ))
        self.db.commit()

        # Rebuild the graph so the new edge participates in re-propagation.
        self.graph = nx.MultiDiGraph()
        self._build_graph()

        breakdown = self.compute_confidence(claim_id)
        new_confidence = round(breakdown.confidence_pct, 1)
        claim.confidence_pct = new_confidence
        # Status may flip as confidence crosses thresholds.
        if new_confidence >= 75:
            claim.status = ClaimStatus.Verified
        elif new_confidence >= 30:
            claim.status = ClaimStatus.Weak
        else:
            claim.status = ClaimStatus.Discarded
        self.db.commit()

        new_health = self.get_case_health(claim.case_id)

        return {
            "event": "evidence_linked",
            "evidence_id": evidence_id,
            "claim_id": claim_id,
            "relation": relation,
            "confidence_change": round(new_confidence - old_confidence, 1),
            "new_confidence": new_confidence,
            "new_status": claim.status.value,
            "reasoning": breakdown.narrative,
            "health_change": round(new_health["overall"] - old_health["overall"], 1),
            "old_health": old_health,
            "new_health": new_health,
        }
