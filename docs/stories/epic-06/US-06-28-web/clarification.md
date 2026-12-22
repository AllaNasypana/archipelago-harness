---
artifact_type: clarification
story: US-06-28-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-22T12:16:31Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-28-web/story.md, version: 2 }
---

# US-06-28-web — Clarification

## Questions

### Q1 [scope] — The five raw copies of the icon box

- **Status:** answered
- **Question:** Five more icons of hint and notice lines write the same box as raw classes (the
  cross-week line, `PlanFormHint`, the two hints of Goal Details progress, the locked
  Contributions hint). Do they move to the one class in this story, or only the four icons the
  story names?
- **Why it matters:** AC-2 says the box "is defined once", while AC-1 and AC-3 speak of four
  places. The answer sets the diff (four callers, or nine and a third feature folder, `goals`) and
  the AC-2 test (no second class, or also no raw copy).
- **Recommended:** Only the four: the size exception covers two feature folders and "a few changed
  lines", and F5 names only the two classes.
- **Answer:** "Only the four (Recommended)"
- **Decision:** Only the four icons the story names move to the one class; the five raw copies in
  other hint and notice lines stay as they are.

### Q2 [acceptance] — "warning or info" in AC-1

- **Status:** answered
- **Question:** AC-1 says each icon keeps "its tone (warning or info)", but none of the four has
  an info tone; `PlanNoticeLine` has warning, success, and two tones that set no icon color
  (destructive, neutral). May AC-1 be read as "the tone it has today, inherited ones included"?
- **Why it matters:** The test cases of AC-1 list the tones; an info case would have nothing to
  check.
- **Recommended:** Yes; the only info icon of a notice line is the cross-week line (Q1).
- **Answer:** "Yes, reword AC-1 (Recommended)"
- **Decision:** AC-1 names the tone each icon has today: warning, success, or the color inherited
  from its line; no info case.

## Decisions

- C1 (Q1): The story changes the four named callers only (`day-total-warning.tsx`,
  `plan-notice-line.tsx`, `plan-form-row.tsx`, `plan-review-lines.tsx`) and `components.css`.
- C2 (Q2): AC-1 is checked for the tones the four icons have today — warning, success, and the
  two `PlanNoticeLine` tones that set no icon color (destructive, neutral); there is no info case.

## Assumptions

- None.

## Out of scope

- The five raw copies of the icon box in other hint and notice lines (`cross-week-line.tsx`,
  `plan-form-hint.tsx`, `goal-contribution-locked.tsx`, `goal-progress.tsx`,
  `update-progress-form.tsx:159`) and the three in a `.readonly-field` (C1).

## Needs an ADR

- None.

## Spec checklist

- Which class survives and its name (it serves both `.hint-line` and `.notice-line`), and the
  comment in `components.css`.
- The tone each of the four callers adds, per C2, the inherited ones included.
- How AC-1 and AC-2 are proved: a spec that reads `components.css` and the caller sources
  (`theme.spec.ts` precedent), and whether the look gets a browser check or a deferred manual row
  (ADR-021; a deferred row is run by US-06-27-ops).
- AC-3: the existing behaviour specs of the callers stay green unchanged; no `en`/`uk` change.
- Promotion: the text for `09-styles.md` lines 48, 49, applied at `HUMAN_ACCEPTANCE`.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed: "its tone (warning or info)" becomes "the tone it has today (warning, success, or
  the color inherited from its line)".
- Notes added: **Out of scope:** the five raw copies of the same box in other hint and notice
  lines and the three in a `.readonly-field` stay as they are (clarification C1).
