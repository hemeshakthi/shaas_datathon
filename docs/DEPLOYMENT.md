# Zoho Catalyst Deployment

The prototype in this repository runs on a stack chosen for fast iteration during the Datathon window — FastAPI + SQLite, no managed cloud dependency. This document maps that stack onto Zoho Catalyst for a real district or statewide deployment.

## Why the prototype isn't already on Catalyst

Proving the reasoning engine — the Knowledge Graph, the Reasoning Ledger, the dual-engine chatbot, and the six analytics modules — was the priority for the submission window. None of that logic is Catalyst-specific; every service in `backend/app/services/` and `backend/app/graph/` is plain Python that runs unchanged once the hosting and data layers below are swapped in.

## Service Mapping

| Concern | Prototype (current) | Production (Catalyst) | Why |
|---|---|---|---|
| API hosting | Uvicorn-hosted FastAPI, single process | **Catalyst Functions** | Serverless, auto-scaling compute — no capacity planning for surge load during a major case or state-wide rollout |
| Case/offender/evidence data | SQLite file | **Catalyst Data Store** | Handles multi-district case volume with managed backups, replacing a single-file database that doesn't scale past one instance |
| Computed scores (Health, Survival, Risk) | Recomputed in-process per request | **Catalyst Cache** | Sub-scores are deterministic given the same underlying data — caching them keyed on case/offender ID gives low-latency dashboard loads across concurrent officer sessions without recomputing the graph traversal every time |
| Kannada NLU (fallback engine) | Keyword/regex normalization (`_KANNADA_HINTS`) | **Catalyst AI (Zia)** | Augments the deterministic fallback's bilingual coverage without depending on the external LLM being reachable |
| Officer authentication | Custom JWT (`python-jose`) | **Catalyst Authentication** | Managed, SSO-ready sign-in across KSP systems, replacing a self-issued token scheme |
| Notifications (BNSS deadlines, handover reminders) | In-app `Notification` table, polled | **Catalyst Mail / Notify** | Native delivery channel instead of a database table the officer has to remember to check |

## What does not change

- The Knowledge Graph schema (`backend/app/db/models.py`) — the same entities (Case, Claim, EvidenceItem, Offender, Location, FinancialAccount, Transaction) map directly onto Catalyst Data Store tables.
- The Reasoning Engine (`backend/app/graph/`) and Analytics Service (`backend/app/services/analytics_service.py`) — pure Python logic, portable to a Catalyst Function runtime unchanged.
- The dual-engine chat design (`backend/app/services/chat_service.py`) — the LLM/fallback split and the tool-calling contract are hosting-agnostic.
- The frontend (`frontend/`) — a static React build; Catalyst can serve it directly, with the API base URL pointed at the deployed Catalyst Functions endpoint.

## Rollout Sequence

1. **Data layer first** — migrate the SQLAlchemy schema to Catalyst Data Store; re-run the existing seed scripts (`backend/app/seed/`) against it to validate the migration before touching real data.
2. **Functions** — deploy `backend/app/main.py`'s FastAPI app behind Catalyst Functions; environment variables (`JWT_SECRET`, `ANTHROPIC_API_KEY`) move to Catalyst's secret configuration rather than a local `.env` file.
3. **Cache** — introduce Catalyst Cache for the three computed-score endpoints (`/cases/{id}/health`, `/cases/{id}/survival`, `/analytics/offenders/{id}`) once real query volume is observed, since caching before there's load to justify it adds complexity without benefit.
4. **Auth cutover** — migrate demo/local JWT accounts to Catalyst Authentication; disable the local login path once officer accounts are provisioned.
5. **Pilot** — run against one district's case volume (see the cost estimate in the submission deck) before wider rollout.
