---
artifact_type: implementation_report
story: US-06-02-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-15T15:18:41Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-02-api/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-01-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-15T15:16:43Z, from: REVIEW, key: implementation_issues }
---

# US-06-02-api — Implementation report

Paths under `apps/api/` unless stated; plan Changes # in brackets.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `src/modules/focus/domain/weekly-plan.ts` [1] | bounds, `planTotalsOf` | 1, 3 |
| `src/modules/focus/domain/errors.ts` [2] | `StalePlanWriteError` | 4 |
| `src/modules/goals/application/goal-references.ts` [3] | `lockForPlan`: Projects then Goals ascending, no lifecycle check; class comment names which method refuses | 1 |
| `src/modules/focus/application/weekly-plan-repository.ts` [4] | port (TEST_FIRST shape kept, stub header removed) | 1, 4 |
| `src/modules/focus/application/confirm-first-plan.ts` [5] | `ConfirmFirstPlan`, one `UnitOfWork.run`, ADR-014 order | 1, 3-5 |
| `prisma/schema.prisma`, `prisma/migrations/20261215150647_add_weekly_plans/` [6, 7] | 4 models; hand-written CHECKs and 4 revision triggers; no drop | 1, 2, 4 |
| `src/modules/focus/infrastructure/prisma-weekly-plan-repository.ts` [9] | `INSERT … ON CONFLICT DO NOTHING RETURNING id`, then version, version Goals, positions; `.gitkeep` removed | 1, 4 |
| `src/modules/focus/presentation/weekly-plan.params.dto.ts` [10] | `week`: `monday`, `calendar_date`; bound imported | 6 |
| `src/modules/focus/presentation/monday.validator.ts`, `week-planning-state.query.dto.ts` | `LAST_WEEK_START` declared once (exported beside `IsMonday`), imported by both DTOs | 6 |
| `src/modules/focus/presentation/max-planned-attention-total.validator.ts` [11] | `maxTotal` decorator | 2 |
| `src/modules/focus/presentation/confirm-weekly-plan.request.dto.ts` [12] | DTOs as spec | 2 |
| `src/modules/focus/presentation/weekly-plan.response.dto.ts` [13] | response DTO, `from(ConfirmedPlan)`; item bounds from the domain constants | 1, 3 |
| `src/modules/focus/presentation/focus.controller.ts` [14] | `POST plans/:week`, `toApiError` | 1-6 |
| `src/modules/focus/focus.module.ts` [15] | imports `GoalsModule`; `Clock`, repository, `ConfirmFirstPlan` | 1 |
| `packages/api-client/openapi.json`, `src/generated/*` [16] | regenerated, not edited | contract |

## Deviations from the plan

None. `prisma migrate dev --create-only` ran once; the migration is not applied to the dev
database (`test:int` and `test:e2e` applied it to `archipelago_test`).

## Green run

After the round-2 edits:

- `node scripts/pattern-check.mjs --gate` and `--width`: 0 lines to fix (27 files).
- `pnpm turbo run lint typecheck test --filter=@archipelago/api`: 4/4 tasks, lint 0 warnings
  0 errors; 139 files, 3250 tests passed.
- `pnpm --filter @archipelago/api openapi:generate`: exit 0; response DTO still `minimum` 1,
  `maximum` 100.
- `pnpm --filter @archipelago/api test:e2e`: 48 files, 1124 passed (incl. `focus-plans`, the
  `openapi` drift check, `focus-planning-state`).
- `test:int` not re-run: round 2 touches no SQL, adapter or transaction code (comments, one
  constant moved, Swagger literals); round 1: 84 files, 840 passed.

## Test repairs

| Test file | What changed | Why it is technical |
| --- | --- | --- |
| `src/modules/focus/presentation/confirm-weekly-plan.request.dto.spec.ts` | helpers `goalOf` / `bodyOf` took the value as a default parameter, so an explicit `undefined` became the default (1 / 0); they now read `rest.length` | The `undefined` cases (`plannedAttention`, `version`) sent a valid body and never reached their assertion; expectations (`is_int`, keys) unchanged |

## Notes for review

- `lockForPlan` trusts the `projectId` of the `GoalRef`s from `refOf` (spec Open points, F3
  option (a)); a missing Goal under lock is a plain `Error`.
- `PrismaWeeklyPlanRepository` uses raw SQL only for `weekly_plans` (date column); the other three
  tables use the typed client on `tx`.
- Known gaps by spec A1 until US-06-04-api: past or far weeks and ineligible Goals are stored; a
  finalized week answers `500`.
- Prisma schema formatted by `prisma format`/prettier: Workspace and Goal gained schema-only
  back-relations.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 | `weekly-plan-repository.ts`: TEST_FIRST `STUB` header line deleted |
| F2 | `LAST_WEEK_START` and its doc comment now only in `monday.validator.ts` (exported); `weekly-plan.params.dto.ts` and `week-planning-state.query.dto.ts` import it |
| F3 | `GoalReferences` class comment: the refusal belongs to `lockForNew`/`lockForExisting`; `lockForPlan` only locks |
| F4 (non-blocking) | `WeeklyPlanGoalResponseDto.plannedAttention` uses `MIN_/MAX_PLANNED_ATTENTION`; OpenAPI unchanged |
