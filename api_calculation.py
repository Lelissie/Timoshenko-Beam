from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.repositories import get_default_design_factors, get_grade_by_key
from app.schemas import BeamCalculationInput
from app.services.beam_calculator import calculate_beam

router = APIRouter(prefix="/api", tags=["calculation"])


@router.post("/calculate")
def calculate(payload: BeamCalculationInput, db: Session = Depends(get_db)):
    grade = get_grade_by_key(db, payload.gradeKey)
    if grade is None:
        raise HTTPException(status_code=404, detail=f"Grade '{payload.gradeKey}' not found.")

    design_factors = get_default_design_factors(db)
    if design_factors is None:
        raise HTTPException(status_code=500, detail="Default design factors not found in database.")

    result = calculate_beam(payload.model_dump(), grade, design_factors)

    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])

    return result
