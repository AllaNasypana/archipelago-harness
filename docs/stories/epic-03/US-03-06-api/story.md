---
id: US-03-06-api
epic: EPIC-03
layer: api
title: Edit a Goal
risk: normal
depends_on: null
brd_refs: [FR-018, BR-008, BR-010, BR-011, NFR-002, NFR-003]
epic_refs: [GOAL-AC-09, GOAL-AC-20, GOAL-AC-21, GOAL-AC-29, GOAL-AC-39, GOAL-AC-40, GOAL-AC-41]
version: 2
---

# US-03-06-api — Edit a Goal

**As** a signed-in user **I want** to change a Goal's Name, Description, Priority and Deadline
**so that** it reflects what I now intend, also after I completed it.

- **AC-1** Given my Active or Completed Goal in an Active Project and the `version` I read, when I
  save a valid Name, Description, Priority and Deadline, then the answer is `200` with the Goal,
  `version` + 1, and its status, archive flag, progress and Project unchanged. _(GOAL-AC-20,
  BR-010, ADR-012)_
- **AC-2** Given the request, then only those four fields can be changed: a Project, status or
  progress in it is `400 validation_failed`. _(GOAL-AC-09, GOAL-AC-21)_
- **AC-3** Given the fields, then they follow the rules of US-03-01-api AC-2; a Name taken in the
  same Project is `409 goal_name_taken`; a change of case or apostrophe of the Goal's own Name is
  allowed. _(BR-008, GOAL-AC-41, ADR-015)_
- **AC-4** Given an archived Goal the answer is `409 goal_archived`; a Goal of an Archived Project
  `409 project_archived`; an older `version` `409 stale_write`; when several apply,
  `project_archived` wins over `goal_archived`, and both over `stale_write` (D-03-25); the Project is
  read `FOR SHARE` in the edit's transaction, so an edit never commits under a Project archived
  concurrently; nothing changes. _(GOAL-AC-29, GOAL-AC-40, BR-011, NFR-003, D-03-25)_
- **AC-5** Given a Goal of another Workspace the answer is `403 forbidden`, an unknown ID `404
goal_not_found`, no valid session `401`. _(GOAL-AC-39, ADR-011)_

Notes: module `goals`. Refusal order D-03-25; Project lock per D-03-14 (clarification C1). The
Description rule follows D-03-06.
