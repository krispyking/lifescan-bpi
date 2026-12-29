# VERLIRA — Biomarker Panel Intelligence (BPI), Wave 1

**Code build for LSC-13169 (spec LSC-141-BIOMARKER-SPEC).**
**Status: 0.1.0-beta scaffold — DRAFT clinical rule set, pending clinical review. Not for clinical use.**

BPI turns a biomarker lab panel into a ranked, evidence-tiered list of things to
discuss with a clinician. It is an information tool: it does not diagnose,
prescribe, sell or supply peptides or supplements.

## Quick start

```bash
npm install
npm test          # 20 tests: parsers, PDF parity, goals, gates, 10 synthetic panels
npm start         # http://127.0.0.1:8792
```

Open the page, choose a goal, press **Load demo report**, then **Analyse my panel**.

![BPI beta result screen](docs/beta-screenshot.png)

API (local server):

- `GET  /api/health`
- `POST /api/analyze` — JSON `{goal, person, report}`; `report` may be text, or a parsed report object
- `POST /api/parse-text` — plain-text report body
- `POST /api/parse-pdf` — raw text-layer PDF body (15 MB limit). Scanned/handwritten reports are out of scope and return a clear error.

## What is implemented

| Area | State |
|---|---|
| Marker catalogue (22 markers) and report/low/high flagging | done — ranges are illustrative defaults; report ranges take precedence |
| Synlab, AXA and private-GP text formats (text + text-layer PDF) | done, tested on synthetic sample files |
| Goal → marker mapping for all four goals | done |
| Evidence-tier rule set and ranked discussion list | done, **draft — requires clinical sign-off** |
| Contraindication gates (pregnancy, under-18, kidney disease, anticoagulant, trying to conceive) | done — draft |
| Clinician-referral triggers for very abnormal values | done — draft |
| Frontend: goal, context, report paste, results, gates, disclosure | done |
| 10 synthetic test panels | done — rule-engine tests, NOT clinically validated |
| Compounding-pharmacy referral pathway | **not built** — no licensed HK partner is contracted |
| Public beta deployment | **not yet** — GitHub Pages workflow is in this repo; local URL is 200 |
| 5–10 beta users | **not started** |

## Files

```
index.html, app.js, styles.css     beta frontend (static, no build step)
server.mjs                         local API + static server (node, no framework)
src/markers.js                     marker catalogue + illustrative ranges
src/parse.js                       Synlab / AXA / GP text parsers + PDF text path
src/normalize.js                   report-range precedence, flagging, deviation
src/goals.js                       Performance, Longevity, Hormonal Health, Recovery
src/gates.js                       contraindication gates + clinician-referral triggers
src/rules.js                       Tier 1–3 discussion rules (DRAFT)
src/analyze.js                     the pipeline used by the UI and the API
data/samples/                      3 synthetic text + PDF lab reports
tests/bpi.test.js                  node:test suite
docs/clinical-review-checklist.md  what Rui / a clinician must approve before launch
docs/test-cases.md                 the 10 synthetic panels
docs/build-log.md                  what was done in this build session and what is open
```

## Hard boundaries in this build

- No diagnosis, no dose, no prescription, no supplement sale.
- Every output carries the disclosure string.
- A risk gate or urgent referral **blocks** the recommendation list and asks for clinician review.
- An abnormal result is a prompt to talk to a clinician — not a treatment plan.
- The reference intervals and rule tiers are **not validated clinical content**. They are a working
  draft for the named clinical reviewer to correct.

See [docs/clinical-review-checklist.md](docs/clinical-review-checklist.md) before showing this to any
real user.
