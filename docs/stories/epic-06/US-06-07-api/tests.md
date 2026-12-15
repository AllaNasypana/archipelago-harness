---
artifact_type: test_report
story: US-06-07-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-15T21:07:13Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-07-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-07-api/spec.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-07-api/plan.md, version: 1 }
---

# US-06-07-api — Tests

Paths under `apps/api/`. Setup follows spec → Tests → Helpers: plans confirmed by
`ConfirmFirstPlan` / `POST`, `finalizeWeek` after the confirm, retained ineligible Goals Active
when confirmed then changed through `archiveGoal` / `completeGoal` / `archiveProject` (int) or the
endpoints (e2e); no `insertWeek`. Clock `2026-03-18`.

## Tests

| AC | Test file | Test name (short) | Level |
| --- | --- | --- | --- |
| 1,2,3,5 | `src/modules/focus/domain/plan-change.spec.ts` | `planChangeOf`: added / dropped / replaced / re-allocated → substantive; reorders → order_only; equal → unchanged; reorder + allocation → substantive; `positionsAfter` `[a,b,c]+[c,a]`, `[a,b,c,d]+[d,b]`, new Goal | unit |
| 6 | `src/modules/focus/presentation/save-weekly-plan.request.dto.spec.ts` | the three `weeklyPlanVectors` sets; `version` 1, 2, 2147483647 accepted; undefined, '1', 0.5, null → is_int; 0, -1 → min; 2147483648 → max; unknown key | unit |
| 1–5, 7 | `src/modules/focus/application/save-plan-changes.spec.ts` | call order for substantive and order-only; one tx; `addVersion`/`reorder` args; range refusal before `assertOpen`; no plan / lower / higher / 0 version → Stale before `lockForPlan`; retained refusal ignored, new one thrown with index (ascending); `unchanged` no write; `addVersion` false → Stale; refOf failure and finalized precedence | unit |
| 1,2,3,4 | `src/modules/focus/infrastructure/prisma-weekly-plan-repository.int-spec.ts` | `lockForSave` (version, Current Goals, full order, null for none and other Workspace, writes nothing); `addVersion` (N+1, older rows kept, false for wrong version, other Workspace); `reorder` (positions, missing row inserted, equal order unwritten by `xmin`) | int, update |
| 1–7 | `src/modules/focus/application/save-plan-changes.int-spec.ts` | v1→v2→v3 snapshots; last plannable week; other week untouched; all-or-nothing (`reorder` rejects); order-only; repeat; D-06-16 (two reorders, then substantive at v1 with the old order → v2 old order); unchanged: rows, revision, week rows; Stale (below, above, no plan, other Workspace, with archived new Goal); retained Completed/archived/Project-archived (live flags); new and re-added refused with indexes; `WeekFinalizedError`, `WeekInPastError` (finalized or not), beyond range, foreign Goal on past week | int |
| 4,5,6 | `src/modules/focus/application/save-plan-changes.race.int-spec.ts` | (1) two saves at v1; (2) save first × finalize/archiveProject/archiveGoal/completeGoal; (3) change first × the same, new Goal refused at index 1; (4) change first on retained Goal × 3 → v2 with flag | int (race) |
| 1–7 | `test/focus-plan-save.e2e-spec.ts` | 200 v2 body and rows; `2026-04-13`; read after save; order-only and repeat; unchanged + revision; stale (repeat, v2 on v1, no plan, other Workspace, simultaneous, with archived new Goal); POST after save; retained live state; new ineligible `fieldErrors`; 422 ×2; `week_finalized` (also with stale version); 403, 404; 400 ×6, whitelist, week not Monday; 401 ×2 | e2e |
| contract | `test/openapi.e2e-spec.ts` | `saveWeeklyPlan`: PUT, `week` param, `SaveWeeklyPlanRequestDto` body, `version` 1…2147483647, 200, no 201, 400/401/403/404/409/422 ApiError, 409 codes | e2e, update |
| setup | `src/modules/focus/application/confirm-first-plan.spec.ts`, `get-weekly-plan.spec.ts` | `FakePlans` gains `lockForSave`/`addVersion`/`reorder` stubs rejecting `'unused'`; no expectation changed | unit, update |
| setup | `test/support/weekly-plan-fixtures.ts` | `insertPlanVersion` doc comment only (plan → Impact) | support, update |

No manual check: no Deferred manual checks section.

## Stubs

| File | Stub |
| --- | --- |
| `src/modules/focus/domain/plan-change.ts` | `planChangeOf`, `positionsAfter` throw `not implemented` |
| `src/modules/focus/application/save-plan-changes.ts` | `SavePlanChanges` (nine dependencies as `ConfirmFirstPlan`), `execute` rejects `not implemented` |
| `src/modules/focus/application/weekly-plan-repository.ts` | real contract: abstract `lockForSave`, `addVersion`, `reorder` (spec → Persistence) |
| `src/modules/focus/infrastructure/prisma-weekly-plan-repository.ts` | the three methods reject `not implemented` |
| `src/modules/focus/presentation/save-weekly-plan.request.dto.ts` | `SaveWeeklyPlanRequestDto` fields only, no decorators; the `goals` base class (#7) is IMPLEMENTATION's |

No controller route and no module wiring: the e2e tests fail on the missing route.

## Red run

- `pnpm --filter @archipelago/shared build` first (vectors). `pnpm --filter @archipelago/api test`: exit 1,
  117 failed (30 `save-plan-changes.spec`, 19 `plan-change.spec`, 68 `save-weekly-plan.request.dto.spec`),
  3386 passed; no other test fails. Unit: every case fails at a stub call (`Error: not implemented`) or
  at the DTO assertion (undecorated stub: every body rejected with `whitelist_validation`).
- `test:int -- src/modules/focus`: exit 1, 47 failed (26 `save-plan-changes.int-spec`, 9 repository,
  12 race), 892 passed. Arrange steps (confirm, archive, complete, finalize) all succeed; each case
  fails at the call of a stub (`not implemented`) or at the assertion that the stub's error is the
  expected one (e.g. expected `not implemented` to be `StalePlanWriteError`).
  Race (3), (4): `the save must wait for the uncommitted change: expected false to be true` (the stub
  rejects at once). Race (1), (2): time out at 20 s waiting for `addVersion`, which the stub never reaches.
- `test:e2e` on `focus-plan-save.e2e-spec.ts` + `openapi.e2e-spec.ts`: exit 1, 31 failed, 51 passed:
  all 30 new e2e cases fail on `404 route_not_found` (expected 200/400/401/403/409/422), the read
  after save on `version 1` (expected 2); the OpenAPI case on `operationId` undefined (expected `saveWeeklyPlan`).
- `node scripts/pattern-check.mjs --gate`: nothing found. `pnpm --filter @archipelago/api lint`: no
  warning; `prettier --check` and `tsc --noEmit` clean.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/api/src/modules/focus/domain/plan-change.spec.ts` | adf1e7ad93726a6b88877f5e271777d73c9a76a6db49c5bd26724f606b06f461 |
| `apps/api/src/modules/focus/presentation/save-weekly-plan.request.dto.spec.ts` | 0b86a890e43da6ff0a60496e866aa403fbc31288619b0c3d0cc162acfface84c |
| `apps/api/src/modules/focus/application/save-plan-changes.spec.ts` | 340b8e4f8f7d6547933a61afbedd012dd8ef0feaab98ea4e2b05e905a38a23e3 |
| `apps/api/src/modules/focus/application/save-plan-changes.int-spec.ts` | 68d046f114c2cb4ffd3102297f64ad8317cb56fae94bf85042c5359a38cac654 |
| `apps/api/src/modules/focus/application/save-plan-changes.race.int-spec.ts` | 098c8041dfd681926ba65fe53e70928a90fb78445d213558ff2a140ba9a90280 |
| `apps/api/src/modules/focus/infrastructure/prisma-weekly-plan-repository.int-spec.ts` | 2e499457f152029ef1a9e5b2528179304247e28cf4cd3de8fd9eeb15bca0204a |
| `apps/api/test/focus-plan-save.e2e-spec.ts` | 363b1aeea60125c0490e06b641e595d431194636d2f6faaddecaeefc1e0dd989 |
| `apps/api/test/openapi.e2e-spec.ts` | 28802343c540140b6823708bb1e6b8cde530cd4ede96ac2c394b8bab1093a79d |
| `apps/api/src/modules/focus/application/confirm-first-plan.spec.ts` | 81385de86b1e36067bed202424f14d61ed1ea12925f4294a18913384281bee9c |
| `apps/api/src/modules/focus/application/get-weekly-plan.spec.ts` | 2f21b1341c15075d2e95fba58074edfbaface461247795e08b1602edb09e5a4d |
| `apps/api/test/support/weekly-plan-fixtures.ts` | d885ddef0b9059e47fc6e71065c6583e6cd6ccb1b9f6c3593c69b2a8f1ff62e0 |
