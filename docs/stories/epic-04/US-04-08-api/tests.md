---
artifact_type: test_report
story: US-04-08-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-10T20:01:24Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-08-api/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-08-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-api/plan.md, version: 1 }
---

# US-04-08-api — Tests

Paths below are relative to `apps/api/`.

## Tests

| AC       | Test file                                                                                  | Test name (summary)                                                                                                                                                                      | Level    |
| -------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| 1-4      | `src/modules/contributions/application/delete-contribution.spec.ts`                        | one UoW order; resolves void; gate args (`date: null`, `weekDates: [stored]`, `existing`); delete input + shared tx; unknown id; foreign Workspace; gate refusal; zero rows + row present → stale; zero rows + gone → not found | unit     |
| 1, 3, 4  | `src/modules/contributions/infrastructure/prisma-contribution-repository.delete.int-spec.ts` | removes only matching row; repeat `false`; wrong date, other Workspace, unknown id → `false`, rows stay                                                                                  | int      |
| 1, 2, 3, 4 | `src/modules/contributions/application/delete-contribution.int-spec.ts`                  | open week; Completed Goal; finalized week; archived Project; archived Goal; both archived → Project; finalized over archived; foreign Workspace; unknown id; row stays on refusal        | int      |
| 3, 4     | `src/modules/contributions/application/delete-contribution.race.int-spec.ts`               | finalization waits for running delete, later delete → `WeekFinalizedError` (CON-AC-41); delete vs Edit moving date → `StaleContributionWriteError`; two concurrent deletes → one ok, one not found | race int |
| 1-4      | `test/contributions-delete.e2e-spec.ts`                                                    | `204` empty + list/total exclude; Completed Goal; only addressed row; `409` week/project/goal + order; repeat and unknown `404`; foreign `403` + warn log + row stays + no week reveal; `401` x2; non-UUID `400` | e2e      |
| contract | `test/openapi.e2e-spec.ts` (update: one case added, no expectation changed)                | `DELETE /contributions/{id}`: operationId, tag, bearer, `id` param, `204` no content, `ApiError` on 400/401/403/404/409, codes                                                           | e2e      |
| setup    | `create-`, `list-`, `get-contribution-total-`, `update-contribution.spec.ts` (update)      | `delete` stub added to each `FakeContributionRepository` (setup only, per plan Impact)                                                                                                   | update   |
| setup    | `test/support/contributions-test-module.ts` (update)                                       | exposes `deleteContribution` (wired like `updateContribution`)                                                                                                                           | update   |

Not tested: the `stale_write` HTTP mapping end to end (covered by the race int test plus the existing `toApiError` mapping); no manual checks in the plan.

## Stubs

- `src/modules/contributions/application/delete-contribution.ts`: `DeleteContribution` with planned signature, rejects `not implemented`.
- `contribution-repository.ts`: `DeleteContributionInput` and abstract `delete` (final per plan #1, kept).
- `infrastructure/prisma-contribution-repository.ts`: `delete` rejects `not implemented`.
- No controller route, no module provider (plan #4, #5 left to IMPLEMENTATION).

## Red run

- `pnpm exec vitest run src/modules/contributions` → exit 1; 9 failed (all `delete-contribution.spec.ts`), 453 passed: each fails at the stub (`not implemented`) or the `expect` on its error class.
- `pnpm test:int -- delete-contribution prisma-contribution-repository.delete` → exit 1; 17 failed: repository and use-case int tests fail at the stub call; race tests fail at the stub (`delete` in gate write) or at the assertion (delete must wait for the uncommitted edit; one fulfilled expected, 0 received).
- `pnpm test:e2e -- contributions-delete openapi` → exit 1; 16 failed: every e2e case fails at its status assertion (route missing: 404 instead of 204/409/403/401/400); openapi case fails on missing `delete` operation.
- `pnpm typecheck` clean; `pnpm lint` no warnings. Other existing tests unchanged and green.

## Green on entry

None.

## Test file hashes

| Test file                                                                          | SHA-256                                                          |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| src/modules/contributions/application/delete-contribution.spec.ts                  | 5cc77439361afba5d075dd6cc982e795e964ad78adc1310c5cf277ee068f9664 |
| src/modules/contributions/application/delete-contribution.int-spec.ts              | 254702cba4169fb14a1379475dc6aa3ed75e7cbcf3d010fa6a53c1359158c299 |
| src/modules/contributions/application/delete-contribution.race.int-spec.ts         | 404e84ef8b784a3ea586885e7d5911bf8d250b38ab49f3bac9303fad806bc6d3 |
| src/modules/contributions/infrastructure/prisma-contribution-repository.delete.int-spec.ts | d73635c204cb19e412086da6e97a25f2ad150a53e6e46ea23d2294be04d38cf7 |
| test/contributions-delete.e2e-spec.ts                                              | 1f6e565eff08c52ede5321c2047cd4652790e60e620c0f4d0682daa140a12c7f |
| test/openapi.e2e-spec.ts                                                           | 3ba619711eaf44c7d4664ebb958fc6cf652319f596a5b5b6928b3e593db10e71 |
| test/support/contributions-test-module.ts                                          | d689dcda48dac72758bc67771952d0ce6a2fb577e8558aa15d420ba98e82a9d8 |
| src/modules/contributions/application/create-contribution.spec.ts                  | 47388b0ba4c2645c1250e7ef6c6eb1b5c2114b70d66224e46acdb750c652f9c3 |
| src/modules/contributions/application/list-contributions.spec.ts                   | 45b1cdc44eb4e84e12176ae3ca3f37bcaddbd3e85c26494f93cab83b86a008ed |
| src/modules/contributions/application/get-contribution-total.spec.ts               | 3f406bae69f114be4c761aa07ad3c8e0d4ea5ad37af20a2e0e9b83ba2e749b06 |
| src/modules/contributions/application/update-contribution.spec.ts                  | 697603dec10548f0007feebc681f49851dfa32fb0abb1a2c538cdcec949a44cf |
