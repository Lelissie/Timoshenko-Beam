from sqlalchemy import Float, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class GltGrade(Base):
    __tablename__ = "glt_grades"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    code: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    display: Mapped[str] = mapped_column(String(100), nullable=False)
    type: Mapped[str] = mapped_column(String(50), nullable=False)
    fm_k: Mapped[float] = mapped_column("fb", Float, nullable=False)
    fv_k: Mapped[float] = mapped_column("fv", Float, nullable=False)
    E: Mapped[float] = mapped_column(Float, nullable=False)
    G: Mapped[float] = mapped_column(Float, nullable=False)
    kappa: Mapped[float] = mapped_column(Float, nullable=False, default=1.2)


class DesignFactor(Base):
    __tablename__ = "design_factors"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    code: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    gammaM: Mapped[float] = mapped_column(Float, nullable=False)
    ksys: Mapped[float] = mapped_column(Float, nullable=False)
    kh: Mapped[float] = mapped_column(Float, nullable=False)
    kv: Mapped[float] = mapped_column(Float, nullable=False)
    kcr: Mapped[float] = mapped_column(Float, nullable=False)
    kmod: Mapped[float] = mapped_column(Float, nullable=False)