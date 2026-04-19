try:
    import openseespy.opensees as ops
except ModuleNotFoundError:
    ops = None


def _build_parabolic_moment_diagram(span_m: float, udl_knm: float, elements_per_span: int) -> list[dict]:
    if elements_per_span < 2:
        elements_per_span = 2

    reaction_kn = (udl_knm * span_m) / 2.0
    dx = span_m / elements_per_span

    points = []
    for idx in range(elements_per_span + 1):
        x = idx * dx
        m_knm = reaction_kn * x - (udl_knm * x**2) / 2.0
        if abs(m_knm) < 1e-12:
            m_knm = 0.0
        points.append({"x": x, "value": m_knm})

    return points


def _run_closed_form_analysis(
    span_m: float,
    width_mm: float,
    depth_mm: float,
    e_mpa: float,
    g_mpa: float,
    kappa: float,
    elements_per_span: int,
    udl_knm: float,
):
    span_mm = span_m * 1000.0
    x_step_m = span_m / elements_per_span
    x_step_mm = span_mm / elements_per_span
    w_n_per_mm = udl_knm

    area_mm2 = width_mm * depth_mm
    i_mm4 = (width_mm * depth_mm**3) / 12.0
    effective_shear_area_mm2 = area_mm2 / kappa

    reaction_kN = (udl_knm * span_m) / 2.0
    max_moment_knm = (udl_knm * span_m**2) / 8.0

    deflection_curve = []
    for idx in range(elements_per_span + 1):
        x_mm = idx * x_step_mm
        x_m = idx * x_step_m

        bending_mm = (
            w_n_per_mm * x_mm * (span_mm**3 - 2 * span_mm * x_mm**2 + x_mm**3)
        ) / (24.0 * e_mpa * i_mm4)
        shear_mm = (w_n_per_mm * x_mm * (span_mm - x_mm)) / (
            2.0 * g_mpa * effective_shear_area_mm2
        )
        deflection_curve.append({"x": x_m, "dy_mm": -(bending_mm + shear_mm)})

    max_abs_deflection_mm = max(abs(point["dy_mm"]) for point in deflection_curve)

    shear_diagram = [
        {"x": 0.0, "value": reaction_kN},
        {"x": span_m, "value": -reaction_kN},
    ]

    moment_diagram = _build_parabolic_moment_diagram(
        span_m=span_m,
        udl_knm=udl_knm,
        elements_per_span=elements_per_span,
    )

    return {
        "summary": {
            "maxShearKN": reaction_kN,
            "maxMomentKNm": max_moment_knm,
            "maxDeflectionMm": max_abs_deflection_mm,
        },
        "reactions": [
            {"node": 1, "x": 0.0, "rx_kN": 0.0, "ry_kN": reaction_kN, "mz_kNm": 0.0},
            {"node": elements_per_span + 1, "x": span_m, "rx_kN": 0.0, "ry_kN": reaction_kN, "mz_kNm": 0.0},
        ],
        "deflectionCurve": deflection_curve,
        "shearDiagram": shear_diagram,
        "momentDiagram": moment_diagram,
    }


def run_opensees_analysis(
    span_m: float,
    width_mm: float,
    depth_mm: float,
    e_mpa: float,
    g_mpa: float,
    kappa: float,
    elements_per_span: int,
    udl_knm: float,
):
    if ops is None:
        return _run_closed_form_analysis(
            span_m=span_m,
            width_mm=width_mm,
            depth_mm=depth_mm,
            e_mpa=e_mpa,
            g_mpa=g_mpa,
            kappa=kappa,
            elements_per_span=elements_per_span,
            udl_knm=udl_knm,
        )

    ops.wipe()
    ops.model("basic", "-ndm", 2, "-ndf", 3)

    b = width_mm / 1000.0
    h = depth_mm / 1000.0

    e_pa = e_mpa * 1_000_000.0
    g_pa = g_mpa * 1_000_000.0

    area_m2 = b * h
    iz_m4 = (b * h**3) / 12.0
    avy_m2 = area_m2 / kappa

    ops.geomTransf("Linear", 1)

    dx = span_m / elements_per_span

    node_x = {}
    ele_nodes = []

    ops.node(1, 0.0, 0.0)
    node_x[1] = 0.0

    # Node 1: pin support — fix x, y; rotation free
    ops.fix(1, 1, 1, 0)

    for i in range(1, elements_per_span + 1):
        node_tag = i + 1
        x = i * dx
        ops.node(node_tag, x, 0.0)
        node_x[node_tag] = x

    # Last node: roller support — fix y only; x and rotation free
    ops.fix(elements_per_span + 1, 0, 1, 0)

    for i in range(1, elements_per_span + 1):
        ele_tag = i
        ni = i
        nj = i + 1
        ops.element(
            "ElasticTimoshenkoBeam",
            ele_tag,
            ni,
            nj,
            e_pa,
            g_pa,
            area_m2,
            iz_m4,
            avy_m2,
            1,
        )
        ele_nodes.append((ele_tag, ni, nj))

    ops.timeSeries("Linear", 1)
    ops.pattern("Plain", 1, 1)

    w_npm = -udl_knm * 1000.0
    for ele_tag, _, _ in ele_nodes:
        ops.eleLoad("-ele", ele_tag, "-type", "-beamUniform", w_npm)

    ops.constraints("Transformation")
    ops.numberer("RCM")
    ops.system("BandGeneral")
    ops.algorithm("Linear")
    ops.integrator("LoadControl", 1.0)
    ops.analysis("Static")

    ok = ops.analyze(1)
    if ok != 0:
        raise RuntimeError("OpenSees analysis failed.")

    ops.reactions()

    reactions = []
    for node in [1, elements_per_span + 1]:
        reactions.append(
            {
                "node": node,
                "x": node_x[node],
                "rx_kN": ops.nodeReaction(node, 1) / 1000.0,
                "ry_kN": ops.nodeReaction(node, 2) / 1000.0,
                "mz_kNm": ops.nodeReaction(node, 3) / 1000.0,
            }
        )

    deflection_curve = []
    max_abs_deflection_mm = 0.0
    for node, x in node_x.items():
        dy_mm = ops.nodeDisp(node, 2) * 1000.0
        deflection_curve.append({"x": x, "dy_mm": dy_mm})
        max_abs_deflection_mm = max(max_abs_deflection_mm, abs(dy_mm))

    shear_diagram = []
    max_shear_kn = 0.0

    for ele_tag, ni, nj in ele_nodes:
        forces = ops.eleForce(ele_tag)
        if len(forces) < 6:
            continue

        xi = node_x[ni]
        xj = node_x[nj]

        v_i = forces[1] / 1000.0
        v_j = -forces[4] / 1000.0

        shear_diagram.append({"x": xi, "value": v_i})
        shear_diagram.append({"x": xj, "value": v_j})

        max_shear_kn = max(max_shear_kn, abs(v_i), abs(v_j))

    shear_diagram.sort(key=lambda p: p["x"])
    deflection_curve.sort(key=lambda p: p["x"])

    moment_diagram = _build_parabolic_moment_diagram(
        span_m=span_m,
        udl_knm=udl_knm,
        elements_per_span=elements_per_span,
    )
    max_moment_knm = max(abs(point["value"]) for point in moment_diagram)

    return {
        "summary": {
            "maxShearKN": max_shear_kn,
            "maxMomentKNm": max_moment_knm,
            "maxDeflectionMm": max_abs_deflection_mm,
        },
        "reactions": reactions,
        "deflectionCurve": deflection_curve,
        "shearDiagram": shear_diagram,
        "momentDiagram": moment_diagram,
    }
