/**
 * LifeScan VERLIRA — Biomarker Panel Intelligence (BPI), Wave 1.
 *
 * DRAFT CLINICAL LOGIC — NOT YET REVIEWED BY A CLINICIAN.
 * The reference intervals below are illustrative defaults used to develop the
 * rule engine. They are NOT a substitute for the range printed on a lab report
 * or for a lab's validated range sheet. Where a report supplies its own range,
 * that range takes precedence (see normalize.js).
 *
 * Build: LSC-13169 / spec: LSC-141-BIOMARKER-SPEC
 */

export const DISCLOSURE =
  "VERLIRA Biomarker Panel Intelligence is an information tool, not a medical diagnosis, prescription or treatment plan. " +
  "It cannot tell you whether a symptom is serious. Always discuss abnormal results and any supplement, peptide or medication with a qualified clinician.";

export const MARKERS = Object.freeze({
  vitamin_d: {
    code: "vitamin_d", name: "25-OH Vitamin D", unit: "ng/mL",
    aliases: ["25-oh vitamin d", "25 oh vitamin d", "25-hydroxy vitamin d", "vitamin d", "25ohd"],
    range: [30, 100],
  },
  ferritin: {
    code: "ferritin", name: "Ferritin", unit: "ng/mL",
    aliases: ["ferritin"],
    rangeBySex: { male: [30, 400], female: [15, 150] },
  },
  b12: {
    code: "b12", name: "Vitamin B12", unit: "pg/mL",
    aliases: ["vitamin b12", "b12", "cobalamin"],
    range: [200, 900],
  },
  folate: {
    code: "folate", name: "Folate", unit: "ng/mL",
    aliases: ["folate", "folic acid"],
    range: [3, 20],
  },
  tsh: {
    code: "tsh", name: "TSH", unit: "mIU/L",
    aliases: ["tsh", "thyroid stimulating hormone", "thyroid-stimulating hormone"],
    range: [0.4, 4.0],
  },
  ft4: {
    code: "ft4", name: "Free T4", unit: "pmol/L",
    aliases: ["free t4", "ft4", "free thyroxine"],
    range: [12, 22],
  },
  ft3: {
    code: "ft3", name: "Free T3", unit: "pmol/L",
    aliases: ["free t3", "ft3", "free triiodothyronine"],
    range: [3.1, 6.8],
  },
  hba1c: {
    code: "hba1c", name: "HbA1c", unit: "%",
    aliases: ["hba1c", "hemoglobin a1c", "haemoglobin a1c"],
    range: [4.0, 5.6],
  },
  glucose: {
    code: "glucose", name: "Fasting glucose", unit: "mmol/L",
    aliases: ["fasting glucose", "glucose", "fasting blood sugar"],
    range: [3.9, 5.6],
  },
  ldl: {
    code: "ldl", name: "LDL cholesterol", unit: "mmol/L",
    aliases: ["ldl cholesterol", "ldl-c", "ldl"],
    range: [0, 3.0],
  },
  apob: {
    code: "apob", name: "Apolipoprotein B", unit: "g/L",
    aliases: ["apolipoprotein b", "apo b", "apob"],
    range: [0, 1.0],
  },
  hdl: {
    code: "hdl", name: "HDL cholesterol", unit: "mmol/L",
    aliases: ["hdl cholesterol", "hdl-c", "hdl"],
    range: [1.0, 3.0],
  },
  triglycerides: {
    code: "triglycerides", name: "Triglycerides", unit: "mmol/L",
    aliases: ["triglycerides", "triglyceride"],
    range: [0, 1.7],
  },
  hscrp: {
    code: "hscrp", name: "hs-CRP", unit: "mg/L",
    aliases: ["hs-crp", "hscrp", "high-sensitivity c-reactive protein", "high sensitivity c reactive protein"],
    range: [0, 3.0],
  },
  alt: {
    code: "alt", name: "ALT", unit: "U/L",
    aliases: ["alt", "alanine aminotransferase"],
    range: [7, 56],
  },
  ast: {
    code: "ast", name: "AST", unit: "U/L",
    aliases: ["ast", "aspartate aminotransferase"],
    range: [10, 40],
  },
  creatinine: {
    code: "creatinine", name: "Creatinine", unit: "umol/L",
    aliases: ["creatinine"],
    range: [45, 90],
  },
  egfr: {
    code: "egfr", name: "eGFR", unit: "mL/min/1.73m2",
    aliases: ["egfr", "estimated glomerular filtration rate", "gfr"],
    range: [90, 200],
  },
  testosterone_total: {
    code: "testosterone_total", name: "Total testosterone", unit: "nmol/L",
    aliases: ["total testosterone", "testosterone (total)", "testosterone total", "testosterone"],
    rangeBySex: { male: [12, 30], female: [0.5, 2.4] },
  },
  shbg: {
    code: "shbg", name: "SHBG", unit: "nmol/L",
    aliases: ["shbg", "sex hormone binding globulin", "sex hormone-binding globulin"],
    range: [20, 70],
  },
  zinc: {
    code: "zinc", name: "Zinc", unit: "umol/L",
    aliases: ["zinc"],
    range: [11, 24],
  },
  magnesium: {
    code: "magnesium", name: "Magnesium", unit: "mmol/L",
    aliases: ["magnesium"],
    range: [0.75, 0.95],
  },
  homocysteine: {
    code: "homocysteine", name: "Homocysteine", unit: "umol/L",
    aliases: ["homocysteine"],
    range: [5, 15],
  },
});

export const MARKER_ORDER = Object.keys(MARKERS);

export function normaliseMarkerName(name) {
  return String(name || "").toLowerCase().replace(/\s+/g, " ").trim();
}

/** Find a catalogue marker from a label found in a lab report. */
export function findMarker(label) {
  const n = normaliseMarkerName(label);
  if (!n) return null;
  // Exact/alias containment. Prefer the longest alias to avoid e.g. "t3" matching inside another word.
  let best = null;
  for (const marker of Object.values(MARKERS)) {
    for (const alias of [marker.name, ...marker.aliases]) {
      const a = normaliseMarkerName(alias);
      if (a && n.includes(a) && (!best || a.length > best.aliasLength)) best = { marker, aliasLength: a.length };
    }
  }
  return best ? best.marker : null;
}

/**
 * Illustrative reference interval. A report-supplied range always wins in normalize.js.
 * Sex-specific markers fall back to the union of the bounded range if sex is unknown.
 */
export function defaultRange(marker, sex) {
  if (marker.rangeBySex) {
    if (sex && marker.rangeBySex[sex]) {
      const [low, high] = marker.rangeBySex[sex];
      return { low, high };
    }
    const ranges = Object.values(marker.rangeBySex);
    return { low: Math.min(...ranges.map(r => r[0])), high: Math.max(...ranges.map(r => r[1])) };
  }
  const [low, high] = marker.range;
  return { low, high };
}
