from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import DesignFactor, GltGrade


def list_grades(db: Session):
    return list(db.scalars(select(GltGrade).order_by(GltGrade.code)).all())


def get_grade_by_key(db: Session, key: str):
    return db.scalar(select(GltGrade).where(GltGrade.code == key))


def get_default_design_factors(db: Session):
    return db.scalar(select(DesignFactor).where(DesignFactor.code == "default"))