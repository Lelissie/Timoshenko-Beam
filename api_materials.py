from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.repositories import list_grades
from app.schemas import GradeResponse

router = APIRouter(prefix="/api/materials", tags=["materials"])


@router.get("/grades", response_model=list[GradeResponse])
def grades(db: Session = Depends(get_db)):
    return list_grades(db)
