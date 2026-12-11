---
artifact_type: test_report
story: US-04-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T21:53:01Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-04-api/story.md, version: 5 }
  - { path: docs/stories/epic-04/US-04-04-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-04-api/plan.md, version: 1 }
---

# US-04-04-api — Tests (red)

Paths: `<m>` = `apps/api/src/modules/contributions`; e2e under `apps/api/test/`. No manual check.

## Tests

| AC | Test file | Test name (summary) | Level |
| --- | --- | --- | --- |
| 2, 4 | `<m>/domain/contribution-date.spec.ts` | `isAfterToday`: same day, yesterday, tomorrow, year boundary, 0001-01-01, 9999-12-31 | unit |
| 2, 4–7 | `<m>/application/contribution-gate.spec.ts` | call order today, weekOf, assertOpen, lockForNew, write; same tx; future date stops before weekOf; `WeekFinalizedError` stops before the Goal lock; each Goal error unchanged, no write; F2: `existing`, `date: null`, two weeks → one `assertOpen` | unit |
| 1, 2 | `<m>/application/create-contribution.spec.ts` | one UoW, Workspace first; gate input `{caller, goalId, date, weekDates:[date], 'new'}`; insert gets `goalRef.goalId`, note, `requestId`, gate tx; view has `projectId` from `GoalRef`; gate refusal inserts nothing | unit |
| 3 | `<m>/presentation/create-contribution.request.dto.spec.ts` | `contributionVectors.durationMinutes` and `.note` (asserting `stored`); F1: `deadlineVectors` on `date`; `"60"`/null duration → `is_int`; required fields; UUIDs → `is_uuid`; note null/absent → null; `projectId`, `version`, `workspaceId` → `whitelist_validation` | unit |
| 3 | `packages/shared/src/validation-vectors/contribution.ts` (+ `index.ts` export) | `contributionVectors = { durationMinutes, note }` (T1) | fixture |
| 1, 3 | `<m>/infrastructure/prisma-contribution-repository.int-spec.ts` | row round trip (date, version 1, request_id, note); null note; date under two process timezones and 0001/9999 bounds; two rows same Goal+day; CHECK refuses 0, 1441, -5 (raw SQL, constraint name); bounds 1 and 1440; composite FK refuses a foreign Goal; unique `(workspace, request_id)`; RESTRICT on Goal delete | int |
| 7 | `<m>/application/create-contribution.race.int-spec.ts` | (a) week finalized in flight → waits, `WeekFinalizedError`; (b) Project archived → `GoalProjectArchivedError`; (b) Goal archived → `GoalArchivedError`; (c) paused `write`: finalizer waits until Create commits, row exists | int |
| 1 | `test/contributions-create.e2e-spec.ts` | `201` with exactly seven keys, no `requestId`, row with `request_id` and Workspace; note trimmed; blank/null/absent → null; duration 1 and 1440 | e2e |
| 2a–2d | same | two `201` same Goal+day; today accepted; Auckland local today `201`, +1 `422`, UTC refuses the same date; date before Goal `createdAt`; `1999-12-27` before first timezone entry | e2e |
| 3 | same | 15 refusals (missing fields, 0, 1441, 1.5, `"60"`, 501 units, NUL, 2026-02-30, 2026-3-1, non-UUIDs, `projectId`) → `400` with the field, no row; validation before date and Goal | e2e |
| 4 | same | tomorrow → `422 date_in_future` (body `{code}` only), no row, no week row; wins over unknown and foreign Goal | e2e |
| 5 | same | seeded finalized week → `409 week_finalized`; wins over unknown, foreign, archived Goal; open neighbour week accepted | e2e |
| 6 | same | `project_archived`, `goal_archived`, both archived → project, `goal_completed` (Active on the date), `422 goal_not_active_on_date` (archived/restored span), `404 goal_not_found`, `403 forbidden`, `401 session_invalid` (no header, garbage); no row each | e2e |
| 1, 3 | `test/openapi.e2e-spec.ts` | `createContribution` operation (tag, bearer, `201` DTO, `ApiError` on 400/401/403/404/409/422, codes listed); request DTO schema (4 required, note nullable `maxLength` 500, duration 1–1440, uuid/date formats); response DTO has seven fields, no `requestId` | update (3 new cases; drift case unchanged) |
| — | `test/support/identity-fixtures.ts` | `cleanIdentity()` deletes `app.contributions` first, guarded by `tableExists` (T4); setup only, no assertion | update (support) |

New support: `test/support/contribution-fixtures.ts` (T2), `test/support/contributions-test-module.ts` (T3).
Not tested (accepted): duplicate `requestId` over HTTP (C3); the AC-1 audit timestamps (C1).

## Stubs

Created only so the tests compile; IMPLEMENTATION fills them (the stub-only files are marked) and removes the `void` lines.

| File | Stub |
| --- | --- |
| `<m>/domain/errors.ts` | `ContributionDateInFutureError` (final) |
| `<m>/domain/contribution-date.ts` | `isAfterToday` throws `not implemented` |
| `<m>/application/contribution-repository.ts` | the port and its types (final shape of plan #3) |
| `<m>/application/contribution-gate.ts` | `ContributionGate.run` rejects `not implemented` |
| `<m>/application/create-contribution.ts` | `CreateContribution.execute` rejects; `ContributionView` type |
| `<m>/infrastructure/prisma-contribution-repository.ts` | `create` rejects `not implemented` |
| `<m>/presentation/create-contribution.request.dto.ts` | the five fields, no decorators |

No table, migration, controller, module wiring or response DTO exists yet.

## Red run

Prerequisite: `pnpm --filter @archipelago/shared build` (done after writing `contribution.ts`). `tsc --noEmit` and `oxlint` and `prettier --check` are clean.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm exec vitest run src/modules/contributions` (apps/api) | 1 | 4 files, 118 failed, 0 passed |
| `pnpm test:int src/modules/contributions` | 1 | 2 files, 17 failed, 0 passed |
| `pnpm test:e2e test/contributions-create.e2e-spec.ts test/openapi.e2e-spec.ts` | 1 | 49 failed (46 + 3 openapi), 36 existing openapi tests pass |

Reasons:

- gate, create-contribution, `isAfterToday`: stubs throw `not implemented`; the gate's refusal cases fail on `expected Error: not implemented to be <the error>`.
- DTO: no decorators, so every accept case fails with `whitelist_validation`/`forbidUnknownValues` and every reject case reports no field errors for its field.
- repository int: `not implemented` for the adapter cases; `relation "app.contributions" does not exist` for the CHECK, FK, unique and RESTRICT cases (raw SQL).
- race int: (a), (b), (b) fail on `Create must wait for the uncommitted writer` (the stub returns at once); (c) fails on the stub rejecting.
- e2e: every case gets `404 route_not_found` (no endpoint); the openapi cases find no `createContribution` operation and no schemas.

## Green on entry

None (first entry).

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `packages/shared/src/validation-vectors/contribution.ts` | 15c6392ccd405fd05d37b5250beba8ad044e2d25dab144f057b4d963748752b1 |
| `<m>/domain/contribution-date.spec.ts` | 4df13f4ee2abbd340a0428d8b1a5f7d03d032d17056bf9f69a4d16fa887be1c7 |
| `<m>/application/contribution-gate.spec.ts` | acda9ad0d43dc0c050822546e13dce546e86af54154acad018c2ef7362b4380a |
| `<m>/application/create-contribution.spec.ts` | d904df5df1e64a7e6c435b0511a5607947f82177f5f5f7c4c266a80eba766010 |
| `<m>/presentation/create-contribution.request.dto.spec.ts` | 758b566357aef786b9c04f60cc9188b7ad05fd03c1ecc04479a825a32ebce485 |
| `<m>/infrastructure/prisma-contribution-repository.int-spec.ts` | 319992c54e36385e8105523d533fe55569e8067931704ce2440e9d10c1ed184a |
| `<m>/application/create-contribution.race.int-spec.ts` | b243a85d0f84824481a195807d090d48dd51d2f6de0905ead1f2f846d5513fcc |
| `apps/api/test/contributions-create.e2e-spec.ts` | de796d0ce487741a75ee4f0923452dab673920b1215f8256e4ab4d5c0dcc63e8 |
| `apps/api/test/openapi.e2e-spec.ts` (update) | cec36f5d813fad74f03af4efc9c52a7034b55384ffc3882334c486b92c33fb06 |
| `apps/api/test/support/contribution-fixtures.ts` | 1b5c6bf17aded4aa7a5763b18520bb1ad2a900ca44347a3f66479142fba89780 |
| `apps/api/test/support/contributions-test-module.ts` | 539bff241b1140b62d04b3b890e9f6c219f3980f8ec7803d0531a07f40e81645 |
| `apps/api/test/support/identity-fixtures.ts` (update) | c937025225cd953823013162b54990e01197ee4d96116bae0355d4d2710c0354 |
