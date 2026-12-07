---
id: US-03-08-api
epic: EPIC-03
layer: api
title: Complete and reopen a Goal
risk: normal
depends_on: null
brd_refs: [FR-019, BR-010, BR-011, NFR-002, NFR-003]
epic_refs:
  [GOAL-AC-22, GOAL-AC-23, GOAL-AC-25, GOAL-AC-26, GOAL-AC-36, GOAL-AC-39, GOAL-AC-40, GOAL-AC-41]
version: 2
---

# US-03-08-api — Complete and reopen a Goal

**As** a signed-in user **I want** to mark a Goal at 100% as completed and reopen it later **so
that** completion is my explicit decision, never a side effect of progress.

- **AC-1** Given my Active, non-archived Goal at 100% in an Active Project, when I complete it,
  then the answer is `200` with the Goal Completed, progress still 100, `version` + 1, and the
  transition kept in the lifecycle history. _(GOAL-AC-23, BR-010, epic §7)_
- **AC-2** Given a Goal below 100%, a Goal of an Archived Project, or an archived Goal that is
  not already Completed, when I complete it, then the answer is a `409` with its own code in the
  order `project_archived` → `goal_archived` → the below-100 code, and nothing changes.
  _(GOAL-AC-23, GOAL-AC-40, BR-010, BR-011, D-03-25)_
- **AC-3** Given my Completed, non-archived Goal in an Active Project, when I reopen it, then the
  answer is `200` with the Goal Active, its progress unchanged (also at 100%), `version` + 1, and
  the transition kept in the history. _(GOAL-AC-26, BR-010)_
- **AC-4** Given a Goal of an Archived Project or an archived Goal that is not already Active,
  when I reopen it, then the answer is a `409` (`project_archived` before `goal_archived`) and
  nothing changes; given a Goal already in the target state (Complete of a Completed, Reopen of an
  Active Goal), whether or not it or its Project is archived, then the answer is `200` with the
  current Goal, no `version` increment and no history entry. _(GOAL-AC-40, BR-011, GOAL-AC-41,
  NFR-003 D30, ADR-016 §4, D-03-27, D-03-29)_
- **AC-5** Given a Goal of another Workspace the answer is `403 forbidden`, an unknown ID `404
goal_not_found`, no valid session `401`; nothing but the Goal and its history changes.
  _(GOAL-AC-39, GOAL-AC-36)_

Notes: module `goals`; extends the lifecycle history of US-03-07-api. The `409` codes are named
at SPECIFICATION (ADR-012 / ADR-016 §4: the resource's own codes). Progress is always 0 in this
epic except in seeded test data; blocking progress updates and Contributions for a Completed Goal
(GOAL-AC-25) and "Reopen creates no Progress Event" are proven by EPIC-04 and EPIC-05 (D-03-05).
