# Architecture Reference

This document expands on the [README architecture overview](../README.md#7-architecture) with the internal design decisions that make IKE's explainability and reliability guarantees hold in practice, not just in description.

## Layering

```
frontend/  →  backend/app/api/routes/  →  backend/app/services/  →  backend/app/graph/  →  backend/app/db/
```

- **`api/routes/`** — thin FastAPI route handlers. Authorization (`Depends(get_current_user)`, `Depends(require_role(...))`) is attached here, at the router or route level, never left to the frontend to enforce.
- **`services/`** — the actual logic: `chat_service.py` (conversational engine), `analytics_service.py` (cross-case analytics), `audit_service.py`, `search_service.py`, `review_service.py`. Routes call services; services never import from `api/`.
- **`graph/`** — the reasoning engine itself: `engine.py` (claim/evidence graph built with NetworkX), `scoring.py` (NATO Admiralty reliability × credibility aggregation), `schema.py`.
- **`db/`** — SQLAlchemy models and session/engine wiring. `models.py` is the single source of truth for every entity in the Knowledge Graph.

## The No-Hallucination Guarantee

The platform's central design constraint: **an AI response may only state a fact returned by a deterministic function call.** This is enforced structurally, not just by prompt wording:

1. `services/chat_tools.py` exposes a fixed set of query functions (`get_case_health`, `get_claim_chain`, `search_cases`, `get_offender_profile`, …), each returning plain data from the ORM — no free text generation anywhere in this file.
2. The LLM engine (`chat_service._run_llm`) is only permitted to call these functions as tools; its final answer is instructed to restate only what a tool returned.
3. The fallback engine (`chat_service._run_fallback`) calls the *same* functions directly via keyword/intent matching — so switching between LLM-available and LLM-unavailable environments never changes which facts can be stated, only how flexibly the question can be phrased.
4. Every analytics endpoint (`analytics_service.py`) returns a `basis` (or per-item `reasons`/`factors`) field describing exactly how a number was derived — a risk score, a correlation coefficient, or a forecast is never presented without the arithmetic that produced it.

## Reasoning Ledger Internals

`graph/scoring.py` implements NATO Admiralty scoring: each `EvidenceItem` carries a `reliability_grade` (A–E) and `credibility_grade` (1–5). `graph/engine.py`'s `KnowledgeGraphEngine`:

- Builds a NetworkX graph per case from `Claim` → `ClaimEvidenceLink` → `EvidenceItem`.
- Aggregates each claim's linked evidence scores using noisy-OR combination (independent corroborating sources increase confidence sub-linearly, matching how real corroboration works — three weak sources don't sum to certainty).
- Computes `Case Health` (evidence/witness/procedural/timeline/confidence sub-scores) and `Survival Score` (courtroom-readiness) from the same graph — these are never hand-set columns; the `Case.health_score`/`survival_score` database columns are seed-time convenience caches, and every live page reads the freshly computed value from the engine, not the cached column.
- `detect_weak_assumptions()` flags claims with fewer than 2 independent reliable sources, or confidence below 60%, returning the specific reason per claim.

## Cross-Case Analytics Service

`services/analytics_service.py` is organized by challenge-brief section, each function independently callable and independently explainable:

| Function | Challenge section | Method |
|---|---|---|
| `get_offender_network` | §2 Criminal Network Analysis | NetworkX graph over `OffenderAssociation` (explicit ties) + inferred `SharedCase` edges (co-listed in an FIR); organized-group detection uses connected components of size ≥3 over **explicit ties only** — shared-case co-occurrence alone does not imply a criminal organization |
| `get_crime_patterns` | §3 Pattern & Trend Analytics | Category/monthly/weekday aggregation; MO-cluster detection via token-overlap between `modus_operandi` text fields |
| `get_sociological_insights` | §4 Sociological Insights | Pearson correlation (`numpy.corrcoef`) between `Location` socio-economic indicators and incident density; offender demographic crosstabs |
| `compute_offender_risk` | §5 Offender Profiling | Weighted sum: category severity × role-in-case, plus a repeat-offender bonus and a criminal-association bonus, with every term returned alongside the total |
| `get_similar_cases` | §6 Decision Support | Similarity score from category match + district match + MO token overlap + weapon match; "generalized leads" surface an offender's known associates not yet linked to the current case |
| `get_financial_graph` | §7 Financial Crime | Transaction graph; `_detect_suspicious_patterns` flags structuring (multiple sub-threshold transfers in a rolling window) and fan-in/fan-out (many inbound sources, one large outbound transfer shortly after) |
| `get_forecast` | §8 Forecasting & Early Warning | `numpy.polyfit` linear trend per category (with observed-months disclosed); rule-based concentration alerts (district share, organized-crime density, recurring MO) — not opaque anomaly-detection scores |

## Role-Based Access Control

`api/deps.py` provides two dependencies used throughout `api/routes/`:

- `get_current_user` — validates the JWT and loads the `Officer` row; required on every route.
- `require_role(*roles)` — wraps `get_current_user` and additionally checks the officer's role against an allow-list; on denial, it writes an `AuditLogEntry` (action `ACCESS_DENIED`) before raising `403`, so every unauthorized attempt is traceable, not just silently rejected.

Court-role filtering is a good example of *server-side*, not client-side, enforcement: `cases.py`'s claim endpoints filter to `Verified`-only claims for the Court role inside the route handler itself — a Court-role client calling the API directly, bypassing the UI entirely, still cannot see a Weak or Discarded claim.

## Frontend Structure

`frontend/src/pages/` has one file per screen (33 routes after consolidation — see the app's in-product navigation). Pages fetch through a single typed client (`frontend/src/api/client.ts`), grouped by domain (`casesAPI`, `chatAPI`, `analyticsAPI`, `adminAPI`) so every screen's network calls are traceable to one file. Bilingual support (`frontend/src/i18n/`) uses `react-i18next` with English and Kannada resource files; the language toggle persists to `localStorage` and re-renders the app chrome immediately — it is a real i18n system, not a label.
