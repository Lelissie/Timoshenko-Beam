from typing import Any

from pydantic import BaseModel, Field, model_validator


class DistributedLoadInput(BaseModel):
    spanIndex: int = Field(ge=0)
    wKNm: float = Field(gt=0)


class BeamCalculationInput(BaseModel):
    supplier: str = "manual"
    gradeKey: str

    spansM: list[float] = Field(min_length=1, max_length=1)
    widthMm: float = Field(gt=0)
    depthMm: float = Field(gt=0)
    deflectionRatio: float = Field(gt=0)

    udlLoads: list[DistributedLoadInput] = Field(min_length=1, max_length=1)
    pointLoads: list = Field(default_factory=list)
    elementsPerSpan: int = Field(default=20, ge=2, le=200)

    @model_validator(mode="before")
    @classmethod
    def normalize_legacy_payload(cls, data: Any):
        if not isinstance(data, dict):
            return data

        normalized = dict(data)

        if "gradeKey" not in normalized and normalized.get("grade"):
            normalized["gradeKey"] = normalized["grade"]

        if "spansM" not in normalized and normalized.get("spanM") is not None:
            normalized["spansM"] = [normalized["spanM"]]

        if "widthMm" not in normalized and normalized.get("width") is not None:
            normalized["widthMm"] = normalized["width"]

        if "depthMm" not in normalized and normalized.get("depth") is not None:
            normalized["depthMm"] = normalized["depth"]

        if "deflectionRatio" not in normalized and normalized.get("deflectionLimit") is not None:
            normalized["deflectionRatio"] = normalized["deflectionLimit"]

        if "udlLoads" not in normalized and normalized.get("loadKNm") is not None:
            normalized["udlLoads"] = [{"spanIndex": 0, "wKNm": normalized["loadKNm"]}]

        normalized.setdefault("supplier", "manual")
        normalized.setdefault("pointLoads", [])

        if normalized.get("elementsPerSpan") in (None, ""):
            normalized["elementsPerSpan"] = 20

        return normalized


class GradeResponse(BaseModel):
    code: str
    display: str
    type: str
    fm_k: float
    fv_k: float
    E: float
    G: float
    kappa: float

    class Config:
        from_attributes = True