---
artifact_type: clarification
story: US-04-15-ops
layer: ops
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-11T09:30:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-15-ops/story.md, version: 2 }
---

# US-04-15-ops — Clarification

## Questions

### Q1 [scope] — Groups added and rows re-run

- **Status:** answered
- **Question:** Which groups are added and which existing rows are re-run beyond AC-2's GL-6,
  GF-1, GF-2, GF-6?
- **Why it matters:** infra/AGENTS.md re-runs "every row a fix changed". Goal Details gained the
  Contributions section (View all, Add Contribution, Try again), so the Tab-through texts of GD-1
  to GD-4, GD-10, GD-11 and GD-12 are incomplete; GF-11 and GF-13 follow GF-1 (context R9). The
  saved line (D-04-09) is not named in AC-1 but its controls are new (pattern 12).
- **Recommended:** new groups for the list and filters, the Add dialog (list and Goal Details),
  Edit, Delete and the Goal Details section (incl. the saved line, Load More, Restore); re-run
  GL-6, GF-1, GF-2, GF-6, GF-11, GF-13 (Create, from a Project, Edit) and GD-1 to GD-4, GD-12 with
  "the Contributions section's controls follow"; GD-10, GD-11 only if their section shows a
  control (archived: none, README).
- **Answer:** "Recommended set"
- **Decision:** Add groups for the list and filters, the Add dialog (list and Goal Details), Edit, Delete and the Goal Details section (incl. saved line, Load More, Restore); re-run GL-6, GF-1, GF-2, GF-6, GF-11, GF-13 (Create, from a Project, Edit) and GD-1 to GD-4, GD-12 ("the Contributions section's controls follow"); GD-10, GD-11 only if their section shows a control.

### Q2 [environments] — Data preparation

- **Status:** answered
- **Question:** Reuse the local account and data of the earlier passes, and how to make the
  Contributions data?
- **Why it matters:** P-3 asks for a past Deadline "if the form accepts one"; after D-04-18 it
  does not, so on a fresh account GD-1's Overdue part is `not run`. Rows need: 26+ in one range
  (Load More), a day over 24 h, an entry in an earlier open week (cross-week Edit), entries of an
  archived Goal, an archived Project and both (Restore), a finalized row (context R15), a filter
  with no result, Project-filter search.
- **Recommended:** reuse the existing local account if present (else re-make P rows, GD-1 Overdue
  per its own text); add Contribution P rows made in the UI (26 short entries in one past open
  week), Contributions on archived Goal/Project/both made before archiving (or Restore → add →
  Archive), one owner-only SQL step for `finalized_at`; Restore rows end in their starting state.
- **Answer:** "Recommended"
- **Decision:** Reuse the existing local account if present, else re-make the P rows (GD-1 Overdue per its own text). New Contribution P rows made in the UI: 26 short entries in one past open week, a day over 24 h, an entry in an earlier open week, entries on the archived Goal, Project and both made before archiving (or Restore → add → Archive), a filter with no result. One owner-only `pnpm db:psql` step on the local dev DB sets `finalized_at` (never an agent, never another DB, no id recorded). Restore rows end in their starting state (Archive again).

### Q3 [manual] — Safari-default smoke rows

- **Status:** answered
- **Question:** Which Contributions rows join the Safari-default smoke list?
- **Why it matters:** smoke rows are the only Safari-default coverage (D-03-09 (2)).
- **Recommended:** five: the row Goal link, Add Contribution, Add dialog Tab order, Add dialog
  focus loop, Esc returns the focus to Add; GF-1 smoke re-run with the Deadline.
- **Answer:** "Recommended five + GF-1"
- **Decision:** Safari-default smoke gains five rows: the row Goal link, Add Contribution, Add dialog Tab order, Add dialog focus loop, Esc returns focus to Add; GF-1 smoke re-run with the DatePicker Deadline.

### Q4 [verification] — 320 px entry points and locale

- **Status:** answered
- **Question:** AC-4 names the Add dialog from the list. Also from Goal Details, and in `uk`?
- **Why it matters:** NFR-006 and the epic gate name "Add Contribution" (both entry points);
  US-04-14-web handed its 320 px row wrap here.
- **Recommended:** Add from the list and from Goal Details at 320 px, `en` only; fully usable (Tab
  to every control, save) and no horizontal page scroll; other 320 px overflow seen along the way
  is listed with page, width and column, not a row.
- **Answer:** "List + Goal Details, en"
- **Decision:** 320 px check of Add from the list and from Goal Details, `en` only: every control reached by Tab, the entry saves, no horizontal page scroll; other 320 px overflow seen is listed (page, width, column), not a row.

### Q5 [verification] — Forced server states

- **Status:** answered
- **Question:** Are states that need a forced server answer (stale `409`, locked, `409
  project_archived` toast, save failure, Try again) rows of the pass?
- **Why it matters:** they need two tabs or a stopped api; D-03-13 says the pass checks only what
  a keyboard shows, and their focus logic is proven in jsdom.
- **Recommended:** only states reachable by keyboard with the prepared data; stale/locked/failure
  focus as `C` rows citing their specs; screen-reader checks are not rows.
- **Answer:** "Keyboard-reachable only"
- **Decision:** Only states reachable by keyboard with the prepared data are `B` rows; stale `409`, locked, `project_archived` toast, save failure and Try again focus are `C` rows citing their specs; screen-reader checks (US-04-10-web M2, US-04-19-web M3) are not rows.

## Decisions

- C1 (Q1): New groups for the list + filters, Add (list and Goal Details), Edit, Delete, Goal
  Details section (saved line, Load More, Restore); re-run GL-6, GF-1, GF-2, GF-6, GF-11, GF-13,
  GD-1–GD-4, GD-12; GD-10/GD-11 only if their section shows a control.
- C2 (Q2): Reuse the local account; Contribution P rows made in the UI; one owner-only SQL step for
  `finalized_at` on the local dev DB; Restore rows end in their starting state.
- C3 (Q3): Five new Safari-default smoke rows + GF-1 smoke re-run.
- C4 (Q4): 320 px check of Add from the list and from Goal Details, `en` only.
- C5 (Q5): Forced server states are `C` rows citing specs; screen-reader checks are not rows.

## Assumptions

- None beyond the repository answers R1–R18 in `context.md` (not vetoed).

## Out of scope

- Fixing any defect the pass finds (a web story by a backlog amend; D-03-02, D-04-11).
- `uk` locale and screen-reader checks in this pass.
- Forced server states as browser rows (two tabs, stopped api).

## Needs an ADR

- None.

## Spec checklist

- Files: `docs/runbooks/keyboard-verification.md` (new groups, Re-run table, extended P rows, §6
  template, smoke list) and the empty results template in `implementation.md`.
- Every new row with its steps, expected result and mark `B`/`C` (a `C` cites a spec under
  `apps/web/src`), named from `en.json` strings.
- Re-run table: GL-6 (first filter, D-03-48/D-04-15), GF-1, GF-2, GF-6, GF-11, GF-13 (DatePicker,
  D-03-50; today-or-later, D-04-18), GD-1–GD-4, GD-12 (section controls follow); kept rows named
  with their earlier results.
- Data preparation P rows (C2), including the owner-only SQL step and restoring the start state.
- 320 px rows for both Add entry points (C4); browser columns and versions; by-exception recording;
  `not met` names its layer.
- Drift fixes: GL-6 "never `not met`", GF-1 "date parts", P-3 "past Deadline".

## Story changes

- AC-1: add "the saved line, Restore, and Goal Details' Add Contribution" to the listed rows.
- AC-2 changed to: Given the rows changed since the last pass, then GL-6 expects the focus on the
  first filter (D-03-48), the Goal-form Deadline rows (GF-1, GF-2, GF-6, GF-11, GF-13) expect the
  DatePicker with today-or-later (D-03-50, D-04-18), and GD-1 to GD-4 and GD-12 include the
  Contributions section's controls. _(D-04-11)_
- AC-4 changed to: Given the Add dialog opened from the list and from Goal Details at 320 px, then
  the pass records that it is fully usable (every control by Tab, the entry saves) with no
  horizontal page scroll. _(NFR-006)_
- AC-5 added: Given the runbook's data preparation, then the P rows make the Contributions data in
  the UI and name the one owner-only SQL step for a finalized row on the local dev database.
  _(D-04-10)_
