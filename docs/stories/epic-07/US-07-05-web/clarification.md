---
artifact_type: clarification
story: US-07-05-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-23T18:38:48Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-07/US-07-05-web/story.md, version: 2 }
---

# US-07-05-web — Clarification

## Questions

### Q1 [copy] — texts for the Previous Week

- **Status:** answered
- **Question:** The mockup has one text per case, written for the current week: "Nothing stands out
  this week: the recorded time follows the plan." and "The week has a confirmed plan, but no time is
  recorded yet." Do these two get a Previous Week variant?
- **Why it matters:** the section is also drawn for the Previous Week, where "this week" is wrong and
  "yet" promises time that a finalized week cannot get. It adds keys and test cases.
- **Recommended:** yes, `current` / `previous` variants, as `dashboard.comparison.noTime` has.
  Previous: "Nothing stands out that week: the recorded time follows the plan." / "Того тижня нічого
  не вирізнялося: записаний час відповідає плану."; "That week has a confirmed plan, but no time is
  recorded." / "Той тиждень має підтверджений план, але часу не записано."
- **Answer:** "Yes, variants (Recommended)"
- **Decision:** The "no insight" line and the Missing Activity sentence each have a `current` and a
  `previous` text in `en` and `uk`; the Previous Week texts are the recommended ones above.

### Q2 [navigation] — Edit Plan under the Original Plan

- **Status:** answered
- **Question:** In the current week the user looks at the Original Plan, which was underallocated,
  while the Current Plan is not. Does the Original's Underallocated Plan insight still link to Edit
  Plan, which opens the Current version?
- **Why it matters:** the link then leads to a plan where nothing is missing, and an edit never
  changes the Original version. Hiding it adds a condition on the version.
- **Recommended:** keep the link: story AC-4 and the mockup condition it on the current week only,
  and the header offers the same link in both views. Alternative: link only from the Current
  version.
- **Answer:** "Keep the link (Recommended)"
- **Decision:** In the current week Underallocated Plan links to Edit Plan under both the Current
  and the Original Plan; the link has no condition on the version.

## Decisions

- C1 (Q1): the "no insight" line and the Missing Activity sentence have `current` / `previous`
  variants in `en` and `uk`, worded as recommended in Q1.
- C2 (Q2): the Edit Plan link of Underallocated Plan depends on the current week only, not on the
  chosen version.

## Assumptions

- A1: the answers R1–R9 of `context.md` → Answered by the repository stand; the human was shown
  them by number and vetoed none.

## Out of scope

- A link to Project or Goal creation when no eligible Goal exists: Missing Activity is then text
  only (R4); that onboarding belongs to the Empty Dashboard (US-07-06-web).
- A link from the Goal of a deviation insight to Goal Details (R6).
- Opening the plan's edit form directly: Edit Plan leads to the Plan tab of the week (R5).

## Needs an ADR

- None.

## Spec checklist

- The Insights section as the last slot of each version's sections, so the version choice covers
  AC-2; not rendered without a confirmed plan.
- `getDashboard` type and shape check extended with `insights` (the four kinds, as the api gives
  them: no threshold, sort or cap in the web — R1).
- One text per kind with its real values and formatters: unallocated share, Unplanned share (and
  time outside the plan), a Goal's name, Planned, Actual and signed deviation; the title of a
  deviation says above or below the plan.
- `en` and `uk` keys, with `current` / `previous` variants for the "no insight" line and the
  Missing Activity sentence (C1).
- Links: Edit Plan on Underallocated Plan in the current week under both versions (C2); Add
  Contribution on Missing Activity in the current week only with an eligible Goal; no link in a
  past week.
- The eligible Goals read: when it is made (R2) and what a failure shows (R3).
- UI states: insights, no insight, no plan, loading (third section skeleton, D-07-06).
- Accessibility and layout: section named by its heading, list semantics, decorative icons,
  keyboard path to the links, 320 px in `en` and `uk` (browser checks, ADR-021).

## Story changes

Edits to story.md, applied after confirmation:

- AC-3 changed to: Given a plan and no insight, then the section says so in one line, worded for
  the current or the Previous Week; given no confirmed plan, then the section is not rendered.
  _(README → EPIC-07)_
- AC-4 changed to: Given the current week, then Underallocated Plan links to Edit Plan, under the
  Current and the Original Plan alike, and Missing Activity to Add Contribution, the latter only
  when an eligible Goal exists; a past week has neither link, and its Missing Activity text is
  worded for a past week. _(AD-AC-08, 29; README → EPIC-07)_
