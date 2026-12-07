---
artifact_type: clarification
story: US-00-16-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-30T13:00:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-16-web/story.md, version: 2 }
---

# US-00-16-web — Clarification

## Questions

### Q1 [acceptance] — AC-5 reference for EPIC-01 pages

- **Status:** answered
- **Question:** AC-5 says a changed page "still matches its mockup at 360, 640, 1024 and 1440 px".
  The EPIC-01 mockups are desktop PNG boards, valid for content only. What does AC-5 mean for an
  EPIC-01 page?
- **Why it matters:** decides the manual-check rows for AC-5 and what the reviewer compares
  against.
- **Recommended:** EPIC-01 pages: no visible change from 360 px up compared with the build at the
  base commit, checked side by side. EPIC-02 and system pages: the HTML mockups. A fix scoped below
  `xs`/`sm` keeps this true by construction.
- **Answer:** "Base build (Recommended)"
- **Decision:** EPIC-01 pages: AC-5 = no visible change from 360 px up versus the build at base commit 6e8712b, side by side; EPIC-02 and system pages: their HTML mockups.

### Q2 [states] — Longest user-authored names in the 320 px check data

- **Status:** answered
- **Question:** Does the 320 px check data include an unbroken 100-character Project name (BR-007)
  and a 100-character Full Name (BR-006)?
- **Why it matters:** user-authored names are the most likely source of overflow; sample data can
  pass while a real user still scrolls sideways.
- **Recommended:** Yes. Each page that shows a user name gets one row with an unbroken
  100-character name, besides its normal sample data.
- **Answer:** "Yes, one row per page (Recommended)"
- **Decision:** Every page that shows a user-authored name gets one extra check row with an unbroken 100-character name (Project name BR-007, Full Name BR-006).

### Q3 [copy] — A `uk` text that still clips

- **Status:** answered
- **Question:** If a `uk` text still clips at 320 px after a layout fix, is it reported, or may the
  story change the wording?
- **Why it matters:** the story expects no string changes; wording is the owner's decision (FR-044).
- **Recommended:** Let it wrap; never truncate or shorten. If a class change cannot fix it, report
  and split off. No wording changes.
- **Answer:** "Wrap, never reword (Recommended)"
- **Decision:** Text wraps, is never truncated or shortened; no wording change; a clip a class change cannot fix is reported and split off.

### Q4 [acceptance] — "Fully usable" for Login and the Dashboard

- **Status:** answered
- **Question:** What does "fully usable" at 320 px verify beyond no horizontal scroll?
- **Why it matters:** turns AC-1's second half into concrete check steps.
- **Recommended:** Every control and text visible without horizontal scroll or zoom; nothing
  clipped or overlapped; every control operable with targets ≥ 24×24 px (09a, WCAG 2.5.8). Login:
  email form, Google, alerts, links. Dashboard: header, drawer, banner and its dismiss control.
- **Answer:** "Visible, unclipped, operable (Recommended)"
- **Decision:** "Fully usable" = every control and text visible without horizontal scroll or zoom, nothing clipped or overlapped, every control operable with targets ≥ 24×24 px; Login: email form, Google, alerts, links; Dashboard: header, drawer, banner and its dismiss.

### Q5 [scope] — Who makes the manual checks, how, with what evidence

- **Status:** answered
- **Question:** Who makes the manual 320 px checks, in which browser, and what evidence is
  recorded?
- **Why it matters:** ~19 pages × states × two locales; a web manual check without evidence becomes
  a "Before accepting" step for the human.
- **Recommended:** One checklist in `tests.md` grouped by frame (auth, app shell, bare system),
  page × state, `en` and `uk` at 320 px. The implementor makes it if its tools can drive a browser;
  otherwise the human at acceptance in Chrome's device toolbar at 320 px, pass/fail per row, a
  screenshot only for a failure. Safari and Firefox belong to US-00-18-ops.
- **Answer:** "Checklist, Chrome 320 (Recommended)"
- **Decision:** One checklist in tests.md by frame, page × state, en and uk at 320 px; implementor runs it if it can drive a browser, else the human at acceptance in Chrome device toolbar, pass/fail per row, screenshot only for a failure; Safari/Firefox → US-00-18-ops.

## Decisions

- C1 (Q1): AC-5 reference — EPIC-01 pages: no visible change from 360 px up versus the base-commit
  build; EPIC-02 and system pages: their HTML mockups.
- C2 (Q2): Check data includes an unbroken 100-character Project name and Full Name on every page
  that shows one.
- C3 (Q3): No string changes; text wraps, never truncates; an unfixable clip is reported and split.
- C4 (Q4): "Fully usable" defined as in Q4's decision.
- C5 (Q5): Manual checklist in tests.md; Chrome device toolbar at 320 px; evidence = pass/fail per
  row, screenshot for a failure.

## Assumptions

- None.

## Out of scope

- Any wording change in `en` or `uk` (Q3).
- Safari and Firefox checks (US-00-18-ops) (Q5).
- Header changes (R4), EPIC-01 keyboard behaviour (R5), Add Contribution and Reflection (R10).
- Automated browser tests (D-03-01).

## Needs an ADR

- None.

## Spec checklist

- Inventory of pages × states per frame (auth frame, app shell, bare system frame), in `en` and
  `uk`, including dialogs, error toast, banners, Google states and the long-name rows (C2).
- Each found overflow and its class fix, scoped below `xs`/`sm` (R9), and the shared class or frame
  it lives in.
- `toHaveClass` assertions for every class a fix adds or that decides the layout (R1, R2).
- Manual checklist rows for AC-1…AC-5 with exact steps (C5), including "fully usable" steps for
  Login and the Dashboard (C4) and the AC-5 side-by-side comparison (C1).
- Rule for a page needing more than a class change: report and split (R3); no string changes (C3).

## Story changes

- AC-1: "fully usable" defined — every control and text visible without horizontal scroll or zoom,
  nothing clipped or overlapped, every control operable with targets ≥ 24×24 px (C4).
- AC-1, AC-2: the states include an unbroken 100-character Project name / Full Name wherever one is
  shown (C2).
- AC-4: text wraps and is never truncated; no wording changes (C3).
- AC-5: EPIC-02 and system pages match their HTML mockups; an EPIC-01 page shows no visible change
  from 360 px up compared with the build at the base commit (C1).
- Notes: manual checks in Chrome's device toolbar at 320 px; Safari and Firefox in US-00-18-ops (C5).
