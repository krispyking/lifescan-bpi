# BPI Wave 1 — clinical review checklist (DRAFT)

**Reviewer requested: Rui Fernandes (named clinical reviewer). Status: not yet reviewed.**

This file lists exactly what must be reviewed before any user-facing launch. The code marks the
current state as `DRAFT_RULE_SET_PENDING_CLINICAL_REVIEW`.

## 1. Reference intervals (blocking)

The catalogue in `src/markers.js` carries *illustrative* default ranges so the engine can run. They
are not a validated HK range sheet. When a report prints its own range, that range is used and
flagged `range_source = report`; otherwise the catalogue default is shown and the UI labels it
"catalogue default — check against your report".

Reviewer to do:
- [ ] Supply the official Synlab HK, AXA and GP range sheets (with units and sex/age splits).
- [ ] Confirm or correct `src/markers.js` ranges for all 23 markers.
- [ ] Confirm the unit handling (current: no unit conversion; mismatch produces a warning).
- [ ] Confirm whether any markers should be sex- or age-specific beyond ferritin/testosterone.

## 2. The discussion rules (`src/rules.js`)

There are 27 rules. Each is a "discuss with your clinician" prompt; none gives a dose or names a
specific supplement dose.

Reviewer to do:
- [ ] Mark each rule appropriate / amend / remove.
- [ ] Confirm the Tier 1 / 2 / 3 assignments (definitions at the top of `src/rules.js`).
- [ ] Confirm the ranking (`priority = goal relevance + deviation − tier`) surfaces the right items first.
- [ ] Add anything a clinician would expect to see for these markers.

## 3. Safety gates (`src/gates.js`)

Implemented triggers: pregnancy or breastfeeding; age under 18; trying to conceive; chronic kidney
disease or eGFR <45; anticoagulant use. A gate blocks the entire suggestion list.

Reviewer to do:
- [ ] Confirm these five gates and their wording.
- [ ] Name any missing gate (e.g. transplant, active cancer, thyroid medication, lithium).
- [ ] Confirm these gates should block all suggestions. Current behaviour: yes.

## 4. Clinician-referral triggers (`src/gates.js`)

Current review-band values: eGFR <30; HbA1c ≥9.0%; glucose ≥13.9 or ≤2.8 mmol/L; TSH <0.1 or
>10 mIU/L; ALT >168 U/L; hs-CRP >10 mg/L.

Reviewer to do:
- [ ] Confirm / correct the bands (they are conservative review triggers, not clinical cut-offs).
- [ ] Confirm the wording says this is not an emergency service.

## 5. The 10 synthetic test panels

See `docs/test-cases.md`. Current status: 20 automated tests pass (rule-engine only).
- [ ] Reviewer reads the 10 scenarios and signs off the expected outputs.

## 6. Open product questions

- [ ] Compounding-pharmacy referral: no licensed HK partner is contracted. Do not show a referral
      until a partner pathway exists.
- [ ] COA links: none attached. The UI shows "COA: pending" — nothing is claimed.
- [ ] Consumer brand: is BPI shipped under VERLIRA or a separate consumer brand? This repo uses
      VERLIRA as a working name only.

**Sign-off:** ____________________   Date: ____________
