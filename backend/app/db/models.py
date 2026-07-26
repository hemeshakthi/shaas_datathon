import enum

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.db.session import Base


# --- Enums -------------------------------------------------------------

class OfficerRole(str, enum.Enum):
    Inspector = "Inspector"
    ACP = "ACP"
    DCP = "DCP"
    SCRB = "SCRB"
    Admin = "Admin"
    Court = "Court"
    Forensics = "Forensics"


class PersonRole(str, enum.Enum):
    Victim = "Victim"
    Suspect = "Suspect"
    Witness = "Witness"


class PersonStatus(str, enum.Enum):
    Active = "Active"
    Cleared = "Cleared"
    Discarded = "Discarded"


class EvidenceType(str, enum.Enum):
    Witness = "Witness"
    Tower = "Tower"
    Phone = "Phone"
    Bank = "Bank"
    CCTV = "CCTV"
    Forensic = "Forensic"
    Document = "Document"


class ClaimStatus(str, enum.Enum):
    Verified = "Verified"
    Weak = "Weak"
    Discarded = "Discarded"


class ClaimEvidenceRelation(str, enum.Enum):
    Supports = "Supports"
    Contradicts = "Contradicts"
    Corroborates = "Corroborates"


class BnssStatus(str, enum.Enum):
    Done = "Done"
    Delayed = "Delayed"
    Missing = "Missing"


class RiskLevel(str, enum.Enum):
    Low = "Low"
    Medium = "Medium"
    High = "High"


class NotificationType(str, enum.Enum):
    fsl_delay = "fsl_delay"
    weak_assumption = "weak_assumption"
    bnss_alert = "bnss_alert"
    handover = "handover"
    court_date = "court_date"


class DocumentType(str, enum.Enum):
    FIR = "FIR"
    MLC = "MLC"
    Statement = "Statement"
    ForensicReport = "ForensicReport"
    ChargesheetDraft = "ChargesheetDraft"
    CDR = "CDR"
    BankStatement = "BankStatement"
    CCTVCapture = "CCTVCapture"


# --- Core case tables ----------------------------------------------------

class Case(Base):
    __tablename__ = "cases"

    id = Column(Integer, primary_key=True)
    fir_number = Column(String, nullable=False, unique=True)
    offence = Column(String, nullable=False)
    status = Column(String, nullable=False)
    day_in_investigation = Column(Integer, nullable=False)
    case_length_days = Column(Integer, nullable=False, default=90)
    district = Column(String, nullable=False)
    station = Column(String, nullable=False)
    officer_id = Column(Integer, ForeignKey("officers.id"), nullable=True)
    health_score = Column(Float, nullable=False, default=0)
    survival_score = Column(Float, nullable=False, default=0)
    start_date = Column(DateTime, nullable=False)
    created_at = Column(DateTime, server_default=func.now())

    officer = relationship("Officer", foreign_keys=[officer_id])


class Officer(Base):
    __tablename__ = "officers"

    id = Column(Integer, primary_key=True)
    name = Column(String, nullable=False)
    badge_no = Column(String, nullable=False, unique=True)
    station = Column(String, nullable=False)
    role = Column(Enum(OfficerRole), nullable=False)
    username = Column(String, unique=True, nullable=True)
    password_hash = Column(String, nullable=True)


class CaseOfficerAssignment(Base):
    __tablename__ = "case_officer_assignments"

    id = Column(Integer, primary_key=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False, index=True)
    officer_id = Column(Integer, ForeignKey("officers.id"), nullable=False)
    assigned_from_day = Column(Integer, nullable=False)
    assigned_to_day = Column(Integer, nullable=True)
    handover_notes = Column(Text, nullable=True)

    officer = relationship("Officer")


class Person(Base):
    __tablename__ = "people"

    id = Column(Integer, primary_key=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False, index=True)
    name = Column(String, nullable=False)
    role = Column(Enum(PersonRole), nullable=False)
    detail = Column(String, nullable=True)
    status = Column(Enum(PersonStatus), nullable=False, default=PersonStatus.Active)


class EvidenceItem(Base):
    __tablename__ = "evidence_items"

    id = Column(Integer, primary_key=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False, index=True)
    type = Column(Enum(EvidenceType), nullable=False)
    description = Column(String, nullable=False)
    day_logged = Column(Integer, nullable=False)
    officer_id = Column(Integer, ForeignKey("officers.id"), nullable=True)
    reliability_grade = Column(String(1), nullable=False)
    credibility_grade = Column(Integer, nullable=False)
    file_ref = Column(String, nullable=True)
    metadata_json = Column(JSON, nullable=True)

    officer = relationship("Officer")


class Claim(Base):
    __tablename__ = "claims"

    id = Column(Integer, primary_key=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False, index=True)
    text = Column(String, nullable=False)
    status = Column(Enum(ClaimStatus), nullable=False)
    confidence_pct = Column(Float, nullable=False)
    created_day = Column(Integer, nullable=False)
    resolved_day = Column(Integer, nullable=True)
    verified_by_officer_id = Column(Integer, ForeignKey("officers.id"), nullable=True)

    verified_by = relationship("Officer")


class ClaimEvidenceLink(Base):
    __tablename__ = "claim_evidence_links"

    id = Column(Integer, primary_key=True)
    claim_id = Column(Integer, ForeignKey("claims.id"), nullable=False, index=True)
    evidence_id = Column(Integer, ForeignKey("evidence_items.id"), nullable=False, index=True)
    relation = Column(Enum(ClaimEvidenceRelation), nullable=False)

    claim = relationship("Claim")
    evidence = relationship("EvidenceItem")


class TimelineEvent(Base):
    __tablename__ = "timeline_events"

    id = Column(Integer, primary_key=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False, index=True)
    day = Column(Integer, nullable=False)
    title = Column(String, nullable=False)
    description = Column(String, nullable=False)
    related_claim_id = Column(Integer, ForeignKey("claims.id"), nullable=True)
    related_evidence_id = Column(Integer, ForeignKey("evidence_items.id"), nullable=True)
    confidence_delta = Column(Float, nullable=True)


class BnssComplianceItem(Base):
    __tablename__ = "bnss_compliance_items"

    id = Column(Integer, primary_key=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False, index=True)
    requirement = Column(String, nullable=False)
    status = Column(Enum(BnssStatus), nullable=False)
    detail = Column(String, nullable=True)
    risk_level = Column(Enum(RiskLevel), nullable=False)


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False, index=True)
    message = Column(String, nullable=False)
    type = Column(Enum(NotificationType), nullable=False)
    created_day = Column(Integer, nullable=False)
    read_bool = Column(Boolean, nullable=False, default=False)


class ActivityLogEntry(Base):
    __tablename__ = "activity_log_entries"

    id = Column(Integer, primary_key=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False, index=True)
    timestamp = Column(DateTime, nullable=False)
    officer_id = Column(Integer, ForeignKey("officers.id"), nullable=False)
    action_text = Column(String, nullable=False)

    officer = relationship("Officer")


class LearningPattern(Base):
    __tablename__ = "learning_patterns"

    id = Column(Integer, primary_key=True)
    pattern_text = Column(String, nullable=False)
    correlation_pct = Column(Float, nullable=False)
    baseline_pct = Column(Float, nullable=False)
    sample_size = Column(Integer, nullable=False)
    is_synthetic_bool = Column(Boolean, nullable=False, default=True)


class District(Base):
    __tablename__ = "districts"

    id = Column(Integer, primary_key=True)
    name = Column(String, nullable=False, unique=True)
    pending_cases = Column(Integer, nullable=False, default=0)
    avg_health = Column(Float, nullable=False, default=0)
    compliance_pct = Column(Float, nullable=False, default=0)


class Station(Base):
    __tablename__ = "stations"

    id = Column(Integer, primary_key=True)
    name = Column(String, nullable=False)
    district_id = Column(Integer, ForeignKey("districts.id"), nullable=False, index=True)
    pending_cases = Column(Integer, nullable=False, default=0)
    avg_health = Column(Float, nullable=False, default=0)
    compliance_pct = Column(Float, nullable=False, default=0)

    district = relationship("District")


class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False, index=True)
    title = Column(String, nullable=False)
    type = Column(Enum(DocumentType), nullable=False)
    file_ref = Column(String, nullable=True)
    related_claim_id = Column(Integer, ForeignKey("claims.id"), nullable=True)


# --- Crime analytics platform: multi-case database --------------------------
#
# Everything above this line is the original single-case FIR 142/2026 demo
# and is untouched. Case 1 (FIR 142/2026) becomes the first row in this wider
# multi-case database — the tables below are what let network analysis, trend
# analytics, offender profiling, and financial-link analysis work on a real
# dataset instead of one case's evidence list.

class Gender(str, enum.Enum):
    Male = "Male"
    Female = "Female"
    Other = "Other"


class SocioEconomicClass(str, enum.Enum):
    Low = "Low"
    LowerMiddle = "LowerMiddle"
    Middle = "Middle"
    UpperMiddle = "UpperMiddle"
    High = "High"


class CrimeCategory(str, enum.Enum):
    KidnappingRansom = "KidnappingRansom"
    Theft = "Theft"
    Robbery = "Robbery"
    Burglary = "Burglary"
    Assault = "Assault"
    Homicide = "Homicide"
    Narcotics = "Narcotics"
    FinancialFraud = "FinancialFraud"
    CyberCrime = "CyberCrime"
    OrganizedCrime = "OrganizedCrime"


class OffenderCaseRole(str, enum.Enum):
    Accused = "Accused"
    Convicted = "Convicted"
    Suspect = "Suspect"
    Cleared = "Cleared"


class AssociationType(str, enum.Enum):
    CoAccused = "CoAccused"
    KnownAssociate = "KnownAssociate"
    Family = "Family"
    GangAffiliate = "GangAffiliate"


class Location(Base):
    """A crime-geography node carrying the socio-economic indicators that
    sociological crime-insight correlations (spec §4) are computed against."""
    __tablename__ = "locations"

    id = Column(Integer, primary_key=True)
    name = Column(String, nullable=False)
    district = Column(String, nullable=False, index=True)
    station = Column(String, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    population = Column(Integer, nullable=True)
    urbanization_index = Column(Float, nullable=True)   # 0..100
    literacy_rate = Column(Float, nullable=True)         # 0..100
    unemployment_rate = Column(Float, nullable=True)     # 0..100
    migrant_population_pct = Column(Float, nullable=True)  # 0..100


class Offender(Base):
    """Master offender profile, independent of any single case — this is
    what turns 'people in one FIR' into a real criminal-history database
    (spec §5: repeat-offender detection, behavioral profiling, risk scoring)."""
    __tablename__ = "offenders"

    id = Column(Integer, primary_key=True)
    name = Column(String, nullable=False)
    age = Column(Integer, nullable=True)
    gender = Column(Enum(Gender), nullable=True)
    education_level = Column(String, nullable=True)
    occupation = Column(String, nullable=True)
    socio_economic_class = Column(Enum(SocioEconomicClass), nullable=True)
    is_migrant = Column(Boolean, nullable=False, default=False)
    home_district = Column(String, nullable=True)
    # Risk score/band are always recomputed by the profiling engine from real
    # case/incident history — these columns are a cache, never hand-authored.
    risk_score = Column(Float, nullable=False, default=0)
    risk_band = Column(String, nullable=True)
    notes = Column(Text, nullable=True)


class OffenderCaseLink(Base):
    """Links a master Offender to every case they appear in — the join that
    makes 'repeat offender' and 'similar past cases' queries possible."""
    __tablename__ = "offender_case_links"

    id = Column(Integer, primary_key=True)
    offender_id = Column(Integer, ForeignKey("offenders.id"), nullable=False, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False, index=True)
    person_id = Column(Integer, ForeignKey("people.id"), nullable=True)
    role_in_case = Column(Enum(OffenderCaseRole), nullable=False)

    offender = relationship("Offender")
    case = relationship("Case")


class OffenderAssociation(Base):
    """Offender-to-offender edges (co-accused, gang affiliation, family,
    known associate) — the graph organized-crime-group detection runs over."""
    __tablename__ = "offender_associations"

    id = Column(Integer, primary_key=True)
    offender_a_id = Column(Integer, ForeignKey("offenders.id"), nullable=False, index=True)
    offender_b_id = Column(Integer, ForeignKey("offenders.id"), nullable=False, index=True)
    relation = Column(Enum(AssociationType), nullable=False)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=True)


class CrimeIncident(Base):
    """The crime-fact row a Case (FIR) wraps: category, when, where, MO.
    Kept separate from Case so trend/pattern/hotspot analytics can query
    incident facts without dragging in investigation-workflow fields."""
    __tablename__ = "crime_incidents"

    id = Column(Integer, primary_key=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False, unique=True, index=True)
    category = Column(Enum(CrimeCategory), nullable=False, index=True)
    occurred_at = Column(DateTime, nullable=False, index=True)
    location_id = Column(Integer, ForeignKey("locations.id"), nullable=False, index=True)
    modus_operandi = Column(String, nullable=True)
    weapon_used = Column(String, nullable=True)
    is_organized_crime = Column(Boolean, nullable=False, default=False)

    location = relationship("Location")


class FinancialAccount(Base):
    """A bank/wallet account seen in an investigation — the node type for
    money-trail graphs (spec §7)."""
    __tablename__ = "financial_accounts"

    id = Column(Integer, primary_key=True)
    account_ref = Column(String, nullable=False)  # masked, e.g. "xxxx4521"
    holder_name = Column(String, nullable=True)
    bank_name = Column(String, nullable=True)
    offender_id = Column(Integer, ForeignKey("offenders.id"), nullable=True, index=True)


class Transaction(Base):
    """A money movement between two FinancialAccounts. flag_reason is set by
    the suspicious-pattern detector (structuring, rapid-fan-out, etc.) at
    query time / seed time — never fabricated as an unexplained label."""
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=True, index=True)
    from_account_id = Column(Integer, ForeignKey("financial_accounts.id"), nullable=False, index=True)
    to_account_id = Column(Integer, ForeignKey("financial_accounts.id"), nullable=False, index=True)
    amount = Column(Float, nullable=False)
    occurred_at = Column(DateTime, nullable=False, index=True)
    channel = Column(String, nullable=True)  # NEFT / UPI / Cash / Wire
    flag_reason = Column(String, nullable=True)
    # When this transaction IS a piece of evidence already tracked in the
    # Reasoning Ledger (e.g. FIR 142/2026's ransom transfer = EvidenceItem
    # A1), this makes that cross-link a real queryable fact instead of two
    # independent numbers that happen to match.
    evidence_item_id = Column(Integer, ForeignKey("evidence_items.id"), nullable=True)

    from_account = relationship("FinancialAccount", foreign_keys=[from_account_id])
    to_account = relationship("FinancialAccount", foreign_keys=[to_account_id])
    evidence_item = relationship("EvidenceItem", foreign_keys=[evidence_item_id])


class AuditLogEntry(Base):
    """Security/access audit trail (spec §10) — distinct from ActivityLogEntry,
    which is an investigator's case-diary, not an access-control record. This
    table exists to answer 'who accessed what, and were they authorized'."""
    __tablename__ = "audit_log_entries"

    id = Column(Integer, primary_key=True)
    timestamp = Column(DateTime, server_default=func.now(), index=True)
    officer_id = Column(Integer, ForeignKey("officers.id"), nullable=True)
    officer_role = Column(String, nullable=True)
    action = Column(String, nullable=False)      # e.g. "VIEW_CASE", "EXPORT_PDF"
    resource = Column(String, nullable=True)     # e.g. "case:7", "offender:12"
    success = Column(Boolean, nullable=False, default=True)
    detail = Column(String, nullable=True)


class ChatSession(Base):
    """Server-side conversation memory so follow-up questions ('what about
    his phone records?') resolve without the officer repeating context."""
    __tablename__ = "chat_sessions"

    id = Column(Integer, primary_key=True)
    officer_id = Column(Integer, ForeignKey("officers.id"), nullable=False, index=True)
    created_at = Column(DateTime, server_default=func.now())
    active_case_id = Column(Integer, ForeignKey("cases.id"), nullable=True)
    active_offender_id = Column(Integer, ForeignKey("offenders.id"), nullable=True)


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True)
    session_id = Column(Integer, ForeignKey("chat_sessions.id"), nullable=False, index=True)
    role = Column(String, nullable=False)   # "user" | "assistant"
    content = Column(Text, nullable=False)
    lang = Column(String, nullable=False, default="en")  # "en" | "kn"
    created_at = Column(DateTime, server_default=func.now())
