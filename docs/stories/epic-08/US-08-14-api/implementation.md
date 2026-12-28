---
artifact_type: implementation_report
story: US-08-14-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-28T17:25:42Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-08/US-08-14-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-api/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-14-api/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-10-api/spec.md, version: 2 }
---

# US-08-14-api — Implementation

## Changes

Under `apps/api/src/modules/reflections/` unless the path starts with `packages/`.

| File | Change | AC |
| --- | --- | --- |
| `domain/goal-progress.ts` | `reviewedGoalIdsOf` replaces `plannedGoalIdsOf`, `activeGoalIdsOf` and the TEST_FIRST stub | 1, 2, 3, 5 |
| `application/week-review.ts` | `progressOf` has no branch on the plan; `activeGoals` is now `reviewedGoals`, which reads fields only for Goals in neither the timed Goals nor a plan version; `plannedGoals` removed | 1, 2, 3, 5 |
| `application/week-confirmation.ts` | keeps the Goals of `attention.goals`, `attention.original.goals` and `progress`, each once | 4 |
| `presentation/week-review.response.dto.ts` | description of `progress` (spec, Response DTO) | 1, 5 |
| `packages/api-client/openapi.json`, `src/generated/types.gen.ts` | regenerated; only that description differs, and a second run changes nothing | 1, 5 |

AC-6 needs no code of its own: the version is a hash of the whole read.

## Deviations from the plan

None.

## Green run

All exit 0, after the last code edit.

| Command | Result |
| --- | --- |
| `pnpm --filter @archipelago/api test:int` (whole) | 110 files, 1144 tests passed |
| `pnpm --filter @archipelago/api test:e2e` (whole) | 67 files, 1586 tests passed, the OpenAPI drift checks included |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | 5 tasks successful; 817 files, 15109 tests passed |
| `pnpm turbo run lint typecheck test --filter=@archipelago/api` | 4 tasks successful; 180 files, 4007 tests passed |
| `node scripts/pattern-check.mjs --gate`, `--width` | 0 lines to fix |

The SHA-256 of the five test files equals `tests.md` → Test file hashes.

## Test repairs

None.

## Notes for review

- Accepted effect (D-08-18, no backfill): a week with a plan finalized before this story that has an
  outside Event-only Goal now answers `500 internal_error`. Local data only.
- Accepted effect (plan → Impact): the `reviewVersion` of a pending week with a plan can change on
  deployment; a confirmation read before it gets one `409 week_review_changed`.
- No migration, endpoint, field, port or module contract changed.
- At acceptance the module map row `reflections` still states the old set of `progress` (spec, Open
  points).
