---
id: US-03-01-api
epic: EPIC-03
layer: api
title: Create a Goal
risk: high
depends_on: null
brd_refs: [FR-016, BR-008, BR-009, BR-011, NFR-002, NFR-003]
epic_refs:
  [
    GOAL-AC-01,
    GOAL-AC-02,
    GOAL-AC-03,
    GOAL-AC-04,
    GOAL-AC-05,
    GOAL-AC-06,
    GOAL-AC-07,
    GOAL-AC-09,
    GOAL-AC-11,
    GOAL-AC-39,
    GOAL-AC-40,
    GOAL-AC-41,
    GOAL-AC-44,
    D-03-06,
    D-03-14,
    D-03-15,
    D-03-16,
  ]
version: 2
---

# US-03-01-api — Create a Goal

**As** a signed-in user **I want** to create a Goal inside one of my Active Projects **so that** I
can plan my focus around a concrete outcome.

- **AC-1** Given my Active Project, when I create a Goal (`POST /api/v1/goals`) with a valid Name
  and Priority and an optional Description and Deadline, then the answer is `201` with the Goal
  (shape D-03-15): Active, not archived, progress 0, `version` 1, the stored Name, and that
  Project, which no later request can change. _(GOAL-AC-01, GOAL-AC-07, GOAL-AC-09, BR-008)_
- **AC-2** Given the request, then the Name is normalized and checked like a Project name (2–100
  after normalization, no control characters), the Description follows the Project Description
  rule (trimmed, blank stored as none, at most 1,000 characters, D-03-06), the Priority is
  required (`P1`, `P2`, `P3`, no default) and the Deadline is absent, `null` or a real
  `YYYY-MM-DD` calendar date, past, today or future (D-03-16); anything else is
  `400 validation_failed` with `fieldErrors`. _(GOAL-AC-02, GOAL-AC-04…06, GOAL-AC-11; ADR-015,
  D-02-06, D-02-08)_
- **AC-3** Given a Goal in the same Project whose Name is the same after normalization, ignoring
  case and the apostrophe variant — archived Goals included — when I create another, then the
  answer is `409 goal_name_taken` with `fieldErrors.name`; two concurrent creates of one name
  give exactly one Goal; the same Name in another Project is allowed. _(GOAL-AC-03, GOAL-AC-41,
  D10, ADR-015)_
- **AC-4** Given a `projectId` that is not a UUID the answer is `400 validation_failed`; of an
  unknown Project `404 project_not_found`; of another Workspace's Project `403 forbidden`; of an
  Archived Project `409 project_archived`, checked in that order and before the name; a Project
  archived while the Goal is being created never ends up with that Goal unless the Goal was
  committed first (D-03-14); nothing is created on a refusal. _(GOAL-AC-40, GOAL-AC-44, BR-009,
  NFR-003, ADR-011)_
- **AC-5** Given no valid session the answer is `401`; a created Goal belongs to the caller's
  Workspace whatever the request contains. _(GOAL-AC-39, NFR-002)_

Notes:

- Module `goals` (new, module map: planned) plus one `projects` contract method that `goals`
  uses for the parent Project's state and Workspace (D-02-02: the first EPIC-03 story adds it).
  Justified size exception and `risk: high`: it spans two backend modules (US-02-01-api
  precedent). A new table only; no change to existing tables.
- Vectors (ADR-004): the Name reuses `storedNameVectors`, the Description reuses
  `descriptionVectors` (D-03-06), and this story writes `deadlineVectors` (D-03-16).
- `version` (ADR-012) from the start; the unique index on the Project and the name key decides
  (ADR-015); a repeat is `409 goal_name_taken` (ADR-016 §2).
- No transition exists yet; the lifecycle history starts with US-03-07-api (D-03-05).
