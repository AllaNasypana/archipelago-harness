---
artifact_type: implementation_report
story: US-04-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T11:32:25Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-02-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-02-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-02-api/plan.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-02-api/tests.md, version: 2 }
---

# US-04-02-api — Implementation

## Changes

`weeks/` = `apps/api/src/modules/weeks/`. Plan # in brackets.

| File | Change | AC |
| --- | --- | --- |
| `apps/api/.oxlintrc.json` [0] | weeks overrides: `regex` ban replaced by `group` with negations; only `identity`/`workspaces` contracts (and their modules in `weeks/*.ts`) pass; domain override unchanged | 1, 2, 5 |
| `weeks/domain/week.ts` [1] | `weekEndOf` (assertMonday, + 6 calendar days) | 1, 2, 4 |
| `src/common/calendar-date.validator.ts` [2] | moved from goals; `IsCalendarDate({ max })` inclusive bound, same code `calendar_date` | 3 |
| `goals/presentation/goal-field.validators.ts` + `.spec.ts` [3] | deleted (moved; spec replaced by the common one) | - |
| `goals/presentation/create-goal.request.dto.ts` [4] | import path only | - |
| `weeks/application/get-today.ts`, `get-week-of-date.ts` [5, 6] | one `UnitOfWork.run` each; no write, no lock | 1, 2, 4, 6 |
| `weeks/presentation/week-of.query.dto.ts`, `week.response.dto.ts`, `weeks.controller.ts` [7-9] | query DTO (max 9999-12-26), response DTOs, two guarded reads, `no-store` | 1-3, 5 |
| `weeks/weeks.module.ts`, `src/app.module.ts` [10, 11] | imports Identity/Workspaces, controller, two providers; `WeeksModule` in `AppModule` | 1, 2, 5 |
| `packages/api-client/**` [12] | regenerated (2 paths, 3 schemas; `openapi.json`, `types.gen.ts`, `index.ts`) | 1, 2 |

## Deviations from the plan

None. `TodayResponseDto` extends `WeekResponseDto` (one fact once); its schema still lists the three fields.

## Green run

- `pnpm --filter @archipelago/api test`: exit 0, 106 files, 2243 passed, 0 failed.
- `pnpm --filter @archipelago/api test:e2e` (DB up): exit 0, 36 files, 710 passed. Before regenerating the client the drift test failed once, as planned; green after `openapi:generate`.
- `pnpm lint` (api): exit 0, no errors. `pnpm typecheck`: exit 0. `pnpm format:check`: clean.
- Override check: throwaway `../../goals/contracts` in `weeks/application/`, `../../identity/contracts` in `weeks/domain/` and `../goals/goals.module.js` in `weeks/` each gave `no-restricted-imports` (3); removed.
- `grep goal-field.validators` in `apps/api`: no match.
- `pnpm build`: not run.

## Test repairs

None.

## Notes for review

- Lint narrowing (#0) rests on C1; ADR-014 Ownership and the module-map `weeks` row still need rewording at `HUMAN_ACCEPTANCE` (plan → Impact). The plan's tested group syntax was used as is.
- `Cache-Control: no-store` is set by `@Header`, so only on `200` (plan F1).
- `goal-field.validators.spec.ts` was deleted as the plan says; its cases live in `common/calendar-date.validator.spec.ts`.
- `IsCalendarDate` casts `value as string` after `isCalendarDate` (no type guard in the original); small, local.
