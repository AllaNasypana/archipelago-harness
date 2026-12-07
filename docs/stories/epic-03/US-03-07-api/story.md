---
id: US-03-07-api
epic: EPIC-03
layer: api
title: Archive and restore a Goal
risk: normal
depends_on: null
brd_refs: [FR-020, BR-009, BR-011, NFR-002, NFR-003]
epic_refs:
  [
    GOAL-AC-27,
    GOAL-AC-30,
    GOAL-AC-33,
    GOAL-AC-34,
    GOAL-AC-35,
    GOAL-AC-36,
    GOAL-AC-37,
    GOAL-AC-39,
    GOAL-AC-40,
    GOAL-AC-41,
    EPIC-02 PRJ-AC-025,
    EPIC-02 PRJ-AC-032,
  ]
version: 2
---

# US-03-07-api — Archive and restore a Goal

**As** a signed-in user **I want** to archive a Goal I no longer pursue and restore it later
**so that** it leaves my active views without losing its status, progress or history.

- **AC-1** Given my Active or Completed Goal, when I archive it, then the answer is `200` with the
  Goal archived, its status and progress unchanged, `version` + 1, and the time of the transition
  kept in the Goal's lifecycle history. _(GOAL-AC-27, GOAL-AC-30, epic §7)_
- **AC-2** Given my archived Goal whose Project is Active, when I restore it, then the answer is
  `200` at once with the Goal not archived, its earlier status and progress unchanged,
  `version` + 1, and the transition kept in the history. _(GOAL-AC-33)_
- **AC-3** Given my Goal whose Project is archived, when I archive it (not archived) or restore it
  (archived), then the answer is `409 project_archived` and nothing changes; archiving or restoring
  a Project changes no Goal's status or archive flag, so a restored Project keeps an archived Goal
  archived. _(GOAL-AC-34, GOAL-AC-35, GOAL-AC-40, BR-011, D-03-07, EPIC-02 PRJ-AC-025,
  PRJ-AC-032)_
- **AC-4** Given a Goal already in the target state, whether its Project is Active or archived,
  when archive or restore is repeated, then the answer is `200` with the current Goal, no change,
  no `version` increase and nothing added to the history. _(GOAL-AC-41, NFR-003 D30, ADR-016 §4,
  D-03-27)_
- **AC-5** Given a Goal of another Workspace the answer is `403 forbidden`, an unknown ID `404
goal_not_found`, no valid session `401`; nothing but the Goal and its history changes.
  _(GOAL-AC-39, GOAL-AC-36)_

Notes:

- Module `goals`; first state transitions of the module, so this story creates the lifecycle
  history (epic §7, D-03-05) that US-03-08-api extends and EPIC-04 queries. Storage design is
  SPECIFICATION's.
- Archiving a Goal of an archived Project: D-03-07 DECIDED, `409 project_archived`; D-03-27:
  target-state repeats are `200`.
- No delete endpoint exists (GOAL-AC-37); the Contributions, Progress and Weekly Focus effects of
  an archived Goal belong to EPIC-04, 05, 06 (D-03-05).
