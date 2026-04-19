def calculate_section_properties(width_mm: float, depth_mm: float, grade) -> dict:
    b = width_mm
    h = depth_mm

    area = b * h
    i_val = (b * h**3) / 12.0
    z_val = (b * h**2) / 6.0

    e_val = float(grade.E)
    g_val = float(grade.G)
    kappa = float(grade.kappa)

    av_val = area / kappa
    ei_val = e_val * i_val
    ga_val = g_val * area
    kga_val = g_val * av_val

    return {
        "grade": {
            "code": grade.code,
            "display": grade.display,
            "type": grade.type,
            "fm_k": float(grade.fm_k),
            "fv_k": float(grade.fv_k),
            "E": e_val,
            "G": g_val,
            "kappa": kappa,
        },
        "widthMm": b,
        "depthMm": h,
        "area": area,
        "I": i_val,
        "Z": z_val,
        "Av": av_val,
        "EI": ei_val,
        "GA": ga_val,
        "kGA": kga_val,
    }
