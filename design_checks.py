def calculate_design_checks(grade: dict, section: dict, analysis: dict, design_factors) -> dict:
    fmd = (
        float(design_factors.kmod)
        * float(design_factors.ksys)
        * float(design_factors.kh)
        * (grade["fm_k"] / float(design_factors.gammaM))
    )

    fvd = (
        float(design_factors.kmod)
        * float(design_factors.ksys)
        * float(design_factors.kv)
        * (grade["fv_k"] / float(design_factors.gammaM))
    )

    moment_nmm = analysis["maxMomentKNm"] * 1_000_000.0
    shear_n = analysis["maxShearKN"] * 1000.0

    bending_stress = moment_nmm / section["Z"]
    shear_stress = (1.5 * shear_n) / (
        float(design_factors.kcr) * section["widthMm"] * section["depthMm"]
    )

    bending_utilization = (bending_stress / fmd) * 100.0
    shear_utilization = (shear_stress / fvd) * 100.0

    return {
        "fmd": fmd,
        "fvd": fvd,
        "bendingStress": bending_stress,
        "shearStress": shear_stress,
        "bendingUtilization": bending_utilization,
        "shearUtilization": shear_utilization,
        "bendingPass": bending_stress <= fmd,
        "shearPass": shear_stress <= fvd,
        "designFactors": {
            "gammaM": float(design_factors.gammaM),
            "ksys": float(design_factors.ksys),
            "kh": float(design_factors.kh),
            "kv": float(design_factors.kv),
            "kcr": float(design_factors.kcr),
            "kmod": float(design_factors.kmod),
        },
    }