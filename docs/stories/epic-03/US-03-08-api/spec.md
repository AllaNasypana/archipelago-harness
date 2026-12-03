---
artifact_type: specification
story: US-03-08-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T21:30:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-03/US-03-08-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-08-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-08-api/clarification.md, version: 1 }
---

# US-03-08-api — Complete and reopen a Goal

## Summary

Two payload-free endpoints in the `goals` module let a signed-in user mark an Active Goal at 100%
as Completed and reopen a Completed Goal. Each real change bumps `version` and adds one row to the
lifecycle history of US-03-07-api. A repeat on a Goal already in the target state is a `200` with no
effect; every other forbidden state is a `409` with the resource's own code.

## Acceptance criteria

- **AC-1** Given my Active, non-archived Goal at progress 100 in an Active Project, when I
  `POST /goals/:id/complete`, then `200` with the Goal details: `status: "completed"`, `progress`
  100, `version` + 1, and one `completed` history row at the Clock time. _(GOAL-AC-23, BR-010,
  FR-019, epic §7)_
- **AC-2** Given a Goal that would change by Complete but is refused, when I complete it, then
  `409` and nothing changes, with the first code that applies in this order: `project_archived`
  (Project archived) → `goal_archived` (Goal archived, not Completed) → `goal_progress_below_100`
  (progress < 100). _(GOAL-AC-23, GOAL-AC-40, BR-010, BR-011, D-03-25, C1)_
- **AC-3** Given my Completed, non-archived Goal in an Active Project, when I
  `POST /goals/:id/reopen`, then `200` with `status: "active"`, `progress` unchanged (also at 100),
  `version` + 1, and one `reopened` history row. _(GOAL-AC-26, BR-010, FR-019)_
- **AC-4** Given a Goal of an Archived Project or an archived Completed Goal, when I reopen it, then
  `409` and nothing changes: `project_archived` before `goal_archived`. _(GOAL-AC-40, BR-011,
  D-03-25)_
- **AC-5** Given a Goal already in the target state (Complete of a Completed, Reopen of an Active
  Goal), whether or not the Goal or its Project is archived, when I call the endpoint, then `200`
  with the current Goal, no `version` increment, no history row, no Project lock. _(GOAL-AC-41,
  NFR-003 D30, ADR-016 §4, D-03-27, D-03-29)_
- **AC-6** Given two concurrent transitions on one Goal, or a transition racing an Archive Project,
  then the Goal changes at most once (one `version` bump, one history row) and the loser gets the
  `200` of AC-5 or the `409` of AC-2/AC-4; a Goal is never completed or reopened under a Project
  archived before it. _(NFR-003, D-03-14, ADR-016 §4)_
- **AC-7** Given a Goal of another Workspace, then `403 forbidden` (one `warn` log); an unknown ID,
  `404 goal_not_found`; no valid session, `401`. Nothing but the Goal and its history rows changes
  (progress, name, other tables untouched). _(GOAL-AC-39, GOAL-AC-36, NFR-002, ADR-011)_

## Out of scope

- Blocking progress updates and Contributions for a Completed Goal (GOAL-AC-25), 100% never
  auto-completing (GOAL-AC-22), "Reopen creates no Progress Event": EPIC-04/05 (D-03-05).
- The history eligibility contract method (BR-014): EPIC-04 story that needs it (epic §7).
- A confirmation flag: "with confirmation" (BR-010, FR-019, GOAL-AC-23) is the web dialog (R9).
- Editing a Completed Goal's metadata: already delivered by US-03-06-api (R11).
- Finalized Contributions, Progress Events, plan versions, Reflections (GOAL-AC-36): tested by their
  epics (D-03-05); here only AC-7's "nothing else changes".
- Shared validation vectors: the endpoints take no body, query or `version`; nothing to mirror.

## Design — api

### Endpoints

| Method | Path (under `/api/v1`) | Auth           | Success                                              |
| ------ | ---------------------- | -------------- | ---------------------------------------------------- |
| POST   | `/goals/:id/complete`  | `SessionGuard` | `200` (`@HttpCode(200)`), operationId `completeGoal` |
| POST   | `/goals/:id/reopen`    | `SessionGuard` | `200`, operationId `reopenGoal`                      |

Both live in `GoalsController` beside archive/restore, with `@ApiBearerAuth`, 200/400/401/403/404/409
decorators in the same style. The generated OpenAPI and `packages/api-client` are regenerated.

### Request DTO

No body, no `version` (ADR-012 payload-free transition). Path: `GoalIdParamDto` (existing, UUID).

### Response DTO

`GoalDetailsResponseDto` unchanged (D-03-17): the D-03-15 Goal plus `project { id, name, archived }`
from `ProjectReferences.summaryOf`. No new DTO.

### Errors

ADR-008 body, code only.

| Status | Code                                  | When                                                                                                                          |
| ------ | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| 401    | `session_invalid` / `session_expired` | no valid session (`SessionGuard`)                                                                                             |
| 403    | `forbidden`                           | Goal of another Workspace                                                                                                     |
| 404    | `goal_not_found`                      | unknown ID                                                                                                                    |
| 409    | `project_archived`                    | the Project is archived and the call would change the Goal                                                                    |
| 409    | `goal_archived`                       | the Goal is archived and the call would change it (Complete of an archived Active Goal, Reopen of an archived Completed Goal) |
| 409    | `goal_progress_below_100`             | Complete of an Active, non-archived Goal with progress < 100 (new)                                                            |

New domain error `GoalProgressBelowFullError` in `domain/errors.ts`, mapped in the controller to
`ApiErrorException(409, 'goal_progress_below_100')`. `GoalProjectArchivedError` and
`GoalArchivedError` are reused (their mapping gets added to the new handlers). A `409` is used, not
`422` (ADR-012, ADR-016 §4 override ADR-008's general line; R7). Malformed UUID: existing `400
validation_failed` of `GoalIdParamDto`.

### Authorization

Any signed-in user for their own Workspace. Load by ID, then `assertWorkspaceResource` (ADR-011):
no row `404`, another Workspace `403` with the one `warn` log, before any lock or write.

### Domain rules (module `goals`)

- State is `status` (active/completed) and `archived` (independent); progress is never touched.
- Complete: start state `status = active AND not archived AND progress = 100` in an Active Project
  (BR-010, BR-011). Reopen: `status = completed AND not archived` in an Active Project.
- Use cases `CompleteGoal`, `ReopenGoal` (`application/complete-goal.ts`, `reopen-goal.ts`), each
  in one Unit of Work, constructed like `RestoreGoal` (`UnitOfWork`, `CallerWorkspace`,
  `GoalRepository`, `ProjectReferences`, `Clock`). Check order (C1, D-03-25/27/29):
  1. `callerWorkspace.of`, `findById`, `assertWorkspaceResource`.
  2. Target state reached (Complete: `status = completed`; Reopen: `status = active`), whatever
     the archive flags: skip to step 7 with no lock and no write (AC-5).
  3. `projectReferences.lockOfChild` (`FOR SHARE`); `archived` throws `GoalProjectArchivedError`.
  4. Goal archived: `GoalArchivedError`.
  5. Complete only: `progress < 100`: `GoalProgressBelowFullError`.
  6. `goals.complete` / `goals.reopen(id, clock.now(), tx)`. On `null` (a concurrent change won)
     re-read with `findById` in the same `tx` and take that Goal as the answer; no retry. The lock
     of step 3 holds the Project state, so the re-read Goal is either in the target state (answer
     it, AC-5) or the state checks 4/5 are re-applied to it and throw the own `409`.
  7. `summaryOf` (non-locking) and return `{ ...goal, project }`.

### Persistence

No migration: `goal_transition_kind` already has `completed`/`reopened` (migration
`20261203210000_add_goal_transitions`) and `goals_progress_check` already bounds progress.

- `GoalRepository` port gets `complete(id, at, tx)` and `reopen(id, at, tx)`, each
  `Promise<GoalView | null>` (`null`: no write, no history row).
- `PrismaGoalRepository.transition` kind widens to `'archived' | 'restored' | 'completed' |
'reopened'`; one raw `UPDATE … RETURNING` with the full start-state guard, `version + 1`,
  `updated_at = now()`, then `INSERT INTO app.goal_transitions` only when a row came back (as
  today):
  - complete: `SET status = 'completed' WHERE id = $1 AND status = 'active' AND archived_at IS NULL
AND progress = 100`;
  - reopen: `SET status = 'active' WHERE id = $1 AND status = 'completed' AND archived_at IS NULL`.
- The `occurred_at` is `Clock.now()`, the same value as the write (`at`).

### Side effects

None: no outbox event, no email (no external effect). The history row is part of the same
transaction (AGENTS.md §3.9).

### Shared vectors

None (no input to validate).

## Open points

- The code name `goal_progress_below_100` and error class `GoalProgressBelowFullError` are the
  spec's choice (story Notes); a different name is only a rename in the controller and tests.
- Tests (for the plan): unit matrix per use case incl. combined refusals (archived Project +
  archived Goal + below 100) and archived target-state repeats; e2e per endpoint with `snapshotOf`
  "nothing changes", history rows via `goalTransitionsOf`, a Goal seeded with `insertGoal({
progress: 100 })`, cross-Workspace `403`, `404`, `401`; int race tests modelled on
  `archive-goal.archive-race.int-spec.ts` and `archive-goal.race.int-spec.ts` (AC-6). The unit kit
  `goal-transition-unit.ts` (`Kind`) is extended or mirrored by the plan.
- The module map line for `goals` (Complete, Reopen, history) is updated at HUMAN_ACCEPTANCE if it
  does not already name them.
