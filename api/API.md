# API Reference

Base URL (local development): `http://localhost:8001`

Every endpoint below except `POST /auth/login` requires an `Authorization: Bearer <token>` header, obtained from login. Endpoints marked **Role** additionally require the officer's role to be in the listed set — enforced server-side via `require_role()`, not just hidden in the UI.

## Auth

| Method | Path | Purpose | Request | Response |
|---|---|---|---|---|
| POST | `/auth/login` | Authenticate an officer | `{ "username": str, "password": str }` | `{ "access_token": str, "role": str, "username": str }` |
| GET | `/auth/me` | Current officer identity | — | Officer profile (id, username, role) |

## Cases

| Method | Path | Purpose |
|---|---|---|
| GET | `/cases` | List all cases (multi-case picker) |
| GET | `/cases/{case_id}` | Case detail |
| GET | `/cases/{case_id}/claims` | Claims for a case (Court role sees `Verified` only, filtered server-side) |
| GET | `/cases/{case_id}/claims/{claim_id}/chain` | Full evidence chain for one claim |
| GET | `/cases/{case_id}/health` | Live-computed Case Health (evidence/witness/procedural/timeline/confidence) |
| GET | `/cases/{case_id}/survival` | Live-computed courtroom Survival Score |
| GET | `/cases/{case_id}/timeline` | Day-by-day investigation timeline |
| GET | `/cases/{case_id}/bnss-compliance` | BNSS procedural compliance checklist |
| GET | `/cases/{case_id}/post-investigation-review` | AI-generated post-investigation review |
| GET | `/cases/{case_id}/search?q=` | Free-text search within a case |
| POST | `/cases/{case_id}/evidence` | Link an evidence item to a claim (**Role:** investigator roles only) |
| GET | `/cases/{case_id}/copilot` | Contextual nudges (weak-assumption + BNSS-gap prompts) |
| GET | `/cases/{case_id}/evidence` | All evidence items for a case |
| GET | `/cases/{case_id}/documents` | Document register |
| GET | `/cases/{case_id}/notifications` | Case notifications |
| GET | `/cases/{case_id}/activity` | Officer activity log |
| GET | `/cases/{case_id}/people` | Victims/suspects/witnesses |
| GET | `/cases/{case_id}/network` | Claim/evidence graph (nodes + edges) for visualization |
| GET | `/cases/{case_id}/weak-assumptions` | Flagged weak claims + procedural gaps |
| GET | `/cases/{case_id}/analytics` | Single-case metrics (age, health, survival, evidence-by-type, claim confidence) |

## Chat

| Method | Path | Purpose |
|---|---|---|
| POST | `/chat` | Ask a question. Body: `{ "question": str, "session_id": int \| null, "case_id": int }`. Response: `{ "response": str, "session_id": int, "engine": str }` — `engine` is `"llm"`, `"fallback"`, or `"fallback (llm error: ...)"` |
| GET | `/chat/sessions/{session_id}/history` | Full turn-by-turn history for a session (used for PDF export) |

## Analytics (cross-case)

| Method | Path | Purpose |
|---|---|---|
| GET | `/analytics/network` | Cross-case offender association graph, organized-group and repeat-offender detection |
| GET | `/analytics/patterns` | Category/time/geography trend analytics, recurring-MO clusters |
| GET | `/analytics/sociological` | Location socio-economic correlation, offender demographic breakdown |
| GET | `/analytics/offenders` | All offender profiles with cached risk score/band |
| GET | `/analytics/offenders/{offender_id}` | Full risk-score breakdown for one offender, with linked Reasoning Ledger claims |
| GET | `/analytics/decision-support/{case_id}` | Similar past cases + generalized leads from unlinked known associates |
| GET | `/analytics/financial?case_id=` | Transaction graph, structuring/fan-out detection (omit `case_id` for all cases) |
| GET | `/analytics/forecast` | Category trend projections + rule-based early-warning alerts |

## Admin

| Method | Path | Purpose | Role |
|---|---|---|---|
| GET | `/learning-patterns` | Synthetic institutional learning patterns (clearly labeled as synthetic) | any authenticated officer |
| GET | `/admin/rollups` | District/station case, health, and compliance rollups | Admin, SCRB, ACP, DCP |
| POST | `/admin/reset-demo` | Drop and re-seed the entire demo dataset | Admin, SCRB, ACP, DCP |
| GET | `/admin/audit-log?limit=&success=` | Security audit trail (access grants/denials) | Admin, SCRB |

## Error Format

Standard FastAPI/Pydantic error responses:

```json
{ "detail": "Insufficient permissions" }
```

`401` — missing/invalid token. `403` — valid token, insufficient role (also written to the audit log). `404` — resource not found within the officer's accessible scope.
