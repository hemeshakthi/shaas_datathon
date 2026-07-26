from datetime import datetime, timedelta

from sqlalchemy.orm import Session

from app.db.models import (
    ActivityLogEntry,
    BnssComplianceItem,
    BnssStatus,
    Case,
    CaseOfficerAssignment,
    Claim,
    ClaimEvidenceLink,
    ClaimEvidenceRelation,
    ClaimStatus,
    District,
    Document,
    DocumentType,
    EvidenceItem,
    EvidenceType,
    LearningPattern,
    Notification,
    NotificationType,
    Officer,
    OfficerRole,
    Person,
    PersonRole,
    PersonStatus,
    RiskLevel,
    Station,
    TimelineEvent,
)

CASE_START_DATE = datetime(2026, 6, 9)


def _day(day: int) -> datetime:
    return CASE_START_DATE + timedelta(days=day)


def run(db: Session) -> None:
    # --- District / Station rollups (Admin Dashboard, §42) ---
    district = District(
        name="Bengaluru East", pending_cases=214, avg_health=76, compliance_pct=82,
    )
    district_w = District(
        name="Bengaluru West", pending_cases=187, avg_health=71, compliance_pct=78,
    )
    district_s = District(
        name="Bengaluru South", pending_cases=156, avg_health=73, compliance_pct=80,
    )
    db.add_all([district, district_w, district_s])
    db.flush()

    db.add_all([
        Station(name="Whitefield PS", district_id=district.id,
                pending_cases=45, avg_health=82, compliance_pct=85),
        Station(name="KR Puram PS", district_id=district.id,
                pending_cases=61, avg_health=72, compliance_pct=79),
        Station(name="Marathahalli PS", district_id=district.id,
                pending_cases=52, avg_health=74, compliance_pct=81),
        Station(name="Rajajinagar PS", district_id=district_w.id,
                pending_cases=48, avg_health=70, compliance_pct=77),
        Station(name="Koramangala PS", district_id=district_s.id,
                pending_cases=52, avg_health=78, compliance_pct=82),
    ])

    # --- Officers (seeded with plain password "demo123" for demo) ---
    suresh_rao = Officer(
        name="Suresh Rao", badge_no="KSP-4471", station="Whitefield PS",
        role=OfficerRole.Inspector, username="suresh.rao",
        password_hash="demo123",
    )
    priya_nair = Officer(
        name="Priya Nair", badge_no="KSP-5820", station="Whitefield PS",
        role=OfficerRole.Inspector, username="priya.nair",
        password_hash="demo123",
    )
    admin_user = Officer(
        name="Admin User", badge_no="ADM-0001", station="HQ",
        role=OfficerRole.Admin, username="admin",
        password_hash="demo123",
    )
    court_user = Officer(
        name="Court User", badge_no="CRT-0001", station="Court",
        role=OfficerRole.Court, username="court",
        password_hash="demo123",
    )
    scrb_user = Officer(
        name="SCRB User", badge_no="SCRB-0001", station="HQ",
        role=OfficerRole.SCRB, username="scrb",
        password_hash="demo123",
    )
    acp_user = Officer(
        name="ACP User", badge_no="ACP-0001", station="HQ",
        role=OfficerRole.ACP, username="acp",
        password_hash="demo123",
    )
    dcp_user = Officer(
        name="DCP User", badge_no="DCP-0001", station="HQ",
        role=OfficerRole.DCP, username="dcp",
        password_hash="demo123",
    )
    forensics_user = Officer(
        name="Forensics User", badge_no="FOR-0001", station="FSL Lab",
        role=OfficerRole.Forensics, username="forensics",
        password_hash="demo123",
    )
    db.add_all([
        suresh_rao, priya_nair, admin_user, court_user, scrb_user,
        acp_user, dcp_user, forensics_user,
    ])
    db.flush()

    # --- Case ---
    case = Case(
        fir_number="142/2026",
        offence="Kidnapping for Ransom (BNS §137/140)",
        status="Under Investigation — Chargesheet Pending",
        day_in_investigation=45,
        case_length_days=90,
        district="Bengaluru East",
        station="Whitefield PS",
        officer_id=priya_nair.id,
        health_score=82,
        survival_score=68,
        start_date=CASE_START_DATE,
    )
    db.add(case)
    db.flush()

    # --- Officer handover (Day 30 transfer, §7 / §27) ---
    handover_notes = (
        "Case summary: FIR 142/2026, Kidnapping for Ransom. 3 claims tracked — "
        "Claim 1 (Ravi Kumar's presence at scene) Verified 94%; "
        "Claim 2 (Suresh N as accomplice) Weak 41%, single-source, needs corroboration; "
        "Claim 3 (Deepak M as getaway driver) Discarded — alibi independently confirmed "
        "by ATM timestamp Day 12, do not reopen. "
        "Pending actions: FSL follow-up report, §183 BNSS statement for Suresh N, "
        "1 magistrate statement."
    )
    db.add_all([
        CaseOfficerAssignment(
            case_id=case.id, officer_id=suresh_rao.id,
            assigned_from_day=0, assigned_to_day=30, handover_notes=None,
        ),
        CaseOfficerAssignment(
            case_id=case.id, officer_id=priya_nair.id,
            assigned_from_day=30, assigned_to_day=None, handover_notes=handover_notes,
        ),
    ])

    # --- People ---
    db.add_all([
        Person(case_id=case.id, name="Arjun Reddy, 34", role=PersonRole.Victim,
               detail="Businessman, recovered safely Day 2", status=PersonStatus.Active),
        Person(case_id=case.id, name="Ravi Kumar, 29", role=PersonRole.Suspect,
               detail="Auto financier, prior loan dispute with victim", status=PersonStatus.Active),
        Person(case_id=case.id, name="Suresh N, 31", role=PersonRole.Suspect,
               detail="Alleged accomplice", status=PersonStatus.Active),
        Person(case_id=case.id, name="Deepak M, 27", role=PersonRole.Suspect,
               detail="Initially suspected getaway driver — later cleared", status=PersonStatus.Cleared),
        Person(case_id=case.id, name="Lakshmi R", role=PersonRole.Witness,
               detail="Neighbor, saw vehicle leaving", status=PersonStatus.Active),
        Person(case_id=case.id, name="Manjunath K", role=PersonRole.Witness,
               detail="Security guard, mall CCTV area", status=PersonStatus.Active),
        Person(case_id=case.id, name="Farhan S", role=PersonRole.Witness,
               detail="Shopkeeper near ransom drop point", status=PersonStatus.Active),
    ])

    # --- Evidence items ---
    ev_mlc = EvidenceItem(case_id=case.id, type=EvidenceType.Document,
        description="MLC No. 88/2026 — Victoria Hospital, victim treated for minor injuries",
        day_logged=0, officer_id=suresh_rao.id, reliability_grade="A", credibility_grade=1,
        file_ref="MLC-88-2026.pdf")
    ev_tip_deepak = EvidenceItem(case_id=case.id, type=EvidenceType.Document,
        description="Initial uncorroborated tip naming Deepak M as getaway driver",
        day_logged=0, officer_id=suresh_rao.id, reliability_grade="D", credibility_grade=5,
        file_ref=None)
    ev_w1 = EvidenceItem(case_id=case.id, type=EvidenceType.Witness,
        description="Witness statement — Lakshmi R (W1), saw vehicle leaving scene",
        day_logged=3, officer_id=suresh_rao.id, reliability_grade="C", credibility_grade=3,
        file_ref="statement-w1.pdf")
    ev_w2 = EvidenceItem(case_id=case.id, type=EvidenceType.Witness,
        description="Witness statement — Manjunath K (W2), security guard, mall CCTV area",
        day_logged=3, officer_id=suresh_rao.id, reliability_grade="C", credibility_grade=3,
        file_ref="statement-w2.pdf")
    ev_w3 = EvidenceItem(case_id=case.id, type=EvidenceType.Witness,
        description="Witness statement — Farhan S (W3), shopkeeper near ransom drop point",
        day_logged=3, officer_id=suresh_rao.id, reliability_grade="C", credibility_grade=3,
        file_ref="statement-w3.pdf")
    ev_cctv_mall = EvidenceItem(case_id=case.id, type=EvidenceType.CCTV,
        description="CCTV footage secured — Prestige Mall entrance camera + ATM camera near drop point",
        day_logged=4, officer_id=suresh_rao.id, reliability_grade="A", credibility_grade=1,
        file_ref="cctv-day4-mall-atm.mp4")
    ev_phone = EvidenceItem(case_id=case.id, type=EvidenceType.Phone,
        description="Ravi Kumar's phone seized — dump analysis pending",
        day_logged=5, officer_id=suresh_rao.id, reliability_grade="A", credibility_grade=1,
        file_ref="phone-dump-ravi.json",
        metadata_json={"imei": "35xxxxxxxxxxxxx", "sim": "Airtel, activated 2019"})
    ev_call_pattern = EvidenceItem(case_id=case.id, type=EvidenceType.Phone,
        description="Call pattern cluster — 12 calls Ravi to Suresh N in week preceding incident, "
                    "then silence Day 0-2 (pattern only, not independent proof)",
        day_logged=5, officer_id=suresh_rao.id, reliability_grade="D", credibility_grade=3,
        file_ref="call-analysis-ravi-suresh.json")
    ev_tower = EvidenceItem(case_id=case.id, type=EvidenceType.Tower,
        description="Tower analysis — cell ID BLR-WF-0412 places Ravi's phone at scene, 22:10–22:40",
        day_logged=8, officer_id=suresh_rao.id, reliability_grade="A", credibility_grade=1,
        file_ref="tower-blr-wf-0412.json")
    ev_bank = EvidenceItem(case_id=case.id, type=EvidenceType.Bank,
        description="Ransom bank transfer — ₹5,00,000 to account ending 4521, confirmed",
        day_logged=9, officer_id=suresh_rao.id, reliability_grade="A", credibility_grade=1,
        file_ref="bank-statement-4521.pdf")
    ev_fsl = EvidenceItem(case_id=case.id, type=EvidenceType.Forensic,
        description="FSL forensic report — rope fiber + fingerprints from recovery vehicle "
                    "(sample dispatched Day 9, 2 days past ideal window; report returned Day 20)",
        day_logged=20, officer_id=priya_nair.id, reliability_grade="A", credibility_grade=1,
        file_ref="fsl-report.pdf")
    ev_atm_alibi = EvidenceItem(case_id=case.id, type=EvidenceType.CCTV,
        description="ATM camera timestamp independently confirms Deepak M's alibi",
        day_logged=12, officer_id=suresh_rao.id, reliability_grade="A", credibility_grade=1,
        file_ref="atm-timestamp-day12.mp4")
    ev_cctv_angle2 = EvidenceItem(case_id=case.id, type=EvidenceType.CCTV,
        description="Second CCTV angle, Prestige Mall entrance camera Day 15, 22:14 — "
                    "vehicle KA-01-AB-1234 detected, confidence 97%",
        day_logged=15, officer_id=priya_nair.id, reliability_grade="A", credibility_grade=1,
        file_ref="cctv-day15-angle2.mp4",
        metadata_json={"plate": "KA-01-AB-1234", "detection_confidence": 0.97, "timestamp": "22:14"})
    db.add_all([ev_mlc, ev_tip_deepak, ev_w1, ev_w2, ev_w3, ev_cctv_mall, ev_phone,
                ev_call_pattern, ev_tower, ev_bank, ev_fsl, ev_atm_alibi, ev_cctv_angle2])
    db.flush()

    # --- Claims (§4) ---
    claim1 = Claim(case_id=case.id,
        text="Ravi Kumar was present at the crime scene at the time of the kidnapping.",
        status=ClaimStatus.Verified, confidence_pct=94, created_day=5, resolved_day=40,
        verified_by_officer_id=priya_nair.id)
    claim2 = Claim(case_id=case.id,
        text="Suresh N assisted as an accomplice.",
        status=ClaimStatus.Weak, confidence_pct=41, created_day=3, resolved_day=None,
        verified_by_officer_id=None)
    claim3 = Claim(case_id=case.id,
        text="Deepak M was the getaway driver.",
        status=ClaimStatus.Discarded, confidence_pct=15, created_day=0, resolved_day=12,
        verified_by_officer_id=suresh_rao.id)
    db.add_all([claim1, claim2, claim3])
    db.flush()

    db.add_all([
        ClaimEvidenceLink(claim_id=claim1.id, evidence_id=ev_w1.id, relation=ClaimEvidenceRelation.Supports),
        ClaimEvidenceLink(claim_id=claim1.id, evidence_id=ev_tower.id, relation=ClaimEvidenceRelation.Supports),
        ClaimEvidenceLink(claim_id=claim1.id, evidence_id=ev_cctv_angle2.id, relation=ClaimEvidenceRelation.Corroborates),
        ClaimEvidenceLink(claim_id=claim1.id, evidence_id=ev_bank.id, relation=ClaimEvidenceRelation.Supports),
        ClaimEvidenceLink(claim_id=claim1.id, evidence_id=ev_phone.id, relation=ClaimEvidenceRelation.Supports),
        ClaimEvidenceLink(claim_id=claim1.id, evidence_id=ev_fsl.id, relation=ClaimEvidenceRelation.Corroborates),

        ClaimEvidenceLink(claim_id=claim2.id, evidence_id=ev_w2.id, relation=ClaimEvidenceRelation.Supports),
        ClaimEvidenceLink(claim_id=claim2.id, evidence_id=ev_call_pattern.id, relation=ClaimEvidenceRelation.Supports),

        ClaimEvidenceLink(claim_id=claim3.id, evidence_id=ev_tip_deepak.id, relation=ClaimEvidenceRelation.Supports),
        ClaimEvidenceLink(claim_id=claim3.id, evidence_id=ev_atm_alibi.id, relation=ClaimEvidenceRelation.Contradicts),
    ])

    # --- Timeline (Day 0–45, §2 / §3) ---
    db.add_all([
        TimelineEvent(case_id=case.id, day=0,
            title="MLC filed, FIR registered",
            description="MLC filed (Victoria Hospital) — FIR 142/2026 registered same day",
            related_evidence_id=ev_mlc.id),
        TimelineEvent(case_id=case.id, day=3,
            title="Witness statements recorded",
            description="Witness statements recorded (W1, W2, W3)",
            related_claim_id=claim2.id, related_evidence_id=ev_w2.id),
        TimelineEvent(case_id=case.id, day=4,
            title="CCTV footage secured",
            description="CCTV footage secured (mall + ATM)",
            related_evidence_id=ev_cctv_mall.id),
        TimelineEvent(case_id=case.id, day=5,
            title="Phone dump analysis",
            description="Phone dump analysis — Ravi's phone seized",
            related_claim_id=claim1.id, related_evidence_id=ev_phone.id),
        TimelineEvent(case_id=case.id, day=8,
            title="Tower analysis places Ravi at scene",
            description="Tower data increases confidence on Ravi–scene link: Medium → High",
            related_claim_id=claim1.id, related_evidence_id=ev_tower.id, confidence_delta=15),
        TimelineEvent(case_id=case.id, day=9,
            title="FSL sample dispatched + ransom transfer confirmed",
            description="DNA/forensic sample sent to FSL (2 days past ideal same-week window, "
                        "flagged) + ransom bank transfer independently confirmed",
            related_claim_id=claim1.id, related_evidence_id=ev_bank.id),
        TimelineEvent(case_id=case.id, day=12,
            title="Deepak M lead abandoned",
            description="This lead (Deepak M) should be abandoned — alibi independently "
                        "confirmed by ATM timestamp.",
            related_claim_id=claim3.id, related_evidence_id=ev_atm_alibi.id),
        TimelineEvent(case_id=case.id, day=15,
            title="New CCTV angle corroborates Claim 1",
            description="New CCTV angle corroborates Claim 1 — confidence High → Verified.",
            related_claim_id=claim1.id, related_evidence_id=ev_cctv_angle2.id, confidence_delta=20),
        TimelineEvent(case_id=case.id, day=20,
            title="FSL forensic report returned",
            description="FSL forensic report returned (11-day lab turnaround)",
            related_claim_id=claim1.id, related_evidence_id=ev_fsl.id),
        TimelineEvent(case_id=case.id, day=30,
            title="Officer transfer",
            description="Officer transfer: Suresh Rao → Priya Nair"),
        TimelineEvent(case_id=case.id, day=45,
            title="Chargesheet preparation",
            description="Chargesheet preparation — Weak Assumption Detector run",
            related_claim_id=claim2.id),
    ])

    # --- BNSS compliance (§12) ---
    db.add_all([
        BnssComplianceItem(case_id=case.id,
            requirement="Forensic crime-scene visit (mandatory, 7yr+ offence)",
            status=BnssStatus.Done, detail="Completed Day 1, within window", risk_level=RiskLevel.Low),
        BnssComplianceItem(case_id=case.id,
            requirement="FSL sample dispatch",
            status=BnssStatus.Delayed, detail="Dispatched Day 9, 2 days past ideal window",
            risk_level=RiskLevel.Medium),
        BnssComplianceItem(case_id=case.id,
            requirement="§183 BNSS statement — Suresh N",
            status=BnssStatus.Missing, detail="Not yet recorded", risk_level=RiskLevel.High),
        BnssComplianceItem(case_id=case.id,
            requirement="Chain of custody — seized phone",
            status=BnssStatus.Done, detail="Complete", risk_level=RiskLevel.Low),
    ])

    # --- Notifications (§20) ---
    db.add_all([
        Notification(case_id=case.id, message="FSL report overdue by 3 days",
            type=NotificationType.fsl_delay, created_day=23, read_bool=True),
        Notification(case_id=case.id,
            message="Claim 2: single-source risk — 12 days unresolved",
            type=NotificationType.weak_assumption, created_day=15, read_bool=True),
        Notification(case_id=case.id,
            message="BNSS Alert: §183 statement pending for Suresh N",
            type=NotificationType.bnss_alert, created_day=40, read_bool=False),
        Notification(case_id=case.id,
            message="Officer transfer completed — handover packet generated for Insp. Nair",
            type=NotificationType.handover, created_day=30, read_bool=True),
        Notification(case_id=case.id, message="Court date: Day 95",
            type=NotificationType.court_date, created_day=45, read_bool=False),
    ])

    # --- Officer activity log (§27 / §35) ---
    db.add_all([
        ActivityLogEntry(case_id=case.id, timestamp=_day(0), officer_id=suresh_rao.id,
            action_text="Logged FIR 142/2026"),
        ActivityLogEntry(case_id=case.id, timestamp=_day(3), officer_id=suresh_rao.id,
            action_text="Interviewed W1, W2, W3"),
        ActivityLogEntry(case_id=case.id, timestamp=_day(4), officer_id=suresh_rao.id,
            action_text="Collected CCTV"),
        ActivityLogEntry(case_id=case.id, timestamp=_day(12), officer_id=suresh_rao.id,
            action_text="Discarded Deepak M lead"),
        ActivityLogEntry(case_id=case.id, timestamp=_day(30), officer_id=suresh_rao.id,
            action_text="TRANSFERRED"),
        ActivityLogEntry(case_id=case.id, timestamp=_day(30), officer_id=priya_nair.id,
            action_text="Received handover packet"),
        ActivityLogEntry(case_id=case.id, timestamp=_day(34), officer_id=priya_nair.id,
            action_text="Followed up FSL report"),
        ActivityLogEntry(case_id=case.id, timestamp=_day(40), officer_id=priya_nair.id,
            action_text="Updated Reasoning Ledger (Claim 1 → Verified)"),
        ActivityLogEntry(case_id=case.id, timestamp=_day(45), officer_id=priya_nair.id,
            action_text="Preparing chargesheet, Weak Assumption Detector run"),
    ])

    # --- Institutional learning (§11, synthetic, clearly labeled) ---
    db.add_all([
        LearningPattern(
            pattern_text="Cases with FSL delay >10 days: 61% acquittal rate vs 24% baseline",
            correlation_pct=61, baseline_pct=24, sample_size=1200, is_synthetic_bool=True),
        LearningPattern(
            pattern_text="Chargesheets built on uncorroborated single-witness claims show "
                        "elevated case-failure rates vs corroborated-claim chargesheets",
            correlation_pct=58, baseline_pct=24, sample_size=1200, is_synthetic_bool=True),
        LearningPattern(
            pattern_text="Same-day MLC filing (no delay) correlates with materially higher "
                        "chargesheeting rate vs delayed-MLC cases",
            correlation_pct=46, baseline_pct=24, sample_size=1200, is_synthetic_bool=True),
        LearningPattern(
            pattern_text="Comparable kidnapping-for-ransom offences in Bengaluru show a 3.8% "
                        "chargesheeting rate city-wide, largely driven by unexamined weak leads",
            correlation_pct=3.8, baseline_pct=24, sample_size=1200, is_synthetic_bool=True),
    ])

    # --- Documents (§15) ---
    db.add_all([
        Document(case_id=case.id, title="FIR 142/2026", type=DocumentType.FIR,
            file_ref="fir-142-2026.pdf"),
        Document(case_id=case.id, title="MLC 88/2026", type=DocumentType.MLC,
            file_ref="MLC-88-2026.pdf"),
        Document(case_id=case.id, title="Witness Statement — W1 (Lakshmi R)",
            type=DocumentType.Statement, file_ref="statement-w1.pdf"),
        Document(case_id=case.id, title="Witness Statement — W2 (Manjunath K)",
            type=DocumentType.Statement, file_ref="statement-w2.pdf"),
        Document(case_id=case.id, title="Witness Statement — W3 (Farhan S)",
            type=DocumentType.Statement, file_ref="statement-w3.pdf"),
        Document(case_id=case.id, title="FSL Forensic Report", type=DocumentType.ForensicReport,
            file_ref="fsl-report.pdf", related_claim_id=claim1.id),
        Document(case_id=case.id, title="Chargesheet Draft (auto-compiled, Verified claims only)",
            type=DocumentType.ChargesheetDraft, file_ref="chargesheet-draft.pdf",
            related_claim_id=claim1.id),
        Document(case_id=case.id, title="CDR Printout — Ravi Kumar",
            type=DocumentType.CDR, file_ref="cdr-ravi.pdf"),
        Document(case_id=case.id, title="Bank Statement — Account 4521",
            type=DocumentType.BankStatement, file_ref="bank-statement-4521.pdf",
            related_claim_id=claim1.id),
        Document(case_id=case.id, title="CCTV Frame Captures — Day 15",
            type=DocumentType.CCTVCapture, file_ref="cctv-day15-frames.zip",
            related_claim_id=claim1.id),
    ])

    db.commit()
