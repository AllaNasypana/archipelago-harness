---
artifact_type: implementation_plan
story: US-03-07-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T20:15:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-03/US-03-07-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-07-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-07-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-07-api/spec-review.md, version: 1 }
---

# US-03-07-api — Plan

## Approach

`ArchiveGoal` and `RestoreGoal` mirror `UpdateGoal` (load, `assertWorkspaceResource`, `lockOfChild`) and `ArchiveProject` (conditional write, `null` on 0 rows). The target-state check (spec step 2) runs before the Project lock, so a repeat is a plain read. The port gains `archive` and `restore`; each is one raw conditional `UPDATE … RETURNING` (pattern 06: `deadline` is read only through raw SQL, same column list as `update`), then an `INSERT` of the history row in the same `tx` when a row came back. One additive migration adds `goal_transitions` and a unique `(id, workspace_id)` on `goals`. No new layer or shared module; the adapter shares one private method.

## Changes

Paths under `apps/api/`; order is the work order.

| #   | File                                                                  | What and why                                                                                                                                                                                                                                                                                                                                                                                              | AC         |
| --- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1   | `prisma/schema.prisma` (modify)                                       | `Goal` unique `(id, workspaceId)` and `transitions` relation; `Workspace` back-relation; enum `GoalTransitionKind`, model `GoalTransition` as spec "Persistence"                                                                                                                                                                                                                                          | 1, 2       |
| 2   | `prisma/migrations/<ts>_add_goal_transitions/migration.sql` (create)  | `prisma migrate dev --create-only`, SQL reviewed: enum, table, unique index, composite FK RESTRICT, FK to `workspaces`, index `(goal_id, occurred_at)`. Additive only                                                                                                                                                                                                                                     | 1, 2       |
| 3   | `src/modules/goals/application/goal-repository.ts` (modify)           | Port: `archive(id: string, at: Date, tx: TransactionContext): Promise<GoalView \| null>`; `restore` same. `null` = 0 rows, no history                                                                                                                                                                                                                                                                     | 1, 2, 4    |
| 4   | `src/modules/goals/application/archive-goal.ts` (create)              | `ArchiveGoal`; ctor `(UnitOfWork, CallerWorkspace, GoalRepository, ProjectReferences, Clock)`; `execute(command: { userId: string; goalId: string }): Promise<GoalDetailsView>`; spec "Domain rules" steps 1–5, target `archived`                                                                                                                                                                         | 1, 3, 4, 5 |
| 5   | `src/modules/goals/application/restore-goal.ts` (create)              | `RestoreGoal`, same ctor and `execute`; target `!archived`; calls `goals.restore`                                                                                                                                                                                                                                                                                                                         | 2, 3, 4, 5 |
| 6   | `src/modules/goals/infrastructure/prisma-goal-repository.ts` (modify) | `archive` / `restore` over one private `transition(id, at, kind, tx)`: raw `UPDATE app.goals SET archived_at = $at or NULL, updated_at = now(), version = version + 1 WHERE id AND archived_at IS NULL / IS NOT NULL RETURNING` the `update` column list plus `workspace_id`; on a row, raw `INSERT INTO app.goal_transitions (workspace_id, goal_id, kind, occurred_at)` with the same `at`; no pre-read | 1, 2, 4    |
| 7   | `src/modules/goals/presentation/goals.controller.ts` (modify)         | Inject both use cases; `@Post(':id/archive')`, `@Post(':id/restore')`, `@HttpCode(200)`, `SessionGuard`, `operationId` `archiveGoal` / `restoreGoal`, `GoalDetailsResponseDto`, Swagger decorators as `update`; map `WorkspaceResourceNotFoundError` → 404 `goal_not_found`, `WorkspaceAccessDeniedError` → 403 `forbidden`, `GoalProjectArchivedError` → 409 `project_archived`. No delete route         | 1–5        |
| 8   | `src/modules/goals/goals.module.ts` (modify)                          | `{ provide: Clock, useClass: SystemClock }`; `provide(ArchiveGoal, […])`, `provide(RestoreGoal, […])` (spec "Module wiring")                                                                                                                                                                                                                                                                              | 1, 2       |
| 9   | `packages/api-client/**` (regenerate)                                 | `pnpm --filter @archipelago/api openapi:generate`; never by hand (F4)                                                                                                                                                                                                                                                                                                                                     | 1, 2, 5    |
| 10  | Prisma client (regenerate)                                            | `pnpm --filter @archipelago/api prisma:generate`                                                                                                                                                                                                                                                                                                                                                          | -          |

Test support (TEST_FIRST owns):

- `test/support/identity-fixtures.ts`: `cleanIdentity` deletes `app.goal_transitions` (guarded by `tableExists`) before `app.goals` (~line 393), or the RESTRICT FK blocks cleanup.
- `test/support/goal-fixtures.ts`: `goalTransitionsOf(goalId)` returning `{ kind, occurred_at, workspace_id }[]`, guarded by `tableExists`.
- `test/support/goals-test-module.ts`: register and expose `ArchiveGoal`, `RestoreGoal`; `Clock` as `projects-test-module.ts` does (`fake-clock.ts`).

## Impact

- `GoalRepository` gains two abstract methods: fakes in `update-goal.spec.ts`, `get-goal.spec.ts`, `list-goals.spec.ts`, `create-goal.spec.ts` must still compile.
- `GoalsModule` provides `Clock`; `ProjectsModule` keeps its own; no shared module.
- Unique `goals(id, workspace_id)` duplicates the primary key's reach; it is the required FK target (ADR-011).
- `UpdateGoal`, `projects`, `ProjectReferences`, existing routes unchanged; Archive/Restore Project must still change no Goal (AC-3).
- The migration is the one item AGENTS.md §7 sends to review: REVIEW reads `migration.sql` (additive, no `DROP`, no data change).
- F3: after a 0-row write the Project is still held `FOR SHARE` (step 3), so a 0-row result means the Goal is already at the target; step 5 always answers `200`. Add no second `409` branch (unreachable).
- F2: raw `UPDATE … RETURNING` instead of pattern 01's `updateMany` because of the raw-only `deadline` column (pattern 06, like `update`); semantics are pattern 01's.
- `openapi.e2e-spec.ts` "no delete on any Goal path" keeps passing.

## Migration (api `app`)

`schema.prisma` edit, then `pnpm --filter @archipelago/api exec prisma migrate dev --create-only --name add_goal_transitions`, review the SQL, apply with `prisma migrate deploy` (README) to the local and test databases, then `prisma:generate`. Effect: new empty table and one unique index; no backfill (R10). Not destructive; undo only by a new migration.

## Decisions

- History is a separate append-only table, not columns on `goals`: a Goal can be archived and restored repeatedly and EPIC-04 needs the intervals (spec). One enum with all four kinds, so US-03-08-api adds no enum migration.
- Raw SQL for the conditional writes and the history insert, as the existing adapter does; no new library.
- `Clock` provided in `GoalsModule` with `ProjectsModule`'s literal (ADR-006); no extraction without a third use.
- Two use case classes as the spec says; the shared part lives in the adapter.
- No ADR needed: ADR-005, 006, 011, 012, 016 cover every choice.

## AC → test matrix

Unit specs use fake ports; `application/` paths are `src/modules/goals/application/`.

- **AC-1, 3, 4, 5 — unit** `application/archive-goal.spec.ts`: Active and Completed Goal archived with `clock.now()`, status and progress kept, `project` in the result; Project archived and real transition → `GoalProjectArchivedError`, no write; `lockOfChild` gets `{ projectId, caller }` and the `tx`; target reached (Project Active and archived) → Goal returned, no lock, no write; adapter `null` → `findById` again, returned, no retry; unknown ID and other Workspace → errors, no lock, no write.
- **AC-2, 3, 4, 5 — unit** `application/restore-goal.spec.ts`: archived Goal under Active Project restored once with `clock.now()`, status and progress kept; same refusal, repeat, `null` and 404/403 cases mirrored.
- **AC-1, 2, 4 — integration** `src/modules/goals/infrastructure/prisma-goal-repository.transition.int-spec.ts`: archive writes `archived_at` = `at`, `version` + 1, one `archived` history row with `occurred_at` = `at` and the Goal's `workspace_id`; restore NULLs it, one `restored` row; status, progress, deadline, name, other Goals and the Project row unchanged (GOAL-AC-30, 33, 36 success side); repeat → `null`, no row, `version` and history count unchanged; archive, restore, archive → three rows in order; composite FK rejects a mismatched `workspace_id`.
- **AC-4 — integration** `application/archive-goal.race.int-spec.ts` (F1: its own row, apart from the e2e repeats): concurrent Archive vs Restore of one Goal, and two Archives: both `200`, one history row per effective write, `version` + 1 per effective write, no `stale_write`, no retry.
- **AC-3 — integration** `application/archive-goal.archive-race.int-spec.ts` (mirror `update-goal.archive-race.int-spec.ts`): concurrent Archive Project vs Archive Goal and vs Restore Goal: the Goal commits first, or the transition throws `GoalProjectArchivedError`; never a change under a Project archived before it.
- **AC-1, 4, 5 — e2e** `test/goals-archive.e2e-spec.ts` (shape of `projects-archive.e2e-spec.ts`): Active and Completed Goal → `200`, details shape, `version` + 1, one `archived` row; repeat → `200`, same `version`, one row, Project Active and archived; Project archived, non-archived Goal → `409 project_archived`, Goal and history unchanged; other Workspace → `403` and one `warn`; unknown UUID → `404 goal_not_found`; non-UUID → `400`; no session → `401`; `DELETE /goals/:id` → `404`.
- **AC-2, 3, 4, 5 — e2e** `test/goals-restore.e2e-spec.ts` (shape of `projects-restore.e2e-spec.ts`): Project Active → `200` at once, `archived: false`, status and progress kept, `version` + 1, one `restored` row; Project archived → `409 project_archived`, nothing changes; repeat on a non-archived Goal → `200`, no `version` change or row, also under an archived Project; `403`, `404`, `400`, `401`.
- **AC-3 — e2e** `test/goals-archive.e2e-spec.ts`: Archive Project then Restore Project leaves every Goal's `status`, `archived_at`, `version` untouched; an independently archived Goal stays archived (PRJ-AC-025, 032, GOAL-AC-35; regression, no code change).
- **AC-1, 2, 5 — e2e** `test/openapi.e2e-spec.ts` (modify): both paths documented (`operationId`, tag, `200` `GoalDetailsResponseDto`, `400/401/403/404/409`, no body); no delete on any Goal path; committed `openapi.json` equals the generated document.

No Shared vectors set (ADR-004 n/a); no manual check.

## Checks

- Baseline: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm format:check`.
- `pnpm --filter @archipelago/api prisma:generate`, then `test:int` and `test:e2e` for `@archipelago/api` (need `pnpm db:up` and the migration applied).
- `pnpm --filter @archipelago/api openapi:generate`: no drift left in `packages/api-client`.
- Read `migration.sql`: additive only (AGENTS.md §7).
