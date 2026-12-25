---
artifact_type: implementation_report
story: US-07-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-23T09:20:51Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-07/US-07-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-api/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-api/tests.md, version: 1 }
---

# US-07-01-api — Implementation

## Changes

`M` = `apps/api/src/modules`.

| File | Change | AC |
| --- | --- | --- |
| `M/weeks/domain/week.ts` | `firstWeekOf` | AC-4 |
| `M/weeks/application/week-calendar.ts`, `M/weeks/contracts/index.ts` | `relativeWeek` (one history read, one `Clock` read), `RelativeWeek` exported | AC-1, AC-4 |
| `M/analytics/domain/dashboard.ts` (new) | periods, finalizations, `deviationOf` | AC-1..AC-4 |
| `M/analytics/application/week-attention.ts`, `get-week-attention.ts` | `of` takes the resolved `WeekRef`; the use case calls `weekOf` | AC-2 |
| `M/analytics/application/get-dashboard.ts` (new) | `GetDashboard`: one Unit of Work, finalization before the minutes, deviations added | AC-1..AC-5 |
| `M/analytics/presentation/dashboard.query.dto.ts`, `dashboard.response.dto.ts` (new) | query and response DTOs | AC-1..AC-4 |
| `M/analytics/presentation/week-attention.response.dto.ts` | `plannedGoalOf`, `versionOf` exported | AC-2 |
| `M/analytics/presentation/analytics.controller.ts`, `M/analytics/analytics.module.ts` | `GET /analytics/dashboard`, wiring | AC-1 |
| `packages/api-client/openapi.json`, `src/generated/**` | regenerated; additions only (plus the export line of `index.ts`) | AC-1 |

All stubs of `tests.md` are replaced; the `GetDashboard` constructor fields are `private`.

## Deviations from the plan

- `plannedGoalOf` and `versionOf` are typed with `satisfies` instead of a class return annotation, so the Dashboard mapper can spread them without the `no-misused-spread` lint warning. The attention response is unchanged.

## Green run

| Command | Result |
| --- | --- |
| `pnpm db:up`, `pnpm --filter @archipelago/api test:int` (whole) | 101 files, 1068 tests passed |
| `pnpm --filter @archipelago/api test:e2e` (whole) | 59 files, 1397 tests passed |
| after the `satisfies` edit: `pnpm --filter @archipelago/api test:e2e test/analytics openapi` | 3 files, 91 tests passed |
| `pnpm turbo run lint typecheck test --filter=@archipelago/api` (last) | exit 0; lint 0 warnings, 0 errors; 168 files, 3768 tests passed |
| `pnpm turbo run typecheck --filter=@archipelago/web` | 3 of 3 tasks successful |
| `node scripts/pattern-check.mjs --gate` and `--width` | 0 lines to fix |
| `openapi:generate` run again | exit 0; diff of `packages/` stays at 320 insertions, 1 deletion |

The whole `test:int` and `test:e2e` runs preceded the `satisfies` edit (a type annotation in a presentation mapper).

## Test repairs

None. The nine test files match the SHA-256 values of `tests.md`.

## Notes for review

- `finalizationOf` in `get-dashboard.ts` is awaited before `WeekAttention.of` on purpose (spec, Persistence).
- The generated `finalization` type includes `null`.
- Left for acceptance (spec, Open points): the `weeks` and `analytics` rows of the module map and the Week row of `api-patterns.md` §4.
- No migration, no deferred manual check.
