---
artifact_type: implementation_plan
story: US-06-10-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-16T08:40:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-10-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-10-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-api/spec-review.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-07-api/spec.md, version: 3 }
---

# US-06-10-api — Plan

## Approach

One read in `focus`, no schema change. The repository gets `findVersions`: one `$queryRaw` as
`findCurrent`, over all versions of the plan, grouped by `number` in code (spec → Persistence). The
assembler gets `assembleVersions`: zone from `weekOf`, one `summariesOf` over the union of Goal
IDs, then per version the Goal rows, `planTotalsOf`, `original` and `current`. A new use case
`ListWeeklyPlanVersions` copies the `GetWeeklyPlan` template. The controller gets one `GET`, a new
response DTO file reuses `WeeklyPlanGoalResponseDto` and the now-exported `rowOf`. The OpenAPI client
is regenerated. This is the smallest path: no new table, domain function or shared module.

## Changes

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `apps/api/src/modules/focus/application/weekly-plan-repository.ts` (modify) | Add types `StoredPlanVersion = { number: number; confirmedAt: Date; goals: PlanGoal[] }` and `StoredPlanHistory = { weekStart: string; version: number; versions: StoredPlanVersion[] }` (descending, Goals in position order). Add `abstract findVersions(query: { workspaceId: string; weekStart: string }, tx: TransactionContext): Promise<StoredPlanHistory \| null>` with a one-line doc. | AC-1, AC-2, AC-3 |
| 2 | `apps/api/src/modules/focus/application/weekly-plan-assembler.ts` (modify) | Export types `PlanVersionRead = { number; confirmedAt: Date; original: boolean; current: boolean; goals: PlanGoalRow[] } & ReturnType<typeof planTotalsOf>` and `WeeklyPlanVersionsRead = { weekStart; timeZone; version; versions: PlanVersionRead[] }`. Add `assembleVersions(input: { caller: Caller; weekStart: string; stored: StoredPlanHistory \| null }, tx): Promise<WeeklyPlanVersionsRead>`: `weekOf` first; `null` → `version: 0`, `versions: []`, no `summariesOf`; else one `summariesOf` over the distinct Goal IDs, `original = number === 1`, `current = number === stored.version`. Share the Goal-row mapping with `assemble` through one small private function so the row is built once. | AC-1, AC-2, AC-3, AC-5 |
| 3 | `apps/api/src/modules/focus/application/list-weekly-plan-versions.ts` (create) | `class ListWeeklyPlanVersions`, constructor as `GetWeeklyPlan`; `execute(command: { userId: string; week: string }): Promise<WeeklyPlanVersionsRead>`: `UnitOfWork.run` → `CallerWorkspace.of` → `plans.findVersions` → `assembler.assembleVersions`. No lock, no write. | AC-1..AC-5 |
| 4 | `apps/api/src/modules/focus/infrastructure/prisma-weekly-plan-repository.ts` (modify) | Implement `findVersions`: one `$queryRaw` (`weekly_plans` → all `weekly_plan_versions` → `weekly_plan_version_goals` → `weekly_plan_goal_positions` on `pos.plan_id = p.id AND pos.goal_id = g.goal_id`), `to_char` week, `goal_id::text`, `p.version`, `confirmed_at`, `v.number`; `WHERE workspace_id AND week_start`; `ORDER BY v.number DESC, pos.position`; no row → `null`; group by `number` in code. Same schema-qualified `app.` names as `findCurrent`. | AC-1..AC-3 |
| 5 | `apps/api/src/modules/focus/presentation/weekly-plan.response.dto.ts` (modify) | Export `rowOf` (nothing else changes). | AC-2 |
| 6 | `apps/api/src/modules/focus/presentation/weekly-plan-versions.response.dto.ts` (create) | `WeeklyPlanVersionItemResponseDto` and `WeeklyPlanVersionsResponseDto` with `static from(read: WeeklyPlanVersionsRead)`; fields per spec → Response DTO; `confirmedAt` via `toISOString()`; `goals` via `rowOf`. No `originalVersion`, no priority, no `workspaceId`. | AC-1, AC-2 |
| 7 | `apps/api/src/modules/focus/presentation/focus.controller.ts` (modify) | Inject `ListWeeklyPlanVersions`; add `@Get('plans/:week/versions')` `listWeeklyPlanVersions(@Param() WeeklyPlanParamsDto, @CurrentPrincipal())` with `operationId: 'listWeeklyPlanVersions'`, `SessionGuard`, `@Header('Cache-Control','no-store')`, OpenAPI decorators as the plan read (spec → Endpoint). Declared after `plans/:week`, no clash with `carry-forward`. | AC-1..AC-4 |
| 8 | `apps/api/src/modules/focus/focus.module.ts` (modify) | Provide `ListWeeklyPlanVersions` with `provide(...)` and the same four dependencies as `GetWeeklyPlan`. | AC-1 |
| 9 | `packages/api-client` (regenerate) | `pnpm --filter @archipelago/api openapi:generate`; never hand-edited. | contract |

## Impact

- `assemble` keeps its output; only the row mapping is shared (#2). `get-weekly-plan` and
  `weekly-plan-assembler`-using tests must stay green.
- `WeeklyPlanRepository` is abstract: any hand-written fake of it in an existing unit test needs a
  `findVersions` stub (setup only, no expectation changes). Check
  `save-plan-changes.spec.ts`, `get-weekly-plan.spec.ts`, `confirm-first-plan.spec.ts`,
  `get-carry-forward.spec.ts`; TEST_FIRST adds the stub where typecheck demands it.
- No existing expectation changes, so no `update` row. No migration, no write, no outbox.
- `insertPlanVersion` is not used (spec → Tests); its doc comment is left as is.
- `module-map.md` and `api-patterns.md` are updated at HUMAN_ACCEPTANCE, not here.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 03 tests | Tests | Fixtures from `test/support/` (`compileGoalsTestModule`, `createUserWithWorkspace`, `seedGoals`, `planRowsOf`, `weekRowsOf`, `finalizeWeek`, `FakeClock`); no new fixture; int tests use the real DB, unit tests fakes. |
| 07 http errors | Errors | Only `400 validation_failed` from `WeeklyPlanParamsDto` and `401` from the guard; no new error class (#7). |
| 08 authentication | Auth | `SessionGuard`, Workspace via `CallerWorkspace.of(principal.userId)`, no ID from the client (#3, #7). |
| 10 lists | Lists | Parent-keyed unpaged `{ items }` read (D-06-20), always filtered by `workspace_id`; another Workspace gets an empty result, never `403` (#4, #6). |
| Backend rules (`apps/api/AGENTS.md`) | Layers | Port in `application/`, SQL in `infrastructure/`, DTO in `presentation/`; `goals`, `weeks`, `workspaces` used through `contracts/` only; no Prisma type leaves the repository (#1–#8). |

## Migration

None: no model, migration or index change.

## Decisions

None new. No library, ADR or convention is introduced; the envelope is D-06-20, the date format
ADR-006, the `version` field ADR-012, the week's zone ADR-020.

## AC → test matrix

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1, AC-2, AC-3, AC-5 | unit | `apps/api/src/modules/focus/application/list-weekly-plan-versions.spec.ts` (create) | Workspace from caller then `findVersions` with it; `null` → `version: 0`, `versions: []`, zone from `weekOf`, `summariesOf` not called; 1 version → both flags; 3 versions → Original only on 1, Current only on 3; one `summariesOf` over the distinct union of IDs; stored allocations, live names; totals per version |
| AC-1, AC-2 | unit | `apps/api/src/modules/focus/presentation/weekly-plan-versions.response.dto.spec.ts` (create) | `confirmedAt` ISO UTC with ms; exact key lists of body, item and Goal row; no priority, no `originalVersion` |
| AC-1, AC-2, AC-3 | integration | `apps/api/src/modules/focus/infrastructure/prisma-weekly-plan-repository.int-spec.ts` (modify: new cases only) | after v1, an order-only save and a substantive save dropping a Goal: versions descending, each Goal list stored, in current position order, dropped Goal last; `version` = Current number and, after an order-only save, the highest `number`; `null` for an unplanned week; `null` for another Workspace's plan of the same Monday |
| AC-1..AC-5 | integration | `apps/api/src/modules/focus/application/list-weekly-plan-versions.int-spec.ts` (create) | v1→v2→v3 via `SavePlanChanges` (v2 adds a Goal and re-allocates, v3 drops a Goal and reorders): 3 items, flags, stored allocations, `timeZone`; reads after v2 and v3 keep v1/v2 `number`, `confirmedAt`, `original`, `goalId`→`plannedAttention`, totals; v2 `current` true then false; v1/v2 in v3's order, dropped Goal last; order-only save keeps `version`, numbers, `confirmedAt` and reorders every item; Goal archived / Completed / of an archived Project flagged in every version, allocations unchanged; renamed Goal shows the new name in v1; read writes nothing (`planRowsOf`, `weekRowsOf` equal before/after, also unplanned week); other Workspace same Monday → `version: 0`, `[]`; past finalized week (confirmed at `2026-03-11`, clock moved, `finalizeWeek`) read |
| AC-1..AC-4 | e2e | `apps/api/test/focus-plan-versions.e2e-spec.ts` (create) | `POST` then `PUT` at `version: 1`: `200`, `no-store`, `version: 2`, two items newest first, flags, ISO `confirmedAt`; order-only `PUT` leaves `version` and times, new order in both items; Goal removed in v2 is last in v1; no `priority` key anywhere; no plan → `200 { version: 0, items: [] }` with `timeZone`, `weekRowsOf` unchanged; second user same Monday → empty; past and future Monday → `200`; non-Monday and non-date → `400`; no session → `401` |
| contract | e2e | `apps/api/test/openapi.e2e-spec.ts` (modify: new case) | `listWeeklyPlanVersions`: `200` `WeeklyPlanVersionsResponseDto` with `no-store`, `400` and `401` `ApiError`; no drift against the generated client |

No `deferred` rows: every AC is provable by an automated test. The one-statement rule of
`findVersions` is a REVIEW check (spec → Persistence), not a test.

## Checks

- `pnpm turbo run lint typecheck test --filter=@archipelago/api`
- `pnpm --filter @archipelago/api test:int` and `test:e2e` (need PostgreSQL via `pnpm db:up`).
- `pnpm --filter @archipelago/api openapi:generate`, then a clean `git diff` on `packages/api-client`
  beyond the new operation and schemas.
- REVIEW: `findVersions` issues one `$queryRaw` that also yields `p.version`; no priority key in any
  response; `node scripts/pattern-check.mjs --gate`.
