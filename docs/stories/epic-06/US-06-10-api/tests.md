---
artifact_type: test_report
story: US-06-10-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-16T08:27:28Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-10-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-07-api/spec.md, version: 3 }
---

# US-06-10-api — Tests

Paths are under `apps/api/`. Versions 2…N are built through `SavePlanChanges` (int, e2e `PUT`) or
the repository's `addVersion` + `reorder` (repository int), never `insertPlanVersion` (spec → Tests).

## Tests

| AC | Test file | Test name (short) | Level |
| --- | --- | --- | --- |
| AC-1 | `src/modules/focus/application/list-weekly-plan-versions.spec.ts` | Workspace from caller, then versions in one transaction; one version both flags; 3 versions Original only on 1, Current only on 3; Current by stored `version` | unit |
| AC-3 | same | `null` → `version: 0`, `versions: []`, zone from `weekOf`, no `summariesOf` | unit |
| AC-2, AC-5 | same | one `summariesOf` over the distinct union; stored allocations and order, live names and state; totals per version (`it.each`); plain Error for a missing Goal | unit |
| AC-1, AC-2 | `src/modules/focus/presentation/weekly-plan-versions.response.dto.spec.ts` | empty read; `confirmedAt` ISO UTC with ms, newest first kept; exact key lists of body, item, Goal row and Project, no priority, no `originalVersion`; live flags beside stored allocation | unit |
| AC-1, AC-2, AC-3 | `src/modules/focus/infrastructure/prisma-weekly-plan-repository.int-spec.ts` (update: new `findVersions` describe, 4 cases) | v1 alone then after an order-only save; versions descending with Goals in current order, dropped Goal after members; `version` = Current number after an order-only save; `null` for an unplanned week and another Workspace, nothing written | int |
| AC-1..AC-5 | `src/modules/focus/application/list-weekly-plan-versions.int-spec.ts` | v1→v2→v3 list, flags, totals, zone; v1/v2 unchanged after v3 and v2 no longer Current; v3's order with dropped Goals last; order-only save keeps version, numbers, `confirmedAt` and re-orders every item; Completed / archived / archived-Project flags in every version; renamed Goal in v1; read writes nothing (planned, unplanned); other Workspace → `version: 0`; past finalized week read | int |
| AC-1..AC-4 | `test/focus-plan-versions.e2e-spec.ts` | `200` `no-store`, version 2, newest first, flags, ISO times; removed Goal last in v1; order-only `PUT` keeps version and times, new order in both; no priority key, exact keys; no plan → `200` empty, nothing created; other user → empty; past/future/far-future `200`; `401` (no, garbage token); `400` (non-Monday, malformed, text) | e2e |
| contract | `test/openapi.e2e-spec.ts` (update: one new case) | `listWeeklyPlanVersions`: path param, `200` `WeeklyPlanVersionsResponseDto` with `Cache-Control`, `400` and `401` `ApiError` | e2e |
| none (setup) | `confirm-first-plan.spec.ts`, `get-carry-forward.spec.ts`, `get-weekly-plan.spec.ts`, `save-plan-changes.spec.ts` (all `src/modules/focus/application/`) | `findVersions` stub in the fake repository, no expectation changed | unit (update) |

The generated-client drift check (`openapi.e2e-spec.ts`, existing) turns red only once the route
exists and the client is not regenerated; it is a step of IMPLEMENTATION (plan → Checks), not new here.

## Stubs

Each throws `not implemented` (rejects for async); IMPLEMENTATION fills or removes them.

- `src/modules/focus/application/weekly-plan-repository.ts`: types `StoredPlanVersion`,
  `StoredPlanHistory` (final) and abstract `findVersions` (final).
- `src/modules/focus/infrastructure/prisma-weekly-plan-repository.ts`: `findVersions` stub.
- `src/modules/focus/application/weekly-plan-assembler.ts`: types `PlanVersionRead`,
  `WeeklyPlanVersionsRead` (final) and `assembleVersions` stub.
- `src/modules/focus/application/list-weekly-plan-versions.ts`: `ListWeeklyPlanVersions` stub.
- `src/modules/focus/presentation/weekly-plan-versions.response.dto.ts`: DTO classes without
  `@ApiProperty` and `from` stub.
- `src/modules/focus/presentation/weekly-plan.response.dto.ts`: `rowOf` exported (final, plan #5).
- Setup-only `findVersions()` rejecting stub in the existing fakes of `confirm-first-plan.spec.ts`,
  `get-carry-forward.spec.ts`, `get-weekly-plan.spec.ts`, `save-plan-changes.spec.ts` (the abstract
  method makes them fail typecheck otherwise); no expectation changed.

Not stubbed: controller route and `focus.module.ts` provider (plan #7, #8), so e2e fails on `404`.

## Red run

- `pnpm exec vitest run src/modules/focus`: exit 1; 15 failed (11 list spec, 4 dto spec) at the
  `not implemented` stub call; the other 398 pass, existing fakes included.
- `pnpm test:int` on the two int files: exit 1; 13 failed (9 `list-weekly-plan-versions.int-spec.ts`,
  4 repository `findVersions`), each after its arrange (confirm, saves, SQL updates, finalize)
  succeeded, at `findVersions` / `execute` rejecting `not implemented`; the 18 older repository
  cases pass.
- `pnpm test:e2e` on `focus-plan-versions.e2e-spec.ts` and `openapi.e2e-spec.ts`: exit 1; 15 failed:
  14 of the new file at the `GET` answering `404` (expected `200`, `401`, `400`), the arrange `POST`
  and `PUT` passing; the openapi case at `operationId` (undefined → `listWeeklyPlanVersions`);
  the other 52 pass.
- `pnpm --filter @archipelago/api typecheck` and `lint`: clean; `node scripts/pattern-check.mjs
  --gate`: nothing to fix.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/api/src/modules/focus/application/list-weekly-plan-versions.spec.ts` | c736180be08047454bbd4fa34d51f290c49853106b1a3cdb06e3214e2718407f |
| `apps/api/src/modules/focus/application/list-weekly-plan-versions.int-spec.ts` | 073470f7a5d3915494452f9584a1da8bb79771d23421990ec3affb5d5a0fcd7d |
| `apps/api/src/modules/focus/presentation/weekly-plan-versions.response.dto.spec.ts` | fd3caf31f77c85c2cc9c78bf30934f9db87e6e2ef79b04c0ca81be288348faed |
| `apps/api/src/modules/focus/infrastructure/prisma-weekly-plan-repository.int-spec.ts` | 3e33a0770f4bd678e978afffd13f5f8dbae2b73d9936c444155e356be8101805 |
| `apps/api/test/focus-plan-versions.e2e-spec.ts` | d11a5d90f6d3ff82e565e5f0502d79312d5e432f203b74c0734d260b89e06428 |
| `apps/api/test/openapi.e2e-spec.ts` | 0f2b34e84e4ba6b65bba478cfa93f512e43c34a83eab6e49ca87236145eae79b |
| `apps/api/src/modules/focus/application/confirm-first-plan.spec.ts` | 0e3fec5ebe8656c2f3cc07184e147cb73369054bc6127e0fd2ccb0adf9d8ddfb |
| `apps/api/src/modules/focus/application/get-carry-forward.spec.ts` | 3cbfdb74d82cb020221325ccbc9ada34acdcfeb0a9327531523c99c2d38d8c46 |
| `apps/api/src/modules/focus/application/get-weekly-plan.spec.ts` | 8f45d993d316e4f77f9b5f822b9a396bb6085a38113e0dc4096631eb8193778e |
| `apps/api/src/modules/focus/application/save-plan-changes.spec.ts` | 059099e16ac17bce9f276ea77b15a3e239e6ce2aa5bc8d0e74105390330aa34e |
