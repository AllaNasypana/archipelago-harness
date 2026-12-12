---
artifact_type: test_report
story: US-05-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-12T14:58:26Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-05/US-05-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-04-api/spec.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-04-api/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-api/spec.md, version: 2 }
---

# US-05-04-api — Tests

## Tests

All paths under `apps/api/`. No `update` rows: no existing test changes its expectation.

| AC | Test file | Test name (cases) | Level |
| --- | --- | --- | --- |
| AC-1, AC-4 | `src/modules/goals/application/progress-event-cursor.spec.ts` | format/parse round trip; ms round trips; rejects arity, non-ISO, date only, no Z, offset, impossible date, no ms, wrong types, non-UUID, non-array; null for empty/bad base64url/padded/not JSON | unit |
| AC-1, AC-4 | `src/modules/goals/presentation/list-goal-progress-events.query.dto.spec.ts` | no query; `limit` 1/100/007 ok, 0 min, 101 max, `1.5`/x/empty/-1/1e2 is_int; cursor ok, `!`/empty/short/date-only/non-UUID `invalid_cursor`; unknown keys `whitelist_validation` | unit |
| AC-1 | `src/modules/goals/application/list-goal-progress-events.spec.ts` | call order in one UoW; `take = limit + 1`, workspace, cursor, same tx; limit kept + cursor of last kept; exactly limit → null; `totalCount` pass-through; empty page (no week call); new Goal | unit |
| AC-2, AC-3 | same | stored fields + week/zone/flag; one `weeksOfInstants` for kept rows in order and one `finalizedOf` for distinct weeks; finalized/open mix; per-Event timezone | unit |
| AC-4 | same | 404 and 403 read no Event; `MembershipMissingError` rethrown; Completed, Archived, Archived+Completed Goal read | unit |
| AC-1, AC-2 | `src/modules/goals/infrastructure/prisma-goal-repository.events.int-spec.ts` | newest first with fields, ms, null Note; equal instants by id DESC; `take` + full count; keyset over 9 Events/3 instants, take 4, no repeat/skip; count whatever the cursor; no Event → `[]`, 0; cursor past last → `[]`, count 3; other Goal/Workspace excluded from rows and count; foreign Workspace id sees nothing | int |
| AC-1, AC-3, AC-4 | `src/modules/goals/application/list-goal-progress-events.int-spec.ts` | finalized week + gap (D-05-07, `UTC`) + New York in one page; no week row created; two pages with `totalCount` 3 each; new Goal empty; 403/404 | int |
| AC-1–AC-4 | `test/goals-progress-events.e2e-spec.ts` | new Goal empty; 25 Events as 10/10/5 with `totalCount` 25, once each; `limit=3`; same instant by id DESC across pages; real `PATCH …/progress` then first; save between pages (12 then 13, C1); item fields, `note: null`, no signed change; finalized + open, no week row; Completed/Archived/archived-Project 200; 403; 404; 401 ×2; 400 ×4 (`cursor=!!`, `limit` 0, 101, x) | e2e |
| AC-1–AC-4 | `test/openapi.e2e-spec.ts` (existing, unchanged) | not rerun here: passes only after `openapi:generate` (IMPLEMENTATION) | e2e |

Manual checks: none planned.

## Stubs

Only so the tests compile and fail at the call.

- `src/modules/goals/application/progress-event-cursor.ts`: type and two functions throwing `not implemented`.
- `src/modules/goals/application/list-goal-progress-events.ts`: `ProgressEventItem`, `ProgressEventPage`, class whose `execute` rejects `not implemented`.
- `src/modules/goals/application/goal-repository.ts`: `ProgressEventRow` and abstract `progressEventPageOf` (the real port, not a stub).
- `src/modules/goals/infrastructure/prisma-goal-repository.ts`: `progressEventPageOf` rejecting `not implemented`.
- `src/modules/goals/presentation/list-goal-progress-events.query.dto.ts`: an empty-bodied class with the two fields, no decorators.
- Test support (plan row 11 and the wiring the int tests need, row 10): `test/support/goal-fixtures.ts` (`insertProgressEvent`), `test/support/goals-test-module.ts` (`weekStatus`, `listGoalProgressEvents`).

Left to IMPLEMENTATION (plan Impact): the new abstract method makes `pnpm typecheck` fail in nine existing fakes, one stub each: `goals/application/{update-goal-progress,create-goal,update-goal,get-goal,list-goals,count-goals-by-project}.spec.ts`, `test/support/{goal-transition-unit,goal-references-fakes,goal-status-unit}.ts`. Vitest does not typecheck, so they still run.

## Red run

- `pnpm exec vitest run` on the three unit files: exit 1, 58 failed, 0 passed.
  - cursor spec (20): every case fails at the stub call `not implemented`.
  - use case spec (15): every case fails at `execute`, `not implemented`.
  - DTO spec (23): the undecorated stub class refuses every query, so each accept case fails at `validate` and each reject case at `fieldErrors` (undefined, not the expected codes). Red until the decorators exist.
- `vitest.config.integration.ts` on the two int files: exit 1, 14 failed. Seeding succeeds; each fails at `progressEventPageOf` / `execute`, `not implemented` (the empty-Goal and refusal cases at `resolves` / `toBeInstanceOf` on that rejection).
- `vitest.config.e2e.ts` on `goals-progress-events.e2e-spec.ts`: exit 1, 19 failed. Sign-in, Project and Goal seeding succeed; each fails at the first assertion: `404` (`route_not_found`) received where 200/403/401/400 is expected, `goal_not_found` expected for the unknown ID.
- `pnpm lint`: no warning. `node scripts/pattern-check.mjs --width`: nothing to rewrap.

## Green on entry

None.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| apps/api/src/modules/goals/application/progress-event-cursor.spec.ts | 38ec7c0f590734503bed6f301cadb9422f400799e67aa59663310bdbac36e977 |
| apps/api/src/modules/goals/application/list-goal-progress-events.spec.ts | 9e9fe0c28ca9e84b2e4679fcf0814d5009710b15af5255e33666a6ccbd8e49a4 |
| apps/api/src/modules/goals/application/list-goal-progress-events.int-spec.ts | 09dea92277498b6352c83cb8fd9f668a464a9f0b07d1cd292b3cae6eeb4058f5 |
| apps/api/src/modules/goals/presentation/list-goal-progress-events.query.dto.spec.ts | 921d191773dc474d33b39a59bed4b93b41e76a6c92e54f50919e498f56e19475 |
| apps/api/src/modules/goals/infrastructure/prisma-goal-repository.events.int-spec.ts | 4e9be17a5cdfcf6ec16624731e9c83abbdbf06d422d5c3d551e006051a55fcbe |
| apps/api/test/goals-progress-events.e2e-spec.ts | 6dd225fc35f9b99fec53d0912519c8e91c1312e95cee3180578fd13eda4a5cd0 |
| apps/api/test/support/goal-fixtures.ts | 1f0b29682c7ee930c77b09e6737f3f5d0a774512981ec86603570414bf8435b7 |
| apps/api/test/support/goals-test-module.ts | 523e9812880e40772a9362eb1fa19ba784d8d822e37fa0f7e03c8a9be7cd34b2 |
