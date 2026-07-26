"""
Multi-case analytics endpoints — spec §2 (network), §3 (patterns), §4
(sociological), §5 (offender profiling), §6 (decision support), §7
(financial), §8 (forecasting). Every endpoint requires authentication like
the rest of the API; none of this data is more sensitive than case data
already exposed to any signed-in officer, so no extra role gate is added
beyond that baseline.
"""

from typing import Optional

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.services import analytics_service

router = APIRouter(prefix="/analytics", tags=["analytics"], dependencies=[Depends(get_current_user)])


@router.get("/network")
def network(db: Session = Depends(get_db)):
    return analytics_service.get_offender_network(db)


@router.get("/patterns")
def patterns(db: Session = Depends(get_db)):
    return analytics_service.get_crime_patterns(db)


@router.get("/sociological")
def sociological(db: Session = Depends(get_db)):
    return analytics_service.get_sociological_insights(db)


@router.get("/offenders")
def offenders(db: Session = Depends(get_db)):
    return analytics_service.list_offender_profiles(db)


@router.get("/offenders/{offender_id}")
def offender_detail(offender_id: int, db: Session = Depends(get_db)):
    return analytics_service.get_offender_profile_detail(db, offender_id)


@router.get("/decision-support/{case_id}")
def decision_support(case_id: int, db: Session = Depends(get_db)):
    return analytics_service.get_similar_cases(db, case_id)


@router.get("/financial")
def financial(case_id: Optional[int] = None, db: Session = Depends(get_db)):
    return analytics_service.get_financial_graph(db, case_id)


@router.get("/forecast")
def forecast(db: Session = Depends(get_db)):
    return analytics_service.get_forecast(db)
