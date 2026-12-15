---
artifact_type: implementation_plan
story: US-06-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-15T14:48:58Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-api/spec-review.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-01-api/spec.md, version: 2 }
---

# US-06-02-api — Implementation plan

## Approach

`focus` gets its first write: `POST /focus/plans/{week}` → `ConfirmFirstPlan`, one
`UnitOfWork.run` in the order of spec → Domain rules (Workspace, `refOf` per Goal in request
order, `WeekLock.assertOpen`, `GoalReferences.lockForPlan`, `createFirst`). The race and the
"already confirmed" case are one mechanism: `INSERT … ON CONFLICT (workspace_id, week_start) DO
NOTHING RETURNING id` on `weekly_plans`; no row back → `null` → `StalePlanWriteError` →
`409 stale_write`, as the `requestId` create of pattern 01 and `PrismaWeekRepository.lockShared`
already do. Shape rules (BR-019) stay in the request DTO (`400`), so the use case only sees a
valid plan; Needs Review is derived by one pure domain function. `goals` gains one contract
method that reuses its existing `findForShare` and `ProjectReferences.lockOfChild`; nothing else
in `goals`, `weeks`, `projects` or `workspaces` changes.

## Changes

Paths under `apps/api/src/modules/` unless stated. Fields, codes and table columns: the spec
section named.

1. `focus/domain/weekly-plan.ts` (create) — The five bounds of spec → Domain rules; `planTotalsOf(allocations: number[]): { totalPlannedAttention: number; unallocated: number; needsReview: boolean }`. Pure, no imports. _AC 1, 2, 3_
2. `focus/domain/errors.ts` (create) — `export class StalePlanWriteError extends Error {}` (as `GoalStaleWriteError`). _AC 4_
3. `goals/application/goal-references.ts` (modify) — `lockForPlan(ref: { goals: GoalRef[]; caller: Caller }, tx): Promise<void>`: distinct `projectId`s ascending → `projects.lockOfChild` each; then `goalId`s ascending → `goals.findForShare` each, `null` → plain `Error`. No lifecycle, date or `weeks` call; does not call `lock()`. Widen the `refOf` doc comment and the class comment to name `focus` (spec F3: option (a) kept). `contracts/index.ts` unchanged (class already exported). _AC 1_
4. `focus/application/weekly-plan-repository.ts` (create) — Port `abstract class WeeklyPlanRepository` with `createFirst(plan: { workspaceId; weekStart; confirmedAt: Date; goals: PlanGoal[] }, tx): Promise<StoredPlan | null>`; types `PlanGoal = { goalId: string; plannedAttention: number }`, `StoredPlan = { weekStart: string; version: number; confirmedAt: Date; goals: PlanGoal[] }`. _AC 1, 4_
5. `focus/application/confirm-first-plan.ts` (create) — `ConfirmFirstPlan(unitOfWork, callerWorkspace, goalReferences, weekLock, plans, clock)`; `execute({ userId, week, goals: PlanGoal[] }): Promise<ConfirmedPlan>` with `ConfirmedPlan = StoredPlan & ReturnType<typeof planTotalsOf>`. Steps 1–6 of spec → Domain rules; `refOf` sequential in request order (deterministic first error, AC-5); `caller = { userId, workspaceId }`. _AC 1, 3, 4, 5_
6. `apps/api/prisma/schema.prisma` (modify) — Models `WeeklyPlan`, `WeeklyPlanVersion`, `WeeklyPlanVersionGoal`, `WeeklyPlanGoalPosition` per spec → Persistence; `weekStart DateTime @map("week_start") @db.Date` as `WeekRecord` (doc comment: raw SQL only); `@@unique` with explicit `map:` names; schema-only back-relations on `Workspace` (4) and `Goal` (version Goals, positions); a doc comment per model naming owner `focus`. _AC 1_
7. `apps/api/prisma/migrations/<ts>_add_weekly_plans/migration.sql` (create) — `prisma migrate dev --create-only --name add_weekly_plans`, then append by hand under a header comment (Prisma cannot express them): CHECKs `weekly_plans_week_start_monday_check` (isodow = 1), `version >= 1`, `number >= 1`, `planned_attention BETWEEN 1 AND 100`, `position >= 1`; the four `<table>_bump_workspace_revision` constraint triggers (copy of `20261214160100_bump_workspace_revision`). _AC 1, 2, 4_
8. regenerate Prisma client — `pnpm --filter @archipelago/api prisma:generate`; never edited. _AC —_
9. `focus/infrastructure/prisma-weekly-plan-repository.ts` (create) — `PrismaWeeklyPlanRepository extends WeeklyPlanRepository`; all on `prismaClientOf(tx)`: raw `INSERT INTO app.weekly_plans … ${weekStart}::date … ON CONFLICT (workspace_id, week_start) DO NOTHING RETURNING id`; no row → `null` (no `P2010` catch, no retry); else insert version (number 1, `confirmed_at`), version-Goal rows and position rows (`position` = index + 1) with `createMany`/typed client (no date column). Returns the input order. Remove `focus/infrastructure/.gitkeep`. _AC 1, 4_
10. `focus/presentation/weekly-plan.params.dto.ts` (create) — `WeeklyPlanParamsDto { week }` with `IsCalendarDate({ max: '9999-12-20' })` + `IsMonday()`, same decorators as `WeekPlanningStateQueryDto`. _AC 6_
11. `focus/presentation/max-planned-attention-total.validator.ts` (create) — `MaxPlannedAttentionTotal(): PropertyDecorator` via `registerDecorator`, `name: 'maxTotal'`; sums only integer items within the item bounds (from #1), skips a non-array; total > `MAX_TOTAL_PLANNED_ATTENTION` fails. One job, beside `monday.validator.ts`. _AC 2_
12. `focus/presentation/confirm-weekly-plan.request.dto.ts` (create) — `ConfirmWeeklyPlanRequestDto { version; goals: PlanGoalDto[] }` and `PlanGoalDto { goalId; plannedAttention }`, decorators and codes exactly as spec → Request DTOs; a local `goalIdOf(item: unknown): unknown` selector for `@ArrayUnique`; `@Transform` lower-cases a string `goalId`. `@ApiProperty` with min/max/`minItems`/`maxItems`/`format: uuid`. _AC 2_
13. `focus/presentation/weekly-plan.response.dto.ts` (create) — `WeeklyPlanResponseDto` + `WeeklyPlanGoalResponseDto`, fields of spec → Response DTO; `static from(plan: ConfirmedPlan)` (`confirmedAt.toISOString()`, `originalVersion: 1`). Date `pattern` as `week-planning-state.response.dto.ts`. _AC 1, 3_
14. `focus/presentation/focus.controller.ts` (modify) — `@Post('plans/:week')` `confirmWeeklyPlan(@CurrentPrincipal(), @Param() WeeklyPlanParamsDto, @Body() ConfirmWeeklyPlanRequestDto): Promise<WeeklyPlanResponseDto>`, `@UseGuards(SessionGuard)`, Swagger decorators of spec → Endpoints; a module-local `toApiError(error)` (as `contributions.controller.ts`): `WorkspaceResourceNotFoundError` → `404 goal_not_found`, `WorkspaceAccessDeniedError` → `403 forbidden`, `StalePlanWriteError` → `409 stale_write`; anything else rethrown. _AC 1–6_
15. `focus/focus.module.ts` (modify) — Import `GoalsModule`; providers `{ provide: Clock, useClass: SystemClock }`, `{ provide: WeeklyPlanRepository, useClass: PrismaWeeklyPlanRepository }`, `provide(ConfirmFirstPlan, [UnitOfWork, CallerWorkspace, GoalReferences, WeekLock, WeeklyPlanRepository, Clock])`. _AC 1_
16. regenerate `packages/api-client` (`openapi.json`, `src/generated`) — `pnpm --filter @archipelago/api openapi:generate`; never edited. _AC contract_

Not in Changes: `packages/shared/src/validation-vectors/weekly-plan.ts` and its `index.ts`
re-export are test fixtures written by TEST_FIRST (AC → test matrix, ADR-004).

## Impact

- **`cleanIdentity()`** (`test/support/identity-fixtures.ts`): TEST_FIRST adds deletes of
  `weekly_plan_goal_positions`, `weekly_plan_version_goals`, `weekly_plan_versions`,
  `weekly_plans` (this order, `workspace_id = ANY($1)`), each behind `tableExists` with the
  "TEST_FIRST before migration" comment, placed before `contributions`/`goals` (FKs to `goals`
  and `workspaces` are RESTRICT; none to `weeks`). Setup only.
- **Test support** (TEST_FIRST may add): `test/support/weekly-plan-fixtures.ts` with
  `planRowsOf(workspaceId)` (the four tables, `week_start`/`confirmed_at` as text, ordered) for
  every "nothing stored" / "rows unchanged" assertion in int and e2e.
- **`FocusModule` now imports `GoalsModule`** (and through it `ProjectsModule`): the existing
  `get-week-planning-state.int-spec.ts` and `focus-planning-state.e2e-spec.ts` compile a larger
  module; no expectation changes. `overrideProvider(Clock)` still reaches every `Clock`.
- **`GoalReferences`** keeps its constructor and every existing method: `goal-references*.spec`,
  `contributions` tests unchanged. `setupReferences` (`goal-references-fakes.ts`) already records
  `lockOfChild`/`findForShare` calls with args; a multi-Goal case may need its `goalRows`-style
  option — setup only.
- **Catalog test** `workspace-revision-triggers.int-spec.ts` queries `information_schema` for
  every `workspace_id` table, so it covers the four new tables with no edit; its `TABLES` list
  uses `arrayContaining` and stays valid.
- **OpenAPI**: one new operation; `openapi.e2e-spec.ts` fails until #16 is committed with it.
- **Must not change**: `GET /focus/planning-state` response and behavior; `weeks`, `projects`,
  `workspaces` code; the global `ValidationPipe`.
- **Known gaps until US-06-04-api (spec A1, Out of scope)**: a past or beyond-range week and an
  ineligible Goal are stored; a finalized week answers `500` (`WeekFinalizedError` unmapped).
  The epic merges into `dev` only as a whole.
- **Spec-review F3 (open, human)**: `lockForPlan` trusts the `projectId` of the `GoalRef`s from
  `refOf` (a Goal never changes Project). Option (b) — resolve and compare inside `goals` as
  `lock()` does — is not planned; the human may choose it at the gate.

## Patterns

- **§1 Unit of Work** — One `run`, `tx` passed explicitly to every contract and port; no catch inside; `assertOpen` before any own lock or write, then Projects → Goals → own rows (ADR-014 order); conflict via `ON CONFLICT DO NOTHING`, no retry, no `P2010` catch: #5, #9. Two departures, both by the approved spec: `version` is `@Min(0) @Max(0)`, not `@Min(1)`, since a first create sends `0` (D-06-09, ADR-012 One name) (#12); a conflict is not re-read into `200` as the `requestId` create, but is `409 stale_write`, since a repeat follows ADR-016 §1, not §3 (#9)
- **§3 Test levels** — `pnpm test` DB-free (domain, DTO, use case with fakes); adapter, race, cross-Workspace at int; HTTP contract at e2e; vectors iterate the shared set; shared build before api tests: matrix
- **§4 Conventions** — ADR-005 `uuidv7()` ids, ADR-006 `Clock` + `timestamptz(3)` + `date` string, ADR-011 Workspace from session + composite FKs, ADR-012 `version` / `stale_write`, ADR-014 lock, ADR-016 §1 repeat → `409`: #5, #6, #7, #9, #12
- **§6 Persistence naming** — `@@map`/`@map` snake_case; `week_start` raw SQL only (`::date` in); cross-module FK to `goals` RESTRICT with schema-only back-relations; CHECKs and triggers hand-written in a `--create-only` migration with header; revision trigger per table: #6, #7, #9
- **§7 HTTP errors** — `ApiErrorException` mapping in `focus/presentation` only; `IsCalendarDate` from `src/common`, not rebuilt; codes from `class-validator` names; OpenAPI regenerated, not edited: #10–#14, #16
- **§8 Authentication / authz** — `SessionGuard` + `@CurrentPrincipal()` from `identity/contracts`; `CallerWorkspace.of`; each Goal through the owner's contract (`refOf` → `assertWorkspaceResource`), parent-then-child `FOR SHARE` (`lockOfChild`, `findForShare`): #3, #5, #14

Reuse checked: `IsCalendarDate`, `IsMonday`, `Clock`/`SystemClock`, `provide()`,
`ApiErrorBody`, `toApiError` shape, `NumberVectorSet`; no new helper in `src/common/`; no import
of another module's `infrastructure/` or repository.

## Migration (`app`)

- Name `add_weekly_plans`; four new empty tables, no change to existing rows (non-destructive).
- Create with `pnpm --filter @archipelago/api exec prisma migrate dev --create-only --name add_weekly_plans`,
  append CHECKs and triggers (#7), then `prisma migrate dev` against the local DB (`pnpm db:up`);
  `archipelago_test` is migrated by the test `globalSetup`.

## Decisions

- No new library, no new ADR: route and schema are the spec's choice under epic §12; the
  `goals` contract method is within ownership (context R4).
- First-confirm conflict: `ON CONFLICT DO NOTHING RETURNING` over a pre-read + `P2010` catch —
  one statement answers both an existing plan and a lost race (spec, R9).
- Total rule as a custom property decorator on `goals` (#11) rather than a class-level validator,
  so `fieldErrors` keys it under `goals` as spec → Request DTOs requires.

## AC → test matrix

Paths: `src/modules/…` under `apps/api`. Fixtures and the `[c, a, b]` order rule: spec → Tests.

- **AC 2**, fixture, `packages/shared/src/validation-vectors/weekly-plan.ts` (+ `index.ts`): `weeklyPlanVectors` `plannedAttention` / `goals` / `total`, values of spec → Shared vectors, header with rule IDs
- **AC 1,3**, unit, `focus/domain/weekly-plan.spec.ts`: `[40,30,20]` → 90/10/true; `[100]` → 100/0/false; `[1]` → 1/99/true
- **AC 2**, unit, `focus/presentation/confirm-weekly-plan.request.dto.spec.ts`: every vector accept passes; each reject → exact keys + code; transport: two-case UUID → `array_unique`; `"50"`/`null`/absent → `is_int`; `goals` absent → `is_array`; item `null` → `nested_validation`; `"x"` → `is_uuid`; extra key → `whitelist_validation`; `version` absent/`"0"`/`0.5` → `is_int`, `1` → `max`, `-1` → `min`; `[101]` → item `max` only, no `max_total`
- **AC 6**, unit, `focus/presentation/weekly-plan.params.dto.spec.ts`: `2026-03-16` ok; `2026-03-17` → `monday`; `2026-3-16`, `9999-12-27` → `calendar_date`
- **AC 1,4,5**, unit, `focus/application/confirm-first-plan.spec.ts`: call order Workspace → `refOf`×n (request order) → `assertOpen([week])` → `lockForPlan` → `createFirst`; same `tx` everywhere; `confirmedAt` = `FakeClock`; totals in result; first failing `refOf` stops before `assertOpen`, no write; `null` → `StalePlanWriteError`
- **AC 1**, unit, `goals/application/goal-references.spec.ts` (extend): `lockForPlan`: Projects distinct ascending then Goals ascending (input unsorted, two Goals share a Project); archived Goal, Completed Goal, Goal of archived Project not refused; `findForShare` `null` → `Error`; no `dayBounds` call
- **AC 1,4**, integration, `focus/infrastructure/prisma-weekly-plan-repository.int-spec.ts`: rows of AC-1 for `[c, a, b]` (`week_start` text, `confirmed_at`, return order, positions c1 a2 b3); existing plan → `null`, rows unchanged; A has `W` → B's `W` version 1, A's rows unchanged; throw after `createFirst` in same `run` → same error, zero rows
- **AC 4,5**, integration, `focus/application/confirm-first-plan.int-spec.ts`: two concurrent `execute` → one plan + one `StalePlanWriteError`, one plan and one version stored; foreign Goal → `WorkspaceAccessDeniedError`, nothing stored; unknown Goal → `WorkspaceResourceNotFoundError`
- **AC 1**, integration, `workspaces/infrastructure/workspace-revision-triggers.int-spec.ts` (existing, unchanged): catalog case passes with the four tables
- **AC 1–6**, e2e, `apps/api/test/focus-plans.e2e-spec.ts`: `201` exact keys/values `[40,30,20]` on `[c, a, b]` and `[100]` at `FakeClock`, rows stored; `400` for a sample of vectors and the three `week` values (valid body), nothing stored; `401` no session; `404 goal_not_found`; `403 forbidden`; foreign-then-unknown → `403`, unknown-then-foreign → `404`, nothing stored; second confirm → `409 stale_write` no `fieldErrors`, rows unchanged; A has `W`, B → `201`, A's rows unchanged
- **AC —**, e2e, `apps/api/test/openapi.e2e-spec.ts` (existing): `confirmWeeklyPlan` present, no drift

No manual check: every AC is provable by command.

## Checks

Beyond the baseline (`pnpm turbo run lint typecheck test --filter=@archipelago/api`):

- `pnpm --filter @archipelago/shared build` before any api test (vector import), and
  `pnpm turbo run lint typecheck --filter=@archipelago/shared`.
- `pnpm --filter @archipelago/api prisma:generate`; `pnpm db:up`.
- `pnpm --filter @archipelago/api test:int`, then `pnpm --filter @archipelago/api test:e2e`
  (one after the other).
- `pnpm --filter @archipelago/api openapi:generate` leaves no diff in `packages/api-client`.
- `node scripts/pattern-check.mjs --gate`; `pnpm format:check`.
- Read `migration.sql`: only `CREATE`/`ALTER … ADD`, no drop.
