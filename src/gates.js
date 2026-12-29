/** BPI Wave 1 — contraindication gates and clinician-referral triggers.
 *
 * These are safety interrupts, not diagnoses. Draft rule set: clinical review
 * by the named reviewer is required before any user-facing launch.
 */

export const RISK_GATES = Object.freeze({
  pregnancy: {
    id: "pregnancy",
    title: "Pregnancy or breastfeeding",
    message: "Supplement and peptide suggestions are paused. Speak with your obstetric or maternity clinician before taking anything.",
  },
  minor: {
    id: "minor",
    title: "Under 18",
    message: "This beta is for adults. A parent or guardian's clinician should review any result for someone under 18.",
  },
  renal: {
    id: "renal",
    title: "Kidney condition",
    message: "A kidney condition or low eGFR changes how supplements are handled. A clinician should review this panel first.",
  },
  anticoagulant: {
    id: "anticoagulant",
    title: "On a blood thinner",
    message: "Some supplements interact with anticoagulants. Do not start anything — ask your prescriber or pharmacist to review this first.",
  },
  planningPregnancy: {
    id: "planningPregnancy",
    title: "Trying to conceive",
    message: "Talk to your clinician before starting or changing any supplement or peptide while trying to conceive.",
  },
});

/**
 * @param {{age?:number, pregnant?:boolean, breastfeeding?:boolean, chronicKidneyDisease?:boolean, anticoagulant?:boolean, tryingToConceive?:boolean}} person
 * @param {Array<{code:string,value:number}>} [results]
 */
export function evaluateRiskGates(person = {}, results = []) {
  const out = [];
  if (person.pregnant || person.breastfeeding) out.push(RISK_GATES.pregnancy);
  if (Number.isFinite(person.age) && person.age < 18) out.push(RISK_GATES.minor);
  if (person.tryingToConceive) out.push(RISK_GATES.planningPregnancy);
  if (person.chronicKidneyDisease) out.push(RISK_GATES.renal);
  if (person.anticoagulant) out.push(RISK_GATES.anticoagulant);
  // An eGFR below 45 is also a hard stop for self-directed supplement suggestions.
  const egfr = results.find(r => r.code === "egfr");
  if (egfr && Number.isFinite(egfr.value) && egfr.value < 45 && !out.some(g => g.id === "renal")) out.push(RISK_GATES.renal);
  return out;
}

/**
 * Values far outside a report range need a person, not a product recommendation.
 * These thresholds are conservative review triggers for the beta — not clinical
 * cut-offs and not an emergency service.
 */
export function clinicianReferralTriggers(results = []) {
  const out = [];
  const by = Object.fromEntries(results.map(r => [r.code, r]));
  if (by.egfr && by.egfr.value < 30) out.push({ code: "egfr", reason: "eGFR < 30 mL/min/1.73m² — arrange clinician review." });
  if (by.hba1c && by.hba1c.value >= 9.0) out.push({ code: "hba1c", reason: "HbA1c ≥ 9.0% — arrange clinician review." });
  if (by.glucose && (by.glucose.value >= 13.9 || by.glucose.value <= 2.8)) out.push({ code: "glucose", reason: "Glucose is outside the urgent-review band — contact a clinician." });
  if (by.tsh && (by.tsh.value < 0.1 || by.tsh.value > 10)) out.push({ code: "tsh", reason: "TSH is outside the review band — arrange clinician review." });
  if (by.alt && by.alt.value > 168) out.push({ code: "alt", reason: "ALT is more than 3× the usual upper limit — arrange clinician review." });
  if (by.hscrp && by.hscrp.value > 10) out.push({ code: "hscrp", reason: "hs-CRP > 10 mg/L — arrange clinician review." });
  return out;
}
