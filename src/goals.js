/** BPI Wave 1 — goal-to-marker mapping for the four approved consumer goals. */

export const GOALS = Object.freeze({
  performance: {
    id: "performance",
    label: "Performance",
    blurb: "Energy, training capacity and body composition.",
    markers: ["vitamin_d", "ferritin", "b12", "testosterone_total", "hba1c", "tsh"],
  },
  longevity: {
    id: "longevity",
    label: "Longevity",
    blurb: "Cardiometabolic risk and the markers that move over time.",
    markers: ["vitamin_d", "ldl", "apob", "hscrp", "hba1c", "homocysteine"],
  },
  hormonal: {
    id: "hormonal",
    label: "Hormonal Health",
    blurb: "Thyroid and sex-hormone panel context.",
    markers: ["tsh", "ft4", "ft3", "testosterone_total", "shbg"],
  },
  recovery: {
    id: "recovery",
    label: "Recovery",
    blurb: "Iron stores, micronutrients and inflammation load.",
    markers: ["ferritin", "magnesium", "zinc", "vitamin_d", "hscrp", "creatinine"],
  },
});

export function goalMarkers(goal) {
  return GOALS[goal] ? [...GOALS[goal].markers] : [];
}

export function goalCoverage(goal, results) {
  const wanted = new Set(goalMarkers(goal));
  const measured = new Set(results.filter(r => wanted.has(r.code)).map(r => r.code));
  return { needed: goalMarkers(goal), measured: [...measured], missing: [...wanted].filter(c => !measured.has(c)) };
}
