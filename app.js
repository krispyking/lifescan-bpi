import { analyze, BPI_VERSION, DISCLOSURE } from "./src/analyze.js";
import { GOALS } from "./src/goals.js";

const SAMPLE = `SYNLAB HONG KONG
Patient: DEMO PATIENT        Sex: F        Age: 41
Collection date: 2026-12-29

Analyte                        Result     Unit           Reference range
25-OH Vitamin D                 22.0       ng/mL          30 - 100
Ferritin                           18       ng/mL          15 - 150
Vitamin B12                       350       pg/mL          200 - 900
TSH                               2.1       mIU/L          0.4 - 4.0
HbA1c                             5.4       %              4.0 - 5.6
LDL cholesterol                   3.6       mmol/L         0 - 3.0
Apolipoprotein B                  1.12      g/L            0 - 1.0
hs-CRP                            2.4       mg/L           0 - 3.0`;

const SAMPLE_AXA = `AXA Health | Preventive Panel
Demo record — not a real patient.
Vitamin D (25-OH): 26 ng/mL (30-100)
Ferritin: 46 ng/mL (30-400)
Vitamin B12: 420 pg/mL (200-900)
TSH: 2.8 mIU/L (0.4-4.0)
Free T4: 15 pmol/L (12-22)
HbA1c: 5.2 % (4.0-5.6)
LDL cholesterol: 2.6 mmol/L (0-3.0)
hs-CRP: 1.1 mg/L (0-3.0)`;

const SAMPLE_NORMAL = `SYNLAB HONG KONG
Analyte                        Result     Unit           Reference range
25-OH Vitamin D                 48.0       ng/mL          30 - 100
LDL cholesterol                   2.2       mmol/L         0 - 3.0
Apolipoprotein B                  0.72      g/L            0 - 1.0
hs-CRP                            0.6       mg/L           0 - 3.0
HbA1c                             5.2       %              4.0 - 5.6
Homocysteine                      8.0       umol/L         5 - 15`;

const $ = s => document.querySelector(s);
const form = $("#intake");
const report = $("#report");
const results = $("#results");
let selectedGoal = "longevity";

function renderGoals() {
  $("#goals").innerHTML = Object.values(GOALS).map(g => `
    <label class="goal ${g.id === selectedGoal ? "on" : ""}">
      <input type="radio" name="goal" value="${g.id}" ${g.id === selectedGoal ? "checked" : ""} />
      <span class="gtitle">${g.label}</span><span class="gblurb">${g.blurb}</span>
    </label>`).join("");
  document.querySelectorAll('input[name="goal"]').forEach(r => r.addEventListener("change", () => {
    selectedGoal = r.value;
    document.querySelectorAll(".goal").forEach(l => l.classList.toggle("on", l.querySelector("input").checked));
  }));
}

function person() {
  const d = new FormData(form);
  return {
    age: Number(d.get("age")), sex: d.get("sex") || undefined,
    pregnant: d.get("pregnant") === "on", breastfeeding: d.get("breastfeeding") === "on",
    tryingToConceive: d.get("tryingToConceive") === "on", chronicKidneyDisease: d.get("chronicKidneyDisease") === "on",
    anticoagulant: d.get("anticoagulant") === "on",
  };
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c]));

function flagBadge(flag) {
  return `<span class="flag ${flag}">${flag}</span>`;
}

function render(out) {
  const r = out.recommendations;
  const gate = out.riskGates.length ? `<div class="alert gate"><strong>Suggestions paused — clinician review needed.</strong><ul>${out.riskGates.map(g => `<li><b>${esc(g.title)}.</b> ${esc(g.message)}</li>`).join("")}</ul></div>` : "";
  const refer = out.clinicianReferral ? `<div class="alert refer"><strong>This reading needs a clinician now.</strong><ul>${out.clinicianReferralTriggers.map(t => `<li>${esc(t.reason)}</li>`).join("")}</ul><p>This beta is not an emergency service. If you feel very unwell, seek urgent medical care.</p></div>` : "";
  const recs = out.blocked ? "" : (r.length ? `<h3 class="subh">Your ranked discussion list</h3>${r.map(x => `
    <article class="rec tier${x.tier}">
      <div class="rechead"><span class="tier">${esc(x.tierLabel)}</span>${x.goalRelevant ? '<span class="rel">matches your goal</span>' : ""}</div>
      <h4>${esc(x.title)}</h4>
      <p class="why">${esc(x.markerName)}: <b>${x.value} ${esc(x.unit || "")}</b> · range ${x.range.low}–${x.range.high} (${x.rangeSource === "report" ? "from your report" : "catalogue default — check against your report"})</p>
      <p>${esc(x.talk)}</p>
      <p class="coa">COA: ${esc(x.coaNote)}</p>
    </article>`).join("")}` : `<div class="alert ok"><strong>No abnormal markers in this panel.</strong> That is reassuring, but a normal result does not rule out every condition. Discuss any symptoms with a clinician.</div>`);

  const rows = out.results.map(x => `<tr><td>${esc(x.name)}</td><td class="num">${x.value} ${esc(x.unit || "")}</td><td>${x.range.low}–${x.range.high}</td><td>${flagBadge(x.flag)}</td></tr>`).join("");
  const missing = out.coverage.missing.length ? out.coverage.missing.map(m => esc(m)).join(", ") : "none";
  results.hidden = false;
  results.innerHTML = `
    <div class="resulthead"><div><p class="eyebrow">Analysis · ${esc(out.goalLabel)}</p><h2>What your panel shows</h2></div><span class="count">${out.results.length} markers · ${out.abnormal} outside range</span></div>
    ${refer}${gate}
    <div class="card">
      <h3 class="subh">Results</h3>
      <div class="tablewrap"><table><thead><tr><th>Marker</th><th>Result</th><th>Range</th><th>Flag</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="warn">${out.warnings.length ? esc(out.warnings.join(" ")) : ""}</p>
      <p class="small">Goal markers not measured in this panel: ${missing}.</p>
    </div>
    ${recs ? `<div class="card recs">${recs}</div>` : ""}
    <div class="card disc"><p>${esc(out.disclosure)}</p><p class="small">Rule set: ${esc(out.reviewStatus)} · BPI ${esc(out.version)} · Lab format: ${esc(out.lab)}</p></div>`;
  results.scrollIntoView({behavior: "smooth", block: "start"});
}

$("#loadSample").addEventListener("click", () => report.value = SAMPLE);
$("#loadAxa").addEventListener("click", () => report.value = SAMPLE_AXA);
$("#loadNormal").addEventListener("click", () => report.value = SAMPLE_NORMAL);
$("#clearBtn").addEventListener("click", () => { form.reset(); report.value = ""; selectedGoal = "longevity"; renderGoals(); results.hidden = true; });
form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!report.value.trim()) { $("#inputWarn").textContent = "Paste a lab report, or load the demo report."; report.focus(); return; }
  $("#inputWarn").textContent = "";
  try { render(analyze({ goal: selectedGoal, person: person(), report: report.value })); }
  catch (err) { results.hidden = false; results.innerHTML = `<div class="alert refer"><strong>Could not read that report.</strong> ${esc(err.message)}</div>`; }
});

renderGoals();
