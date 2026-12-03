---
artifact_type: clarification
story: US-03-06-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-03T18:55:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-06-api/story.md, version: 2 }
---

# US-03-06-api — Clarification

## Questions

### Q1 [errors] — Which refusal wins when several apply

- **Status:** answered
- **Question:** A Goal that is archived **and** whose Project is archived — `goal_archived` or
  `project_archived`? (D-02-17 already settles that an archived state wins over `stale_write`.)
- **Why it matters:** the e2e and unit tests assert one code per combination; US-03-06-web shows a
  different message and next step for each.
- **Recommended:** `project_archived` → `goal_archived` → `stale_write`. BR-011 orders recovery
  "Restore Project, then Restore Goal", so the Project's code names the first thing the user must
  do; both archived codes win over `stale_write` whatever the `version` (D-02-17 precedent).
- **Answer:** "project_archived first (Recommended)"
- **Decision:** `project_archived` → `goal_archived` → `stale_write`; recorded as D-03-25.

### Q2 [concurrency] — Does the edit lock the Project row `FOR SHARE`

- **Status:** answered
- **Question:** D-03-14 defers to this story whether an edit reads the Project with the same
  `FOR SHARE` locking read as Create. Without it, an edit can commit after a concurrent Archive
  Project committed (BR-011, GOAL-AC-40, NFR-003).
- **Why it matters:** decides the `projects` contract call, an integration race test like
  `create-goal.archive-race.int-spec.ts`, and possibly a renamed or new `ProjectReferences` method
  with its module-map line at acceptance.
- **Recommended:** yes — read the Goal's Project `FOR SHARE` through the `projects` contract inside
  the edit's Unit of Work (generalize `lockForNewChild` or add a sibling method; the plan names
  it), check `archived` before the conditional write, and prove the order with one integration
  test. US-03-07/08 can reuse it.
- **Answer:** "Yes, lock FOR SHARE (Recommended)"
- **Decision:** The edit reads the Goal's Project `FOR SHARE` through the `projects` contract inside
  its Unit of Work, checks `archived` before the conditional write; one integration race test proves
  it.

## Decisions

- D-03-25 (Q1): refusal order on a Goal mutation: `project_archived` → `goal_archived` →
  `stale_write`; both archived codes whatever the `version` — recorded in the epic's decisions.md.
- C1 (Q2): the edit takes the D-03-14 locking read — the Goal's Project `FOR SHARE` through the
  `projects` contract, in the edit's Unit of Work, before the conditional write. Whether
  `lockForNewChild` is generalized or a sibling method is added is the plan's choice; the
  module-map line follows at acceptance. Later Goal mutations still decide at their own
  CLARIFICATION (D-03-14), and may reuse it.

## Assumptions

- A1: The repository answers R1–R13 in `context.md` stand (`PATCH /goals/:id`, full replacement
  of the four fields plus `version`, D-03-17 response, any write increments `version`, no
  lifecycle history); the human did not veto any.

## Out of scope

- Moving a Goal between Projects (epic §1.2); changing status, archive flag or progress.
- Goal lifecycle history (US-03-07/08); Weekly Focus plan versions (EPIC-06).

## Needs an ADR

- None.

## Spec checklist

- `PATCH /goals/:id` (`updateGoal`), `SessionGuard`, `GoalIdParamDto`; OpenAPI with `ApiError`
  and every code it returns.
- Request DTO: `name`, `priority`, `version` (`@IsInt @Min(1) @Max(2147483647)`) required;
  `description`, `deadline` optional, absent or `null` → `NULL`; field rules reused from
  US-03-01-api (no duplication; `CreateGoalRequestDto` carries `projectId`, so the plan shares the
  field decorators); unknown keys (`projectId`, `status`, `progress`, `archived`) →
  `400 validation_failed`, `fieldErrors.<key>: ['whitelist_validation']`.
- Use case order: load Goal → `404 goal_not_found` / `403 forbidden` → lock Project `FOR SHARE`
  → `409 project_archived` → `409 goal_archived` → conditional write `WHERE id AND version` →
  zero rows `409 stale_write` → unique violation `409 goal_name_taken` + `fieldErrors.name`.
- Response: D-03-17 details shape, `version` + 1; status, archive flag, progress, Project unchanged.
- Adapter: raw `UPDATE` sets `updated_at` itself; `deadline` stays `YYYY-MM-DD`; `name_key`
  recomputed (ADR-015); own-name case/apostrophe change allowed.
- Errors: `GoalArchivedError`, stale-write error in `goals/domain/errors.ts`; controller mapping.
- Tests: unit for the use case order (each combination of D-03-25); e2e (200, 400 whitelist and
  field vectors `storedNameVectors`/`descriptionVectors`/`deadlineVectors`, 409 each code, 403
  other Workspace, 404, 401); integration race test Edit vs Archive Project (C1); Completed Goal
  editable.

## Story changes

- AC-4 changed to: Given an archived Goal the answer is `409 goal_archived`; a Goal of an
  Archived Project `409 project_archived`; an older `version` `409 stale_write`; when several
  apply, `project_archived` wins over `goal_archived`, and both over `stale_write` (D-03-25); the
  Project is read `FOR SHARE` in the edit's transaction, so an edit never commits under a Project
  archived concurrently; nothing changes. _(GOAL-AC-29, GOAL-AC-40, BR-011, NFR-003, D-03-25)_
- Notes changed to: module `goals`. Refusal order D-03-25; Project lock per D-03-14 (C1). The
  Description rule follows D-03-06.
