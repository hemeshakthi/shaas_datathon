from app.db import models  # noqa: F401 — register models on Base.metadata
from app.db.session import Base, SessionLocal, engine
from app.seed import seed_analytics, seed_case
from app.services.analytics_service import recompute_all_risk_scores


def init_db() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(models.Case).count() == 0:
            seed_case.run(db)
        if db.query(models.Offender).count() == 0:
            seed_analytics.run(db)
            recompute_all_risk_scores(db)
    finally:
        db.close()
