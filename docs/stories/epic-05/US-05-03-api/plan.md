---
artifact_type: implementation_plan
story: US-05-03-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-12T14:30:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-05/US-05-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-03-api/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-03-api/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-03-api/spec-review.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-02-api/spec.md, version: 2 }
---

# US-05-03-api — Implementation plan

## Approach

All work stays in the `goals` module; no new use case, port method, error, DTO, model or
migration. `UpdateGoalProgress.execute` is reordered to the spec's step table: week lock, then
`lockOfChild`, then the Goal-state, stale and unchanged checks, then the guarded `setProgress`
(with a `null` re-read in the same `tx`, as `update-goal.ts` does). `setProgress` gains
`AND status = 'active' AND archived_at IS NULL` in its `WHERE`, so a concurrent Archive or Complete
makes the loser write nothing. The controller maps four more domain errors to `409`, and the
OpenAPI file and client are regenerated. Existing locks and ports are reused, which is the
smallest way to meet C1 and C2.

## Changes

| #   | File (create / modify)                                                                | What and why                                                                                                                                                                                                                                                                                                                                                                                  | AC                  |
| --- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| 1   | `apps/api/src/modules/goals/application/update-goal-progress.ts` (modify)             | `execute` signature unchanged. New step order of spec "Use case" table: load + `assertWorkspaceResource`; `clock.now`, `weeksOfInstants`, `weekLock.assertOpen`; `lockOfChild` (archived → `GoalProjectArchivedError`); loaded `archived` → `GoalArchivedError`, `completed` → `GoalCompletedError`; version → stale; same value → unchanged; guarded `setProgress`; on `null` a private `refusalAfterLostWrite` re-reads `findById(…, tx)` and throws archived / completed / stale; then Event, `summaryOf`. Update the class comment ("refusals run before any lock"). | AC-1–AC-6           |
| 2   | `apps/api/src/modules/goals/application/goal-repository.ts` (modify)                  | Doc comment of `setProgress` only: `null` means stale, Archived or Completed. Signature unchanged.                                                                                                                                                                                                                                                                                            | AC-5                |
| 3   | `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.ts` (modify)        | `setProgress` raw SQL: add `AND status = 'active' AND archived_at IS NULL` beside `id`, `version`, `progress = previousProgress` (`transition()` style); update its doc comment. Still writes only `progress`, `updated_at`, `version + 1`.                                                                                                                                                    | AC-1, AC-2, AC-5    |
| 4   | `apps/api/src/modules/goals/presentation/goals.controller.ts` (modify)                | `updateProgress`: map `WeekFinalizedError` (import from `../../weeks/contracts/index.js`), `GoalProjectArchivedError`, `GoalArchivedError`, `GoalCompletedError` to `ApiErrorException(409, <code>)` beside the existing mappings; extend `@ApiConflictResponse` description with `week_finalized`, `project_archived`, `goal_archived`, `goal_completed`, `stale_write` in C1 order.      | AC-1–AC-4           |
| 5   | `packages/api-client/openapi.json`, `packages/api-client/src/generated/**` (regenerate) | Run `pnpm --filter @archipelago/api openapi:generate`; commit the output; never hand-edited.                                                                                                                                                                                                                                                                                                  | AC-1–AC-4 (contract) |
| 6   | `apps/api/test/support/goals-test-module.ts` (modify)                                 | `GoalsTestApp` gains `updateGoalProgress: UpdateGoalProgress`, built with `new WeekLock(new PrismaWeekRepository())` and the module's `clock` (F7: the app has no `WeekLock` today). Test support, not `src`.                                                                                                                                                                                  | AC-5, AC-6, AC-7    |

Tests (new and changed files) are TEST_FIRST's; their rows are in the matrix. No change to
`workflows/`, the module map, `weeks/` or `projects/`.

## Impact

- Behavior that changes: a stale or unchanged request now calls `Clock`, `weeksOfInstants`,
  `assertOpen`, `lockOfChild` before throwing; the throw rolls the transaction back, so no week row
  remains (AC-6). A finalized week or a locked Goal now beats `stale_write` and unchanged (C1).
- The success path, DTOs, `200` body, auth, 400/403/404 are unchanged. Event and `summaryOf` steps
  stay as in US-05-02-api.
- Other callers of `setProgress`: only this use case. The fakes of `setProgress` in other specs
  (`update-goal.spec.ts`, `create-goal.spec.ts`, `get-goal.spec.ts`, `list-goals.spec.ts`,
  `count-goals-by-project.spec.ts`, `test/support/*`) are signature stubs; no change.
- Existing tests: `update-goal-progress.int-spec.ts` builds the use case by hand (`build()`); it
  keeps working unchanged. Its "stale" cases still hold (stale now after the locks).
- F4 (race window of steps 4–6 on the unlocked load) is the spec's option A, stated in its Open
  points; the plan does not add `findById … FOR UPDATE`.
- Existing e2e "stale version (AC-4)" and the 422 case stay as is (spec, Tests).

## Patterns

| §   | Topic                       | How the plan follows it (Changes #)                                                                                                                                  |
| --- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Unit of Work                | One `unitOfWork.run`; refusals throw inside it and roll back; conditional write plus re-read in the same `tx`; a blocking state wins over stale (#1, #3).             |
| 3   | Test levels and files       | Unit with fake ports (no DB); `*.int-spec.ts` for the SQL guard, lifecycle, race; e2e for HTTP; race spec shaped like `complete-goal.archive-race.int-spec.ts` (#6).  |
| 4   | Project-wide conventions    | ADR-008 codes, ADR-012 stale, ADR-014 lock order week → Project → Goal, ADR-016 §4 order; no new convention (#1, #4).                                                |
| 7   | HTTP pipeline and errors    | Controller maps domain errors to `ApiErrorException`, no `fieldErrors`, no state copy; Swagger lists every `409` (#4, #5).                                           |
| 8   | Authentication              | `SessionGuard`, `CallerWorkspace`, `assertWorkspaceResource` stay first in step 1, so 403/404 come before every state refusal (#1).                                  |
| —   | Module boundaries           | `weeks` and `projects` reached only through `contracts/`; `WeekFinalizedError` imported from `weeks/contracts` as the Contributions controller does (#1, #4).       |

No helper in `src/common/` or the module is repeated: the archived/completed re-read mirrors
`update-goal.ts` but is a three-line private method of this use case (a second use appears only
there). Test fixtures reused: `seedStatusGoal`, `waitsForLock`, `insertWeek`, `finalizeWeek`,
`weekRowsOf`, `progressEventsOf`, `goalRowsOf`, `cleanIdentity` (no `TRUNCATE`, D-05-11).

## Migration

None. No Prisma schema change; `setProgress` is raw SQL on existing columns `status`,
`archived_at` of `app.goals`.

## Decisions

- No new library, ADR or pattern. Race semantics stay at `READ COMMITTED` with lock order and a
  guarded `UPDATE` (ADR-012, ADR-014); no higher isolation level (epic §10 item 6).
- Race window F4: option A (spec). Option B (new port method) is not planned without the owner.
- `GoalsTestApp.updateGoalProgress` is wired in test support rather than reusing the by-hand
  `build()` of the existing int spec, so new int specs share one construction.

## AC → test matrix

Existing tests marked `update` change an expectation (spec "Tests"); TEST_FIRST records their hash.

| AC          | Test level  | Test file                                                                                    | Cases (incl. boundaries)                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ----------- | ----------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC-4, AC-6  | unit        | update `apps/api/src/modules/goals/application/update-goal-progress.spec.ts`                 | "refusals (AC-3, AC-4)": stale (lower, higher stored version) and unchanged cases assert `clock.now`, `weeksOfInstants`, `assertOpen`, `lockOfChild` ran in that order before the throw, and `setProgress`, `appendProgressEvent`, `summaryOf` did not (new list); 404/403 cases keep `NOTHING_AFTER_THE_CHECKS` whole; "stale, not unchanged" keeps its meaning. Fakes gain `archived` / `status` switches on `GoalRepository` and `ProjectReferences`. |
| AC-1, AC-2, AC-3, AC-4 | unit | `apps/api/src/modules/goals/application/update-goal-progress.spec.ts` (new describe) | Completed → `GoalCompletedError`; Goal archived → `GoalArchivedError`; Project archived → `GoalProjectArchivedError`; finalized week → `WeekFinalizedError` before `lockOfChild`; pairs: week + Project archived, Project + Goal archived, Archived + Completed, Completed + stale, Completed + unchanged, stale + unchanged (one code each, in C1 order); steps before the refusing one ran, `setProgress` and Event never; any version / stored value with a refusing state |
| AC-2, AC-5  | unit        | same file, same describe                                                                     | `setProgress` returns `null` then re-read: archived → `GoalArchivedError`; completed → `GoalCompletedError`; neither → `GoalStaleWriteError`; re-read uses the same `tx`; no Event, no `summaryOf`                                                                                                                                                                                                                                              |
| AC-1, AC-2, AC-5 | integration | `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.progress.int-spec.ts` (add) | `setProgress` on an Archived Goal returns `null`, row unchanged; on a Completed Goal returns `null`, row unchanged (status, progress, version, `updated_at`)                                                                                                                                                                                                                                                                                      |
| AC-1, AC-2, AC-3, AC-6, AC-7 | integration | `apps/api/src/modules/goals/application/update-goal-progress.lifecycle.int-spec.ts` (new) | AC-6: Completed, Goal archived, Project archived, week finalized, `stale_write`, unchanged each leave Goal row, `progressEventsOf`, `weekRowsOf` equal to snapshot (seeded week row stays, `assertOpen` row rolled back); AC-1: Reopen then re-read `version` succeeds, old `version` → `stale_write` (F6); AC-2: Project archived through `archiveProject`, Goal row `status`, `archived`, `version` unchanged (F6); AC-7 (a) "still refuses goal_archived after Restore Project when the Goal is archived too", (b) "updates with the unchanged version after Restore Project" (Project archived via `archiveProject`), (c) "updates with the re-read version after Restore Goal" plus old version → `stale_write` (F6), (d) "updates after Restore Project then Restore Goal"; AC-3: current week finalized → `week_finalized`, "earlier week finalized succeeds" with Event `occurred_at` in the open current week |
| AC-5        | integration | `apps/api/src/modules/goals/application/update-goal-progress.archive-race.int-spec.ts` (new) | For Archive Project, Archive Goal, Complete Goal, each in both orders: (a) update holds its locks, the other waits (`waitsForLock`), then Archive succeeds / Complete → `goal_progress_below_100`; (b) other action holds uncommitted, update waits, then `project_archived` / `goal_archived` / `goal_completed`, no Event, Goal unchanged by the update; no `TRUNCATE`, `cleanIdentity`                                                                       |
| AC-1, AC-2, AC-3, AC-4, AC-6, AC-7 | e2e | add `apps/api/test/goals-progress.e2e-spec.ts` | Bodies `{ code }` for `409 goal_completed`, `goal_archived`, `project_archived`, `week_finalized`; C1 pairs (week + Project archived, Project + Goal archived, Archived + Completed, Completed + stale, Completed + unchanged → `goal_completed`); 403/404/400 before states; `200` after Reopen, after Restore Project then Restore Goal, with earlier weeks finalized; each refusal asserts Goal row, `progressEventsOf`, `weekRowsOf` equal to snapshot; new test "answers 409 stale_write after the week lock and leaves no week row" (`weekRowsOf` = `[]`) |
| AC-6        | e2e         | `apps/api/test/goals-progress.e2e-spec.ts` (existing 422 case, no change)                    | "answers 422 goal_progress_unchanged … no week row" unchanged; now holds by rollback                                                                                                                                                                                                                                                                                                                                                              |
| AC-1–AC-4 (contract) | e2e | `apps/api/test/openapi.e2e-spec.ts` (existing, no change)                            | Passes with the regenerated spec; Swagger text lists the five `409` codes                                                                                                                                                                                                                                                                                                                                                                         |

No Shared vectors: no new input rule.

## Checks

- `pnpm --filter @archipelago/api openapi:generate`, then `git diff --stat packages/api-client`
  shows only `openapi.json` and `src/generated` changes.
- `pnpm turbo run lint typecheck test --filter=@archipelago/api` and
  `pnpm --filter @archipelago/api test:int` (goals lifecycle, race, repository specs).
- `pnpm --filter @archipelago/api test:e2e` (`goals-progress`, `openapi`).
- `pnpm --filter @archipelago/api-client typecheck`; `node scripts/pattern-check.mjs --width`.
