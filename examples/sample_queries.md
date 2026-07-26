# Example Queries

Real request/response pairs exercised against the reference dataset (FIR 142/2026 and the 12-case cross-case analytics seed). Values shown were produced by the running prototype, not invented for documentation.

## Conversational AI

**English — case health**

```
POST /chat
{ "question": "What is the case health for FIR 142/2026?", "case_id": 1 }

→ "**Case Health: 62%**
   Evidence 63% · Witness 33% · Procedural 70% · Timeline 67% · Confidence 69%"
```

**Kannada — same intent, bilingual keyword normalization in the fallback engine**

```
POST /chat
{ "question": "ಈ ಪ್ರಕರಣದ ಆರೋಗ್ಯ ಏನು", "case_id": 1 }

→ "**Case Health: 62%**
   Evidence 63% · Witness 33% · Procedural 70% · Timeline 67% · Confidence 69%"
   (engine: fallback — ಆರೋಗ್ಯ recognized and normalized to the "health" intent)
```

**Context-aware follow-up (no repeated context)**

```
POST /chat  →  "List cases in Whitefield"
→ "Found 2 case(s): FIR 142/2026 — KidnappingRansom · Bengaluru East …
   FIR 288/2025 — Theft · Bengaluru East …"

POST /chat  →  "What about Peenya instead?"   (same session_id)
→ "Found 3 case(s): FIR 233/2026 — Robbery · Bengaluru West …
   FIR 301/2025 — Narcotics · Bengaluru West …
   FIR 260/2025 — OrganizedCrime · Bengaluru West …"
```

The second question never repeats "cases" or names a category — the fallback resolver treats a bare locality mention as a refinement of the prior list-cases intent, and the LLM engine gets this for free from conversation history.

## Offender Risk Profiling

```
GET /analytics/offenders/2

{
  "name": "Suresh N",
  "risk_score": 30.9,
  "risk_band": "High",
  "factors": {
    "reasoning_ledger_claims": [
      {
        "claim_id": 2,
        "case_id": 1,
        "text": "Suresh N assisted as an accomplice.",
        "status": "Weak",
        "confidence_pct": 41.0
      }
    ],
    "formula": "score = min(100, raw_case_score*2 + repeat_bonus + association_bonus); ..."
  }
}
```

The risk score is derived in part from this offender's actual Reasoning Ledger claim — a Weak, 41%-confidence claim visibly pulls the score differently than a Verified one would, and the response shows exactly which claim did it.

## Financial Link Analysis

```
GET /analytics/financial?case_id=1

{
  "edges": [
    {
      "source": 3, "target": 1, "amount": 500000,
      "flag_reason": "Ransom payment — matches victim demand"
    }
  ]
}
```

```
GET /analytics/financial   (all cases — includes a seeded structuring pattern)

{
  "edges": [
    {
      "source": 6, "target": 4, "amount": 250000,
      "flag_reason": "Fan-in/fan-out: account received ₹288,000 from 6 sources, then moved ₹250,000 onward within 3 days."
    }
  ]
}
```

## Weak Assumption Detection

```
GET /cases/1/weak-assumptions

{
  "weak_claims": [
    {
      "text": "Suresh N assisted as an accomplice.",
      "reason": "independent reliable sources: 1 · stored confidence: 41%"
    }
  ]
}
```
