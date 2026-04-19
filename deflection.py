def calculate_deflection_from_analysis(max_deflection_mm: float, span_m: float, deflection_ratio: float) -> dict:
    allowable_deflection_mm = (span_m * 1000.0) / deflection_ratio
    utilization = (max_deflection_mm / allowable_deflection_mm) * 100.0 if allowable_deflection_mm > 0 else 0.0

    return {
        "limitRatio": deflection_ratio,
        "deflectionMm": max_deflection_mm,
        "allowableDeflectionMm": allowable_deflection_mm,
        "utilization": utilization,
        "pass": max_deflection_mm <= allowable_deflection_mm,
    }