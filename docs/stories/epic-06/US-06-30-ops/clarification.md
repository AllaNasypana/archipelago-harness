---
artifact_type: clarification
story: US-06-30-ops
layer: ops
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-22T15:42:55Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-30-ops/story.md, version: 2 }
---

# US-06-30-ops — Clarification

## Questions

### Q1 [acceptance] — Tab order inside a stacked plan row (blocking)

- **Status:** answered
- **Question:** Below 400 px, which Tab order do the rows expect inside a plan row: handle,
  Planned, Remove (today's build), or the order the eye reads, handle, Remove, Planned?
- **Why it matters:** NFR-005 says the Tab order of a form follows the visual order. The stacked row
  shows Remove on the first line and Planned under the Goal, but Tab reaches Planned first. The story
  asks only that Remove is "reached by Tab", so the owner could not tell `met` from `not met`.
- **Recommended:** accept handle, Planned, Remove at this width, as an epic decision, because it
  qualifies a BRD rule. It is the per-row order US-06-06-web specified and the same as at every other
  width, Remove stays last, and the row still reads by column. The alternative: the visual order is
  expected, today's build is `not met` (layer web), and a web story follows before the epic closes.
- **Answer:** "Accept today's order (Recommended)"
- **Decision:** Below 400 px the rows expect Tab to go handle, Planned, Remove inside a plan row;
  that order is `met` (D-06-41). No web story follows.

### Q2 [verification] — Widths and VoiceOver in the pass (non-blocking)

- **Status:** answered
- **Question:** Does the pass stay at 320 px (W-25 also 640)? `67e1b35` also narrowed the Planned
  field from 400 to 639 px, where no runbook row runs, and the stacked row keeps its table semantics
  in Safari only through explicit roles, which no person has heard in VoiceOver.
- **Why it matters:** the number of runs, and what stays unproven in real browsers.
- **Recommended:** stay with AC-2. The probe had no clipping at 399 and 400 px and found the table,
  row and row-header roles in WebKit. The cautious addition is one VoiceOver look at a W-25 row in
  Safari at 320 px.
- **Answer:** "Stay with AC-2 (Recommended)"
- **Decision:** The pass runs at 320 px, W-25 also at 640 px, keyboard only. No run between 400 and 639 px
  and no VoiceOver look; both stay covered only by the probe of epic review F8.

### Q3 [environments] — Weeks used if the pass runs after 2026-12-27 (non-blocking)

- **Status:** answered
- **Question:** Will the pass run by Sunday 2026-12-27, on the accounts of US-06-16-ops?
- **Why it matters:** C, C+1 and K count from the day of the pass (P-23). From Monday 2026-12-28 the
  new C is the old C+1, with no plan, and the new C+1 is the old C+2, Safari's K, which has one. W-25
  and W-27 then find no carried draft on C+1. The runbook's rule (§3, after P-24: a repeat pass skips
  a week that already has a plan) does not say that the week before must have one.
- **Recommended:** write the weeks by condition, so the date does not matter. W-25, W-27: a plannable
  week without a plan whose previous week has one, never confirmed. W-26: a plannable week with a
  confirmed plan. The owner checks both before starting; OB-8 needs a new account per browser (P-24).
- **Answer:** "By condition (Recommended)"
- **Decision:** The runbook names the weeks of the re-run by condition, not by date. W-25, W-27: a plannable
  week with no plan (none ever confirmed) whose previous week has a plan to carry. W-26: a plannable
  week with a confirmed plan. The owner checks both before starting; OB-8 step 3 takes a new account
  per browser (P-24).

## Decisions

- D-06-41 (Q1): Tab order inside a stacked plan row stays handle, Planned, Remove — recorded in
  the epic's decisions.md.

- C1 (Q2): the pass stays at 320 px (W-25 also 640 px), keyboard only.
- C2 (Q3): the weeks of the re-run are named by condition; the owner checks them before starting.

## Assumptions

- None.

## Out of scope

- A run between 400 and 639 px, where `67e1b35` narrowed the Planned field (Q2).
- A VoiceOver check of the stacked row's table roles in Safari (Q2).
- Any change to the Tab order of the row, and any app code (D-06-41; story Notes).

## Needs an ADR

- None.

## Spec checklist

- The runbook edits: W-25, W-26, W-27 and OB-8 (step 3) restated for the stacked row at 320 px, with
  Remove whole inside the card and reached by Tab; the Tab order handle, Planned, Remove named as
  expected (D-06-41); the "Re-run (US-06-30-ops)" table with rows and columns (Chrome, Firefox,
  Safari-on; `en`, `uk`); the other places a pass touches (context → Existing code).
- The disabled controls Tab skips by design: W-26 during the conflict, the handle of the single row
  in OB-8 step 3 (context R4); in W-26 Tab is checked before the conflict is forced.
- The weeks by condition (C2) and the check the owner makes before starting; P-19 to P-24.
- How `uk` is run (context R6); the build (HEAD of the epic branch, `40e11f8` or later; dev mode).
- What the owner is asked to observe, listed up front per row, browser and locale: page scroll,
  Remove whole inside the card, what Tab reached with its ring (context R3). A bare "met" fails.
- What `implementation.md` records: versions, build commit, the results these replace
  (US-06-16-ops, `881c645`, kept by US-06-27-ops) and the rows that keep theirs (context R9).
- A defect: `not met` with its layer, a story by a backlog amend (AC-4).

## Story changes

Edits to story.md, applied after confirmation:

- Front matter: `epic_refs` gains D-06-41.
- AC-1 changed to: Given `docs/runbooks/keyboard-verification.md`, then W-25, W-26, W-27 and OB-8
  (step 3) state the stacked row at 320 px (handle, Goal and Remove on the first line, the Planned
  field with its label under the Goal), expect Remove fully visible and reached by Tab wherever the
  form has a row, and expect the Tab order handle, Planned, Remove inside a row (D-06-41); a
  "Re-run (US-06-30-ops)" table names the rows and columns.
- AC-2 changed to: Given those rows, then the owner runs them in Chrome, Firefox and Safari ("Press
  Tab to highlight each item on a webpage" on), at 320 px in `en` and `uk`, W-25 also at 640 px: no
  horizontal page scroll, nothing of a row cut off, every enabled control reached by Tab with its
  ring. Disabled by design and skipped: handle, field and Remove during the conflict of W-26, the
  handle of a single row (OB-8 step 3).
- Notes → Data changed to: P-19 to P-23; the weeks are named by condition, not by date. W-25, W-27:
  a plannable week with no plan (none ever confirmed) whose previous week has a plan to carry.
  W-26: a plannable week with a confirmed plan. The owner checks both before starting. OB-8 step 3
  needs a new account per browser (P-24).
- Notes added: **Out of scope:** a run between 400 and 639 px and a VoiceOver check of the stacked
  row (owner, CLARIFICATION Q2).
