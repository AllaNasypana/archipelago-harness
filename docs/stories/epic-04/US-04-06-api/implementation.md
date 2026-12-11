---
artifact_type: implementation_report
story: US-04-06-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-09T20:23:58Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-06-api/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-06-api/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-api/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-api/tests.md, version: 2 }
feedback:
  - { at: 2026-12-09T20:23:00Z, from: REVIEW, key: stale_input }
---

# US-04-06-api — Implementation

## Changes

All under `apps/api/src/modules/contributions/` unless noted. Plan # in brackets.

| File                                                        | Change                                                                                        | AC         |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ---------- |
| `application/contribution-filter.ts` [1]                    | `resolveContributionFilter`: week default, `projectId`/`goalId` → `goalIds` (moved from list) | AC-1, AC-4 |
| `application/list-contributions.ts` [2]                     | calls #1 instead of the inline block; same ports and call order                               | AC-1       |
| `application/get-contribution-total.ts` [4]                 | use case in one UoW; empty `goalIds` → 0/0 keeping the range, no query                        | AC-1..4    |
| `infrastructure/prisma-contribution-repository.ts` [5]      | `total`: one `SUM`/`COUNT` raw query, `bigint` → `number`; `termsOf` shared with `list`       | AC-1..4    |
| `presentation/contribution-filter.query.dto.ts` [6]         | base DTO with `from`, `to`, `projectId`, `goalId` (moved)                                     | AC-5       |
| `presentation/list-contributions.query.dto.ts` [7]          | extends the base; keeps `limit`, `cursor`                                                     | -          |
| `presentation/get-contribution-total.query.dto.ts` [8]      | base + `excludeId` (`IsUUID`)                                                                 | AC-2, AC-5 |
| `presentation/contribution-total.response.dto.ts` [9]       | `{ from, to, totalMinutes, count }`                                                           | AC-1       |
| `presentation/contributions.controller.ts` [10]             | `GET /contributions/total` (`getContributionTotal`), `SessionGuard`                           | AC-1..6    |
| `contributions.module.ts` [11]                              | provider `GetContributionTotal`                                                               | all        |
| `packages/api-client/openapi.json`, `src/generated/**` [13] | regenerated with `openapi:generate` (not hand-edited)                                         | contract   |

`application/contribution-repository.ts` and the test-module/spec stubs [3, 12] came with TEST_FIRST, unchanged.

## Deviations from the plan

None.

## Green run

- `pnpm --filter @archipelago/api lint`, `typecheck`: exit 0.
- `test`: exit 0, 2762 passed (122 files). `test:int`: exit 0, 657 passed (65 files). `test:e2e`: exit 0, 881 passed (39 files), `openapi.e2e-spec.ts` included.
- Prettier check on changed api files: clean.

## Test repairs

None this round. The earlier `seed()` fix in `prisma-contribution-repository.total.int-spec.ts` is now part of `tests.md` v2 (its hash matches the file on disk, verified).

## Feedback addressed

STALE_INPUT: `tests.md` is v2 (test-writer fixed four seed rows over `duration_minutes` 1..1440). Re-read it, confirmed the two changed test file hashes match, and re-ran every check below against it. No production code changed.

## Notes for review

- `ListContributions` behavior is unchanged; its spec, DTO spec and `contributions-list.e2e-spec.ts` pass untouched.
- `total` reuses `termsOf` with `list`, adding only `id <> $::uuid`; no Workspace term can be dropped.
- Run `test:int` and `test:e2e` serially (shared test database).
