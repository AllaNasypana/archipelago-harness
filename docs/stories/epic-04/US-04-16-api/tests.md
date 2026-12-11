---
artifact_type: test_report
story: US-04-16-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T22:23:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-16-api/story.md, version: 4 }
  - { path: docs/stories/epic-04/US-04-16-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-16-api/plan.md, version: 1 }
---

# US-04-16-api — Tests

Paths are under `apps/api/`.

## Tests

| AC               | Test file                                                                     | Test name (short)                                                                                                                                                         | Level    |
| ---------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| AC-1             | `src/modules/contributions/application/create-contribution.spec.ts`           | existing cases: `{ contribution, created: true }`, order gains `findByRequestId`                                                                                          | unit, update |
| AC-1, AC-4       | same                                                                          | found requestId: `created: false`, no gate/create, `refOf` of the stored Goal; lookup, gate, create order; `null` from create reloads in same tx; reload miss throws; gate refusal passes | unit     |
| AC-5             | `src/modules/goals/application/goal-references.spec.ts`                       | `refOf`: ref for Active/archived/Completed/archived-Project Goal; only `findById`; 404 / 403                                                                              | unit     |
| AC-5             | `src/modules/goals/application/goal-references.int-spec.ts`                   | `refOf` refusals-free for archived/Completed/archived Project; answers while another tx holds the Goal `FOR UPDATE` (lock_timeout 500ms); 404 / 403                      | int      |
| AC-1             | `src/modules/contributions/infrastructure/prisma-contribution-repository.int-spec.ts` | `create` with taken key -> `null`, no row, tx usable; `findByRequestId` found (current version, string date), unknown and other-Workspace key -> `null`; same key in two Workspaces | int, update |
| AC-1, AC-4       | `src/modules/contributions/application/create-contribution.race.int-spec.ts`  | (d) two simultaneous executes: one created, one repeat, equal contribution, one row; (d) repeat after week finalized answers the stored row                               | int      |
| AC-1..AC-4       | `test/contributions-create.e2e-spec.ts`                                       | 201 then 200 same body, current version, no requestId, one row; simultaneous `[200, 201]`; other values/goal unchanged; other requestId 201 and two rows; second Workspace own 201; repeat 200 after finalized week / Goal archived / Completed / Project archived / future date / unknown / foreign goalId; no `app.weeks` row; 400; 401 | e2e      |
| contract         | `test/openapi.e2e-spec.ts`                                                    | `createContribution` carries `200` with `ContributionResponseDto` (updated case)                                                                                          | e2e, update |
| setup            | `test/support/contributions-test-module.ts`                                   | passes `app.goalReferences` as 5th `CreateContribution` argument (plan Impact)                                                                                            | update   |

## Stubs

- `src/modules/goals/application/goal-references.ts`: `refOf` rejects `not implemented`.
- `src/modules/contributions/application/contribution-repository.ts`: abstract `findByRequestId` added.
- `src/modules/contributions/infrastructure/prisma-contribution-repository.ts`: `findByRequestId` rejects `not implemented`.

`create`'s `| null` return type, `CreateContribution`'s new constructor argument and return shape, the controller and the `goals/contracts` `Caller` export are left to IMPLEMENTATION (type-only or behavior); `pnpm typecheck` fails on the tests until then.

## Red run

Commands: `pnpm exec vitest run <unit files>` (12 failed), `pnpm test:int <3 files>` (10 failed), `pnpm test:e2e contributions-create openapi` (12 failed); Postgres up via `pnpm db:up`. Exit code non-zero on each.

- unit `create-contribution.spec`: 6 fail — result is a bare view, no lookup, no reload, no throw on a missed reload.
- unit `goal-references.spec` `refOf`: 6 fail — `not implemented`.
- int `goal-references.int-spec` `refOf`: 5 fail — `not implemented`.
- int repository: 3 fail — taken key raises the unique violation instead of `null`; `findByRequestId` not implemented.
- int race (d): 2 fail — unique violation (`PrismaClientKnownRequestError`) instead of a repeat.
- e2e: 11 fail — repeat answers `500` (duplicate key), or the refusal (`403`/`404`/`409`/`422`) instead of `200`; simultaneous pair is `[201, 500]`.
- e2e openapi: 1 fails — no `200` response on `createContribution`.

## Green on entry

Existing behavior that the new cases also pin, so they pass now: another `requestId` with the same values is `201` and two rows (AC-2); the same `requestId` in a second Workspace is `201` (AC-3, the unique index is per Workspace); invalid body `400` and no session `401` for a known `requestId` (AC-4); repository test "same key in two Workspaces".

## Test file hashes

| Test file                                                                             | SHA-256                                                          |
| ------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `src/modules/contributions/application/create-contribution.spec.ts`                   | bd68b8ca43462e6f5e56a037222ee9e6ea781184b40444923c4de275086a8b3b |
| `src/modules/contributions/application/create-contribution.race.int-spec.ts`          | 7684dce3051e0b20525152c710623e08147abbd5208578fd74218c16b1ecb593 |
| `src/modules/contributions/infrastructure/prisma-contribution-repository.int-spec.ts` | fd49b090be955112ae7f55538f5ea693cdcb626526b1f8c53e15ae52d6ba75ec |
| `src/modules/goals/application/goal-references.spec.ts`                               | 9979df94c4861703872034633f1acc542fa00b736e47c0349a1611153c35877e |
| `src/modules/goals/application/goal-references.int-spec.ts`                           | 171ef24c64680758c3ff59487803f48aa938dfe1fc98a8754c723f800ccad800 |
| `test/contributions-create.e2e-spec.ts`                                               | c35d73a0facc8f62aa8e5c605d367e59670531a46dce8c5d1bd7f0bbf0980023 |
| `test/openapi.e2e-spec.ts`                                                            | fb25145d3136a25c3bab20db433364adad87baedcbd9269829662e2ee6708605 |
| `test/support/contributions-test-module.ts`                                           | 61fc765976cd558fa85a9a289ec3029a43c5120c42bee5129a1dd52b55f52989 |
