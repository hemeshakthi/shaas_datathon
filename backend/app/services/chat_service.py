"""
Conversational Crime Intelligence Interface (spec §1).

Two engines share one rule: every stated fact must come from a deterministic
query in chat_tools.py — never generated freely. That's what keeps "no
hallucination" true whichever engine answers:

  - LLM engine (used when ANTHROPIC_API_KEY is configured): Claude Opus 5
    resolves intent and entities via tool-calling, our functions supply the
    facts, and the final phrasing is instructed to state only what a tool
    returned. This is what gives real multi-turn, free-form, bilingual
    understanding — FIRs, accused, victims, locations, status, criminal
    history, in English or Kannada, without keyword-matching.
  - Fallback engine (no key configured): a broader rule-based resolver than
    the original 4-intent version — case/offender/claim lookups across the
    multi-case DB, session-based follow-up resolution ("what about his phone
    records"), and best-effort Kannada keyword recognition. Always available,
    degrades gracefully, never blocks the deliverable on an external key.

Both engines persist turns to ChatSession/ChatMessage so follow-up questions
resolve without the officer repeating context (spec §1's context-awareness
requirement) — this is real server-side memory, not a client-side illusion.
"""

from __future__ import annotations

import json
import re
from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.models import (
    BnssComplianceItem,
    Case,
    ChatMessage,
    ChatSession,
    Claim,
    Officer,
)
from app.graph.engine import KnowledgeGraphEngine
from app.services import chat_tools

DEFAULT_CASE_ID = 1

# --- Session persistence -----------------------------------------------------

_KANNADA_RANGE = re.compile(r"[ಀ-೿]")


def _detect_lang(text: str) -> str:
    return "kn" if _KANNADA_RANGE.search(text) else "en"


def get_or_create_session(db: Session, officer: Officer, session_id: Optional[int]) -> ChatSession:
    if session_id:
        session = db.query(ChatSession).filter(
            ChatSession.id == session_id, ChatSession.officer_id == officer.id
        ).first()
        if session:
            return session
    session = ChatSession(officer_id=officer.id, active_case_id=DEFAULT_CASE_ID)
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def _save_turn(db: Session, session: ChatSession, role: str, content: str, lang: str) -> None:
    db.add(ChatMessage(session_id=session.id, role=role, content=content, lang=lang))
    db.commit()


def get_history(db: Session, session_id: int) -> List[Dict[str, Any]]:
    rows = (
        db.query(ChatMessage)
        .filter(ChatMessage.session_id == session_id)
        .order_by(ChatMessage.created_at)
        .all()
    )
    return [
        {"id": m.id, "role": m.role, "content": m.content, "lang": m.lang,
         "created_at": m.created_at.isoformat() if m.created_at else None}
        for m in rows
    ]


# --- Tool dispatch (shared by both engines) ----------------------------------

TOOLS = [
    {
        "name": "get_claim_chain",
        "description": "Full evidence chain, confidence, and reasoning for a claim in the active case, by claim id.",
        "input_schema": {"type": "object", "properties": {"claim_id": {"type": "integer"}}, "required": ["claim_id"]},
    },
    {
        "name": "find_claim_by_description",
        "description": "Resolve a natural-language reference (a name, or the gist of an accusation) to a claim id in the active case, and return its chain.",
        "input_schema": {"type": "object", "properties": {"query": {"type": "string"}}, "required": ["query"]},
    },
    {
        "name": "get_case_health",
        "description": "Active case's health breakdown: evidence, witness, procedural, timeline, confidence, overall.",
        "input_schema": {"type": "object", "properties": {}},
    },
    {
        "name": "get_survival_score",
        "description": "Active case's estimated courtroom survival/conviction likelihood and the reasoning behind it.",
        "input_schema": {"type": "object", "properties": {}},
    },
    {
        "name": "get_weak_assumptions",
        "description": "Claims flagged as weak (single-source/low confidence) and open BNSS procedural gaps in the active case.",
        "input_schema": {"type": "object", "properties": {}},
    },
    {
        "name": "get_case_summary",
        "description": "Full summary of the active case: FIR number, offence, status, category, MO, claims.",
        "input_schema": {"type": "object", "properties": {}},
    },
    {
        "name": "list_cases",
        "description": "List every FIR/case in the crime database with offence, status, district, category.",
        "input_schema": {"type": "object", "properties": {}},
    },
    {
        "name": "search_cases",
        "description": "Search cases by crime category (Theft, Robbery, Burglary, Assault, Homicide, Narcotics, FinancialFraud, CyberCrime, OrganizedCrime, KidnappingRansom) and/or district.",
        "input_schema": {
            "type": "object",
            "properties": {
                "category": {"type": "string"},
                "district": {"type": "string"},
            },
        },
    },
    {
        "name": "get_offender_profile",
        "description": "Look up an offender by name: demographics, case history, risk info.",
        "input_schema": {"type": "object", "properties": {"name": {"type": "string"}}, "required": ["name"]},
    },
    {
        "name": "switch_active_case",
        "description": "Change the conversation's active case to a different FIR number when the user asks about a different case.",
        "input_schema": {"type": "object", "properties": {"fir_number": {"type": "string"}}, "required": ["fir_number"]},
    },
]


def _execute_tool(db: Session, session: ChatSession, name: str, tool_input: Dict[str, Any]) -> Any:
    case_id = session.active_case_id or DEFAULT_CASE_ID
    if name == "get_claim_chain":
        return chat_tools.get_claim_chain(db, case_id, int(tool_input["claim_id"]))
    if name == "find_claim_by_description":
        claim_id = chat_tools.find_claim(db, case_id, tool_input["query"])
        if claim_id is None:
            return {"error": "No matching claim found in the active case."}
        session.active_case_id = case_id
        db.commit()
        return chat_tools.get_claim_chain(db, case_id, claim_id)
    if name == "get_case_health":
        return chat_tools.get_case_health(db, case_id)
    if name == "get_survival_score":
        return chat_tools.get_survival_score(db, case_id)
    if name == "get_weak_assumptions":
        return chat_tools.get_weak_assumptions(db, case_id)
    if name == "get_case_summary":
        return chat_tools.get_case_summary(db, case_id)
    if name == "list_cases":
        return chat_tools.list_cases(db)
    if name == "search_cases":
        return chat_tools.search_cases(db, tool_input.get("category"), tool_input.get("district"))
    if name == "get_offender_profile":
        return chat_tools.get_offender_profile(db, tool_input["name"])
    if name == "switch_active_case":
        case = db.query(Case).filter(Case.fir_number == tool_input["fir_number"]).first()
        if not case:
            return {"error": f"No case with FIR number {tool_input['fir_number']}."}
        session.active_case_id = case.id
        db.commit()
        return {"switched_to": case.fir_number, "case_id": case.id}
    return {"error": f"Unknown tool {name}"}


# --- LLM engine (used when ANTHROPIC_API_KEY is configured) -----------------

def _llm_available() -> bool:
    return bool(settings.anthropic_api_key)


def _run_llm(db: Session, session: ChatSession, question: str) -> str:
    import anthropic

    client = anthropic.Anthropic(api_key=settings.anthropic_api_key)
    case = db.query(Case).filter(Case.id == (session.active_case_id or DEFAULT_CASE_ID)).first()

    system_prompt = (
        "You are the IKE Crime Analytics Assistant: a conversational interface over a real "
        "police case database for investigators, analysts, and policymakers.\n\n"
        "STRICT GROUNDING RULE: never state a fact about a case, claim, offender, or evidence "
        "unless it came from a tool result in this conversation. If the tools can't answer "
        "something, say so plainly — never guess or infer beyond what the data shows.\n\n"
        f"The active case is FIR {case.fir_number if case else 'none selected'}. Call "
        "switch_active_case when the officer clearly means a different FIR.\n\n"
        "get_case_health and get_survival_score both return a claims_tracked field. When it is "
        "false, the case has no claim/evidence-chain tracking in the Reasoning Ledger (only "
        "FIR 142/2026 currently has that depth) — say so plainly instead of presenting the "
        "score, and offer the case summary instead.\n\n"
        "Respond in whichever language the officer just wrote in — English or Kannada (ಕನ್ನಡ). "
        "Translate facts faithfully; never add or drop facts while translating.\n\n"
        "Be concise. Cite claim ids, FIR numbers, or confidence percentages when relevant, and "
        "explicitly flag weak-assumption or low-confidence claims whenever they come up."
    )

    history = get_history(db, session.id)[-12:]  # bounded context window
    messages: List[Dict[str, Any]] = [
        {"role": m["role"], "content": m["content"]} for m in history if m["role"] in ("user", "assistant")
    ]
    messages.append({"role": "user", "content": question})

    for _ in range(6):  # bounded tool-resolution loop
        response = client.messages.create(
            model=settings.claude_model,
            max_tokens=1024,
            system=system_prompt,
            tools=TOOLS,
            messages=messages,
        )
        if response.stop_reason == "refusal":
            return "I can't help with that request."
        if response.stop_reason != "tool_use":
            return next((b.text for b in response.content if b.type == "text"), "")

        messages.append({"role": "assistant", "content": response.content})
        tool_results = []
        for block in response.content:
            if block.type == "tool_use":
                result = _execute_tool(db, session, block.name, block.input)
                tool_results.append({
                    "type": "tool_result",
                    "tool_use_id": block.id,
                    "content": json.dumps(result, default=str),
                })
        messages.append({"role": "user", "content": tool_results})

    return "I wasn't able to resolve this in the allotted steps — try rephrasing or asking something more specific."


# --- Fallback engine (no API key configured) ---------------------------------

_STOPWORDS = {
    "the", "a", "an", "is", "was", "why", "how", "what", "who", "did", "does",
    "for", "of", "to", "in", "on", "at", "and", "or", "as", "about", "tell", "me", "this",
}

# Best-effort Kannada keyword hints — real bilingual NLU is the LLM path above.
_KANNADA_HINTS = {
    "ಏಕೆ": "why", "ಯಾಕೆ": "why", "ಅಪಾಯ": "risk", "ದುರ್ಬಲ": "weak",
    "ಪ್ರಕರಣ": "case", "ಆರೋಗ್ಯ": "health", "ಬದುಕುಳಿಯುವ": "survive", "ಆಪಾದಿತ": "accused",
}

_FIR_PATTERN = re.compile(r"\b(\d{2,4}\s*/\s*\d{4})\b")


def _normalize_bilingual(question: str) -> str:
    normalized = question
    for kn, en in _KANNADA_HINTS.items():
        if kn in normalized:
            normalized = normalized.replace(kn, f" {en} ")
    return normalized


def _format_claim_chain(chain: Dict[str, Any]) -> str:
    if "error" in chain:
        return chain["error"]
    lines = [
        f"**{chain['claim_text']}**",
        f"Status: {chain['claim_status']} · model confidence {round(chain['model_confidence'])}%",
        f"_{chain['reasoning']}_",
        "",
        "Evidence:",
    ]
    for i, ev in enumerate(chain["evidence"], 1):
        lines.append(f"{i}. {ev['type']} ({ev['reliability']}{ev['credibility']}) — {ev['description']}")
    return "\n".join(lines)


def _format_case_summary(summary: Dict[str, Any]) -> str:
    if "error" in summary:
        return summary["error"]
    lines = [
        f"**FIR {summary['fir_number']}** — {summary['offence']}",
        f"Status: {summary['status']} · {summary['district']} ({summary['station']})",
        f"Day {summary['day_in_investigation']} of {summary['case_length_days']}",
    ]
    if summary.get("category"):
        lines.append(f"Category: {summary['category']}")
    if summary.get("modus_operandi"):
        lines.append(f"MO: {summary['modus_operandi']}")
    if summary["claims"]:
        lines.append("\nClaims:")
        for c in summary["claims"]:
            lines.append(f"- {c['text']} — {c['status']} ({round(c['confidence_pct'])}%)")
    return "\n".join(lines)


def _format_offender_profile(profile: Dict[str, Any]) -> str:
    if "error" in profile:
        return profile["error"]
    lines = [f"**{profile['name']}**"]
    facts = []
    if profile.get("age"):
        facts.append(f"{profile['age']} yrs")
    if profile.get("gender"):
        facts.append(profile["gender"])
    if profile.get("occupation"):
        facts.append(profile["occupation"])
    if facts:
        lines.append(", ".join(facts))
    if profile.get("home_district"):
        lines.append(f"Home district: {profile['home_district']}" + (" (migrant)" if profile.get("is_migrant") else ""))
    lines.append(f"Appears in {profile['case_count']} case(s):")
    for c in profile["case_history"]:
        lines.append(f"- FIR {c['fir_number']} — {c['offence']} ({c['role']})")
    return "\n".join(lines)


def _no_ledger_message(db: Session, case_id: int) -> str:
    summary = chat_tools.get_case_summary(db, case_id)
    fir = summary.get("fir_number", f"case {case_id}")
    return (
        f"FIR {fir} doesn't have claim/evidence-chain tracking in the Reasoning Ledger — "
        "that depth currently exists only for FIR 142/2026. Health and survival scoring "
        f"would be meaningless here. What's on record for FIR {fir}:\n\n"
        + _format_case_summary(summary)
    )


def _format_case_list(cases: List[Dict[str, Any]]) -> str:
    if not cases:
        return "No cases matched."
    lines = [f"Found {len(cases)} case(s):"]
    for c in cases:
        lines.append(f"- FIR {c['fir_number']} — {c.get('category', c['offence'])} · {c['district']} · {c['status']}")
    return "\n".join(lines)


def _run_fallback(db: Session, session: ChatSession, question: str) -> str:
    q = _normalize_bilingual(question).lower()
    case_id = session.active_case_id or DEFAULT_CASE_ID

    # Explicit FIR reference switches the active case.
    fir_match = _FIR_PATTERN.search(question)
    if fir_match:
        fir_number = fir_match.group(1).replace(" ", "")
        case = db.query(Case).filter(Case.fir_number == fir_number).first()
        if case:
            session.active_case_id = case.id
            db.commit()
            case_id = case.id
            if "summary" in q or "about" in q or "tell me" in q or len(q.split()) < 6:
                return _format_case_summary(chat_tools.get_case_summary(db, case_id))

    category_words = [
        "theft", "robbery", "burglary", "assault", "homicide", "narcotics",
        "fraud", "cybercrime", "cyber crime", "organized crime", "extortion", "kidnap",
    ]
    matched_category = next((w for w in category_words if w in q), None)

    # Locality mention (e.g. "Whitefield", "Peenya") — checked before the
    # generic list-cases catch-all so "list cases in Whitefield" actually
    # filters, and checked as a bare mention (no "case"/"find" required) so a
    # short follow-up like "what about Peenya instead?" resolves as a refined
    # case search rather than falling through to the generic help message —
    # this is the session-based follow-up resolution promised above. Skipped
    # when a stronger, more specific intent keyword is present so a question
    # like "case health for the Whitefield case" still resolves as health,
    # not a case listing.
    _other_intent_words = (
        "health", "how strong", "weak", "assumption", "surviv", "conviction", "acquit",
        "who is", "profile of", "background of", "criminal history of",
        "summary", "summarize", "overview",
    )
    matched_location = None
    if not any(w in q for w in _other_intent_words):
        matched_location = next(
            (loc for loc in chat_tools.list_locations(db) if loc.lower() in q), None
        )
    if matched_location:
        results = chat_tools.search_cases(db, category=matched_category, location=matched_location)
        return _format_case_list(results)

    if any(w in q for w in ("list cases", "which cases", "how many cases", "all cases", "show cases")):
        return _format_case_list(chat_tools.list_cases(db))

    if matched_category and ("case" in q or "find" in q or "search" in q or "show" in q):
        results = chat_tools.search_cases(db, category=matched_category)
        return _format_case_list(results)

    if any(w in q for w in ("who is", "profile of", "background of", "criminal history of")):
        name_match = re.search(r"(?:who is|profile of|background of|criminal history of)\s+([a-z\s]+)", q)
        if name_match:
            name = name_match.group(1).strip().title()
            return _format_offender_profile(chat_tools.get_offender_profile(db, name))

    if any(w in q for w in ("weak", "assumption", "risk", "single-source", "single source")):
        data = chat_tools.get_weak_assumptions(db, case_id)
        if not data["weak_claims"] and not data["procedural_gaps"]:
            return "No weak assumptions currently flagged — every live claim has independent corroboration."
        lines = ["**Weak Assumption Detector**"]
        for w in data["weak_claims"]:
            lines.append(f"- {w['text']} — {w['reason']}")
        for g in data["procedural_gaps"]:
            lines.append(f"- Procedural gap: {g['requirement']} ({g['status']}, {g['risk_level']} risk)")
        return "\n".join(lines)

    if any(w in q for w in ("surviv", "conviction", "acquit", "hold up in court", "win")):
        s = chat_tools.get_survival_score(db, case_id)
        if not s["claims_tracked"]:
            return _no_ledger_message(db, case_id)
        return f"**Courtroom survival estimate: {s['score']}%**\n\n_{s['reasoning']}_"

    if "health" in q or "how strong" in q:
        h = chat_tools.get_case_health(db, case_id)
        if not h["claims_tracked"]:
            return _no_ledger_message(db, case_id)
        return (
            f"**Case Health: {h['overall']}%**\n"
            f"Evidence {h['evidence']}% · Witness {h['witness']}% · Procedural {h['procedural']}% · "
            f"Timeline {h['timeline']}% · Confidence {h['confidence']}%"
        )

    if any(w in q for w in ("summary", "summarize", "overview")) and "case" in q:
        return _format_case_summary(chat_tools.get_case_summary(db, case_id))

    claim_id = chat_tools.find_claim(db, case_id, question)
    if claim_id is not None:
        return _format_claim_chain(chat_tools.get_claim_chain(db, case_id, claim_id))

    return (
        "I can answer from the case database: claims and evidence chains, case health, survival "
        "estimate, weak assumptions, case summaries, offender lookups (\"who is X\"), and case "
        "search by crime category or FIR number. Try one of those, or ask again with more detail — "
        "free-form conversation needs an ANTHROPIC_API_KEY configured on the server."
    )


# --- Public entry point --------------------------------------------------------

def process_chat(db: Session, officer: Officer, question: str, session_id: Optional[int] = None) -> Dict[str, Any]:
    session = get_or_create_session(db, officer, session_id)
    lang = _detect_lang(question)
    _save_turn(db, session, "user", question, lang)

    if _llm_available():
        try:
            answer = _run_llm(db, session, question)
            engine = "llm"
        except Exception as exc:  # LLM path failing must never break the chat
            answer = _run_fallback(db, session, question)
            engine = f"fallback (llm error: {exc.__class__.__name__})"
    else:
        answer = _run_fallback(db, session, question)
        engine = "fallback"

    _save_turn(db, session, "assistant", answer, _detect_lang(answer))
    return {"response": answer, "session_id": session.id, "engine": engine}
