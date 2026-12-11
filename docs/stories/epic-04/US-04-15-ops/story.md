---
id: US-04-15-ops
epic: EPIC-04
layer: ops
title: Verify the Contributions screens by keyboard
risk: normal
depends_on: US-04-14-web
brd_refs: [NFR-005, NFR-006, FR-050, FR-051]
epic_refs: [D-04-11, D-04-10, D-04-18, D-03-02, D-03-09, D-03-48, D-03-50]
version: 2
---

# US-04-15-ops — Verify the Contributions screens by keyboard

**As** the owner **I want** a recorded keyboard pass over the Contributions screens and the Goal
rows the foundation stories changed **so that** NFR-005 is checked in real browsers before the
epic review.

- **AC-1** Given `docs/runbooks/keyboard-verification.md`, then it has rows for the Contributions
  List (table, filters with the DatePickers and selects, Clear filters, Load More, row actions,
  Restore, the saved line), the Add Contribution of Goal Details, the Add, Edit and Delete dialogs (focus on open and close, trapping, Esc, Enter, unsaved
  changes) and the Goal Details section, each with its expected result. _(NFR-005, FR-050,
  FR-051)_
- **AC-2** Given the rows changed since the last pass, then GL-6 expects the focus on the first
  filter (D-03-48), the Goal-form Deadline rows (GF-1, GF-2, GF-6, GF-11, GF-13) expect the
  DatePicker with today-or-later (D-03-50, D-04-18), and GD-1 to GD-4 and GD-12 include the
  Contributions section's controls. _(D-04-11)_
- **AC-3** Given the pass is run in Chrome, Firefox and Safari as infra/AGENTS.md → Manual
  verification requires, then the results are recorded by exception with browser versions; every
  `not met` names the layer that owns the defect. _(D-03-09)_
- **AC-4** Given the Add dialog opened from the list and from Goal Details at 320 px, then the
  pass records that it is fully usable (every control by Tab, the entry saves) with no horizontal
  page scroll. _(NFR-006)_
- **AC-5** Given the runbook's data preparation, then the P rows make the Contributions data in
  the UI and name the one owner-only SQL step for a finalized row on the local dev database.
  _(D-04-10)_

Notes: ops area: one verification pass and its runbook (`docs/runbooks/`). A defect becomes a web
story by a backlog amend, never fixed here. Last before `EPIC_REVIEW`.
