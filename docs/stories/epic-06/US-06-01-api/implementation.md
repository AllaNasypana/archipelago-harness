---
artifact_type: implementation_report
story: US-06-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-15T14:30:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-01-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-01-api/tests.md, version: 1 }
---

# US-06-01-api — Implementation

## Changes

Paths under `apps/api/src/modules/` unless noted.

| File                                                    | Change                                                                   | AC         |
| ------------------------------------------------------- | ------------------------------------------------------------------------ | ---------- |
| `weeks/domain/week.ts`                                  | stubs replaced: `isMonday`, `weekAfter`, `weekKindOf`                    | AC-1..3    |
| `weeks/application/week-calendar.ts`                    | `positionOf` (one `listOf`), `weekAfter`                                 | AC-1,3,5,6 |
| `weeks/contracts/index.ts`                              | already exported by TEST_FIRST (`isMonday`, `WeekKind`, `WeekPosition`)  | AC-1, 2    |
| `focus/domain/planning-range.ts`                        | `PLAN_HORIZON_WEEKS = 4`, inclusive `isPlannable`                        | AC-3       |
| `focus/application/planning-range.ts`                   | `PlanningRange.from` via `WeekCalendar.weekAfter`                        | AC-3       |
| `focus/application/get-week-planning-state.ts`          | one read-only `UnitOfWork.run`; `finalizedOf` for `past` only            | AC-1,3,4   |
| `focus/presentation/monday.validator.ts`                | `IsMonday({ max })`, code `monday`; skips non-dates and values past max  | AC-2       |
| `focus/presentation/week-planning-state.query.dto.ts`   | `week`: `IsCalendarDate` + `IsMonday`, bound `9999-12-20`                | AC-2       |
| `focus/presentation/week-planning-state.response.dto.ts`| 8 fields, `from(state)`                                                  | AC-1,3,4   |
| `focus/presentation/focus.controller.ts`                | `GET /focus/planning-state`, `getWeekPlanningState`, guard, `no-store`   | AC-1..6    |
| `focus/focus.module.ts`, `app.module.ts`                | controller added; `FocusModule` registered                               | AC-1       |
| `focus/{domain,application,presentation}/.gitkeep`      | removed                                                                  | -          |
| `packages/api-client/openapi.json`, `src/generated/*`   | regenerated with `openapi:generate`, not edited                          | contract   |

## Deviations from the plan

- `IsMonday` takes `{ max }` (as `IsCalendarDate`) and uses `isCalendarDate` from `common` to skip
  non-dates, so an impossible date such as `2026-02-30` yields `calendar_date` alone (the plan said
  only "non-date or out of bound"; a format-only check failed 9 DTO vectors). The DTO owns the
  bound constant once.

## Green run

- `pnpm turbo run lint typecheck test --filter=@archipelago/api`: exit 0; 0 lint warnings;
  3149 passed (135 files).
- `pnpm --filter @archipelago/api test:int`: 826 passed (82 files). `test:e2e`: 1093 passed (47
  files), incl. the openapi drift check after `openapi:generate`.
- `pnpm --filter @archipelago/api-client typecheck`: clean. `node scripts/pattern-check.mjs
  --gate` and `--width`: nothing to fix. Prettier run on every changed non-test file.
- Dependency check: `focus` imports `weeks` only through `contracts/` (plus `WeeksModule` wiring).

## Test repairs

None.

## Notes for review

- No migration, no `WeekLock`/`WeekRepository` in `focus`: no `app.weeks` row is written (tests
  assert `weekRowsOf` `[]`).
- Spec open points left to the human at acceptance: F4 (`weekAfter` under ADR-014 ownership), F5
  (`IsMonday` kept in `focus`), `module-map.md` and `api-patterns.md` §4 updates.
- Deferred manual checks: none listed in `tests.md`.
