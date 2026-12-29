/**
 * BPI Wave 1 — evidence-tier rule set (DRAFT FOR CLINICAL REVIEW).
 *
 * The output is a list of things to discuss with a clinician, not a prescription
 * or a diagnosis. No dose is given. No supplement or peptide is sold here.
 *
 * Tier 1 — established follow-up: the finding is a standard item for clinical review.
 * Tier 2 — emerging: reasonable to discuss; the evidence is less settled.
 * Tier 3 — exploratory: background context only; not a treatment recommendation.
 */

export const TIERS = Object.freeze({
  1: { id: 1, label: "Tier 1 — established follow-up" },
  2: { id: 2, label: "Tier 2 — worth a clinical conversation" },
  3: { id: 3, label: "Tier 3 — exploratory context only" },
});

const R = (id, code, flag, tier, title, talk) => ({ id, code, flag, tier, title, talk });

export const RECOMMENDATION_RULES = Object.freeze([
  R("vitamin_d_low", "vitamin_d", "low", 1, "Discuss your vitamin D result",
    "Ask whether to repeat the test and whether a vitamin D supplement is appropriate for you, at what dose, and when to re-test."),
  R("ferritin_low", "ferritin", "low", 1, "Discuss low iron stores",
    "Ask your clinician about iron studies and the cause of low ferritin before taking iron. Iron can be harmful if not indicated."),
  R("ferritin_high", "ferritin", "high", 1, "Discuss a high ferritin result",
    "High ferritin can have several causes. Ask your clinician what further testing, if any, is needed."),
  R("b12_low", "b12", "low", 1, "Discuss low vitamin B12",
    "Ask about further testing and replacement. B12 deficiency can need a clinician's diagnosis and monitoring."),
  R("folate_low", "folate", "low", 1, "Discuss low folate",
    "Ask your clinician whether folate testing should be repeated and whether supplementation is appropriate."),
  R("tsh_high", "tsh", "high", 1, "Discuss a high TSH",
    "A high TSH can reflect an underactive thyroid. Ask about repeat thyroid function tests and clinical assessment."),
  R("tsh_low", "tsh", "low", 1, "Discuss a low TSH",
    "A low TSH can reflect an overactive thyroid. Ask for clinical review and repeat thyroid function tests."),
  R("ft4_high", "ft4", "high", 1, "Discuss a high free T4",
    "Ask your clinician to review this together with TSH and your symptoms."),
  R("ft4_low", "ft4", "low", 1, "Discuss a low free T4",
    "Ask your clinician to review this together with TSH and your symptoms."),
  R("hba1c_high", "hba1c", "high", 1, "Discuss your HbA1c result",
    "Ask about glucose testing, cardiovascular risk review and the next step for you."),
  R("glucose_high", "glucose", "high", 1, "Discuss your fasting glucose",
    "Ask whether the test should be repeated and what follow-up is appropriate."),
  R("ldl_high", "ldl", "high", 1, "Discuss LDL cholesterol",
    "Ask about your overall cardiovascular risk and whether cholesterol-lowering treatment is indicated for you."),
  R("apob_high", "apob", "high", 1, "Discuss ApoB and cardiovascular risk",
    "ApoB is a risk marker. Ask your clinician how it fits your overall cardiovascular risk assessment."),
  R("hdl_low", "hdl", "low", 2, "Discuss low HDL cholesterol",
    "Ask about the wider lipid picture and lifestyle factors relevant to your risk."),
  R("triglycerides_high", "triglycerides", "high", 1, "Discuss high triglycerides",
    "Ask about diet, alcohol, glucose and your overall cardiovascular risk."),
  R("hscrp_high", "hscrp", "high", 2, "Discuss a high hs-CRP",
    "Inflammation can have many causes. Ask whether the test should be repeated and whether anything else needs checking."),
  R("alt_high", "alt", "high", 1, "Discuss elevated ALT",
    "Ask your clinician whether liver function should be repeated and what else to check."),
  R("ast_high", "ast", "high", 1, "Discuss elevated AST",
    "Ask your clinician whether liver function should be repeated and what else to check."),
  R("creatinine_high", "creatinine", "high", 1, "Discuss elevated creatinine",
    "Ask how this relates to your kidney function and whether a repeat test or eGFR review is needed."),
  R("egfr_low", "egfr", "low", 1, "Discuss a low eGFR",
    "Ask your clinician to review kidney function and any supplement or medicine that might affect it."),
  R("testosterone_low", "testosterone_total", "low", 2, "Discuss a low total testosterone",
    "Ask about symptoms, the time of the collection, repeat testing and whether a specialist review is appropriate."),
  R("testosterone_high", "testosterone_total", "high", 2, "Discuss a high total testosterone",
    "Ask your clinician to interpret this in context, including any medicines or supplements you use."),
  R("shbg_high", "shbg", "high", 2, "Discuss your SHBG result",
    "Ask your clinician to interpret this alongside thyroid, sex-hormone and metabolic results."),
  R("shbg_low", "shbg", "low", 2, "Discuss your SHBG result",
    "Ask your clinician to interpret this alongside metabolic and sex-hormone results."),
  R("zinc_low", "zinc", "low", 2, "Discuss low zinc",
    "Ask whether dietary intake or supplementation is appropriate for you."),
  R("magnesium_low", "magnesium", "low", 2, "Discuss low magnesium",
    "Ask your clinician to review this result and whether replacement or repeat testing is needed."),
  R("homocysteine_high", "homocysteine", "high", 2, "Discuss a high homocysteine",
    "Ask about B12 and folate status and whether any further assessment is appropriate."),
]);

const byCodeFlag = new Map();
for (const rule of RECOMMENDATION_RULES) byCodeFlag.set(rule.code + ":" + rule.flag, rule);

export function rulesFor(code, flag) {
  const r = byCodeFlag.get(code + ":" + flag);
  return r ? [r] : [];
}

/** Build the ranked discussion list from normalised results. */
export function buildRecommendations(normalisedResults, goalCodes = []) {
  const goalSet = new Set(goalCodes);
  const out = [];
  for (const result of normalisedResults) {
    if (result.flag !== "low" && result.flag !== "high") continue;
    for (const rule of rulesFor(result.code, result.flag)) {
      const goalRelevant = goalSet.has(result.code);
      const priority = (goalRelevant ? 1000 : 0) + Math.round((result.deviationPct || 0) * 10) - rule.tier * 10;
      out.push({
        id: rule.id,
        marker: result.code,
        markerName: result.name,
        flag: result.flag,
        value: result.value,
        unit: result.unit,
        range: result.range,
        rangeSource: result.rangeSource,
        tier: rule.tier,
        tierLabel: TIERS[rule.tier].label,
        title: rule.title,
        talk: rule.talk,
        goalRelevant,
        priority,
        coaUrl: null,
        coaNote: "COA link is shown only when a supplier certificate is on file; none is attached in this beta.",
      });
    }
  }
  out.sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));
  return out;
}
