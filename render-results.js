export function formatNumber(value, decimals = 2) {
  if (!Number.isFinite(value)) return "-";
  return value.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

export function setTextById(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

export function setSummaryCardState(iconEl, statusEl, ratioEl, passed, utilizationPercent) {
  iconEl.classList.remove("fail");
  statusEl.classList.remove("fail");

  if (passed) {
    iconEl.textContent = "✓";
    statusEl.textContent = "OK";
  } else {
    iconEl.textContent = "!";
    iconEl.classList.add("fail");
    statusEl.textContent = "FAIL";
    statusEl.classList.add("fail");
  }

  ratioEl.textContent = `${formatNumber(utilizationPercent, 2)}%`;
}