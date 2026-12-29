/** BPI Wave 1 — the analysis pipeline used by the UI and the API. */

import { DISCLOSURE, MARKERS } from "./markers.js";
import { parseReportText } from "./parse.js";
import { normalizeReport } from "./normalize.js";
import { GOALS, goalMarkers, goalCoverage } from "./goals.js";
import { evaluateRiskGates, clinicianReferralTriggers } from "./gates.js";
import { buildRecommendations, TIERS } from "./rules.js";

export const BPI_VERSION = "0.1.0-beta";

/**
 * @param {object} input
 * @param {'performance'|'longevity'|'hormonal'|'recovery'} input.goal
 * @param {object} input.person {age, sex, pregnant, breastfeeding, chronicKidneyDisease, anticoagulant, tryingToConceive}
 * @param {string|object} input.report  report text, or the parsed report shape
 * @param {string} [input.lab] override lab sniffing
 */
export function analyze({ goal, person = {}, report, lab } = {}) {
  if (!GOALS[goal]) throw new Error("Unknown goal. Choose performance, longevity, hormonal or recovery.");
  const parsed = typeof report === "string"
    ? parseReportText(report, lab ? { lab } : {})
    : report || { results: [], warnings: [] };
  const norm = normalizeReport(parsed, { sex: person.sex });
  const results = norm.results;
  const gates = evaluateRiskGates(person, results);
  const referrals = clinicianReferralTriggers(results);
  const coverage = goalCoverage(goal, results);
  const blocked = gates.length > 0 || referrals.length > 0;
  const recommendations = blocked ? [] : buildRecommendations(results, goalMarkers(goal));

  return {
    version: BPI_VERSION,
    generatedAt: new Date().toISOString(),
    goal,
    goalLabel: GOALS[goal].label,
    lab: parsed.lab || "generic",
    results,
    abnormal: results.filter(r => r.flag === "low" || r.flag === "high").length,
    coverage,
    riskGates: gates.map(g => ({ id: g.id, title: g.title, message: g.message })),
    clinicianReferral: referrals.length > 0,
    clinicianReferralTriggers: referrals,
    recommendations,
    blocked,
    tiers: TIERS,
    warnings: norm.warnings,
    disclosure: DISCLOSURE,
    notClinicalAdvice: true,
    reviewStatus: "DRAFT_RULE_SET_PENDING_CLINICAL_REVIEW",
  };
}

export { DISCLOSURE, MARKERS, GOALS };
