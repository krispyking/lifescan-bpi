/** BPI Wave 1 — put parsed lab results into the internal shape and flag them. */

import { MARKERS, defaultRange } from "./markers.js";

export function flagFor(value, range) {
  if (!Number.isFinite(value) || !range || !Number.isFinite(range.low) || !Number.isFinite(range.high)) return "unknown";
  if (value < range.low) return "low";
  if (value > range.high) return "high";
  return "normal";
}

function deviationPct(value, range, flag) {
  if (flag === "low" && range.low > 0) return Math.round(((range.low - value) / range.low) * 1000) / 10;
  if (flag === "high" && range.high > 0) return Math.round(((value - range.high) / range.high) * 1000) / 10;
  return 0;
}

/**
 * Normalise one parsed row.
 * Report-supplied ranges win; the illustrative catalogue range is a fallback only.
 */
export function normalizeResult(row, ctx = {}) {
  const marker = MARKERS[row.code];
  if (!marker) return { ...row, flag: "unknown", rangeSource: "none", deviationPct: 0 };
  const hasReportRange = Number.isFinite(row.rangeLow) && Number.isFinite(row.rangeHigh)
    && row.rangeHigh > row.rangeLow && row.rangeLow >= 0;
  const range = hasReportRange
    ? { low: row.rangeLow, high: row.rangeHigh }
    : defaultRange(marker, ctx.sex);
  const flag = flagFor(row.value, range);
  const unitMismatch = Boolean(row.unit && row.unit.toLowerCase() !== marker.unit.toLowerCase())
    && !(row.unit === "µg/L" && marker.unit === "ng/mL");
  return {
    ...row,
    name: marker.name,
    flag,
    range,
    rangeSource: hasReportRange ? "report" : "catalogue_default",
    deviationPct: deviationPct(row.value, range, flag),
    unitWarning: unitMismatch ? `Report unit ${row.unit} differs from the catalogue unit ${marker.unit}; the value was not converted — confirm the unit.` : null,
  };
}

export function normalizeReport(parsed, ctx = {}) {
  const rows = Array.isArray(parsed) ? parsed : parsed.results || [];
  const warnings = [...((Array.isArray(parsed) ? [] : parsed.warnings) || [])];
  const results = rows.map(r => normalizeResult(r, ctx));
  for (const r of results) if (r.unitWarning) warnings.push(r.unitWarning);
  return { results, warnings };
}
