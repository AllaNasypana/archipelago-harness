---
artifact_type: implementation_plan
story: US-05-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-12T12:02:38Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-05/US-05-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-02-api/context.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-02-api/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-02-api/spec-review.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-01-api/spec.md, version: 2 }
---

# US-05-02-api — Implementation plan

## Approach

The work stays in the `goals` module: a new use case `UpdateGoalProgress`, built like `UpdateGoal`.
It runs a load-then-check and the version and unchanged checks, then takes the `weeks` lock on the
week of the `Clock` instant and `lockOfChild`. Then come two new port methods: a raw conditional
`UPDATE … WHERE id AND version RETURNING` and one raw `INSERT` into the new table
`app.goal_progress_events`. The same transaction runs both, as `PrismaGoalRepository.transition()`
does. The route is a new `PATCH /goals/:id/progress` handler on the existing `GoalsController`, with
a DTO that reuses the Contribution Note decorators. The handler returns the existing
`GoalDetailsResponseDto`. No workflow and no new module are needed: `weeks` and `projects` are
reached only through their contracts, which `GoalsModule` already imports. This is the smallest
design that keeps the ADR-014 lock order and gives AC-6 a separate insert it can fail.

## Changes

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | modify `apps/api/src/modules/goals/domain/errors.ts` | add `export class GoalProgressUnchangedError extends Error {}` (spec → Open points) | 3 |
| 2 | modify `apps/api/src/modules/goals/application/goal-repository.ts` | new exported type `NewProgressEvent { workspaceId; goalId; previousProgress: number; newProgress: number; note: string \| null; occurredAt: Date }`. Two new abstract methods with one-line docs: `setProgress(fields: { id: string; version: number; progress: number }, tx): Promise<GoalView \| null>` and `appendProgressEvent(event: NewProgressEvent, tx): Promise<void>` (spec → Port). No update or delete method for Events (append-only). | 1, 3, 4, 6 |
| 3 | modify `apps/api/prisma/schema.prisma` | model `GoalProgressEvent` per spec → Persistence. `previousProgress` and `newProgress` are `Int @db.SmallInt`; `note String?`; `occurredAt DateTime @db.Timestamptz(3)` with no default. Relation to `Workspace` and composite relation `(goalId, workspaceId)` → `Goal(id, workspaceId)`, both `onDelete: Restrict`. `@@index([goalId, occurredAt(sort: Desc), id(sort: Desc)])`, `@@map("goal_progress_events")`. Schema-only back-relations: `progressEvents GoalProgressEvent[]` on `Goal` and `goalProgressEvents GoalProgressEvent[]` on `Workspace` (Prisma requires both; pattern 06) | 1, 3 |
| 4 | create `apps/api/prisma/migrations/<ts>_add_goal_progress_events/migration.sql` | generated with `prisma migrate dev --create-only --name add_goal_progress_events`. Then add three named CHECKs by hand (spec → Persistence): `goal_progress_events_previous_progress_check`, `goal_progress_events_new_progress_check`, `goal_progress_events_changed_check`. | 1, 3 |
| 5 | regenerate | Prisma client (`prisma:generate`) | — |
| 6 | modify `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.ts` | `setProgress`: raw `UPDATE app.goals SET progress = $p::smallint, updated_at = now(), version = version + 1 WHERE id AND version RETURNING` the same columns as `update`, then `toGoalView`. It returns `null` when no row comes back. `appendProgressEvent`: one raw `INSERT` with `$executeRaw`, bound parameters only. | 1, 3, 4, 6 |
| 7 | create `apps/api/src/modules/goals/application/update-goal-progress.ts` | `class UpdateGoalProgress`. Constructor: `(unitOfWork, callerWorkspace, goals: GoalRepository, projectReferences, weekCalendar: WeekCalendar, weekLock: WeekLock, clock: Clock)`. `execute(command: { userId; goalId; progress: number; note: string \| null; version: number }): Promise<GoalDetailsView>` runs steps 1–9 of spec → Use case in one `unitOfWork.run`. Imports come only from `weeks/contracts`, `projects/contracts` and `workspaces/contracts`. The doc comment cites FR-026, BR-016, BR-017 and ADR-014. | 1, 3, 4, 5, 7 |
| 8 | create `apps/api/src/modules/goals/presentation/update-goal-progress.request.dto.ts` | `UpdateGoalProgressRequestDto` with fields `progress`, `note?` and `version`, using the decorators in spec → Request DTO. `@ApiProperty` gets `minimum: 0` and `maximum: 100`. The `note` decorators are those of `CreateContributionRequestDto.note`, imported from `common/text-fields.ts` and `common/utf16-length.ts`. | 2 |
| 9 | modify `apps/api/src/modules/goals/presentation/goals.controller.ts` | inject `UpdateGoalProgress`. New handler `updateProgress(principal, params: GoalIdParamDto, body: UpdateGoalProgressRequestDto): Promise<GoalDetailsResponseDto>` on `@Patch(':id/progress')`, with `operationId: 'updateGoalProgress'`, `@UseGuards(SessionGuard)` and `@ApiBearerAuth()`. Swagger responses follow spec → Endpoint. The catch block maps errors per spec → Errors; the `422` carries `fieldErrors.progress`, as `goal_deadline_before_today` does. `body.note ?? null` is passed. | 1–5 |
| 10 | modify `apps/api/src/modules/goals/goals.module.ts` | `provide(UpdateGoalProgress, [UnitOfWork, CallerWorkspace, GoalRepository, ProjectReferences, WeekCalendar, WeekLock, Clock])`. Import `WeekLock` from `../weeks/contracts/index.js`; no new module import. | 1, 7 |
| 11 | regenerate | `openapi:generate` → `packages/api-client/openapi.json` and `packages/api-client/src/generated` | 1 |
| T1 | create `packages/shared/src/validation-vectors/progress.ts` + modify `index.ts` (re-export) | TEST_FIRST. `export const progressVectors = { progress, note }`. `progress` is a `NumberVectorSet` with the values in spec → Shared vectors. `note` is `contributionVectors.note`, imported from `./contribution.js`. The header comment names BR-016, BR-017, PRG-AC-02, PRG-AC-05 and D-05-05. | 2 |
| T2 | modify `apps/api/test/support/goal-fixtures.ts` | TEST_FIRST. Add `progressEventsOf(goalId): Promise<ProgressEventRow[]>` with `previous_progress`, `new_progress`, `note`, `occurred_at` and `workspace_id`, ordered `occurred_at, id`. It is a plain query with no `tableExists` guard (spec-review F4; see Decisions). | 1–6 |
| T3 | modify `apps/api/test/support/identity-fixtures.ts` | TEST_FIRST. In `cleanIdentity()`, delete `app.goal_progress_events` by `workspace_id` before `goal_transitions` and `goals` (FK RESTRICT). Guard it with `tableExists('goal_progress_events')` and the usual "Guarded only because TEST_FIRST of US-05-02-api …" comment: without the guard, every suite fails before the migration. | all |

Order for IMPLEMENTATION: 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10 → 11. TEST_FIRST writes T1–T3,
the new spec files and the stubs listed under Impact. `goals-test-module.ts` stays unchanged: an
import of the not-yet-existing use case would break every goals suite at TEST_FIRST.
`update-goal-progress.int-spec.ts` builds `UpdateGoalProgress` itself from the
`compileGoalsTestModule()` pieces plus `new WeekLock(new PrismaWeekRepository())`, as
`contributions-test-module.ts` does. It uses that build for AC-6 (with the `Object.assign` adapter)
and for the race test.

## Impact

- **Port subclasses (setup only, TEST_FIRST).** Each of these needs `setProgress()` and
  `appendProgressEvent()` stubs that reject `new Error('unused')`, or `pnpm typecheck` fails:
  - `goals/application/{create-goal,create-goal.deadline,get-goal,get-goal.overdue,update-goal,update-goal.deadline,list-goals,count-goals-by-project}.spec.ts`
  - `test/support/{goal-transition-unit,goal-references-fakes,goal-status-unit}.ts`

  No expectation changes. TS accepts the extra methods before the port declares them (no
  `override` keyword in the repo).
- `GoalsController`: a new constructor argument. Nest injects it, and no test constructs the
  controller by hand. Existing routes and their mappings are unchanged.
- `GoalDetailsResponseDto`, `GoalView` and `toGoalView` are reused unchanged, so no response
  shape changes for existing routes.
- `openapi.json` gains one path. `test/openapi.e2e-spec.ts` must pass after regeneration; this is
  not an expectation change.
- `goals_progress_check` on `app.goals` stays as it is. Goal `status` is never written by
  `setProgress`, so reaching 100 never completes a Goal (BR-010, PRG-AC-21).
- The behavior that US-05-03-api will refuse stays allowed until then (spec → Out of scope, C3).
  This covers a Completed or archived Goal, `lockOfChild.archived`, and `WeekFinalizedError` →
  `500`. No test here asserts those outcomes, so US-05-03-api changes no expectation of this story.
- The web layer and the BFF are untouched; the client regenerates only types.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | Unit of Work | One `unitOfWork.run`, and errors are rethrown unchanged (#7). `assertOpen` is called once, before any own row, and the week is locked before Project and Goal (#7, ADR-014). The conditional write is on `id` + `version` and returns `null`, which becomes stale (#6, #7). It deliberately has no `archived_at` guard and no re-read on `null`: the lifecycle guards belong to US-05-03-api (D-05-01 item 3, spec C3, Open points). The raw `UPDATE … RETURNING` is followed by the history-style `INSERT` in the same `tx`, as `transition()` does (#6). The DTO bounds `version` at 1–2147483647 (#8). |
| 3 | Tests | Unit tests use fakes and no DB. Int and e2e tests use `archipelago_test`. The AC-6 rollback uses `Object.assign(new PrismaGoalRepository(), { appendProgressEvent: () => Promise.reject(failure) })` and compares Goal-row snapshots (matrix). The vectors are iterated. Shared is built before the api tests (Checks). |
| 6 | Persistence | `@@map`/`@map` use snake_case. Back-relations are schema-only (#3). There is no new log call, so the Note and the body are never logged (NFR-004). |
| 7 | HTTP errors | Errors use `ApiErrorException` in `presentation/` only (#9). `MaxUtf16Length` replaces `@MaxLength`, and implicit conversion is off (#8). OpenAPI and the client are regenerated and committed (#11). |
| 8 | Authentication | `SessionGuard` + `@CurrentPrincipal()` from `identity/contracts` (#9). `CallerWorkspace.of` and an unlocked `findById` + `assertWorkspaceResource({ resourceType: 'goal' })` run before any lock or write (#7). Parent locking goes through `ProjectReferences.lockOfChild`. |
| 4 | Conventions | ADR-005 (`uuidv7()` PK), ADR-006 (`Clock`, `Timestamptz(3)`), ADR-008, ADR-011 (composite FK, 403/404), ADR-012, ADR-014, ADR-016 (no `requestId`), ADR-017 (no timezone math in `goals`; `weeksOfInstants` answers) |

Searched for reuse: `trimToNull`, `NoControlCharactersExceptTabAndLineBreaks` and `MaxUtf16Length`
exist in `src/common/`. `GoalStaleWriteError`, `GoalIdParamDto` and `GoalDetailsResponseDto`
exist in `goals`. `FakeClock`, `PassThroughUnitOfWork`, `RecordingHistory`, `weekRowsOf`,
`waitsForLock`, `signedInCaller` and `seedGoal` exist in `test/support/`. Nothing new goes into
`common/`.

## Migration (`app`)

- `prisma migrate dev --create-only --name add_goal_progress_events` creates `app.goal_progress_events`, with the FKs to
  `workspaces` and `goals(id, workspace_id)` (unique `goals_id_workspace_id_key` exists) and the index.
- The three CHECKs are added by hand to the generated `migration.sql` before it is applied.
- Data effect: a new, empty table; no backfill and no change to existing tables. Not destructive.
- Applied locally with `pnpm --filter @archipelago/api exec prisma migrate dev` on the dev DB. The
  int and e2e `globalSetup` migrates `archipelago_test`.

## Decisions

| Topic | Choice | Why |
| --- | --- | --- |
| Libraries | none new | The decorators, `Clock`, `WeekLock` and `WeekCalendar` exist. |
| Port shape | two methods, not one combined write | AC-6 must fail only the insert after a real Goal write (pattern 03; spec → Port). |
| Event type name | `NewProgressEvent` in `goal-repository.ts` | It does not clash with the Prisma model `GoalProgressEvent` (pattern 06), and there is no contract export yet. |
| `progressEventsOf` | plain query, no `tableExists` guard (spec-review F4) | The "no Event" asserts cannot pass vacuously, and no dead branch stays after the migration. Before the migration TEST_FIRST records the `42P01` failure, as US-04-01-api did. The `cleanIdentity` guard (T3) stays, because without it every suite fails. |
| `setProgress` SQL | raw `$queryRaw` | It matches `update`/`transition` and returns `deadline` as `to_char` (pattern 06, calendar date). |
| Use-case unit fake | `FakeGoalRepository` local to the spec, with `unused` stubs | This is the precedent in `update-goal.spec.ts`. No new shared fake is needed without a second user. |

No architectural or project-wide decision is introduced, so no ADR is needed.

## AC → test matrix

| AC | Test level | Test file | Cases |
| --- | --- | --- | --- |
| AC-2 | unit | `apps/api/src/modules/goals/presentation/update-goal-progress.request.dto.spec.ts` | each `progressVectors.progress` accept/reject; each `progressVectors.note` accept (asserts `stored`) / reject (`max_length`, `control_characters`); transport: `progress` `"50"`, `null`, absent → `is_int`; `note` `null`/absent → `null`, `5` → `is_string`; `version` 0, 1, 2147483647, 2147483648, `"1"`, absent; extra `occurredAt` → `whitelist_validation` |
| AC-2 | unit | `packages/shared/src/validation-vectors/progress.ts` (vector set, T1) | the data file the DTO spec iterates; `note` is `contributionVectors.note` by identity |
| AC-1, 3, 4, 5, 7 | unit | `apps/api/src/modules/goals/application/update-goal-progress.spec.ts` | 40→60: commands to `setProgress` (`id`, `version`, `progress`) and `appendProgressEvent` (`previousProgress` = loaded 40, `newProgress`, `note`, `occurredAt` = `FakeClock` instant, `workspaceId`); returns `{ ...updated, project }`; Note `null` passed through. Order of calls (AC-7): `weeksOfInstants([now])` → `assertOpen(ws, [weekStart returned])` → `lockOfChild` → `setProgress` → `appendProgressEvent`, all on one `tx`; the locked week is the one returned, not one recomputed. Stale `version` + same value → stale (stale wins). Same value + current version → `GoalProgressUnchangedError`. 404 / 403 / stale / unchanged: no `Clock` read, no `weeksOfInstants`, `assertOpen`, `lockOfChild`, `setProgress` or append. `setProgress` returns `null` → `GoalStaleWriteError`, no append. Membership missing → rethrown. |
| AC-1, 3, 4 | integration | `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.progress.int-spec.ts` | `setProgress` writes progress, `version` + 1 and `updated_at`, keeps `status`/`archived_at`, and returns the `GoalView`. Stale `version` → `null` and the row is unchanged. Unknown id → `null`. `appendProgressEvent` writes one row with every column (`note` `NULL` and non-null, `occurred_at` exact ms). Raw inserts: `new = previous` → `goal_progress_events_changed_check`; `-1` and `101` on each column → the named CHECKs; a foreign `workspace_id` → composite FK refused. A second Event leaves the first row deep-equal. |
| AC-4, 5, 6, 7 | integration | `apps/api/src/modules/goals/application/update-goal-progress.int-spec.ts` | AC-6: `appendProgressEvent` rejects → the same error is rethrown, the Goal row deep-equals its snapshot, no Event, `weekRowsOf` empty. AC-4: two concurrent `execute` calls with the same `version` (race pattern of `update-contribution.race.int-spec.ts` / `waitsForLock`) → one success and one `GoalStaleWriteError`, one Event, `version` + 1. AC-7: after success the `app.weeks` row of the `FakeClock` instant's Monday exists. AC-5: 404 and 403 → `weekRowsOf` empty and the Goal unchanged. |
| AC-1–5 | e2e | `apps/api/test/goals-progress.e2e-spec.ts` | AC-1, one test each, asserting the body (`progress`, `version` + 1, `status`) and exactly one `progressEventsOf` row: 40→60 with no Note (`NULL`); 60→40; 99→100 with `active` kept; 100→30; `' x '` → `'x'`; `'   '` → `NULL`, with `occurred_at` = `FakeClock` instant (`createE2eApp({ clock })`). AC-2: `400 validation_failed` + `fieldErrors` for `progress` 101, `0.5`, `"50"`; `note` 501 units; `note` `'a\u0000b'`; `version` missing; extra `occurredAt`. Each leaves the Goal row unchanged and no Event. `401` without a token. AC-5: `403 forbidden` for another Workspace's Goal (ADR-011 Tests) and `404 goal_not_found`, nothing written. AC-4: `409 stale_write` with no `fieldErrors` for a stale `version`, and the repeat of a successful save → `409`, still one Event. AC-3: `422 goal_progress_unchanged` with `fieldErrors.progress: ['goal_progress_unchanged']`, no Event. |
| AC-1 | e2e | `apps/api/test/openapi.e2e-spec.ts` (existing, unchanged) | passes after `openapi:generate` (drift check) |

## Checks

- `pnpm --filter @archipelago/shared build` before the api tests (pattern 03).
- `pnpm --filter @archipelago/api prisma:generate`; `pnpm --filter @archipelago/api exec prisma validate`.
- `pnpm --filter @archipelago/api openapi:generate`; drift is caught by `test/openapi.e2e-spec.ts`.
- `pnpm turbo run lint typecheck test --filter=@archipelago/api --filter=@archipelago/shared`.
- `pnpm db:up`, then run `pnpm --filter @archipelago/api test:int` and `pnpm --filter @archipelago/api test:e2e` serially.
- `pnpm format:check`.
- `node scripts/pattern-check.mjs --width`.
