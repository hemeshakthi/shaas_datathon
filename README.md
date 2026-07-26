# IKE — Investigation Knowledge Engine

**An explainable-AI conversational crime analytics platform, built for the Karnataka State Police Datathon 2026.**

IKE turns an investigation from a folder of disconnected records into a single reasoning graph — every claim linked to its evidence, every evidence item scored for reliability, every AI answer traceable back to the fact that produced it.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)](backend/requirements.txt)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.11x-009688?logo=fastapi&logoColor=white)](backend/requirements.txt)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](frontend/package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178C6?logo=typescript&logoColor=white)](frontend/package.json)
[![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-ORM-D71F00)](backend/requirements.txt)
[![Claude](https://img.shields.io/badge/LLM-Claude%20Opus%205-CC785C)](docs/ARCHITECTURE.md)
[![Zoho Catalyst](https://img.shields.io/badge/Deployment-Zoho%20Catalyst-E6423D)](docs/DEPLOYMENT.md)

**Team SHAAS** · Hemeshakthi K M (Team Lead) · Vyas M

---

## Table of Contents

1. [Problem Statement](#1-problem-statement)
2. [Our Solution](#2-our-solution)
3. [Why Existing Systems Are Not Enough](#3-why-existing-systems-are-not-enough)
4. [What Makes IKE Different](#4-what-makes-ike-different)
5. [Key Features](#5-key-features)
6. [System Workflow](#6-system-workflow)
7. [Architecture](#7-architecture)
8. [Technology Stack](#8-technology-stack)
9. [Knowledge Graph](#9-knowledge-graph)
10. [Reasoning Ledger](#10-reasoning-ledger)
11. [AI Layer](#11-ai-layer)
12. [Crime Analytics](#12-crime-analytics)
13. [Security & Governance](#13-security--governance)
14. [Repository Structure](#14-repository-structure)
15. [Installation](#15-installation)
16. [Local Development](#16-local-development)
17. [Zoho Catalyst Deployment](#17-zoho-catalyst-deployment)
18. [API Reference](#18-api-reference)
19. [Performance](#19-performance)
20. [Future Scope](#20-future-scope)
21. [Acknowledgements](#21-acknowledgements)

---

## 1. Problem Statement

The Karnataka State Police Datathon 2026 brief asks for a platform that lets investigators, analysts, and policymakers query the state crime database in natural language, while surfacing hidden relationships between crimes, offenders, victims, locations, and socio-economic patterns — going beyond retrieval into pattern discovery, network analysis, behavioral profiling, and proactive crime-prevention intelligence.

That brief describes a real gap in day-to-day investigation work:

- **Investigation knowledge doesn't survive an officer transfer.** A case built over 30 days of interviews, tips, and forensic reports is handed to the next officer as a folder of documents. The *reasoning* — why a lead was dropped, why a claim is weak, what still needs corroboration — lives in the outgoing officer's head, not the file.
- **Evidence is logged, not linked.** A CCTV timestamp, a call-detail record, and a witness statement can all point at the same suspect, but nothing in a records system represents that they corroborate each other, or scores how strongly.
- **Existing systems store crime; they don't model investigation.** CCTNS digitizes FIRs. ICJS links police, court, and prison data. Both are essential — and both stop at "here is the record," not "here is the trail of reasoning that supports or undermines this claim."
- **Cross-case intelligence needs a human to notice it.** A repeat offender, a shared modus operandi across two districts, or a suspicious transaction pattern feeding an organized-crime group can only be found today if the *right officer* happens to *ask the right question* — nothing surfaces it proactively.

IKE addresses this by modeling the investigation itself — not just its paperwork — as a queryable graph, and building every other capability (chat, network analysis, forecasting, profiling) on top of that one graph.

## 2. Our Solution

**Investigation Knowledge Engine (IKE)** is a reasoning layer that sits over the crime database:

- A **Knowledge Graph** connects every claim in a case to the evidence that supports, corroborates, or contradicts it — and every offender, location, and financial account across *all* cases, not just one.
- A **Reasoning Ledger** scores each claim's confidence from its evidence chain (NATO Admiralty reliability × credibility), so "Case Health" and "Survival Score" are computed numbers, not opinions — and a claim resting on one uncorroborated source is flagged automatically, before it reaches a chargesheet.
- An **Explainable AI layer** answers natural-language questions — in English or Kannada, by text or voice — by querying that same graph and citing exactly which claim or evidence record produced the answer. It never free-associates a fact that isn't in the ledger.
- On top of that foundation: cross-case criminal network analysis, crime pattern/trend analytics, sociological correlation, offender risk profiling, financial transaction link analysis, and forecasting/early-warning — all computed from the same graph, all carrying their basis for the answer alongside the answer itself.

The distinction that matters: **IKE models the reasoning, not just the record.**

## 3. Why Existing Systems Are Not Enough

This is not a criticism of the systems below — each solves the problem it was built for. The gap is architectural, not a quality shortfall:

| System type | What it does well | What it structurally cannot do |
|---|---|---|
| **Traditional crime databases (CCTNS)** | Digitizes and standardizes FIR records statewide | Stores the record, not the reasoning behind a suspect link or a claim's reliability |
| **Cross-agency systems (ICJS)** | Links police, court, and prison records | Connects *institutions*, not *evidence-to-claim* reasoning within a single case |
| **BI dashboards** | Visualizes counts and trends attractively | Shows *what* happened in aggregate, never *why* a specific claim should be trusted |
| **Static reports** | Good for periodic review and audit | Frozen at generation time; can't answer a follow-up question |
| **Conventional chatbots / keyword search** | Fast lookup of known fields | Retrieve records; don't reason over relationships, score evidence, or explain a conclusion |

IKE's approach is to model investigative **knowledge and relationships** — claims, evidence, confidence, corroboration, contradiction — as first-class data, so every other capability (chat, analytics, forecasting) is a query over that model rather than a separate bolt-on.

## 4. What Makes IKE Different

| Capability | Current Systems | IKE |
|---|:---:|:---:|
| Reasoning over evidence | ✗ | ✅ Reasoning Ledger scores every claim from its evidence chain |
| Evidence traceability | Partial (manual cross-referencing) | ✅ Every claim cites its exact supporting/contradicting evidence |
| Conversational interface | ✗ / keyword search only | ✅ Bilingual (EN/Kannada) chat + voice, context-aware follow-ups |
| Knowledge graph | ✗ | ✅ Cross-case graph: offenders, locations, financial accounts, claims |
| Weak-assumption detection | Manual review only | ✅ Auto-flags single-source or low-confidence claims |
| Officer handover | Manual notes | ✅ Structured handover packet generated from the case timeline |
| Explainability | ✗ | ✅ Every AI answer and every analytics score shows its basis |
| Institutional learning | ✗ | ✅ Pattern library (clearly labeled synthetic vs. computed) |
| Investigation replay | ✗ | ✅ Day-by-day replay of claims, health, and survival score |
| Court preparation | Manual assembly | ✅ Automated readiness assessment from the evidence chain |

## 5. Key Features

<table>
<tr><td valign="top" width="33%">

**🧠 Investigation Intelligence**
- Reasoning Ledger (claim/evidence graph)
- NATO Admiralty evidence scoring
- Case Health & Survival Score
- Weak Assumption Detector
- Timeline & day-by-day Replay
- Officer Handover packets
- Court Preparation readiness

</td><td valign="top" width="33%">

**💬 Conversational AI**
- English / Kannada chatbot
- Voice Q&A (speech-to-text & back)
- Context-aware follow-up queries
- PDF conversation export
- Dual-engine: LLM tool-calling + deterministic fallback

</td><td valign="top" width="33%">

**📊 Crime Analytics**
- Cross-case criminal network graph
- Crime pattern & trend analytics
- Sociological crime insights
- Offender risk profiling
- Financial transaction link analysis
- Forecasting & early warning

</td></tr>
<tr><td valign="top" width="33%">

**⚙️ Operations**
- Evidence / phone / call / CCTV viewers
- Document register
- Notifications & live activity feed
- Evidence confidence heatmap
- Case maps

</td><td valign="top" width="33%">

**🗂️ Administration**
- District & station rollups
- Cross-role dashboards (Admin/SCRB/ACP/DCP)
- Demo/reset tooling for evaluation

</td><td valign="top" width="33%">

**🔐 Compliance**
- Role-based access (7 roles)
- Security audit trail
- BNSS compliance tracker
- Institutional learning (labeled synthetic data)

</td></tr>
</table>

## 6. System Workflow

```mermaid
flowchart TD
    A[Crime Occurs] --> B[MLC Filed]
    B --> C[FIR Registered]
    C --> D[Evidence Collected]
    D --> E[Knowledge Graph Updated]
    E --> F[Reasoning Ledger Scores Claims]
    F --> G{AI Copilot Nudges}
    G --> H[Officer Investigates]
    H --> I{Weak Assumption Check}
    I -- flagged --> H
    I -- clear --> J[Officer Handover]
    J --> H
    H --> K[Court Preparation]
    K --> L[Institutional Learning]
    L -.refines confidence weighting.-> F

    style A fill:#475569,color:#fff
    style F fill:#0e6b6b,color:#fff
    style G fill:#b8860b,color:#fff
    style I fill:#b8860b,color:#fff
    style K fill:#1b2a4a,color:#fff
    style L fill:#1e7e34,color:#fff
```

Every box above is a real screen in the product — this is the literal path FIR 142/2026 (Whitefield PS, the platform's reference case) takes from intake to court readiness.

## 7. Architecture

```mermaid
flowchart TB
    subgraph Client
        FE["Frontend — React 18 + TypeScript<br/>Vite · Tailwind · i18next · Recharts · react-force-graph · Leaflet"]
    end
    subgraph Server
        API["REST API — FastAPI<br/>JWT auth · Role-based access control · Pydantic schemas"]
        RE["Reasoning Engine<br/>NetworkX claim/evidence graph · NATO Admiralty scorer"]
        AN["Analytics Service<br/>NumPy — correlation, trend regression, network clustering"]
        AI["AI Layer<br/>Claude Opus 5 tool-calling (primary)<br/>Deterministic rule-based fallback (no external dependency)"]
    end
    subgraph Data
        DB[("SQLAlchemy ORM<br/>SQLite (dev) — Catalyst Data Store (production)")]
    end

    FE -->|HTTPS / JSON| API
    API --> RE
    API --> AN
    API --> AI
    RE --> DB
    AN --> DB
    AI -->|deterministic tool calls only| RE

    style FE fill:#2c446b,color:#fff
    style API fill:#1b2a4a,color:#fff
    style RE fill:#0e6b6b,color:#fff
    style AN fill:#0e6b6b,color:#fff
    style AI fill:#b8860b,color:#fff
    style DB fill:#475569,color:#fff
```

**Design note:** the AI layer never queries the database directly — it calls the same typed tool functions (`chat_tools.py`) that the REST API uses, so an LLM response can never state a fact the Reasoning Engine didn't actually compute. This is what keeps the "no hallucination" guarantee true regardless of which engine (LLM or fallback) answered.

## 8. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, TypeScript, Vite, TailwindCSS, Recharts, react-force-graph-2d, react-leaflet, i18next, jsPDF |
| **Backend** | FastAPI, Python 3.12, Pydantic, Uvicorn (ASGI) |
| **Database** | SQLAlchemy ORM, SQLite (development) — PostgreSQL / Catalyst Data Store ready |
| **AI / LLM** | Anthropic Claude Opus 5 (tool-calling), deterministic rule-based NLU fallback |
| **Analytics / ML** | NetworkX (graph algorithms, community detection), NumPy (correlation, linear trend regression) |
| **Speech** | Web Speech API — SpeechRecognition (STT) + SpeechSynthesis (TTS) |
| **Maps** | Leaflet + OpenStreetMap |
| **Visualization** | Recharts (charts), react-force-graph-2d (network graphs) |
| **Authentication** | JWT (python-jose), bcrypt (passlib) |
| **Deployment target** | Zoho Catalyst (see [§17](#17-zoho-catalyst-deployment)) |

## 9. Knowledge Graph

The graph has two layers that share the same underlying database:

**Case-level graph** (per FIR): `Person` (victim/suspect/witness) — `Claim` — `EvidenceItem`, connected by `ClaimEvidenceLink` edges typed `Supports` / `Corroborates` / `Contradicts`. Each `Claim` carries a computed `status` (`Verified` / `Weak` / `Discarded`) and a `confidence_pct` derived from its evidence chain.

**Cross-case graph**: `Offender` (a master profile independent of any one case) — `OffenderCaseLink` (many-to-many join to `Case`, with a role: Accused/Convicted/Suspect/Cleared) — `OffenderAssociation` (offender-to-offender edges: co-accused, gang affiliate, family, known associate) — `Location` (with socio-economic indicators) — `FinancialAccount` / `Transaction`.

```mermaid
erDiagram
    CASE ||--o{ CLAIM : contains
    CLAIM ||--o{ CLAIM_EVIDENCE_LINK : "cited by"
    EVIDENCE_ITEM ||--o{ CLAIM_EVIDENCE_LINK : supports
    CASE ||--o{ PERSON : involves
    CASE ||--|| CRIME_INCIDENT : "is a"
    CRIME_INCIDENT }o--|| LOCATION : "occurred at"
    OFFENDER ||--o{ OFFENDER_CASE_LINK : "linked via"
    CASE ||--o{ OFFENDER_CASE_LINK : has
    OFFENDER ||--o{ OFFENDER_ASSOCIATION : "tied to"
    OFFENDER ||--o{ FINANCIAL_ACCOUNT : holds
    FINANCIAL_ACCOUNT ||--o{ TRANSACTION : "sends / receives"
```

A fact is only ever "known" to the system if it exists as a row reachable from this graph — the AI layer and every analytics endpoint compute answers by traversing it, never by generating a plausible-sounding fact.

## 10. Reasoning Ledger

**Why it exists:** a chargesheet built on an uncorroborated tip is a liability discovered too late — usually in cross-examination. The Reasoning Ledger surfaces that risk while the case is still open.

**How it works:**
1. Every piece of evidence is graded on the NATO Admiralty System — reliability (A–E) × credibility (1–5) — the same standard used in intelligence assessment.
2. Claims aggregate their linked evidence using noisy-OR combination, producing a `confidence_pct` and a `status`.
3. **Case Health** (evidence/witness/procedural/timeline/confidence sub-scores) and **Survival Score** (courtroom-readiness estimate) are recomputed from live data — never hand-set.
4. The **Weak Assumption Detector** flags any claim resting on a single independent source, or scoring below a 60% confidence threshold, with the exact reason shown.

**How it prevents weak investigations:** a claim that would otherwise sit quietly in a case file until a defence counsel finds the gap is instead surfaced to the investigating officer immediately, with the specific evidence shortfall named — while there is still time to corroborate it.

```mermaid
flowchart LR
    E1[Evidence: Reliability × Credibility] --> N[Noisy-OR Aggregation]
    N --> C["Claim Confidence %"]
    C --> S{"≥ 60% and ≥ 2 sources?"}
    S -- yes --> V[Verified]
    S -- no --> W[Weak — flagged with reason]
    V --> H[Case Health / Survival Score]
    W --> H
```

## 11. AI Layer

The conversational interface (§1 of the challenge brief) is a **dual-engine** design, chosen so the platform never depends on an external API key to function:

- **Primary — Claude Opus 5 tool-calling.** The model resolves intent and entities freely (English or Kannada, open-ended phrasing) and calls the same deterministic tool functions the REST API uses. It is instructed to state only what a tool call returned — this is the no-hallucination guarantee, enforced architecturally rather than by prompt instruction alone.
- **Fallback — deterministic rule-based resolver.** When no LLM key is configured (or a call fails), a keyword/intent resolver covering case lookup, offender profiles, claim chains, weak assumptions, case health/survival, and bilingual keyword normalization answers from the same tool functions. Every session (`ChatSession`/`ChatMessage`) persists server-side, so follow-up questions ("what about Peenya instead?") resolve using conversation context rather than requiring the officer to repeat it — in either engine.

```mermaid
flowchart TD
    Q["Officer question (EN / Kannada, text or voice)"] --> S[Load/create ChatSession]
    S --> D{ANTHROPIC_API_KEY configured?}
    D -- yes --> L["Claude Opus 5 — tool-calling loop"]
    D -- no / call fails --> R["Rule-based resolver"]
    L --> T["chat_tools.py — deterministic DB queries"]
    R --> T
    T --> A["Grounded answer + engine tag"]
    A --> P["Save turn · optional PDF export"]
```

Both engines are exposed identically to the frontend — the response includes an `engine` field so the UI (and this document) never overstates which path answered.

## 12. Crime Analytics

All six analytics capabilities compute over the same cross-case Knowledge Graph and return their basis alongside the result:

| Capability | What it computes | Basis returned |
|---|---|---|
| **Pattern Detection** | Category/monthly/weekday incident distributions, recurring MO clusters | Token-overlap clusters, sample size disclosed |
| **Hotspot & Network Analysis** | Offender association graph; connected components ≥3 flagged as organized groups; repeat-offender detection | Explicit ties vs. inferred shared-case edges labeled separately |
| **Socio-demographic Insights** | Pearson correlation of location indicators (urbanization, literacy, unemployment, migration) against crime density; offender demographic breakdown | Correlation coefficients with sample-size caveat |
| **Behavioral / Criminological Profiling** | Offender risk score — category severity × role-in-case, repeat-offender bonus, criminal-association bonus, linked Reasoning Ledger claims | Full arithmetic breakdown per offender, not just a number |
| **Financial Link Analysis** | Transaction graph; structuring (multiple sub-threshold transfers) and fan-in/fan-out detection | Detected pattern description attached to each flagged transaction |
| **Forecasting & Early Warning** | Linear trend projection per crime category; concentration-based alerts (district share, organized-crime density, recurring MO) | Observed-months count disclosed; rule-based alerts, not opaque anomaly scores |

## 13. Security & Governance

- **Authentication:** JWT-based sessions (`python-jose`), password hashing via `bcrypt`.
- **Authorization:** every route requires a valid officer session; sensitive routes additionally require specific roles (Admin / SCRB / ACP / DCP / Court / Forensics / Inspector) via a `require_role()` dependency.
- **Audit logs:** every access denial and sensitive action is written to a dedicated `AuditLogEntry` table (distinct from the investigator's case-activity log) — visible to Admin/SCRB roles at `/admin/audit-log`.
- **Data traceability:** role-appropriate filtering is enforced server-side (e.g., the Court role sees only `Verified` claims), not just hidden in the UI — a client cannot bypass it by calling the API directly.

## 14. Repository Structure

```
ike/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── deps.py            # auth/role dependencies
│   │   │   └── routes/            # auth, cases, chat, analytics, admin
│   │   ├── core/                  # config, JWT/password security
│   │   ├── db/                    # SQLAlchemy models, session, init/seed wiring
│   │   ├── graph/                 # reasoning engine: graph, schema, NATO scoring
│   │   ├── schemas/                # Pydantic request/response models
│   │   ├── seed/                  # synthetic case + multi-case analytics seed data
│   │   ├── services/               # chat engine, analytics, audit, search, review
│   │   └── main.py                # FastAPI app entrypoint
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/                   # typed API client
│   │   ├── components/            # layout, evidence, shared UI
│   │   ├── graph/                 # frontend graph-rendering helpers
│   │   ├── i18n/                  # English/Kannada translation resources
│   │   ├── pages/                 # one file per screen (33 routes)
│   │   ├── state/                 # Zustand stores (auth, etc.)
│   │   └── styles/
│   └── package.json
├── docs/
│   ├── ARCHITECTURE.md            # deeper technical reference
│   └── DEPLOYMENT.md              # Zoho Catalyst deployment mapping
├── api/
│   └── API.md                     # full endpoint reference
├── examples/
│   └── sample_queries.md          # example chat queries + API request/response
├── CONTRIBUTING.md
├── SECURITY.md
├── CODE_OF_CONDUCT.md
├── LICENSE
└── README.md
```

## 15. Installation

**Prerequisites:** Python 3.12+, Node.js 18+, npm.

```bash
git clone https://github.com/hemeshakthi/shaas_datathon.git
cd shaas_datathon
```

**Backend:**
```bash
cd backend
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env           # edit JWT_SECRET before any real deployment
```

**Frontend:**
```bash
cd frontend
npm install
```

**Environment variables** (`backend/.env`):

| Variable | Required | Purpose |
|---|:---:|---|
| `JWT_SECRET` | Yes | Signs session tokens — change from the example value before deploying |
| `JWT_ALGORITHM` | No (default `HS256`) | Token signing algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | No (default `480`) | Session lifetime |
| `ANTHROPIC_API_KEY` | No | Enables the Claude Opus 5 conversational engine; without it, the chat falls back to the deterministic resolver automatically |
| `CLAUDE_MODEL` | No (default `claude-opus-5`) | Override the LLM model used |

## 16. Local Development

```bash
# Terminal 1 — backend (http://localhost:8001)
cd backend
uvicorn app.main:app --reload --port 8001

# Terminal 2 — frontend (http://localhost:5173)
cd frontend
npm run dev
```

On first run, the backend automatically creates the SQLite schema and seeds the reference case (FIR 142/2026) plus the 12-case cross-case analytics dataset. Demo accounts (all password `demo123`): `priya.nair` (Inspector), `acp`, `dcp`, `scrb`, `admin`, `court`, `forensics`.

To reset the demo data at any time: `POST /admin/reset-demo` (Admin/SCRB/ACP/DCP only).

## 17. Zoho Catalyst Deployment

See **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)** for the full mapping. In summary, the current FastAPI + SQLite stack was chosen to prove the reasoning engine quickly; production deployment maps each layer onto a Catalyst primitive:

| Current (prototype) | Production (Catalyst) |
|---|---|
| Uvicorn-hosted FastAPI | Catalyst Functions (serverless, auto-scaling) |
| SQLite | Catalyst Data Store |
| In-process score computation | Catalyst Cache (Health/Survival/Risk score caching) |
| Rule-based Kannada keyword layer | Catalyst AI (Zia) augmentation |
| Custom JWT | Catalyst Authentication (managed, SSO-ready) |
| No notification backend | Catalyst Mail/Notify |

## 18. API Reference

Full request/response detail: **[api/API.md](api/API.md)**. Summary by router:

| Router | Base path | Purpose |
|---|---|---|
| `auth` | `/auth` | Login, current-officer identity |
| `cases` | `/cases` | Case CRUD, claims, evidence, timeline, BNSS compliance, network, weak assumptions |
| `chat` | `/chat` | Conversational engine + session history |
| `analytics` | `/analytics` | Cross-case network, patterns, sociological, offender risk, decision support, financial, forecast |
| `admin` | `/admin`, `/learning-patterns` | District/station rollups, audit log, demo reset |

## 19. Performance

Measured against the running prototype (local development environment — single Uvicorn instance, unoptimized; not a production SLA claim):

| Operation | Endpoint | Result |
|---|---|---|
| Case Health computation | `GET /cases/1/health` | 223 ms avg (3 runs) |
| Cross-case network graph (18 offenders) | `GET /analytics/network` | 228 ms avg (3 runs) |
| Crime pattern analytics (13 incidents) | `GET /analytics/patterns` | 223 ms avg (3 runs) |
| Forecast + early-warning alerts | `GET /analytics/forecast` | 221 ms avg (3 runs) |
| Chat query (fallback engine) | `POST /chat` | 270 ms (single turn) |
| Officer login (JWT + bcrypt) | `POST /auth/login` | 225 ms avg (3 runs) |
| Frontend production bundle (gzip) | `vite build` | 613 KB total |

## 20. Future Scope

- Multi-district / statewide rollout beyond the initial pilot
- ICJS integration — court, prison, and prosecution data exchange
- Cryptographic digital-evidence chain-of-custody
- Predictive policing — patrol allocation driven by the Forecasting engine
- Cross-state criminal intelligence sharing (interstate repeat-offender matching)
- Mobile investigator app with offline-first evidence logging
- Production OCR / object-detection integration for the evidence-intake module

## 21. Acknowledgements

- **Karnataka State Police Datathon 2026** — for the problem statement this platform was built to answer.
- **Zoho Catalyst** — technology partner; see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the deployment architecture.
- **Open-source libraries** this project builds on: FastAPI, SQLAlchemy, NetworkX, NumPy, React, Recharts, react-force-graph, Leaflet, i18next, and the wider Python and JavaScript ecosystems.

---

<div align="center">

**IKE — Investigation Knowledge Engine** · Team SHAAS · Karnataka State Police Datathon 2026

</div>
