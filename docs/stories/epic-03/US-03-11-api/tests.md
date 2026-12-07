---
artifact_type: test_report
story: US-03-11-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-04T10:54:07Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-11-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-11-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-11-api/plan.md, version: 1 }
---

# US-03-11-api — Tests (red)

Spec AC → story AC: 1-3 → 1, 4 → 2, 5-7 → 3, 8 → 4, 5. All paths under `apps/api/`. The vectors of the spec are one fixture, `test/support/week-vectors.ts` (`WEEK_VECTORS`), imported by the domain, calendar and migration tests; no test outside `weeks/domain` imports `Temporal`.

## Tests

| AC | Test file | Test name (abridged) | Level |
| -- | --------- | -------------------- | ----- |
| 5 | `src/modules/weeks/domain/week.spec.ts` | `weekContaining` and `todayOf` per vector row (12 + 12) | unit |
| 6 | same | two entries east and west, unstarted entry ignored, input order irrelevant | unit |
| 7 | same | no entries, 1 ms before first start, first start answers, constant message names no zone | unit |
| 5, 7 | `src/modules/weeks/application/week-calendar.spec.ts` | `today` per vector, own Workspace and `tx` only, follows the clock, no entry and 1 ms before start throw; `startHistory` stores `weekContaining(at, zone)` in `tx`, per vector | unit |
| 1 | `src/modules/identity/application/account-registration.spec.ts` | `create` returns the resolved `timeZone`; `'UTC'` for unaccepted values; result `toEqual` gains `timeZone` | unit |
| 2 | `src/modules/identity/application/google-sign-in.spec.ts` | same for `create` (`CreatedGoogleAccount`) | unit |
| 1, 3 | `src/workflows/registration/register-account.spec.ts` | one `startHistory(workspaceId, account.timeZone, now, tx)` between `createPersonal` and `enqueue`; a failing `startHistory` abandons once and rethrows | unit |
| 2, 3 | `src/workflows/registration/continue-with-google.spec.ts` | create calls `startHistory` once; known sub and link do not; failing `startHistory` abandons once and rethrows | unit |
| 1 | `src/workflows/registration/register-account.int-spec.ts` | one row per registration: Kyiv, Tokyo (Sunday 23:00 local gives the previous Monday), `Foo/Bar` and missing give a `UTC` row; `time_zone` equals `users.time_zone` | int |
| 2 | `src/workflows/registration/continue-with-google.int-spec.ts` | same four rows for create; known-sub sign-in and link leave the row count unchanged (and assert the table exists) | int |
| 3 | both registration int-specs | new "timezone history" step in the all-or-nothing `it.each`: real adapter, only `insert` rejects; same error, `rowCounts` (now with `workspace_time_zones`) unchanged; the existing outbox step also proves the history row rolls back | int |
| 4 | `src/modules/weeks/infrastructure/workspace-time-zones-migration.int-spec.ts` | committed `migration.sql` in `pg_temp`: one row per OWNER Workspace, each week = vector Monday = `weekContaining`; ownerless Workspace gets none; `Mars/Olympus` fails the file; real table columns; FK `RESTRICT`, unique, Monday check | int |
| 4 | `src/modules/weeks/infrastructure/prisma-time-zone-history-repository.int-spec.ts` | round trip as `YYYY-MM-DD`; many entries; other Workspace not listed; empty list; duplicate and non-Monday rejected, first row kept | int |
| 8 | lint proof, below | four bad imports, none fails lint yet | lint |
| 8 | REVIEW (diff) | no `Temporal` in `contracts/`; only `WeekCalendar` exported; no other week operation | review |

## Stubs

Created only so the tests compile or import; IMPLEMENTATION fills or replaces them.

- `src/modules/weeks/domain/week.ts` (`TimeZoneEntry`, `weekContaining`, `todayOf` throw `not implemented`).
- `src/modules/weeks/application/time-zone-history-repository.ts` (the full port, final).
- `src/modules/weeks/application/week-calendar.ts` (methods reject `not implemented`).
- `src/modules/weeks/infrastructure/prisma-time-zone-history-repository.ts` (methods reject).
- `src/modules/weeks/contracts/index.ts` (final: `export { WeekCalendar }`).

Test support changed (plan #18-20): `registration-test-module.ts` (`timeZoneHistory` override), `registration-fixtures.ts` (`workspace_time_zones` in `RowCounts`, new `timeZoneRowsOf`), `identity-fixtures.ts` (`cleanIdentity` deletes the history before `workspaces`, guarded by `tableExists`), new `week-vectors.ts`.

Not stubbed (production code left as is): `RegisteredAccount.timeZone`, `CreatedGoogleAccount`, the `weeks` constructor argument of both workflows. `pnpm typecheck` therefore reports 11 errors, all in the 4 specs for these (missing `timeZone`, missing export, 6 arguments instead of 5); they clear when IMPLEMENTATION adds the contract. `pnpm lint` passes.

## Red run

- `pnpm test` (apps/api): exit 1, 106 failed, 1955 passed (before: none of mine). Failing files: `week.spec.ts` 37, `week-calendar.spec.ts` 30 (all `not implemented`), `account-registration.spec.ts` 6 and `google-sign-in.spec.ts` 6 (`timeZone` missing from the result), `register-account.spec.ts` 13 and `continue-with-google.spec.ts` 14.
  - Of those 27, the new-behavior tests fail for a missing `startHistory` call or `timeZone`. The older tests there fail only because the 6-argument constructor puts the `weeks` fake in the `outbox` slot, so `enqueue` is undefined: it is the same missing constructor argument, and they pass once the workflow takes `weeks` before `outbox`.
- `pnpm test:int` (apps/api, `pnpm db:up`, table absent): exit 1, 22 failed, 512 passed.
  - `register-account.int-spec.ts` 5 and `continue-with-google.int-spec.ts` 7: no history row exists (`expected [] to deeply equal [...]`), table missing (`expected false to be true`), and the injected-failure step is never reached (`expected a rejection`).
  - `prisma-time-zone-history-repository.int-spec.ts` 6: `not implemented` (the duplicate and non-Monday cases insert a first row outside the `expect`, so they fail here too).
  - `workspace-time-zones-migration.int-spec.ts` 4: migration `*_add_weeks_workspace_time_zones` is missing; real-table queries find no table.
- `test:e2e` not run: no e2e test is written (no endpoint changes); the plan runs it in IMPLEMENTATION to prove `cleanIdentity` still clears registered Workspaces.
- AC-8 lint proof, `pnpm --filter @archipelago/api lint`, exit 0 with four temporary files present (all removed afterwards):
  - `temporal-polyfill` in `weeks/application`; `temporal-polyfill` in `goals/`; `projects` contracts imported from `weeks/application`; `temporal-polyfill/global` in `weeks/domain`.
  - Each must fail after D2 of the plan. IMPLEMENTATION repeats the four and records the failures; lint on the real tree must pass.

## Green on entry

None (first entry).

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| `apps/api/src/modules/weeks/domain/week.spec.ts` | 8402efc9039cdcf7657e1ccbe9df7c8dd80b5ad4a2a8375f53c836901174becd |
| `apps/api/src/modules/weeks/application/week-calendar.spec.ts` | f885f2262d6d1afc05c8f269c600a094f8e7433ea75991b75c870008c20a1806 |
| `apps/api/src/modules/weeks/infrastructure/prisma-time-zone-history-repository.int-spec.ts` | 8bd558e873177beb3c580e62abfa34ddb37ae24cb5e4e89583bbd51cb07a4635 |
| `apps/api/src/modules/weeks/infrastructure/workspace-time-zones-migration.int-spec.ts` | 34e16bf63e677ecd861d6f460b9b7cdd336d5e08d7352bf12e2938be2a54193e |
| `apps/api/src/modules/identity/application/account-registration.spec.ts` | 9295ffb2d1523bdafa29ca30eccc21184b076d065277462d79ee6ab093174055 |
| `apps/api/src/modules/identity/application/google-sign-in.spec.ts` | 32e78e17057ae2f117be860a1752237bde8757b1401ef1ede806a03cf4104d7f |
| `apps/api/src/workflows/registration/register-account.spec.ts` | 11edd092fdea843ce5609a902ae92e24ef7dae17041ba7b68f84e3bedafd8acb |
| `apps/api/src/workflows/registration/continue-with-google.spec.ts` | 21b1677fb6aa026c1052a77c5ceca55b66d73cfd0b2ae55c24f0100a16b6a83b |
| `apps/api/src/workflows/registration/register-account.int-spec.ts` | ea78cb725b6d0e17f1c0034202e7f61651362f03118f0eb6eb766a307c6d1c9d |
| `apps/api/src/workflows/registration/continue-with-google.int-spec.ts` | 75ef94156bee9e39cc351288953b6dfa1361fc461c070a05e255f5172fa153ab |
| `apps/api/test/support/week-vectors.ts` | bd27dd17e27859117f7501122587c94d9a77ef127323d5ce2ab50118c9f5724f |
| `apps/api/test/support/identity-fixtures.ts` | 1f46cc0a4a5e92b7802cc674a944053a8bc852daefa6fe724e77820664c184ad |
| `apps/api/test/support/registration-fixtures.ts` | 2098afbb547e360b3948c9e8b4f04a5b6920ca6a6f0d06ecaeb0d110098435ea |
| `apps/api/test/support/registration-test-module.ts` | ad1e55976e01375cbe34e2654a74d6725577a1cb496ec6109b847132be1d9a97 |
