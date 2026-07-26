from typing import List, Optional

from pydantic import BaseModel


class EvidenceInChain(BaseModel):
    id: int
    description: str
    type: str
    reliability: str
    credibility: int
    weight: float
    relation: str
    day_logged: int
    marginal_pct: float


class ClaimChainResponse(BaseModel):
    claim_id: int
    claim_text: str
    claim_status: str
    confidence: float
    model_confidence: float
    reasoning: str
    support_pct: float
    contradiction_pct: float
    single_source: bool
    evidence: List[EvidenceInChain]


class CaseHealthResponse(BaseModel):
    evidence: float
    witness: float
    procedural: float
    timeline: float
    confidence: float
    overall: float


class CaseSurvivalResponse(BaseModel):
    score: float
    reasoning: str
    verified_claims: int
    weak_claims: int
    high_risk_gaps: int


class EvidenceLinkResponse(BaseModel):
    event: str
    evidence_id: int
    claim_id: int
    relation: str
    confidence_change: float
    health_change: float
    new_confidence: float
    new_status: str
    reasoning: str
    old_health: CaseHealthResponse
    new_health: CaseHealthResponse


class CaseResponse(BaseModel):
    id: int
    fir_number: str
    offence: str
    status: str
    day_in_investigation: int
    district: str
    station: str
    health_score: float
    survival_score: float

    class Config:
        from_attributes = True


class ClaimResponse(BaseModel):
    id: int
    case_id: int
    text: str
    status: str
    confidence_pct: float
    created_day: int
    resolved_day: Optional[int]

    class Config:
        from_attributes = True
