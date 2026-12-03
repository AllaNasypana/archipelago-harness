---
artifact_type: implementation_plan
story: US-03-08-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T21:45:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-03/US-03-08-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-08-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-08-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-08-api/spec-review.md, version: 1 }
---

# US-03-08-api: Plan

## Approach

Add `CompleteGoal` and `ReopenGoal` beside `RestoreGoal` in `goals/application`, each in one Unit of
Work with the check order of spec "Domain rules". `PrismaGoalRepository.transition` widens from two
kinds to four: one guarded raw `UPDATE … RETURNING` per kind, then the existing history `INSERT`
only when a row came back. Two routes in `GoalsController` mirror archive/restore and add the
`goal_archived` and `goal_progress_below_100` mappings. No migration, no new DTO. OpenAPI and
`packages/api-client` are regenerated. Simplest, because every part already exists for US-03-07-api.

## Changes

Order: domain, application, infrastructure, presentation, regenerate. Paths under `apps/api/`.

| #   | File                                                                | What and why                                                                                                                                                                                                                                                                                                                   | AC      |
| --- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| 1   | modify `src/modules/goals/domain/errors.ts`                         | `export class GoalProgressBelowFullError extends Error {}`                                                                                                                                                                                                                                                                     | 2       |
| 2   | modify `src/modules/goals/application/goal-repository.ts`           | port `complete(id: string, at: Date, tx): Promise<GoalView \| null>` and `reopen(...)` alike; doc: guard, `version + 1`, history kind, `null` = no write, no row                                                                                                                                                               | 1,3,5,6 |
| 3   | create `src/modules/goals/application/complete-goal.ts`             | `CompleteGoal`, constructor as `RestoreGoal`; `execute({ userId, goalId }): Promise<GoalDetailsView>`; spec "Domain rules" steps 1-7                                                                                                                                                                                           | 1,2,5-7 |
| 4   | create `src/modules/goals/application/reopen-goal.ts`               | `ReopenGoal`, same shape; target `active`, no progress check                                                                                                                                                                                                                                                                   | 3-7     |
| 5   | modify `src/modules/goals/infrastructure/prisma-goal-repository.ts` | `complete`/`reopen` delegate to `transition`; `kind` widens to `'archived' \| 'restored' \| 'completed' \| 'reopened'`; replace the ternary by the four guarded `UPDATE`s (spec "Persistence"), `::app.goal_status` cast; history insert untouched                                                                             | 1,3,5,6 |
| 6   | modify `src/modules/goals/goals.module.ts`                          | `provide(CompleteGoal, …)`, `provide(ReopenGoal, …)` with the `RestoreGoal` token list                                                                                                                                                                                                                                         | 1,3     |
| 7   | modify `src/modules/goals/presentation/goals.controller.ts`         | `POST :id/complete` (`completeGoal`), `POST :id/reopen` (`reopenGoal`), as `restore`. Map 404, 403, `GoalProjectArchivedError`, `GoalArchivedError` (409 `goal_archived`), complete only `GoalProgressBelowFullError` (409 `goal_progress_below_100`). `@ApiConflictResponse` lists those codes per operation (spec-review F2) | 2,4,7   |
| 8   | regenerate `packages/api-client/openapi.json` + client              | `pnpm --filter @archipelago/api openapi:generate`; never hand-edited                                                                                                                                                                                                                                                           | 1,3     |

## Impact

- `transition` is shared: Archive/Restore SQL, behavior and tests (`prisma-goal-repository.transition.int-spec.ts`, `goals-archive/restore` e2e) must not change.
- `UpdateGoal` (edit of a Completed Goal) untouched (R11). `GoalArchivedError` gets a second mapping site, same code as Edit.
- `test/support/goal-transition-unit.ts` stays as is: its fake and `Kind` are tied to the archive flag. A sibling `test/support/goal-status-unit.ts` (`describeGoalStatus(kind, UseCase)`) serves the two new use cases. `goal-transition-e2e.ts`: `postGoalAction` action type widens to four actions.
- Spec-review F1: after a `null` write and the re-read, a Goal in the target state is answered; one back in the start state with no check failing is answered `200` with the re-read Goal, no retry (pattern 01, as `changed ?? findById`); one failing check 4/5 throws its `409`.
- Module map `goals` line updated at HUMAN_ACCEPTANCE if it lacks Complete/Reopen.

## Migration

None. `goal_transition_kind` has `completed`/`reopened` (`20261203210000_add_goal_transitions`); `goals_progress_check` exists. No `prisma:generate`.

## Decisions

- No new library or pattern. `lockOfChild` (`FOR SHARE`) only for a real change, none for a target-state repeat (pattern 01, R3, D-03-27).
- Write guard is the full start state, no `version` input (ADR-012, ADR-016 §4).
- Code `goal_progress_below_100`, class `GoalProgressBelowFullError` (spec Open points); `409` not `422` (R7).
- Accepted ADR-008, 011, 012, 016 cover everything; no ADR gap.

## AC → test matrix

Unit rows use `describeGoalStatus` for shared cases (not-found, other Workspace, missing membership, ordering).

| AC      | Level       | Test file (under `apps/api/`)                                                                                  | Cases                                                                                                                                                                                                                                                                                                                           |
| ------- | ----------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1       | unit        | `src/modules/goals/application/complete-goal.spec.ts`                                                          | Active at 100 completes once: version + 1, `at` = Clock, progress 100; order `begin, findWorkspaceIdOf, findById, lockOfChild, complete, summaryOf, commit`; lock and write on one `tx`                                                                                                                                         |
| 2       | unit        | same                                                                                                           | progress 99 and 0 → `GoalProgressBelowFullError`; archived Project → project error; archived Goal → `GoalArchivedError`; Project + Goal archived → project first; archived Goal + below 100 → archived first; no write                                                                                                          |
| 3, 4    | unit        | `src/modules/goals/application/reopen-goal.spec.ts`                                                            | reopens Completed at 100 and 60, progress kept, version + 1; archived Project; archived Completed Goal; both → project first; no write                                                                                                                                                                                          |
| 5       | unit        | both specs                                                                                                     | target-state repeat under Active Project, archived Project, archived Goal, both: answers Goal, no lock, no write, log `findById, summaryOf`                                                                                                                                                                                     |
| 6       | unit        | both specs                                                                                                     | write `null` + re-read in target state → answered, one write; re-read at start state → answered (F1); re-read archived / below 100 → own `409`; no retry                                                                                                                                                                        |
| 7       | unit        | both specs                                                                                                     | unknown ID → `WorkspaceResourceNotFoundError("goal")`; other Workspace (also target state, Project archived) → `WorkspaceAccessDeniedError` before lock, summary, write; `MembershipMissingError`                                                                                                                               |
| 1,3,5   | integration | `src/modules/goals/infrastructure/prisma-goal-repository.status.int-spec.ts`                                   | complete: row, `version + 1`, one `completed` row at `at`, progress kept; `null` and no row for progress 99, archived, already Completed. reopen: `reopened` row, progress 100 kept; `null` for Active and archived Completed                                                                                                   |
| 6       | integration | `src/modules/goals/application/complete-goal.archive-race.int-spec.ts`, `reopen-goal.archive-race.int-spec.ts` | vs concurrent Archive Project (model `archive-goal.archive-race.int-spec.ts`): Goal changed before the archive, or `409 project_archived` with no history row; never under an archived Project                                                                                                                                  |
| 6       | integration | `src/modules/goals/application/goal-status.race.int-spec.ts`                                                   | two concurrent Complete, two Reopen: one version bump, one history row, both `200`; Complete vs Reopen: history rows equal real changes (model `archive-goal.race.int-spec.ts`)                                                                                                                                                 |
| 1,2,5,7 | e2e         | `test/goals-complete.e2e-spec.ts`                                                                              | 200 details at progress 100 (`insertGoal({ progress: 100 })`), version + 1, one row at FakeClock instant; 409 `project_archived`, `goal_archived`, `goal_progress_below_100`, combined order, `snapshotOf` unchanged; repeat → 200 no effect (Active/archived Project, archived Goal); 403 + one `warn`; 404; 400 bad UUID; 401 |
| 3,4,5,7 | e2e         | `test/goals-reopen.e2e-spec.ts`                                                                                | 200 at 100 and below, progress kept, version + 1, one `reopened` row; 409 `project_archived`, `goal_archived`, both; repeat of Active (incl. archived) → 200 no effect; 403; 404; 400; 401; Complete, Reopen, Complete history order via `goalTransitionsOf`                                                                    |
| 1,3     | e2e         | `test/openapi.e2e-spec.ts`                                                                                     | add `['complete','completeGoal']`, `['reopen','reopenGoal']` to the goals action table; drift check vs `packages/api-client/openapi.json`                                                                                                                                                                                       |

## Checks

- `pnpm --filter @archipelago/api openapi:generate`; the `packages/api-client` diff shows only the two operations.
- `pnpm db:up`; `pnpm --filter @archipelago/api test:int` and `test:e2e`.
- `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm format:check`, `pnpm build`.
