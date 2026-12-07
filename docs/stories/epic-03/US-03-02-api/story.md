---
id: US-03-02-api
epic: EPIC-03
layer: api
title: Get a Goal by ID
risk: normal
depends_on: null
brd_refs: [FR-016, BR-010, BR-011, NFR-002]
epic_refs: [GOAL-AC-22, GOAL-AC-37, GOAL-AC-39]
version: 2
---

# US-03-02-api — Get a Goal by ID

**As** a signed-in user **I want** to read one of my Goals with its Project's state **so that**
Goal Details can show what I may do with it.

- **AC-1** Given my Goal, when I read it by ID, then the answer is `200` with the D-03-15 Goal
  fields (Name, Description, Priority, Deadline, status (Active or Completed), archive flag,
  progress, `version`, `projectId`, `createdAt`) plus `project: { id, name, archived }`.
  _(FR-016, BR-010, ADR-012 Read, D-03-17)_
- **AC-2** Given a Goal at 100% progress that was never completed, then its status is still
  Active. _(GOAL-AC-22, BR-010)_
- **AC-3** Given a Goal whose Project is archived, then the Goal keeps its own status and archive
  flag in the answer, and the Project's archive state is reported separately. _(BR-011, EPIC-02
  PRJ-AC-025)_
- **AC-4** Given a Goal of another Workspace the answer is `403 forbidden`, an unknown ID `404
goal_not_found`, a malformed ID `400 validation_failed`, no valid session `401`; the API offers
  no delete operation for Goals. _(GOAL-AC-39, GOAL-AC-37, ADR-011)_

Notes: module `goals`; reuses the ADR-011 helper (D-02-16) and the `projects` contract of
US-03-01-api for the Project's name and state. The details shape is returned by this read and
every later single-Goal endpoint; Create keeps the base shape (D-03-17). Overdue is added by
US-03-12-api (D-03-03). Tests seed progress values directly: no endpoint changes progress until
EPIC-05.
