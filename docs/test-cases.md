# BPI Wave 1 — 10 synthetic test panels

All inputs are synthetic. These are rule-engine cases, not clinically validated examples.
Covered automatically by `tests/bpi.test.js` (`node --test`).

| # | Goal | Profile | Input pattern | Expected output | Test |
|---|---|---|---|---|---|
| TP-01 | Longevity | female, 40 | all six longevity markers in range | 0 abnormal, 0 recommendations, not blocked | ✔ |
| TP-02 | Longevity | female, 40 | 25-OH vitamin D 18 (range 30–100) | `vitamin_d_low`, Tier 1 | ✔ |
| TP-03 | Longevity | female, 40 | LDL 4.1 (0–3), ApoB 1.3 (0–1), others normal | `ldl_high` + `apob_high`, both goal-relevant | ✔ |
| TP-04 | Recovery | female, 40 | ferritin 8, B12 120, folate 2 | three low items; goal-relevant ferritin ranks first | ✔ |
| TP-05 | Hormonal | female, 40 | TSH 7.2 (0.4–4), free T4 11 (12–22) | `tsh_high` + `ft4_low`; no referral | ✔ |
| TP-06 | Hormonal | female, 40 | TSH 0.2, free T4 28 | `tsh_low` + `ft4_high`; no referral | ✔ |
| TP-07 | Longevity | female, 40 | HbA1c 6.8, fasting glucose 6.9 | `hba1c_high` + `glucose_high` | ✔ |
| TP-08 | Longevity | female, 31, pregnant | ferritin 12, vitamin D 20 | blocked; pregnancy gate; 0 recommendations | ✔ |
| TP-09 | Longevity | male, 60 | eGFR 24, creatinine 190, vitamin D 22 | clinician referral; blocked; eGFR trigger | ✔ |
| TP-10 | Longevity | male, 55, on anticoagulant | hs-CRP 6, vitamin D 20 | blocked; anticoagulant gate | ✔ |

Additional assertions: all four goal mappings, four risk gates (pregnancy, minor, renal,
anticoagulant), referral triggers for eGFR 24 and HbA1c 10.2, disclosure on every output,
and text/PDF parser parity for all three lab formats.

**Not yet done:** clinical reviewer sign-off on any of the above.
