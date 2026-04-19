import math


def validate_positive_number(name: str, value: float):
    if value is None or math.isnan(value):
        return f'Invalid input detected for "{name}".'
    if value <= 0:
        return f'"{name}" must be greater than zero.'
    return None


def validate_inputs(inputs: dict):
    spans = inputs.get("spansM", [])
    if len(spans) != 1:
        return "Only one span is supported in this version."

    error = validate_positive_number("span", spans[0])
    if error:
        return error

    error = validate_positive_number("width", inputs["widthMm"])
    if error:
        return error

    error = validate_positive_number("depth", inputs["depthMm"])
    if error:
        return error

    error = validate_positive_number("deflectionLimit", inputs["deflectionRatio"])
    if error:
        return error

    udl_loads = inputs.get("udlLoads", [])
    if len(udl_loads) != 1:
        return "Only one uniformly distributed load is supported in this version."

    if udl_loads[0]["spanIndex"] != 0:
        return "UDL must be applied to span 0."

    error = validate_positive_number("designLoad", udl_loads[0]["wKNm"])
    if error:
        return error

    point_loads = inputs.get("pointLoads", [])
    if len(point_loads) > 0:
        return "Point loads are not supported in this version."

    if int(inputs.get("elementsPerSpan", 20)) < 2:
        return "Elements per span must be at least 2."

    return None
