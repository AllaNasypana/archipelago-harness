---
artifact_type: test_report
story: US-06-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-15T13:55:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-01-api/plan.md, version: 1 }
---

# US-06-01-api — Tests

Paths are under `apps/api/`. 124 new tests, all red. Reused helpers, no new fixture: `weekReadSetup`,
`weekCaller`, `getWith`, `weekRowsOf`, `insertWeek`, `FakeClock`, `deadlineVectors.reject`.

## Tests

| AC                     | Test file                                                              | Test name (describe)                                                                                                                        | Level        |
| ---------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| AC-2, AC-3             | `src/modules/weeks/domain/week.spec.ts`                                | `isMonday` (4 true, 7 false and never throws), `weekAfter` (DST, year end, leap day), `weekKindOf`                                          | unit, update |
| AC-1, AC-3, AC-5, AC-6 | `src/modules/weeks/application/week-calendar.spec.ts`                  | `positionOf` (3 kinds, zone owning now, moved clock, later entry, one `listOf`, no entry), `weekAfter`                                      | unit, update |
| AC-3                   | `src/modules/focus/domain/planning-range.spec.ts`                      | horizon 4; `C`, `C+1w`, `C+4w` in; `C-1w`, `C+5w`, far past and future out                                                                  | unit         |
| AC-1, AC-3, AC-4, AC-6 | `src/modules/focus/application/get-week-planning-state.spec.ts`        | exact fields; kind and `plannable` table; moved clock; `finalizedOf` once for past only; zone; read-only; no entry; no Workspace            | unit         |
| AC-2                   | `src/modules/focus/presentation/week-planning-state.query.dto.spec.ts` | accepts 3 Mondays; `calendar_date` alone (shared reject vectors, bound, missing, array, number); `monday`; `whitelist_validation`           | unit         |
| AC-1, AC-4, AC-5       | `src/modules/focus/application/get-week-planning-state.int-spec.ts`    | seeded `finalized_at`; open row and no row; current and future never finalized; other Workspace unseen; later zone entry; `weekRowsOf` `[]` | int          |
| AC-1..AC-6             | `test/focus-planning-state.e2e-spec.ts`                                | answer and edges, clock move, no row, zone; 8 `calendar_date`, `monday`, `whitelist_validation`; `401`, `no-store`, `500`                   | e2e          |
| contract               | `test/openapi.e2e-spec.ts`                                             | `describes the planning state of a week` (operationId, required `week` query, 200/400/401, 8 required fields)                               | e2e, update  |

`update` = existing file extended with new cases only; no existing expectation changed. The
committed-document drift test in `openapi.e2e-spec.ts` stays green now (no route yet) and goes red
once the controller exists until `openapi:generate` is run (plan Checks).

Not tested as a unit: "no `WeekLock` call". The use case has no `WeekLock`/`WeekRepository`
collaborator (constructor per plan #6), so it cannot call one; `weekRowsOf` `[]` (int, e2e) proves
no row.

## Stubs

Throw `not implemented` (or return a wrong constant), so the tests compile and fail at the call:

- `src/modules/weeks/domain/week.ts`: `WeekKind`, `isMonday`, `weekAfter`, `weekKindOf`.
- `src/modules/weeks/application/week-calendar.ts`: `WeekPosition`, `positionOf`, `weekAfter`.
- `src/modules/weeks/contracts/index.ts`: exports `isMonday`, `WeekKind`, `WeekPosition` (real).
- `src/modules/focus/domain/planning-range.ts`: `PLAN_HORIZON_WEEKS = 0` (stub value), `isPlannable`.
- `src/modules/focus/application/planning-range.ts`: `PlanningRange.from`.
- `src/modules/focus/application/get-week-planning-state.ts`: `WeekPlanningState`, `GetWeekPlanningState.execute`.
- `src/modules/focus/presentation/week-planning-state.query.dto.ts`: `week` field, no validators.
- `src/modules/focus/focus.module.ts`: real wiring of the two providers, no controller.

Not stubbed, left to IMPLEMENTATION: `IsMonday`, the response DTO, the controller, `AppModule`
registration, the `.gitkeep` removals, `openapi:generate`.

## Red run

- `pnpm --filter @archipelago/api test` (new files only counted): exit 1; 92 failed, 3057 passed
  (all earlier tests green).
  - `week.spec.ts` (24): `not implemented` at the `isMonday`, `weekAfter`, `weekKindOf` call.
  - `week-calendar.spec.ts` (9): `positionOf` rejects `not implemented` instead of resolving;
    `weekAfter` throws; no-entry case: `/no timezone entry/` → `not implemented`.
  - `planning-range.spec.ts` (8): horizon `0` → `4`; 7 at the `isPlannable` call.
  - `get-week-planning-state.spec.ts` (18): `execute` rejects `not implemented` (incl. no entry
    and `MembershipMissingError` cases).
  - `week-planning-state.query.dto.spec.ts` (33): reject cases `fieldErrors` `undefined` → the
    expected `{ week: [...] }` / `{ workspaceId: [...] }`; 3 accept cases throw `ApiErrorException`.
- `pnpm --filter @archipelago/api test:int` (focus file): exit 1; 7 failed, 0 passed; each at the
  `execute` stub call (`not implemented`).
- `pnpm --filter @archipelago/api test:e2e` (focus file and `openapi.e2e-spec.ts`): exit 1; 25
  failed. 24 in `focus-planning-state.e2e-spec.ts`: `404` → the expected `200`, `400`, `401`,
  `500` (and `{ code: 'route_not_found' }` → the zone body). `openapi`: `operationId` `undefined` →
  `getWeekPlanningState`. Other tests in these files pass.
- `pnpm lint` (api): no warnings; `node scripts/pattern-check.mjs --gate`: 0 lines to fix;
  `tsc --noEmit` clean; prettier clean.

## Test file hashes

| Test file                                                                       | SHA-256                                                          |
| ------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `apps/api/src/modules/weeks/domain/week.spec.ts`                                | 8913e0423dc8802b8f6f2dea52b686b4113b6b2fbd7de2ceb2d8a8039eb7c031 |
| `apps/api/src/modules/weeks/application/week-calendar.spec.ts`                  | 61c2db983c41b09964d000bddafb4aebd6e2b08259025e736d8e1d5f84e2a638 |
| `apps/api/src/modules/focus/domain/planning-range.spec.ts`                      | c32577172f80f69a65f38343451eb968600e6ce3ff6da398c038e8a65f11cef1 |
| `apps/api/src/modules/focus/application/get-week-planning-state.spec.ts`        | b1b83a9cf95009454c4f1d1d47dae52361c8f1799b4a87e75d8a96012a87b780 |
| `apps/api/src/modules/focus/presentation/week-planning-state.query.dto.spec.ts` | 0c65856d864a743bf67f223db3e3ddbea13f06fae4e00f992d89a7e7799e3e6f |
| `apps/api/src/modules/focus/application/get-week-planning-state.int-spec.ts`    | 6151ad7b7702798c0cfc35165fe64f1bba5207a49b3e29a4e208e7d62756689b |
| `apps/api/test/focus-planning-state.e2e-spec.ts`                                | 6a44fcf4f8d226efb54e6d7854408cae2a31e9155212c62929db91d0112c2718 |
| `apps/api/test/openapi.e2e-spec.ts`                                             | 71a93cd989851b4bb2cd798c8d9233eee10ba42e60d52f893dfd7089ccee11ed |
