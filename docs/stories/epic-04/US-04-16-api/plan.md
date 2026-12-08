---
artifact_type: implementation_plan
story: US-04-16-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-09T08:30:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-16-api/story.md, version: 4 }
  - { path: docs/stories/epic-04/US-04-16-api/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-16-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-16-api/spec-review.md, version: 1 }
---

# US-04-16-api — Plan

## Approach

The spec is built as written (`spec.md` Design). `CreateContribution` looks the row up by `(workspaceId, requestId)` right after `CallerWorkspace.of`; found → it skips the gate and answers the stored row. Not found → the gate and write run as today, but the insert is `ON CONFLICT (workspace_id, request_id) DO NOTHING RETURNING …`, so a lost race returns `null` without aborting the transaction and the row is reloaded in the same `tx`. `projectId` of a found row comes from a new non-locking `GoalReferences.refOf`. The use case returns `{ contribution, created }`; the controller maps it to `201`/`200` with `@Res({ passthrough: true })`. No migration, no new module, no new file beyond tests.

## Changes

| #   | File (create / modify)                                                                         | What and why                                                                                                                                                                                                                                                                                                                                                    | AC               |
| --- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| 1   | `apps/api/src/modules/goals/application/goal-references.ts` (modify)                           | Add `refOf(ref: { goalId: string; caller: Caller }, tx: TransactionContext): Promise<GoalRef>`: `goals.findById` → `assertWorkspaceResource({ resourceType: 'goal', … })` → `{ goalId, projectId }`. No lock, no lifecycle, no week check. Update the class doc comment (it says "locks").                                                                      | AC-5             |
| 2   | `apps/api/src/modules/goals/contracts/index.ts` (modify)                                       | Also `export { type Caller }` from `goal-references.js` (spec-review F2: `Caller` is not exported today). `refOf` is reachable through `GoalReferences`.                                                                                                                                                                                                        | AC-5             |
| 3   | `apps/api/src/modules/contributions/application/contribution-repository.ts` (modify)           | Add `abstract findByRequestId(workspaceId: string, requestId: string, tx): Promise<StoredContribution \| null>`; change `create` to return `Promise<StoredContribution \| null>` (doc: `null` = key already taken).                                                                                                                                             | AC-1, AC-4       |
| 4   | `apps/api/src/modules/contributions/application/create-contribution.ts` (modify)               | Inject `GoalReferences` (5th constructor arg). `execute(command): Promise<{ contribution: ContributionView; created: boolean }>`: order lookup → (gate → `create`) → reload on `null` → `refOf` for a found row. Reload that misses throws `Error` (never a silent create). Never compares the repeat's values (D-04-24).                                       | AC-1, AC-2, AC-4 |
| 5   | `apps/api/src/modules/contributions/infrastructure/prisma-contribution-repository.ts` (modify) | `findByRequestId`: raw `SELECT` with the same column list/`to_char` as `create`, scoped by `workspace_id` and `request_id`, no lock. `create`: `INSERT … ON CONFLICT (workspace_id, request_id) DO NOTHING RETURNING …`, empty result → `null`. Share the row→`StoredContribution` mapping in one private function. Fix the doc comment ("goes out unchanged"). | AC-1, AC-3       |
| 6   | `apps/api/src/modules/contributions/contributions.module.ts` (modify)                          | Add `GoalReferences` to `provide(CreateContribution, […])` (already imported).                                                                                                                                                                                                                                                                                  | AC-1             |
| 7   | `apps/api/src/modules/contributions/presentation/contributions.controller.ts` (modify)         | Drop `@HttpCode(201)`; add `@ApiOkResponse({ type: ContributionResponseDto, description: 'A repeat of an earlier create (same requestId): the stored Contribution (ADR-016 §3).' })`; `create(…, @Res({ passthrough: true }) res: Response)` from `express`; `res.status(created ? 201 : 200)`; return the DTO. `toApiError` unchanged.                         | AC-1, AC-4       |
| 8   | `packages/api-client` and its OpenAPI document (regenerate)                                    | Run `pnpm --filter @archipelago/api openapi:generate`; commit the regenerated output. Not edited by hand.                                                                                                                                                                                                                                                       | contract         |

## Impact

- `CreateContribution.execute` return type and constructor change; consumers: controller (#7), `test/support/contributions-test-module.ts` (setup only: pass the `GoalReferences` it already builds as 5th arg), `create-contribution.spec.ts`, `create-contribution.race.int-spec.ts` (reads `.contribution`).
- Fakes of `ContributionRepository` (`create-contribution.spec.ts`) need `findByRequestId` and a `create` that may return `null` (setup, plus the `update` rows below).
- `test/support/goal-references-fakes.ts`: unchanged, `findById` already faked; `refOf` needs no new fake.
- Behavior that must not change: every first-request refusal and its D-04-23 order; the lock order; the body of `201`; `requestId` never in a response or log; the unique index itself (the raw-insert unique test in the repository int-spec still holds).
- Spec Open points carried as-is: the window where a concurrent second request passes the gate before its insert conflicts (spec-review F1) is accepted by the spec, no retry (ADR-016 §6); not closed here.
- Promotion at HUMAN_ACCEPTANCE (spec Open points, review F5): `requestId` repeat delivered in `api-patterns.md` §4 (row "Repeated mutations"), with `ON CONFLICT DO NOTHING` + reload and the per-call `201`/`200`.
- The US-04-04-api e2e has no case that asserts the duplicate `500`; nothing to update there.

## Patterns

| §   | Topic                  | How the plan follows it (Changes #)                                                                                                                                       |
| --- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Unit of Work           | One `UnitOfWork.run`; lookup, gate, insert and reload share `tx`; `DO NOTHING` keeps the transaction usable, no retry, no stricter isolation: #4, #5                      |
| 3   | Tests                  | Unit with fakes, int for the repository and race (real DB), e2e for HTTP; fixtures from `test/support/`: matrix below                                                     |
| 4   | Conventions            | ADR-016 §3 (`requestId`, first wins, `200`/`201`), ADR-011 (lookup by caller `workspaceId`), ADR-012 (`version` in body), ADR-006 (`date` string via raw SQL): #3, #4, #5 |
| 6   | Persistence            | Raw SQL on the existing `@map` columns, no schema change, no log call added: #5                                                                                           |
| 7   | HTTP errors / contract | No new code; `@ApiOkResponse` added, `openapi:generate` + `openapi.e2e-spec` drift check: #7, #8                                                                          |
| 8   | Authentication         | `SessionGuard` unchanged; Goal by ID through `assertWorkspaceResource`, like `ProjectReferences.summaryOf`: #1                                                            |
| —   | Module boundaries      | `contributions` calls `goals/contracts` only (`GoalReferences`, `Caller`); no Goal table read; no cycle: #1, #2, #4                                                       |

## Migration

None. The unique index `contributions_workspace_id_request_id_key` exists (D-04-12 item 7).

## Decisions

- Per-call status: `@Res({ passthrough: true })` with `res.status(…)`, as spec.md Endpoints decides; the alternative (a second route or an interceptor) is more machinery. `Response` type from `express` (already the platform).
- Race: `ON CONFLICT … DO NOTHING` + reload in the same `tx` (context R2 option 3) instead of catching `P2010` (R1); no error-shape matching.
- No new library, no ADR needed (ADR-016 Accepted).

## AC → test matrix

| AC       | Test level | Test file                                                                                      | Cases                                                                                                                                                                                                                                                                             |
| -------- | ---------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1     | e2e        | `apps/api/test/contributions-create.e2e-spec.ts`                                               | first `201`, same body again `200` with same `id`, one row; `200` shows current `version` (row edited in DB between) and no `requestId`                                                                                                                                           |
| AC-1     | int        | `apps/api/src/modules/contributions/application/create-contribution.race.int-spec.ts`          | two simultaneous creates, one `requestId`: one `created: true`, one `false`, equal `id`, one row, no throw                                                                                                                                                                        |
| AC-1     | int        | `apps/api/src/modules/contributions/infrastructure/prisma-contribution-repository.int-spec.ts` | `create` with a taken key → `null`, no extra row, `tx` still usable (a following `findByRequestId` in it returns the first row); `findByRequestId`: found, unknown, other Workspace's key → `null`; update-free: the raw-insert unique test stays                                 |
| AC-2     | e2e        | `apps/api/test/contributions-create.e2e-spec.ts`                                               | same `requestId` with other `date`/`durationMinutes`/`note`/`goalId` → `200`, stored values unchanged, `version` unchanged; other `requestId`, same values → `201`, two rows                                                                                                      |
| AC-3     | e2e        | `apps/api/test/contributions-create.e2e-spec.ts`                                               | same `requestId` in a second Workspace → own `201`, own row; first Workspace's row unchanged                                                                                                                                                                                      |
| AC-4     | e2e        | `apps/api/test/contributions-create.e2e-spec.ts`                                               | repeat → `200` after: week finalized, Goal archived, Goal Completed, Project archived; with future date, foreign `goalId`, unknown `goalId`; repeat for a date in a week with no `app.weeks` row leaves the week count unchanged (F4); invalid body `400`; no session `401`       |
| AC-4     | unit       | `apps/api/src/modules/contributions/application/create-contribution.spec.ts`                   | found by lookup → gate and `create` never called, `created: false`; not found → order `findWorkspaceIdOf`, lookup, gate, create; `create` → `null` → reload in same `tx`, `created: false`; reload misses → throws; gate refusal passes through unchanged and nothing is inserted |
| AC-5     | unit       | `apps/api/src/modules/goals/application/goal-references.spec.ts`                               | `refOf` returns `{ goalId, projectId }` for an archived Goal and for a Completed Goal; never calls `findForShare`/`lockOfChild`/`dayBounds`; foreign Goal → `WorkspaceAccessDeniedError`; unknown → `WorkspaceResourceNotFoundError`                                              |
| AC-5     | int        | `apps/api/src/modules/goals/application/goal-references.int-spec.ts`                           | `refOf` returns while another transaction holds `FOR UPDATE` on the Goal (short `lock_timeout`, F3); foreign and unknown Goal errors                                                                                                                                              |
| contract | e2e        | `apps/api/test/openapi.e2e-spec.ts`                                                            | `update` the `createContribution` case: `200` carries `ContributionResponseDto` besides `201`; error statuses unchanged                                                                                                                                                           |
| AC-1     | unit       | `apps/api/src/modules/contributions/application/create-contribution.spec.ts`                   | `update` existing cases: `execute` now answers `{ contribution, created: true }` (was the bare view) and the fake repository answers `findByRequestId` → `null`; "runs one Unit of Work" order gains the lookup step after `findWorkspaceIdOf`                                    |
| AC-1     | int        | `apps/api/src/modules/contributions/application/create-contribution.race.int-spec.ts`          | `update` existing cases: reads the stored row from `.contribution`; no expectation on refusals changes                                                                                                                                                                            |
| AC-1     | int        | `apps/api/src/modules/contributions/infrastructure/prisma-contribution-repository.int-spec.ts` | `update` existing `create` cases: the result is `StoredContribution \| null`; the "without an HTTP behaviour" test keeps its raw-insert expectation                                                                                                                               |

## Checks

- `pnpm --filter @archipelago/api openapi:generate`, then `git status` shows only the expected contract files changed.
- `pnpm --filter @archipelago/api test:int` (race, repository, `goal-references.int-spec`), `pnpm --filter @archipelago/api test:e2e` (`contributions-create`, `openapi`).
- `pnpm lint`, `pnpm typecheck`, `pnpm test` for `@archipelago/api` and `@archipelago/api-client`.
