"""
Multi-case crime analytics seed.

Runs after seed_case.py (which creates Case 1 / FIR 142/2026 and its three
Person rows). This module:

  1. Links Case 1's existing people into the new cross-case Offender table.
  2. Adds ~12 more diverse FIRs (theft, robbery, burglary, assault, homicide,
     narcotics, financial fraud, cyber crime, organized crime) spread across
     six Bengaluru-area locations and ~15 months, so time/geography/MO trend
     analytics, hotspot detection, and seasonal analysis have real signal.
  3. Seeds ~20 offenders with demographics, several of them repeat offenders
     across multiple cases (the exact pattern offender-profiling and network
     analysis need to detect something real).
  4. Seeds offender-to-offender associations (co-accused / gang affiliation)
     so organized-crime-group detection has an actual connected cluster.
  5. Seeds a small financial account/transaction graph, including one
     deliberately structured (sub-threshold, rapid-fanout) pattern for the
     suspicious-transaction detector to find.

This is clearly a synthetic demo dataset (same honesty convention as
LearningPattern.is_synthetic_bool) — it exists to give the analytics engines
real relational structure to compute over, not to represent real people.
"""

from datetime import datetime, timedelta

from sqlalchemy.orm import Session

from app.db.models import (
    AssociationType,
    Case,
    CrimeCategory,
    CrimeIncident,
    EvidenceItem,
    FinancialAccount,
    Gender,
    Location,
    Offender,
    OffenderAssociation,
    OffenderCaseLink,
    OffenderCaseRole,
    Officer,
    OfficerRole,
    Person,
    SocioEconomicClass,
    Transaction,
)

# --- Locations ---------------------------------------------------------------
# Deliberately correlated: higher unemployment / lower literacy areas carry
# more property & organized crime in the case list below, so the sociological
# correlation module (spec §4) has an honest signal to surface, not noise.
_LOCATIONS = [
    dict(name="Whitefield", district="Bengaluru East", station="Whitefield PS",
         lat=12.9698, lon=77.7500, population=450000, urbanization_index=88,
         literacy_rate=91, unemployment_rate=6, migrant_population_pct=35),
    dict(name="KR Puram", district="Bengaluru East", station="KR Puram PS",
         lat=13.0086, lon=77.6960, population=380000, urbanization_index=70,
         literacy_rate=76, unemployment_rate=12, migrant_population_pct=40),
    dict(name="Rajajinagar", district="Bengaluru West", station="Rajajinagar PS",
         lat=12.9915, lon=77.5554, population=290000, urbanization_index=82,
         literacy_rate=85, unemployment_rate=8, migrant_population_pct=15),
    dict(name="Yeshwantpur", district="Bengaluru West", station="Yeshwantpur PS",
         lat=13.0284, lon=77.5540, population=310000, urbanization_index=65,
         literacy_rate=68, unemployment_rate=18, migrant_population_pct=45),
    dict(name="Electronic City", district="Bengaluru South", station="Electronic City PS",
         lat=12.8452, lon=77.6602, population=270000, urbanization_index=90,
         literacy_rate=93, unemployment_rate=5, migrant_population_pct=30),
    dict(name="Peenya", district="Bengaluru West", station="Peenya PS",
         lat=13.0280, lon=77.5200, population=220000, urbanization_index=60,
         literacy_rate=62, unemployment_rate=22, migrant_population_pct=50),
    dict(name="Jayanagar", district="Bengaluru South", station="Jayanagar PS",
         lat=12.9250, lon=77.5938, population=260000, urbanization_index=85,
         literacy_rate=89, unemployment_rate=7, migrant_population_pct=10),
]

# --- Offenders -----------------------------------------------------------
# name, age, gender, education, occupation, class, is_migrant, home_district
_OFFENDERS = [
    dict(name="Ravi Kumar", age=29, gender=Gender.Male, education_level="Graduate",
         occupation="Auto financier", socio_economic_class=SocioEconomicClass.Middle,
         is_migrant=False, home_district="Bengaluru East"),
    dict(name="Suresh N", age=31, gender=Gender.Male, education_level="Secondary",
         occupation="Unemployed", socio_economic_class=SocioEconomicClass.LowerMiddle,
         is_migrant=False, home_district="Bengaluru East"),
    dict(name="Deepak M", age=27, gender=Gender.Male, education_level="Secondary",
         occupation="Driver", socio_economic_class=SocioEconomicClass.Low,
         is_migrant=False, home_district="Bengaluru East"),
    dict(name="Manjunath Gowda", age=34, gender=Gender.Male, education_level="Primary",
         occupation="Scrap dealer", socio_economic_class=SocioEconomicClass.Low,
         is_migrant=False, home_district="Bengaluru West"),
    dict(name="Iqbal Pasha", age=26, gender=Gender.Male, education_level="Secondary",
         occupation="Mechanic", socio_economic_class=SocioEconomicClass.LowerMiddle,
         is_migrant=True, home_district="Kalaburagi"),
    dict(name="Naveen Reddy", age=38, gender=Gender.Male, education_level="No formal education",
         occupation="Daily wage labor", socio_economic_class=SocioEconomicClass.Low,
         is_migrant=True, home_district="Anantapur (AP)"),
    dict(name="Prakash Yadav", age=41, gender=Gender.Male, education_level="Secondary",
         occupation="Transport contractor", socio_economic_class=SocioEconomicClass.Middle,
         is_migrant=True, home_district="Patna (Bihar)"),
    dict(name="Ashwin Rao", age=23, gender=Gender.Male, education_level="Graduate",
         occupation="Unemployed (IT dropout)", socio_economic_class=SocioEconomicClass.Middle,
         is_migrant=False, home_district="Bengaluru South"),
    dict(name="Farhan Ahmed", age=30, gender=Gender.Male, education_level="Secondary",
         occupation="Electrician", socio_economic_class=SocioEconomicClass.LowerMiddle,
         is_migrant=False, home_district="Bengaluru West"),
    dict(name="Ganesh Bhat", age=45, gender=Gender.Male, education_level="Graduate",
         occupation="Financier (unlicensed)", socio_economic_class=SocioEconomicClass.UpperMiddle,
         is_migrant=False, home_district="Bengaluru South"),
    dict(name="Muthu Selvan", age=36, gender=Gender.Male, education_level="Primary",
         occupation="Factory worker", socio_economic_class=SocioEconomicClass.Low,
         is_migrant=True, home_district="Salem (TN)"),
    dict(name="Zaid Khan", age=22, gender=Gender.Male, education_level="Secondary",
         occupation="Delivery agent", socio_economic_class=SocioEconomicClass.LowerMiddle,
         is_migrant=False, home_district="Bengaluru West"),
    dict(name="Ramesh Poojary", age=33, gender=Gender.Male, education_level="Secondary",
         occupation="Bar staff", socio_economic_class=SocioEconomicClass.Low,
         is_migrant=True, home_district="Udupi"),
    dict(name="Chandan S", age=28, gender=Gender.Male, education_level="Graduate",
         occupation="Cyber cafe operator", socio_economic_class=SocioEconomicClass.Middle,
         is_migrant=False, home_district="Bengaluru South"),
    dict(name="Lokesh Naik", age=39, gender=Gender.Male, education_level="No formal education",
         occupation="Unemployed", socio_economic_class=SocioEconomicClass.Low,
         is_migrant=True, home_district="Ballari"),
    dict(name="Waseem Ahmed", age=25, gender=Gender.Male, education_level="Secondary",
         occupation="Auto driver", socio_economic_class=SocioEconomicClass.Low,
         is_migrant=False, home_district="Bengaluru West"),
    dict(name="Kavitha R", age=24, gender=Gender.Female, education_level="Graduate",
         occupation="Unemployed", socio_economic_class=SocioEconomicClass.Middle,
         is_migrant=False, home_district="Bengaluru East"),
    dict(name="Harish Poojary", age=47, gender=Gender.Male, education_level="Secondary",
         occupation="Real estate broker", socio_economic_class=SocioEconomicClass.UpperMiddle,
         is_migrant=False, home_district="Bengaluru South"),
]


def _day(base: datetime, offset: int) -> datetime:
    return base + timedelta(days=offset)


def run(db: Session) -> None:
    if db.query(Offender).count() > 0:
        return  # already seeded

    case1 = db.query(Case).filter(Case.fir_number == "142/2026").first()
    if not case1:
        return  # seed_case hasn't run — nothing to attach to

    # --- Locations ---------------------------------------------------------
    locations = {}
    for loc in _LOCATIONS:
        row = Location(
            name=loc["name"], district=loc["district"], station=loc["station"],
            latitude=loc["lat"], longitude=loc["lon"], population=loc["population"],
            urbanization_index=loc["urbanization_index"], literacy_rate=loc["literacy_rate"],
            unemployment_rate=loc["unemployment_rate"],
            migrant_population_pct=loc["migrant_population_pct"],
        )
        db.add(row)
        locations[loc["name"]] = row
    db.flush()

    # --- Offenders -----------------------------------------------------------
    offenders = {}
    for o in _OFFENDERS:
        row = Offender(
            name=o["name"], age=o["age"], gender=o["gender"],
            education_level=o["education_level"], occupation=o["occupation"],
            socio_economic_class=o["socio_economic_class"], is_migrant=o["is_migrant"],
            home_district=o["home_district"], risk_score=0, risk_band=None,
        )
        db.add(row)
        offenders[o["name"]] = row
    db.flush()

    # --- Link Case 1's existing people to the new Offender master rows --------
    case1_people = {p.name.split(",")[0].strip(): p for p in db.query(Person).filter(Person.case_id == case1.id)}
    case1_incident = CrimeIncident(
        case_id=case1.id, category=CrimeCategory.KidnappingRansom,
        occurred_at=case1.start_date, location_id=locations["Whitefield"].id,
        modus_operandi="Ransom kidnapping, financial-dispute motive", weapon_used=None,
        is_organized_crime=False,
    )
    db.add(case1_incident)

    link_defs = [
        ("Ravi Kumar", "Ravi Kumar", OffenderCaseRole.Suspect),
        ("Suresh N", "Suresh N", OffenderCaseRole.Suspect),
        ("Deepak M", "Deepak M", OffenderCaseRole.Cleared),
    ]
    for offender_name, person_key, case_role in link_defs:
        person = case1_people.get(person_key)
        db.add(OffenderCaseLink(
            offender_id=offenders[offender_name].id, case_id=case1.id,
            person_id=person.id if person else None, role_in_case=case_role,
        ))

    # --- Officers to attribute new cases to (reuse existing officers) --------
    suresh_rao_officer = db.query(Officer).filter(Officer.username == "suresh.rao").first()
    priya_nair_officer = db.query(Officer).filter(Officer.username == "priya.nair").first()
    default_officer_id = priya_nair_officer.id if priya_nair_officer else None

    # --- Additional cases: (fir, offence, category, location, days_ago, length,
    #      status, mo, weapon, organized, offender_names_with_roles) ----------
    now = datetime(2026, 7, 20)
    _CASES = [
        dict(fir="210/2026", offence="Motor Vehicle Theft (BNS §303)", category=CrimeCategory.Theft,
             location="Yeshwantpur", occurred=now - timedelta(days=40), length=60, status="Chargesheet Filed",
             mo="Two-wheeler theft from railway-yard parking, duplicate key", weapon=None, organized=False,
             offenders=[("Manjunath Gowda", OffenderCaseRole.Convicted)]),
        dict(fir="233/2026", offence="Armed Robbery (BNS §309)", category=CrimeCategory.Robbery,
             location="Peenya", occurred=now - timedelta(days=95), length=90, status="Under Investigation",
             mo="Armed robbery at electronics shop, knife", weapon="Knife", organized=True,
             offenders=[("Naveen Reddy", OffenderCaseRole.Accused), ("Prakash Yadav", OffenderCaseRole.Accused)]),
        dict(fir="245/2025", offence="Residential Burglary (BNS §305)", category=CrimeCategory.Burglary,
             location="Rajajinagar", occurred=now - timedelta(days=260), length=75, status="Chargesheet Filed",
             mo="Night burglary, forced lock, vacant house", weapon=None, organized=False,
             offenders=[("Iqbal Pasha", OffenderCaseRole.Convicted)]),
        dict(fir="087/2026", offence="Assault Causing Grievous Hurt (BNS §118)", category=CrimeCategory.Assault,
             location="KR Puram", occurred=now - timedelta(days=18), length=45, status="Under Investigation",
             mo="Bar altercation, broken bottle", weapon="Broken bottle", organized=False,
             offenders=[("Ramesh Poojary", OffenderCaseRole.Accused)]),
        dict(fir="301/2025", offence="Narcotics Peddling (NDPS Act)", category=CrimeCategory.Narcotics,
             location="Peenya", occurred=now - timedelta(days=310), length=120, status="Chargesheet Filed",
             mo="Street-level peddling network, motorcycle courier", weapon=None, organized=True,
             offenders=[("Naveen Reddy", OffenderCaseRole.Convicted), ("Lokesh Naik", OffenderCaseRole.Convicted),
                        ("Prakash Yadav", OffenderCaseRole.Accused)]),
        dict(fir="176/2026", offence="Loan-App Financial Fraud (BNS §318)", category=CrimeCategory.FinancialFraud,
             location="Electronic City", occurred=now - timedelta(days=70), length=90, status="Under Investigation",
             mo="Predatory instant-loan app, coercive recovery calls", weapon=None, organized=True,
             offenders=[("Ganesh Bhat", OffenderCaseRole.Accused), ("Chandan S", OffenderCaseRole.Accused)]),
        dict(fir="198/2026", offence="Cyber Fraud — Online Scam (IT Act)", category=CrimeCategory.CyberCrime,
             location="Electronic City", occurred=now - timedelta(days=12), length=60, status="Under Investigation",
             mo="Fake investment app, social-media lure", weapon=None, organized=False,
             offenders=[("Chandan S", OffenderCaseRole.Accused), ("Ashwin Rao", OffenderCaseRole.Suspect)]),
        dict(fir="260/2025", offence="Extortion Racket (BNS §308)", category=CrimeCategory.OrganizedCrime,
             location="Peenya", occurred=now - timedelta(days=200), length=150, status="Chargesheet Filed",
             mo="Protection-money extortion from shop owners", weapon=None, organized=True,
             offenders=[("Suresh N", OffenderCaseRole.Accused), ("Prakash Yadav", OffenderCaseRole.Convicted),
                        ("Lokesh Naik", OffenderCaseRole.Accused)]),
        dict(fir="054/2026", offence="Culpable Homicide (BNS §100)", category=CrimeCategory.Homicide,
             location="Jayanagar", occurred=now - timedelta(days=50), length=90, status="Under Investigation",
             mo="Domestic dispute, single blunt-force injury", weapon="Blunt object", organized=False,
             offenders=[("Harish Poojary", OffenderCaseRole.Accused)]),
        dict(fir="288/2025", offence="Chain Snatching (BNS §304)", category=CrimeCategory.Theft,
             location="Whitefield", occurred=now - timedelta(days=180), length=45, status="Chargesheet Filed",
             mo="Two-wheeler-borne chain snatching near bus stop", weapon=None, organized=False,
             offenders=[("Waseem Ahmed", OffenderCaseRole.Convicted), ("Zaid Khan", OffenderCaseRole.Convicted)]),
        dict(fir="312/2025", offence="Attempted ATM Robbery (BNS §309)", category=CrimeCategory.Robbery,
             location="Yeshwantpur", occurred=now - timedelta(days=230), length=60, status="Chargesheet Filed",
             mo="Attempted ATM gas-cutter break-in, night", weapon="Gas cutter", organized=True,
             offenders=[("Manjunath Gowda", OffenderCaseRole.Accused), ("Farhan Ahmed", OffenderCaseRole.Convicted)]),
        dict(fir="190/2026", offence="Shop Burglary (BNS §305)", category=CrimeCategory.Burglary,
             location="KR Puram", occurred=now - timedelta(days=6), length=60, status="Under Investigation",
             mo="Night burglary, forced lock — matches FIR 245/2025 MO", weapon=None, organized=False,
             offenders=[("Iqbal Pasha", OffenderCaseRole.Accused)]),
    ]

    for c in _CASES:
        occurred = c["occurred"]
        case = Case(
            fir_number=c["fir"], offence=c["offence"], status=c["status"],
            day_in_investigation=min(c["length"], (now - occurred).days),
            case_length_days=c["length"], district=locations[c["location"]].district,
            station=locations[c["location"]].station, officer_id=default_officer_id,
            health_score=0, survival_score=0, start_date=occurred,
        )
        db.add(case)
        db.flush()

        db.add(CrimeIncident(
            case_id=case.id, category=c["category"], occurred_at=occurred,
            location_id=locations[c["location"]].id, modus_operandi=c["mo"],
            weapon_used=c["weapon"], is_organized_crime=c["organized"],
        ))

        for offender_name, case_role in c["offenders"]:
            db.add(OffenderCaseLink(
                offender_id=offenders[offender_name].id, case_id=case.id,
                person_id=None, role_in_case=case_role,
            ))

    # --- Offender associations (co-accused pairs + cross-case gang ties) -----
    def assoc(a, b, relation, case_fir=None):
        case_id = None
        if case_fir:
            case_id = db.query(Case).filter(Case.fir_number == case_fir).first().id
        db.add(OffenderAssociation(
            offender_a_id=offenders[a].id, offender_b_id=offenders[b].id,
            relation=relation, case_id=case_id,
        ))

    assoc("Naveen Reddy", "Prakash Yadav", AssociationType.CoAccused, "233/2026")
    assoc("Naveen Reddy", "Lokesh Naik", AssociationType.GangAffiliate, "301/2025")
    assoc("Lokesh Naik", "Prakash Yadav", AssociationType.GangAffiliate, "301/2025")
    assoc("Suresh N", "Prakash Yadav", AssociationType.GangAffiliate, "260/2025")
    assoc("Suresh N", "Lokesh Naik", AssociationType.GangAffiliate, "260/2025")
    assoc("Ganesh Bhat", "Chandan S", AssociationType.CoAccused, "176/2026")
    assoc("Chandan S", "Ashwin Rao", AssociationType.KnownAssociate, "198/2026")
    assoc("Waseem Ahmed", "Zaid Khan", AssociationType.CoAccused, "288/2025")
    assoc("Manjunath Gowda", "Farhan Ahmed", AssociationType.CoAccused, "312/2025")

    # --- Financial accounts + transactions (money-trail graph, spec §7) -------
    accounts = {}
    acct_defs = [
        ("xxxx4521", "Arjun Reddy (Victim)", "SBI", None),         # ransom receipt account, Case 1
        ("xxxx7788", "Suresh N", "Canara Bank", "Suresh N"),
        ("xxxx3312", "Shell — Trading Co.", "HDFC", None),
        ("xxxx9901", "Ganesh Bhat", "ICICI", "Ganesh Bhat"),
        ("xxxx2214", "Chandan S", "Axis Bank", "Chandan S"),
        ("xxxx5567", "Loan-App Collections Pool", "Yes Bank", None),
        ("xxxx6630", "Prakash Yadav", "PNB", "Prakash Yadav"),
        ("xxxx8843", "Lokesh Naik", "Union Bank", "Lokesh Naik"),
    ]
    for ref, holder, bank, offender_name in acct_defs:
        row = FinancialAccount(
            account_ref=ref, holder_name=holder, bank_name=bank,
            offender_id=offenders[offender_name].id if offender_name else None,
        )
        db.add(row)
        accounts[ref] = row
    db.flush()

    case1_id = case1.id
    fraud_case = db.query(Case).filter(Case.fir_number == "176/2026").first()
    extortion_case = db.query(Case).filter(Case.fir_number == "260/2025").first()

    # Case 1: the ransom transfer is the SAME fact as EvidenceItem "Ransom
    # bank transfer... to account ending 4521" (Reasoning Ledger evidence A1,
    # supporting Claim 1) — linked by FK rather than left as two independent
    # numbers that merely happen to match, so Financial Crime and the
    # Reasoning Ledger can never drift apart on this transaction.
    ransom_evidence = db.query(EvidenceItem).filter(
        EvidenceItem.case_id == case1_id, EvidenceItem.description.ilike("%ransom bank transfer%")
    ).first()
    db.add(Transaction(
        case_id=case1_id, from_account_id=accounts["xxxx3312"].id,
        to_account_id=accounts["xxxx4521"].id, amount=500000,
        occurred_at=case1.start_date + timedelta(days=9), channel="NEFT",
        flag_reason="Ransom payment — matches victim demand",
        evidence_item_id=ransom_evidence.id if ransom_evidence else None,
    ))

    # Loan-app fraud: collection pool fans in from many small transfers, then
    # sweeps out to the operators — a real structuring/fan-in-fan-out pattern.
    base_t = fraud_case.start_date + timedelta(days=5) if fraud_case else now
    for i in range(6):
        db.add(Transaction(
            case_id=fraud_case.id if fraud_case else None,
            from_account_id=accounts["xxxx5567"].id, to_account_id=accounts["xxxx9901"].id,
            amount=48000 + i * 300,  # deliberately just under a 50,000 reporting threshold
            occurred_at=base_t + timedelta(hours=i * 3), channel="UPI",
            flag_reason=None,
        ))
    db.add(Transaction(
        case_id=fraud_case.id if fraud_case else None,
        from_account_id=accounts["xxxx9901"].id, to_account_id=accounts["xxxx2214"].id,
        amount=250000, occurred_at=base_t + timedelta(days=1), channel="NEFT",
        flag_reason=None,
    ))

    # Extortion racket: gang proceeds pooled then split.
    base_e = extortion_case.start_date + timedelta(days=3) if extortion_case else now
    db.add(Transaction(
        case_id=extortion_case.id if extortion_case else None,
        from_account_id=accounts["xxxx7788"].id, to_account_id=accounts["xxxx6630"].id,
        amount=180000, occurred_at=base_e, channel="Cash", flag_reason=None,
    ))
    db.add(Transaction(
        case_id=extortion_case.id if extortion_case else None,
        from_account_id=accounts["xxxx6630"].id, to_account_id=accounts["xxxx8843"].id,
        amount=90000, occurred_at=base_e + timedelta(days=2), channel="Cash", flag_reason=None,
    ))

    db.commit()
