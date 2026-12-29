/**
 * BPI Wave 1 — lab report parsing.
 *
 * Text-based PDFs (and plain-text exports) from three formats are supported:
 *   synlab  — "Analyte                           value   unit      low - high"
 *   axa     — "Analyte: value unit (low - high)"
 *   gp      — "Analyte  value  unit  ref: low to high"
 *
 * Handwritten reports and scanned images are explicitly out of scope for v1;
 * they return an error telling the user to type the values manually.
 */

import { MARKERS, findMarker } from "./markers.js";

const NUMBER = /([<>]?\s*=?\s*-?\d+(?:\.\d+)?)/;
const UNIT = /([a-zA-Zµμ%][a-zA-Z0-9µμ%\/.\-^]*)/;
const UNIT_BLOCKLIST = new Set(["h", "l", "high", "low", "normal", "nh", "nl", "ref", "reference", "range"]);

function toNumber(token) {
  const t = String(token).replace(/[<>=]/g, "").trim();
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

export function detectLab(text) {
  const t = String(text || "").toLowerCase();
  if (/synlab\s*(hong\s*kong)?/.test(t) || /synlab/.test(t)) return "synlab";
  if (/axa\s*(health|hk|hong\s*kong)?/.test(t) || /\baxa\b/.test(t)) return "axa";
  if (/gp\s*private|private\s*clinic|family\s*clinic/.test(t)) return "gp";
  return "generic";
}

/** Parse a single line. Returns null when no known marker is present. */
export function parseLine(line) {
  const source = String(line || "").replace(/\s+/g, " ").trim();
  if (!source) return null;
  const lower = source.toLowerCase();
  const marker = findMarker(lower);
  if (!marker) return null;

  // Find where the marker label ends in this line. Try the longest alias first.
  const aliases = [marker.name, ...marker.aliases].map(a => a.toLowerCase()).sort((a, b) => b.length - a.length);
  let end = -1;
  for (const a of aliases) {
    const i = lower.indexOf(a);
    if (i >= 0) { end = i + a.length; break; }
  }
  if (end < 0) return null;
  let rest = source.slice(end).trimStart();
  // Drop a parenthetical suffix such as "(25-OH)" and any separator before the value.
  rest = rest.replace(/^\([^)]*\)\s*:?/, "");
  rest = rest.replace(/^[:|\-–—.]+\s*/, "");

  // Reject a line where we cannot find a number immediately after the marker label.
  let m = rest.match(NUMBER);
  if (!m) return null;
  const value = toNumber(m[1]);
  if (value === null) return null;
  rest = rest.slice(m[0].length).trim();

  // Optional unit — take the next token if it is not an H/L flag or a range keyword.
  let unit = null;
  const um = rest.match(UNIT);
  if (um && !UNIT_BLOCKLIST.has(um[1].toLowerCase()) && !/^\d/.test(um[1])) {
    unit = um[1].replace(/,$/, "");
    rest = rest.slice(um.index + um[0].length).trim();
  }

  // Optional report-supplied reference range: "30 - 100", "30 to 100", "(30-100)".
  const rm = rest.match(/(\d+(?:\.\d+)?)\s*(?:-|–|—|to)\s*(\d+(?:\.\d+)?)/i);
  let rangeLow = null, rangeHigh = null;
  if (rm) { rangeLow = Number(rm[1]); rangeHigh = Number(rm[2]); }
  // Optional flag supplied by the lab (we re-derive it, but keep the raw text).
  const flagMatch = rest.match(/\b(H|L|HIGH|LOW|N|NORMAL)\b/i);

  return {
    code: marker.code,
    label: marker.name,
    rawLabel: source.slice(0, end).trim(),
    value, unit: unit || marker.unit,
    rangeLow, rangeHigh,
    labFlag: flagMatch ? flagMatch[1].toUpperCase() : null,
    rawLine: source,
  };
}

/**
 * @param {string} text extracted text (PDF text layer or pasted plain text)
 * @param {{lab?: string}} [opts] force a lab parser; default is sniffing
 */
export function parseReportText(text, opts = {}) {
  const source = String(text || "").replace(/\r/g, "\n");
  const lab = opts.lab || detectLab(source);
  const results = [];
  const warnings = [];
  const seen = new Set();

  for (const line of source.split("\n")) {
    const parsed = parseLine(line);
    if (!parsed) continue;
    if (seen.has(parsed.code)) {
      warnings.push(`Duplicate ${parsed.label} line ignored: ${parsed.rawLine}`);
      continue;
    }
    seen.add(parsed.code);
    parsed.lab = lab;
    results.push(parsed);
  }

  if (!results.length) {
    warnings.push("No recognised biomarker values were found. This may be a scanned or handwritten report (out of scope for v1); enter the values manually.");
  }

  return { lab, results, warnings };
}

/** Extract text from a text-layer PDF. Scanned images/handwriting are rejected as out of scope. */
export async function parseReportPdf(bytes) {
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: bytes });
  try {
    const out = await parser.getText();
    const text = out && typeof out.text === "string" ? out.text : "";
    return parseReportText(text);
  } finally {
    if (typeof parser.destroy === "function") await parser.destroy();
  }
}

export { MARKERS };
