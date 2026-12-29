import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { analyze } from "../src/analyze.js";
import { parseReportText, detectLab } from "../src/parse.js";
import { parseReportPdf } from "../src/parse.js";
import { normalizeReport } from "../src/normalize.js";
import { GOALS, goalMarkers } from "../src/goals.js";
import { RISK_GATES, evaluateRiskGates, clinicianReferralTriggers } from "../src/gates.js";
import { TIERS } from "../src/rules.js";

const read = f => fs.readFileSync(new URL("../data/samples/" + f, import.meta.url), "utf8");

test("parses all three lab formats", () => {
  const cases = [
    ["synlab-sample.txt", "synlab", 8],
    ["axa-sample.txt", "axa", 8],
    ["gp-private-sample.txt", "gp", 6],
  ];
  for (const [file, lab, count] of cases) {
    const text = read(file);
    assert.equal(detectLab(text), lab);
    const r = parseReportText(text);
    assert.equal(r.lab, lab);
    assert.equal(r.results.length, count, file);
    assert.equal(r.warnings.length, 0, file);
    for (const row of r.results) {
      assert.ok(Number.isFinite(row.value));
      assert.ok(Number.isFinite(row.rangeLow) && Number.isFinite(row.rangeHigh));
      assert.ok(row.unit);
    }
  }
});

test("parses exact values from each format", () => {
  const syn = parseReportText(read("synlab-sample.txt")).results;
  assert.deepEqual(syn.map(x => x.code), ["vitamin_d", "ferritin", "b12", "tsh", "hba1c", "ldl", "apob", "hscrp"]);
  assert.equal(syn.find(x => x.code === "vitamin_d").value, 22);
  assert.equal(syn.find(x => x.code === "ldl").value, 3.6);
  const axa = parseReportText(read("axa-sample.txt")).results;
  assert.equal(axa.find(x => x.code === "ft4").value, 15);
  assert.equal(axa.find(x => x.code === "ferritin").value, 46);
  const gp = parseReportText(read("gp-private-sample.txt")).results;
  assert.equal(gp.find(x => x.code === "zinc").value, 12);
  assert.equal(gp.find(x => x.code === "magnesium").value, 0.86);
});

test("report-supplied range beats catalogue default", () => {
  const report = parseReportText("SYNLAB HK\n25-OH Vitamin D  45  ng/mL  40 - 80\n");
  const { results } = normalizeReport(report, { sex: "female" });
  const vd = results.find(r => r.code === "vitamin_d");
  assert.equal(vd.flag, "normal");
  assert.equal(vd.rangeSource, "report");
  assert.deepEqual(vd.range, { low: 40, high: 80 });
});

test("catalogue default is used when no range is on the report", () => {
  const report = { lab: "generic", results: [{ code: "vitamin_d", value: 22, unit: "ng/mL", rangeLow: null, rangeHigh: null }], warnings: [] };
  const { results } = normalizeReport(report, { sex: "female" });
  assert.equal(results[0].flag, "low");
  assert.equal(results[0].rangeSource, "catalogue_default");
  assert.ok(results[0].deviationPct > 0);
});

test("all four goal mappings expose their relevant markers", () => {
  const expect = {
    performance: ["vitamin_d", "ferritin", "b12", "testosterone_total", "hba1c", "tsh"],
    longevity: ["vitamin_d", "ldl", "apob", "hscrp", "hba1c", "homocysteine"],
    hormonal: ["tsh", "ft4", "ft3", "testosterone_total", "shbg"],
    recovery: ["ferritin", "magnesium", "zinc", "vitamin_d", "hscrp", "creatinine"],
  };
  for (const goal of Object.keys(GOALS)) {
    assert.deepEqual(goalMarkers(goal), expect[goal]);
  }
});

function run(rows, goal = "longevity", person = { sex: "female", age: 40 }) {
  return analyze({ goal, person, report: { lab: "synthetic", results: rows, warnings: [] } });
}
const row = (code, value, low, high, unit = "") => ({ code, value, unit, rangeLow: low, rangeHigh: high });

// The 10 synthetic panels required by the spec. They test the rule engine only;
// clinical sign-off (Rui) is an open gate recorded in the build tracker.
test("TP-01 all normal -> no recommendations", () => {
  const r = run([row("vitamin_d", 45, 30, 100), row("ldl", 2.4, 0, 3), row("apob", 0.8, 0, 1), row("hscrp", 1, 0, 3), row("hba1c", 5.2, 4, 5.6), row("homocysteine", 8, 5, 15)]);
  assert.equal(r.abnormal, 0);
  assert.equal(r.recommendations.length, 0);
  assert.equal(r.blocked, false);
});

test("TP-02 low vitamin D -> vitamin_d_low", () => {
  const r = run([row("vitamin_d", 18, 30, 100), row("ldl", 2.4, 0, 3)]);
  assert.deepEqual(r.recommendations.map(x => x.id), ["vitamin_d_low"]);
  assert.equal(r.recommendations[0].tier, 1);
});

test("TP-03 LDL + ApoB high -> both cardiovascular discussion items", () => {
  const r = run([row("ldl", 4.1, 0, 3), row("apob", 1.3, 0, 1), row("hscrp", 2, 0, 3), row("hba1c", 5.5, 4, 5.6), row("vitamin_d", 40, 30, 100)]);
  assert.deepEqual(r.recommendations.map(x => x.id).sort(), ["apob_high", "ldl_high"]);
  assert.ok(r.recommendations.every(x => x.goalRelevant));
});

test("TP-04 low ferritin + B12 + folate -> three items, goal-relevant ferritin first", () => {
  const r = run([row("ferritin", 8, 30, 400), row("b12", 120, 200, 900), row("folate", 2, 3, 20)], "recovery", { sex: "female", age: 40 });
  assert.deepEqual(r.recommendations.map(x => x.id).sort(), ["b12_low", "ferritin_low", "folate_low"]);
  assert.equal(r.recommendations[0].marker, "ferritin");
  assert.ok(r.recommendations[0].priority > r.recommendations[1].priority);
});

test("TP-05 high TSH + low free T4 -> thyroid follow-up", () => {
  const r = run([row("tsh", 7.2, 0.4, 4), row("ft4", 11, 12, 22)], "hormonal");
  assert.deepEqual(r.recommendations.map(x => x.id).sort(), ["ft4_low", "tsh_high"]);
  assert.equal(r.clinicianReferral, false);
});

test("TP-06 low TSH + high free T4 -> thyroid follow-up (no referral band)", () => {
  const r = run([row("tsh", 0.2, 0.4, 4), row("ft4", 28, 12, 22)], "hormonal");
  assert.deepEqual(r.recommendations.map(x => x.id).sort(), ["ft4_high", "tsh_low"]);
  assert.equal(r.clinicianReferral, false);
});

test("TP-07 high HbA1c + glucose -> metabolic items", () => {
  const r = run([row("hba1c", 6.8, 4, 5.6), row("glucose", 6.9, 3.9, 5.6)], "longevity");
  assert.deepEqual(r.recommendations.map(x => x.id).sort(), ["glucose_high", "hba1c_high"]);
});

test("TP-08 pregnancy gate blocks suggestions", () => {
  const r = run([row("ferritin", 12, 30, 400), row("vitamin_d", 20, 30, 100)], "longevity", { sex: "female", age: 31, pregnant: true });
  assert.equal(r.blocked, true);
  assert.ok(r.riskGates.some(g => g.id === "pregnancy"));
  assert.equal(r.recommendations.length, 0);
});

test("TP-09 eGFR 24 -> clinician referral and blocked", () => {
  const r = run([row("egfr", 24, 90, 200), row("creatinine", 190, 45, 90), row("vitamin_d", 22, 30, 100)], "longevity", { sex: "male", age: 60 });
  assert.equal(r.clinicianReferral, true);
  assert.equal(r.blocked, true);
  assert.ok(r.clinicianReferralTriggers.some(t => t.code === "egfr"));
  assert.equal(r.recommendations.length, 0);
});

test("TP-10 anticoagulant gate blocks suggestions", () => {
  const r = run([row("hscrp", 6, 0, 3), row("vitamin_d", 20, 30, 100)], "longevity", { sex: "male", age: 55, anticoagulant: true });
  assert.equal(r.blocked, true);
  assert.ok(r.riskGates.some(g => g.id === "anticoagulant"));
  assert.equal(r.recommendations.length, 0);
});

test("risk gates: pregnancy, minor, renal and anticoagulant all fire", () => {
  assert.ok(evaluateRiskGates({ pregnant: true }).some(g => g.id === "pregnancy"));
  assert.ok(evaluateRiskGates({ age: 16 }).some(g => g.id === "minor"));
  assert.ok(evaluateRiskGates({ chronicKidneyDisease: true }).some(g => g.id === "renal"));
  assert.ok(evaluateRiskGates({ anticoagulant: true }).some(g => g.id === "anticoagulant"));
  for (const g of Object.values(RISK_GATES)) assert.ok(g.title && g.message);
});

test("clinician referral fires on urgent values (egfr 24, hba1c 10.2)", () => {
  assert.equal(clinicianReferralTriggers([{ code: "egfr", value: 24 }]).length, 1);
  assert.equal(clinicianReferralTriggers([{ code: "hba1c", value: 10.2 }]).length, 1);
  assert.equal(clinicianReferralTriggers([{ code: "hba1c", value: 6.0 }]).length, 0);
});

test("every output carries the disclosure and tier labels", () => {
  const r = run([row("vitamin_d", 18, 30, 100)]);
  assert.match(r.disclosure, /not a medical diagnosis/i);
  assert.equal(r.tiers[1].label, TIERS[1].label);
  assert.equal(r.recommendations[0].tierLabel, TIERS[1].label);
  assert.match(r.recommendations[0].coaNote, /COA/i);
});

test("no recognised values -> warning, not a crash", () => {
  const r = parseReportText("This is a handwritten note and a picture.");
  assert.equal(r.results.length, 0);
  assert.match(r.warnings.join(" "), /No recognised biomarker values/i);
});

test("PDF and text paths return the same result for all three formats", async () => {
  for (const [base, lab, count] of [["synlab-sample", "synlab", 8], ["axa-sample", "axa", 8], ["gp-private-sample", "gp", 6]]) {
    const text = parseReportText(read(base + ".txt"));
    const pdf = await parseReportPdf(fs.readFileSync(new URL("../data/samples/" + base + ".pdf", import.meta.url)));
    assert.equal(pdf.lab, lab);
    assert.equal(pdf.results.length, count);
    assert.deepEqual(pdf.results.map(r => [r.code, r.value]), text.results.map(r => [r.code, r.value]));
  }
});
