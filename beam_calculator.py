from app.services.validation import validate_inputs
from app.services.properties import calculate_section_properties
from app.services.analysis import run_opensees_analysis
from app.services.design_checks import calculate_design_checks
from app.services.deflection import calculate_deflection_from_analysis


def calculate_beam(inputs: dict, grade, design_factors):
    validation_error = validate_inputs(inputs)
    if validation_error:
        return {"error": validation_error}

    if grade is None:
        return {"error": "Invalid grade selection."}

    if design_factors is None:
        return {"error": "Default design factors not found in database."}

    span_m = inputs["spansM"][0]
    udl_knm = inputs["udlLoads"][0]["wKNm"]

    section = calculate_section_properties(inputs["widthMm"], inputs["depthMm"], grade)

    try:
        ops_result = run_opensees_analysis(
            span_m=span_m,
            width_mm=inputs["widthMm"],
            depth_mm=inputs["depthMm"],
            e_mpa=section["grade"]["E"],
            g_mpa=section["grade"]["G"],
            kappa=section["grade"]["kappa"],
            elements_per_span=int(inputs["elementsPerSpan"]),
            udl_knm=udl_knm,
        )
    except Exception as exc:
        return {"error": f"Analysis failed: {exc}"}

    analysis = {
        "spanM": span_m,
        "designLoadKNm": udl_knm,
        "maxShearKN": ops_result["summary"]["maxShearKN"],
        "maxMomentKNm": ops_result["summary"]["maxMomentKNm"],
        "reactions": ops_result["reactions"],
        "deflectionCurve": ops_result["deflectionCurve"],
        "shearDiagram": ops_result["shearDiagram"],
        "momentDiagram": ops_result["momentDiagram"],
    }

    design = calculate_design_checks(section["grade"], section, analysis, design_factors)

    deflection = calculate_deflection_from_analysis(
        max_deflection_mm=ops_result["summary"]["maxDeflectionMm"],
        span_m=span_m,
        deflection_ratio=inputs["deflectionRatio"],
    )

    return {
        "inputs": inputs,
        "section": section,
        "analysis": analysis,
        "design": design,
        "deflection": deflection,
    }
