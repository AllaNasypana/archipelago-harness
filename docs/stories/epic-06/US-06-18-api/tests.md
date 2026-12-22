---
artifact_type: test_report
story: US-06-18-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-16T13:20:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-18-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-18-api/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-18-api/plan.md, version: 1 }
---

# US-06-18-api — Tests

## Tests

| AC         | Test file                                                          | Test name                                                                                                         | Level       |
| ---------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- | ----------- |
| AC-3       | `apps/api/src/modules/weeks/application/week-calendar.spec.ts`     | `WeekCalendar.weekEndOf`: Sunday of a Monday, across a year, a leap day, `9999-12-20`, no history read; `RangeError` | unit (ext.) |
| AC-2       | `apps/api/src/modules/focus/domain/planning-range.spec.ts`         | `withinReadableWeeks`: `0000-12-25`, `9999-12-27` → `null`; `0001-01-01`, `0001-01-08`, `9999-12-13`, `9999-12-20`, ordinary pass | unit (ext.) |
| AC-1..AC-4 | `apps/api/src/modules/focus/application/get-week-planning-state.spec.ts` | eleven exact fields (replaces "eight"); neighbours of past/current/future/beyond-range and four edge Mondays; clock move moves `lastPlannableWeekEnd` | unit `update` |
| AC-1..AC-4 | `apps/api/test/focus-planning-state.e2e-spec.ts`                   | `KEYS` and current-week `toEqual` with eleven values; four edge weeks; clock move adds `lastPlannableWeekEnd`; no-row read adds both edge weeks | e2e `update` |
| AC-1..AC-3 | `apps/api/test/openapi.e2e-spec.ts`                                | `getWeekPlanningState`: eleven required names; neighbours `nullable` with date pattern; `lastPlannableWeekEnd` not nullable | e2e `update` |

Existing expectations were only extended (R3). The existing "moves both Mondays…" unit case is
unchanged and stays green; the clock move for the new field is a separate case. FIRST_WEEK_START is
covered through the use-case edge-week cases, not by its own test.

## Stubs

- `weeks/application/week-calendar.ts`: `WeekCalendar.weekEndOf(_weekStart)` throws `not implemented`.
- `focus/domain/planning-range.ts`: `withinReadableWeeks(_weekStart, _bounds)` throws `not implemented`.

`FIRST_WEEK_START` and the three state/DTO fields are not stubbed (no test imports them).

## Red run

- `vitest run src/modules/weeks/application/week-calendar.spec.ts src/modules/focus`: exit 1, 22 failed.
  - `weekEndOf` (5 cases): the stub call throws `not implemented` (and `RangeError` case gets `Error`).
  - `withinReadableWeeks` (7 cases): the stub call throws `not implemented`.
  - Use case (10): eleven-field `toEqual` and `toMatchObject` neighbours/`lastPlannableWeekEnd`
    fail at the assertion (field missing).
- `vitest run --config ./vitest.config.e2e.ts test/focus-planning-state.e2e-spec.ts test/openapi.e2e-spec.ts`:
  exit 1, 7 failed, 75 passed.
  - Current-week `toEqual` and clock-move: three fields missing in the body.
  - Four edge-week cases: `undefined` received for the neighbours.
  - OpenAPI: `nullable` expected true, received undefined.
- `node scripts/pattern-check.mjs --gate`: 0 lines to fix.

## Test file hashes

| Test file                                                                | SHA-256                                                          |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| `apps/api/src/modules/weeks/application/week-calendar.spec.ts`           | af0d1e1823e86a6a81465bbfab5439c1a98d3cdcc2a601f5957db91dc2724f4e |
| `apps/api/src/modules/focus/domain/planning-range.spec.ts`               | 6100adb41588118513d611377fc68246aee96e625e6152f4b1317c3cac4859ed |
| `apps/api/src/modules/focus/application/get-week-planning-state.spec.ts` | a2029da5824447bd80e1240f8b11b481903f6420c8b11d5c43d630b8a77c88e9 |
| `apps/api/test/focus-planning-state.e2e-spec.ts`                         | f54a99eff39caec2d9f9ded0ab2b42b45aff42e38481644b98245380aa465d68 |
| `apps/api/test/openapi.e2e-spec.ts`                                      | ed9136cb01ff1eb33167f9fdb081a466cb024c4a9930f8ae7aa3f02fc509d4f0 |
