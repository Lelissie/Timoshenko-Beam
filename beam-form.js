import { drawBeamSection, drawShearDiagram, drawMomentDiagram } from "./diagrams.js";
import { setSummaryCardState, setTextById, formatNumber } from "./render-results.js";
import { activateTab } from "./tabs.js";

const form = document.getElementById("beamForm");
const errorBox = document.getElementById("errorBox");

const gradeSelect = document.getElementById("grade");
const supplierSelect = document.getElementById("supplier");
const spanInput = document.getElementById("span");
const designLoadInput = document.getElementById("designLoad");
const widthInput = document.getElementById("width");
const depthInput = document.getElementById("depth");
const deflectionLimitInput = document.getElementById("deflectionLimit");
const elementsPerSpanInput = document.getElementById("elementsPerSpan");

const tabButtons = Array.from(document.querySelectorAll(".tab-button"));
const tabPanels = Array.from(document.querySelectorAll(".tab-panel"));

const beamCanvas = document.getElementById("beamCanvas");
const shearDiagramCanvas = document.getElementById("shearDiagramCanvas");
const momentDiagramCanvas = document.getElementById("momentDiagramCanvas");

const summaryEls = {
  bendingIcon: document.getElementById("summaryBendingIcon"),
  bendingStatus: document.getElementById("summaryBendingStatus"),
  bendingRatio: document.getElementById("summaryBendingRatio"),
  shearIcon: document.getElementById("summaryShearIcon"),
  shearStatus: document.getElementById("summaryShearStatus"),
  shearRatio: document.getElementById("summaryShearRatio"),
  deflectionIcon: document.getElementById("summaryDeflectionIcon"),
  deflectionStatus: document.getElementById("summaryDeflectionStatus"),
  deflectionRatio: document.getElementById("summaryDeflectionRatio"),
  overallBanner: document.getElementById("overallSummaryBanner")
};

const defaultValues = {
  supplier: "manual",
  grade: "GL24c",
  span: 5.0,
  designLoad: 4.0,
  width: 200,
  depth: 400,
  deflectionLimit: 240,
  elementsPerSpan: 20
};

// Cache the last successful result so diagrams can be redrawn on resize.
let lastResult = null;

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}

function hideError() {
  errorBox.textContent = "";
  errorBox.classList.add("hidden");
}

function parseApiError(payload, fallback = "Calculation failed.") {
  if (!payload) return fallback;

  if (typeof payload.detail === "string") {
    return payload.detail;
  }

  if (Array.isArray(payload.detail)) {
    return payload.detail
      .map((item) => {
        if (typeof item === "string") return item;
        const path = Array.isArray(item.loc) ? item.loc.join(".") : "field";
        return `${path}: ${item.msg || "Invalid value"}`;
      })
      .join(" | ");
  }

  if (typeof payload.error === "string") {
    return payload.error;
  }

  return fallback;
}

function getInputs() {
  return {
    supplier: supplierSelect.value,
    gradeKey: gradeSelect.value,
    spansM: [parseFloat(spanInput.value)],
    widthMm: parseFloat(widthInput.value),
    depthMm: parseFloat(depthInput.value),
    deflectionRatio: parseFloat(deflectionLimitInput.value),
    udlLoads: [
      {
        spanIndex: 0,
        wKNm: parseFloat(designLoadInput.value)
      }
    ],
    pointLoads: [],
    // Read from the DOM input — do not hardcode.
    elementsPerSpan: parseInt(elementsPerSpanInput.value, 10) || defaultValues.elementsPerSpan
  };
}

function resetOutputs() {
  document.querySelectorAll(".result-value, .mini-param-value, .kv-val, td[id], .status-ratio").forEach((el) => {
    el.textContent = "-";
  });

  summaryEls.overallBanner.classList.remove("pass", "fail");
  summaryEls.overallBanner.classList.add("neutral");
  summaryEls.overallBanner.textContent = "Overall result: waiting for calculation";
}

async function loadGrades() {
  try {
    const response = await fetch("/api/materials/grades");

    if (!response.ok) {
      throw new Error(`Failed to load grades. HTTP ${response.status}`);
    }

    const grades = await response.json();

    if (!Array.isArray(grades) || grades.length === 0) {
      throw new Error("No grades were returned from the backend.");
    }

    gradeSelect.innerHTML = grades
      .map((grade) => `<option value="${grade.code}">${grade.display}</option>`)
      .join("");

    gradeSelect.value = defaultValues.grade;
  } catch (error) {
    showError(error.message);
    console.error("Grade loading error:", error);
  }
}

function setLoadCaseCells(text) {
  const bendLoadCaseEl = document.getElementById("bendLoadCase");
  const shearLoadCaseEl = document.getElementById("shearLoadCase");

  if (bendLoadCaseEl) bendLoadCaseEl.textContent = text;
  if (shearLoadCaseEl) shearLoadCaseEl.textContent = text;
}

function formatReactions(reactions) {
  if (!Array.isArray(reactions) || reactions.length === 0) return "-";
  return reactions
    .map((r) => `x=${formatNumber(r.x, 2)} m: ${formatNumber(r.ry_kN, 2)} kN`)
    .join("; ");
}

function updateSummary(result) {
  const { design, deflection } = result;

  setSummaryCardState(
    summaryEls.bendingIcon,
    summaryEls.bendingStatus,
    summaryEls.bendingRatio,
    design.bendingPass,
    design.bendingUtilization
  );

  setSummaryCardState(
    summaryEls.shearIcon,
    summaryEls.shearStatus,
    summaryEls.shearRatio,
    design.shearPass,
    design.shearUtilization
  );

  setSummaryCardState(
    summaryEls.deflectionIcon,
    summaryEls.deflectionStatus,
    summaryEls.deflectionRatio,
    deflection.pass,
    deflection.utilization
  );

  const overallPass = design.bendingPass && design.shearPass && deflection.pass;
  summaryEls.overallBanner.classList.remove("pass", "fail", "neutral");
  summaryEls.overallBanner.classList.add(overallPass ? "pass" : "fail");
  summaryEls.overallBanner.textContent = overallPass
    ? "Overall result: Section Passes"
    : "Overall result: Section Fails";
}

function updateProperties(section) {
  // All material properties are accessed via section.grade to avoid
  // relying on the removed redundant top-level keys.
  setTextById("propGrade", section.grade.display);
  setTextById("propWidth", `${formatNumber(section.widthMm, 0)} mm`);
  setTextById("propDepth", `${formatNumber(section.depthMm, 0)} mm`);
  setTextById("propArea", `${formatNumber(section.area, 0)} mm²`);
  setTextById("propZ", `${formatNumber(section.Z, 0)} mm³`);
  setTextById("propI", `${formatNumber(section.I, 0)} mm⁴`);
  setTextById("propFmK", `${formatNumber(section.grade.fm_k, 2)} MPa`);
  setTextById("propFvK", `${formatNumber(section.grade.fv_k, 2)} MPa`);
  setTextById("propE", `${formatNumber(section.grade.E, 0)} MPa`);
  setTextById("propG", `${formatNumber(section.grade.G, 0)} MPa`);
  setTextById("propKappa", `${formatNumber(section.grade.kappa, 2)}`);
  setTextById("propEI", `${formatNumber(section.EI, 2)} N·mm²`);
  setTextById("propGA", `${formatNumber(section.GA, 2)} N`);
}

function updateAnalysis(result) {
  const { inputs, analysis } = result;

  setTextById("analysisSpan", `${formatNumber(inputs.spansM[0], 2)} m`);
  setTextById("analysisLoad", `${formatNumber(inputs.udlLoads[0].wKNm, 2)} kN/m`);
  setTextById("analysisShear", `${formatNumber(analysis.maxShearKN, 2)} kN`);
  setTextById("analysisMoment", `${formatNumber(analysis.maxMomentKNm, 2)} kN·m`);
  setTextById("analysisReactions", formatReactions(analysis.reactions));
}

function updateDeflection(deflection) {
  setTextById("deflectionLimitResult", `L/${formatNumber(deflection.limitRatio, 0)}`);
  setTextById("deflectionResult", `${formatNumber(deflection.deflectionMm, 2)} mm`);
  setTextById("allowableDeflectionResult", `${formatNumber(deflection.allowableDeflectionMm, 2)} mm`);
  setTextById("deflectionUtilization", `${formatNumber(deflection.utilization, 2)} %`);
}

function updateDesign(result) {
  const { inputs, section, analysis, design } = result;
  const loadLabel = `${formatNumber(inputs.udlLoads[0].wKNm, 2)} kN/m`;

  setLoadCaseCells(loadLabel);

  setTextById("bendKsys", formatNumber(design.designFactors.ksys, 2));
  setTextById("bendGammaM", formatNumber(design.designFactors.gammaM, 2));
  setTextById("bendKh", formatNumber(design.designFactors.kh, 2));
  setTextById("bendW", formatNumber(section.Z, 2));
  setTextById("bendFmk", formatNumber(section.grade.fm_k, 2));
  setTextById("bendKmod", formatNumber(design.designFactors.kmod, 2));
  setTextById("bendFmd", formatNumber(design.fmd, 2));
  setTextById("bendMmax", formatNumber(analysis.maxMomentKNm, 2));
  setTextById("bendSigma", formatNumber(design.bendingStress, 2));
  setTextById("bendUtil", `${formatNumber(design.bendingUtilization, 2)}%`);

  setTextById("shearKsys", formatNumber(design.designFactors.ksys, 2));
  setTextById("shearKcr", formatNumber(design.designFactors.kcr, 2));
  setTextById("shearGammaM", formatNumber(design.designFactors.gammaM, 2));
  setTextById("shearFvk", formatNumber(section.grade.fv_k, 2));
  setTextById("shearKmod", formatNumber(design.designFactors.kmod, 2));
  setTextById("shearFvd", formatNumber(design.fvd, 2));
  setTextById("shearVmax", formatNumber(analysis.maxShearKN, 2));
  setTextById("shearTau", formatNumber(design.shearStress, 2));
  setTextById("shearUtil", `${formatNumber(design.shearUtilization, 2)}%`);
}

function updateDiagrams(result) {
  const { section, analysis } = result;

  drawBeamSection(beamCanvas, section.grade, section.widthMm, section.depthMm);
  drawShearDiagram(shearDiagramCanvas, analysis.shearDiagram || []);
  drawMomentDiagram(momentDiagramCanvas, analysis.momentDiagram || []);
}

function updateUI(result) {
  updateSummary(result);
  updateProperties(result.section);
  updateAnalysis(result);
  updateDeflection(result.deflection);
  updateDesign(result);
  updateDiagrams(result);
}

async function calculateBeam() {
  hideError();

  try {
    const payload = getInputs();

    if (!Number.isFinite(payload.spansM[0]) || payload.spansM[0] <= 0) {
      throw new Error("Please enter a valid span.");
    }

    if (!Number.isFinite(payload.udlLoads[0].wKNm) || payload.udlLoads[0].wKNm <= 0) {
      throw new Error("Please enter a valid design load.");
    }

    const response = await fetch("/api/calculate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(parseApiError(result, `Calculation failed. HTTP ${response.status}`));
    }

    lastResult = result;
    updateUI(result);
  } catch (error) {
    lastResult = null;
    resetOutputs();
    showError(error.message);
    drawBeamSection(beamCanvas, { display: "-" }, Number(widthInput.value), Number(depthInput.value));
    console.error("Calculation error:", error);
  }
}

function resetForm() {
  supplierSelect.value = defaultValues.supplier;
  gradeSelect.value = defaultValues.grade;
  spanInput.value = defaultValues.span;
  designLoadInput.value = defaultValues.designLoad;
  widthInput.value = defaultValues.width;
  depthInput.value = defaultValues.depth;
  deflectionLimitInput.value = defaultValues.deflectionLimit;
  elementsPerSpanInput.value = defaultValues.elementsPerSpan;
}

function bindEvents() {
  tabButtons.forEach((button) => {
    button.addEventListener("click", () => activateTab(tabButtons, tabPanels, button.dataset.tab));
  });

  // All inputs that should trigger an automatic recalculation, including
  // elementsPerSpan so that changing it takes effect immediately.
  [
    gradeSelect,
    spanInput,
    designLoadInput,
    widthInput,
    depthInput,
    deflectionLimitInput,
    elementsPerSpanInput
  ].forEach((input) => {
    input.addEventListener("input", calculateBeam);
    input.addEventListener("change", calculateBeam);
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    calculateBeam();
  });

  // On resize, redraw both the section view and the SFD/BMD canvases so
  // all diagrams remain correctly scaled at any window size.
  window.addEventListener("resize", () => {
    const width = Number(widthInput.value);
    const depth = Number(depthInput.value);

    if (Number.isFinite(width) && Number.isFinite(depth) && width > 0 && depth > 0) {
      drawBeamSection(
        beamCanvas,
        { display: gradeSelect.options[gradeSelect.selectedIndex]?.text || "-" },
        width,
        depth
      );
    }

    if (lastResult) {
      drawShearDiagram(shearDiagramCanvas, lastResult.analysis.shearDiagram || []);
      drawMomentDiagram(momentDiagramCanvas, lastResult.analysis.momentDiagram || []);
    }
  });
}

async function init() {
  await loadGrades();
  resetForm();
  bindEvents();
  await calculateBeam();
}

init();
