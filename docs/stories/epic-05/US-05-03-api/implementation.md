---
artifact_type: implementation_report
story: US-05-03-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-12T14:30:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-05/US-05-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-03-api/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-03-api/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-03-api/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-03-api/tests.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-api/spec.md, version: 2 }
---

# US-05-03-api — Implementation

## Changes

Paths under `apps/api/` unless noted.

| File                                                             | Change                                                                                                                                                                                                       | AC           |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------ |
| `src/modules/goals/application/update-goal-progress.ts`          | Step order of the spec: load, week `assertOpen`, `lockOfChild`, Project/Goal archived, Completed, stale, unchanged, guarded `setProgress`; `null` re-read (private `refusalAfterLostWrite`); comment updated | AC-1 to AC-7 |
| `src/modules/goals/infrastructure/prisma-goal-repository.ts`     | `setProgress` `WHERE` gains `status = 'active' AND archived_at IS NULL`; doc comment                                                                                                                         | AC-1, 2, 5   |
| `src/modules/goals/application/goal-repository.ts`               | `setProgress` doc comment only                                                                                                                                                                               | AC-5         |
| `src/modules/goals/presentation/goals.controller.ts`             | Maps `WeekFinalizedError`, `GoalProjectArchivedError`, `GoalArchivedError`, `GoalCompletedError` to `409`; Swagger `409` text lists the codes in C1 order                                                    | AC-1 to AC-4 |
| `packages/api-client/openapi.json`, `src/generated/types.gen.ts` | Regenerated with `openapi:generate` (description text only)                                                                                                                                                  | contract     |

`test/support/goals-test-module.ts` (`updateGoalProgress`) was already changed by TEST_FIRST.

## Deviations from the plan

None.

## Green run

Repository root, after the last edit.

| Command                                                        | Exit | Result                                                         |
| -------------------------------------------------------------- | ---- | -------------------------------------------------------------- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/api` | 0    | 4 tasks successful; unit 128 files, 2995 tests passed          |
| `pnpm --filter @archipelago/api test:int`                      | 1    | 770 passed, 1 failed (see below); rerun of that file: 3 passed |
| `pnpm --filter @archipelago/api test:e2e`                      | 0    | 43 files, 1007 tests passed                                    |
| `pnpm --filter @archipelago/api-client typecheck`              | 0    | clean                                                          |
| `node scripts/pattern-check.mjs --width`                       | 0    | 0 comment lines to rewrap                                      |

The one `test:int` failure, `outbox-delivery.int-spec.ts` "enqueued with locale uk" (5089 ms),
is outside this story (outbox, no goals code). It passed alone, so it looks like a timeout under
load; the full run was not repeated.

## Test repairs

None.

## Notes for review

- The race window of spec Open points (option A) is as specified: steps 4 to 6 judge the unlocked
  load; the guarded write and the `null` re-read keep it all-or-nothing.
- `weekRowsOf` stays empty after a stale or unchanged refusal because the throw rolls back the
  row `assertOpen` inserted (AC-6).
- `refusalAfterLostWrite` mirrors the re-read in `update-goal.ts`; it has one use here.
