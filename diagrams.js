function clearCanvas(ctx, canvas) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function fitCanvasToDisplay(canvas, ctx, baseWidth, baseHeight) {
  const dpr = window.devicePixelRatio || 1;
  const displayWidth = canvas.clientWidth || baseWidth;
  const displayHeight = canvas.clientHeight || baseHeight;

  canvas.width = Math.round(displayWidth * dpr);
  canvas.height = Math.round(displayHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  return { width: displayWidth, height: displayHeight };
}

function drawRoundedRect(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}

function drawArrow(context, x1, y1, x2, y2, color = "#111827", lineWidth = 2, headSize = 8) {
  const angle = Math.atan2(y2 - y1, x2 - x1);

  context.save();
  context.strokeStyle = color;
  context.fillStyle = color;
  context.lineWidth = lineWidth;

  context.beginPath();
  context.moveTo(x1, y1);
  context.lineTo(x2, y2);
  context.stroke();

  context.beginPath();
  context.moveTo(x2, y2);
  context.lineTo(
    x2 - headSize * Math.cos(angle - Math.PI / 6),
    y2 - headSize * Math.sin(angle - Math.PI / 6)
  );
  context.lineTo(
    x2 - headSize * Math.cos(angle + Math.PI / 6),
    y2 - headSize * Math.sin(angle + Math.PI / 6)
  );
  context.closePath();
  context.fill();
  context.restore();
}

function drawDimensionLineHorizontal(context, x1, x2, y, label) {
  context.save();
  context.strokeStyle = "#2f2f2f";
  context.fillStyle = "#2f2f2f";
  context.lineWidth = 1.4;
  context.font = "700 12px Arial";
  context.textAlign = "center";
  context.textBaseline = "bottom";

  context.beginPath();
  context.moveTo(x1, y - 5);
  context.lineTo(x1, y + 5);
  context.moveTo(x2, y - 5);
  context.lineTo(x2, y + 5);
  context.stroke();

  drawArrow(context, x1, y, x2, y, "#2f2f2f", 1.4, 6);
  drawArrow(context, x2, y, x1, y, "#2f2f2f", 1.4, 6);

  context.fillText(label, (x1 + x2) / 2, y - 7);
  context.restore();
}

function drawDimensionLineVertical(context, x, y1, y2, label) {
  context.save();
  context.strokeStyle = "#2f2f2f";
  context.fillStyle = "#2f2f2f";
  context.lineWidth = 1.4;
  context.font = "700 12px Arial";
  context.textAlign = "center";
  context.textBaseline = "middle";

  context.beginPath();
  context.moveTo(x - 5, y1);
  context.lineTo(x + 5, y1);
  context.moveTo(x - 5, y2);
  context.lineTo(x + 5, y2);
  context.stroke();

  drawArrow(context, x, y1, x, y2, "#2f2f2f", 1.4, 6);
  drawArrow(context, x, y2, x, y1, "#2f2f2f", 1.4, 6);

  context.translate(x - 14, (y1 + y2) / 2);
  context.rotate(-Math.PI / 2);
  context.fillText(label, 0, 0);
  context.restore();
}

function drawAxes(context, originX, originY) {
  const axisLength = 36;

  drawArrow(context, originX, originY, originX + axisLength, originY, "#3164ea", 2, 6);
  drawArrow(context, originX, originY, originX, originY - axisLength, "#14853f", 2, 6);

  context.save();
  context.font = "700 13px Arial";
  context.fillStyle = "#3164ea";
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillText("x", originX + axisLength + 4, originY);

  context.fillStyle = "#14853f";
  context.textAlign = "center";
  context.fillText("y", originX, originY - axisLength - 8);
  context.restore();
}

function drawLabelTag(context, x, y, text) {
  context.save();
  context.font = "700 14px Arial";
  context.textAlign = "center";
  context.textBaseline = "middle";

  const paddingX = 16;
  const textWidth = context.measureText(text).width;
  const tagWidth = textWidth + paddingX * 2;
  const tagHeight = 34;
  const radius = 8;

  context.fillStyle = "#ffffff";
  context.strokeStyle = "#cfd6dd";
  context.lineWidth = 1.5;

  drawRoundedRect(context, x - tagWidth / 2, y - tagHeight / 2, tagWidth, tagHeight, radius);
  context.fill();
  context.stroke();

  context.fillStyle = "#1f2937";
  context.fillText(text, x, y + 1);
  context.restore();

  return {
    left: x - tagWidth / 2,
    midY: y
  };
}

function drawGradeCallout(context, anchorX, anchorY, tagX, tagY, label) {
  const tag = drawLabelTag(context, tagX, tagY, label);

  context.save();
  context.strokeStyle = "#2b2f38";
  context.fillStyle = "#2b2f38";
  context.lineWidth = 1.6;

  context.beginPath();
  context.moveTo(anchorX, anchorY);
  context.lineTo(anchorX + 10, anchorY - 54);
  context.lineTo(tag.left, tag.midY);
  context.stroke();

  context.beginPath();
  context.arc(anchorX, anchorY, 3, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawTimberPattern(context, x, y, width, height) {
  context.save();
  context.strokeStyle = "rgba(139, 102, 59, 0.16)";
  context.lineWidth = Math.max(3, Math.min(width, height) * 0.03);

  const spacing = Math.max(20, Math.min(width, height) * 0.15);

  for (let offset = -height; offset < width + height; offset += spacing) {
    context.beginPath();
    context.moveTo(x + offset, y + height);
    context.lineTo(x + offset + height * 1.08, y);
    context.stroke();
  }

  context.restore();
}

function drawDiagramLabel(context, x, y, text, align = "left") {
  context.save();
  context.fillStyle = "#374151";
  context.font = "700 11px Arial";
  context.textAlign = align;
  context.textBaseline = "middle";
  context.fillText(text, x, y);
  context.restore();
}

function drawDiagramFrame(ctx, width, height, leftPad, rightPad, topPad, bottomPad, zeroY) {
  ctx.save();

  ctx.fillStyle = "#fcfcfc";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "#9ca3af";
  ctx.lineWidth = 1;

  ctx.beginPath();
  ctx.moveTo(leftPad, topPad);
  ctx.lineTo(leftPad, height - bottomPad);
  ctx.lineTo(width - rightPad, height - bottomPad);
  ctx.stroke();

  if (Number.isFinite(zeroY)) {
    ctx.beginPath();
    ctx.moveTo(leftPad, zeroY);
    ctx.lineTo(width - rightPad, zeroY);
    ctx.strokeStyle = "#d1d5db";
    ctx.stroke();
  }

  ctx.restore();
}

function normalizeDiagramPoints(points) {
  if (!Array.isArray(points)) return [];

  return points
    .map((p) => ({
      x: Number(p.x),
      value: Number(p.value)
    }))
    .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.value))
    .sort((a, b) => a.x - b.x);
}

function drawPolylineDiagram(canvas, points, options) {
  const ctx = canvas.getContext("2d");
  const dims = fitCanvasToDisplay(canvas, ctx, 760, 210);
  clearCanvas(ctx, canvas);

  const width = dims.width;
  const height = dims.height;

  const leftPad = 48;
  const rightPad = 18;
  const topPad = 18;
  const bottomPad = 22;

  const cleanPoints = normalizeDiagramPoints(points);

  if (cleanPoints.length < 2) {
    drawDiagramFrame(ctx, width, height, leftPad, rightPad, topPad, bottomPad, height / 2);
    drawDiagramLabel(ctx, width / 2, height / 2, "No diagram data", "center");
    return;
  }

  const minX = cleanPoints[0].x;
  const maxX = cleanPoints[cleanPoints.length - 1].x;
  const maxAbsValue = Math.max(...cleanPoints.map((p) => Math.abs(p.value)), 1e-9);

  const usableWidth = width - leftPad - rightPad;
  const usableHeight = height - topPad - bottomPad;
  const zeroY = topPad + usableHeight / 2;

  drawDiagramFrame(ctx, width, height, leftPad, rightPad, topPad, bottomPad, zeroY);

  const xScale = usableWidth / Math.max(maxX - minX, 1e-9);
  const yScale = (usableHeight * 0.42) / maxAbsValue;

  const toCanvasX = (x) => leftPad + (x - minX) * xScale;
  const toCanvasY = (value) => zeroY - value * yScale;

  ctx.save();
  ctx.strokeStyle = options.stroke || "#2fb673";
  ctx.fillStyle = options.fill || "rgba(47, 182, 115, 0.18)";
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.moveTo(toCanvasX(cleanPoints[0].x), zeroY);

  for (const point of cleanPoints) {
    ctx.lineTo(toCanvasX(point.x), toCanvasY(point.value));
  }

  ctx.lineTo(toCanvasX(cleanPoints[cleanPoints.length - 1].x), zeroY);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  for (let i = 0; i < cleanPoints.length; i += 1) {
    const point = cleanPoints[i];
    const cx = toCanvasX(point.x);
    const cy = toCanvasY(point.value);
    if (i === 0) {
      ctx.moveTo(cx, cy);
    } else {
      ctx.lineTo(cx, cy);
    }
  }
  ctx.stroke();
  ctx.restore();

  const maxPoint = cleanPoints.reduce((best, p) =>
    Math.abs(p.value) > Math.abs(best.value) ? p : best
  );

  drawDiagramLabel(
    ctx,
    toCanvasX(maxPoint.x),
    toCanvasY(maxPoint.value) + (maxPoint.value >= 0 ? -12 : 12),
    `${maxPoint.value.toFixed(2)} ${options.unit}`,
    "center"
  );

  drawDiagramLabel(ctx, leftPad - 10, zeroY, "0", "right");
  drawDiagramLabel(ctx, leftPad, height - 8, `${minX.toFixed(2)}`, "center");
  drawDiagramLabel(ctx, width - rightPad, height - 8, `${maxX.toFixed(2)} m`, "right");
}

export function drawBeamSection(canvas, grade, widthMm, depthMm) {
  const ctx = canvas.getContext("2d");
  const dims = fitCanvasToDisplay(canvas, ctx, 980, 300);
  clearCanvas(ctx, canvas);

  const displayWidth = dims.width;
  const displayHeight = dims.height;

  ctx.fillStyle = "#f7f8fa";
  ctx.fillRect(0, 0, displayWidth, displayHeight);

  if (!Number.isFinite(widthMm) || !Number.isFinite(depthMm) || widthMm <= 0 || depthMm <= 0) {
    ctx.save();
    ctx.fillStyle = "#6b7280";
    ctx.font = "600 15px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Enter valid beam dimensions to draw the section.", displayWidth / 2, displayHeight / 2);
    ctx.restore();
    return;
  }

  const padding = { top: 18, right: 210, bottom: 68, left: 78 };
  const availableWidth = displayWidth - padding.left - padding.right;
  const availableHeight = displayHeight - padding.top - padding.bottom;
  const scale = Math.min(availableWidth / widthMm, availableHeight / depthMm);

  const rectWidth = widthMm * scale;
  const rectHeight = depthMm * scale;
  const rectX = padding.left + (availableWidth - rectWidth) / 2;
  const rectY = padding.top + (availableHeight - rectHeight) / 2 - 10;

  drawRoundedRect(ctx, rectX, rectY, rectWidth, rectHeight, 1);
  ctx.save();
  ctx.fillStyle = "#e1c98f";
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  drawRoundedRect(ctx, rectX, rectY, rectWidth, rectHeight, 1);
  ctx.clip();
  drawTimberPattern(ctx, rectX, rectY, rectWidth, rectHeight);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = "#c3945f";
  ctx.lineWidth = 2.2;
  drawRoundedRect(ctx, rectX, rectY, rectWidth, rectHeight, 1);
  ctx.stroke();
  ctx.restore();

  drawDimensionLineVertical(ctx, rectX - 18, rectY, rectY + rectHeight, `${depthMm.toFixed(0)} mm`);
  drawDimensionLineHorizontal(ctx, rectX, rectX + rectWidth, rectY + rectHeight + 30, `${widthMm.toFixed(0)} mm`);

  const axisOriginX = rectX + rectWidth * 0.5;
  const axisOriginY = rectY + rectHeight * 0.54;
  drawAxes(ctx, axisOriginX, axisOriginY);

  const gradeAnchorX = rectX + rectWidth * 0.56;
  const gradeAnchorY = rectY + rectHeight * 0.22;
  const gradeTagX = rectX + rectWidth + 80;
  const gradeTagY = rectY + 28;

  drawGradeCallout(ctx, gradeAnchorX, gradeAnchorY, gradeTagX, gradeTagY, grade.display || "-");
}

export function drawShearDiagram(canvas, data) {
  if (Array.isArray(data)) {
    drawPolylineDiagram(canvas, data, {
      stroke: "#2fb673",
      fill: "rgba(47, 182, 115, 0.18)",
      unit: "kN"
    });
    return;
  }

  const vmax = Number(data) || 0;
  const points = [
    { x: 0, value: vmax },
    { x: 1, value: -vmax }
  ];
  drawPolylineDiagram(canvas, points, {
    stroke: "#2fb673",
    fill: "rgba(47, 182, 115, 0.18)",
    unit: "kN"
  });
}

export function drawMomentDiagram(canvas, data) {
  if (Array.isArray(data)) {
    drawPolylineDiagram(canvas, data, {
      stroke: "#2fb673",
      fill: "rgba(47, 182, 115, 0.18)",
      unit: "kN·m"
    });
    return;
  }

  const mmax = Number(data) || 0;
  const points = [
    { x: 0, value: 0 },
    { x: 0.5, value: mmax },
    { x: 1, value: 0 }
  ];
  drawPolylineDiagram(canvas, points, {
    stroke: "#2fb673",
    fill: "rgba(47, 182, 115, 0.18)",
    unit: "kN·m"
  });
}