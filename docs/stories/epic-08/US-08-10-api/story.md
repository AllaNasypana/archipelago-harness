---
id: US-08-10-api
epic: EPIC-08
layer: api
title: Keep the review of a finalized week as it was
risk: high
depends_on: US-08-09-api
brd_refs: [FR-041, BR-009, BR-010, BR-029, NFR-003]
epic_refs:
  [
    WR-AC-18,
    WR-AC-34,
    WR-AC-53,
    WR-13,
    EPIC-02 PRJ-BR-020,
    EPIC-02 PRJ-AC-028,
    EPIC-02 PRJ-AC-034,
    EPIC-02 PRJ-AC-041,
    EPIC-03 GOAL-AC-36,
    D-02-04,
    D-03-05,
    D-08-02,
  ]
version: 1
---

# US-08-10-api — Keep the review of a finalized week as it was

**As** a signed-in user **I want** a finalized week to read the same forever **so that** my history
does not change when my Goals do.

- **AC-1** Given a finalized week, when a Project of its Goals is edited, archived or restored, then
  the review and the answers read exactly as before. _(WR-AC-53; PRJ-BR-020, PRJ-AC-028, 034, 041;
  D-02-04)_
- **AC-2** Given a finalized week, when a Goal of it is edited, archived, restored, completed or
  reopened, or gets a new progress in the current week, then the review and the answers read exactly
  as before. _(WR-AC-53; GOAL-AC-36; D-03-05, D-08-02)_
- **AC-3** Given a pending week, then its review shows the Goals and Projects as they are now.
  _(D-08-02)_
- **AC-4** Given a week is reviewed, its answers saved and it is finalized, then no Goal, its
  progress, status or `version`, no Contribution and no plan version has changed. _(WR-AC-18)_

Notes:

- `risk: high`: it widens the finalization transaction. The review reads names and states live
  (`WeekAttention.of`), so finalizing has to keep what the review shows and that can still change
  (D-08-02); the figures come from records that are locked. What is stored, and in which module, is
  for the spec.
- For CLARIFICATION, together with US-08-09-api: a name or state changed after the review the user
  confirmed would be kept without having been seen. It is refused as a change, or accepted as the
  state at the finalization.
- The Dashboard and Weekly Focus keep reading names and states live, as delivered (D-06-03,
  AD-AC-54).
- Weeks finalized by a developer between US-08-08-api and this story have no kept names: local data
  only.
