---
id: US-02-05-api
epic: EPIC-02
layer: api
title: Archive and restore a Project
risk: normal
depends_on: null
brd_refs: [FR-015, BR-007, BR-009, NFR-002, NFR-003]
epic_refs:
  [
    PRJ-AC-022,
    PRJ-AC-025,
    PRJ-AC-028,
    PRJ-AC-030,
    PRJ-AC-031,
    PRJ-AC-032,
    PRJ-AC-033,
    PRJ-AC-034,
    PRJ-AC-035,
    PRJ-AC-036,
    PRJ-AC-041,
  ]
version: 2
---

# US-02-05-api — Archive and restore a Project

**As** a signed-in user **I want** to archive a Project I no longer focus on and restore it later
**so that** it leaves my active views without losing anything.

- **AC-1** Given my Active Project, when I archive it, then the answer is `200` with the
  Project, it becomes Archived, its `version`
  increases by 1, and nothing but the Project's own record changes. _(PRJ-AC-022, PRJ-AC-025,
  PRJ-AC-028, PRJ-AC-034, PRJ-BR-006, PRJ-BR-013, PRJ-BR-020)_
- **AC-2** Given my Archived Project, when I restore it, then the answer is `200` with the
  Project, it becomes Active at once, its
  `version` increases by 1, nothing else changes, and it can be edited again.
  _(PRJ-AC-030, PRJ-AC-031, PRJ-AC-032, PRJ-AC-033, PRJ-BR-018)_
- **AC-3** Given a Project already in the target state, when archive or restore is repeated, then
  the answer is `200` with the current Project, with no change and no `version` increase.
  _(NFR-003 D30, ADR-016 §4, epic §13.4)_
- **AC-4** Given an Archived Project named `Health`, when another Project is created or renamed
  to `health` surrounded by spaces or to `HEALTH`, then the answer is `409 project_name_taken`. _(PRJ-BR-009, D10, epic
  §11 QA)_
- **AC-5** Given a Project of another Workspace the answer is `403 forbidden`, for an unknown ID
  `404 project_not_found`, without a valid session `401`; the state does not change.
  _(PRJ-AC-036, PRJ-AC-035, ADR-011)_

Notes:

- Module `projects`. First state transitions: no request body and no `version` (ADR-012); the
  conditional write checks the starting state and a zero-row result is re-read to tell "already
  there" from "not allowed" (ADR-016 §4).
- What an Archived Project blocks on Goals, Contributions and Progress, and the Goal-state and
  Weekly Focus proofs, belong to later epics (D-02-02, D-02-03, D-02-04).
- Endpoints (clarification C1): `POST /api/v1/projects/:id/archive` (`archiveProject`) and
  `POST /api/v1/projects/:id/restore` (`restoreProject`), no request body, `200` with the Project
  on the first call and on a repeat.
- `archived_at` comes from the `Clock` port (C2).
- A concurrent opposite transition between the zero-row write and the re-read also answers `200`
  with the re-read Project; no retry, no new error code (C3).
