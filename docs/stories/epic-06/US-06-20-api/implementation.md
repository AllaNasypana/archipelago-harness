---
artifact_type: implementation_report
story: US-06-20-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-17T16:49:17Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-20-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-api/spec.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-20-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-20-api/tests.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-17T13:07:07Z, from: TEST_FIRST, key: rerun }
  - { at: 2026-12-17T13:16:11Z, from: REVIEW, key: implementation_issues }
verdict: PASS
---

# US-06-20-api — Implementation

Verdict: `PASS`. All production changes of the plan are done; REVIEW F2–F4 fixed.

## Feedback addressed

REVIEW v1 (`implementation_issues`). Edits from an interrupted run were verified in the working tree, then all checks re-run.

| Finding           | Change                                                                                                                    |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------- |
| F2                | `focus/domain/needs-review.ts` `needsReviewOf`: braces on the second `if` too                                             |
| F3                | `focus/application/weekly-plan-assembler.ts` `assemble`: one `goalIds` const used by `summariesOf` and the private helper |
| F4                | `focus/presentation/weekly-plan.response.dto.ts`: `import type { NeedsReviewReason }`                                     |
| F1 (non-blocking) | Not changed: the review leaves the private method's name to the owner                                                     |

No test, expectation or contract change; `packages/api-client` unchanged by this round.

## Changes

Paths under `apps/api/src/modules/` unless stated.

| File                                                             | Change                                                                                                                                                                                                     | AC         |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| `focus/domain/needs-review.ts`                                   | stub replaced: `inactiveGoalIdsOf`, `needsReviewOf`                                                                                                                                                        | AC-1..4    |
| `focus/domain/weekly-plan.ts`                                    | `planTotalsOf` drops `needsReview` (R1)                                                                                                                                                                    | AC-1       |
| `goals/application/goal-repository.ts`                           | abstract `latestCompletionsOf` (stub from TEST_FIRST, kept)                                                                                                                                                | AC-2, 5    |
| `goals/infrastructure/prisma-goal-repository.ts`                 | one `$queryRaw`: `MAX(occurred_at)` of `completed`, by Goal, Workspace-filtered                                                                                                                            | AC-2, 5    |
| `goals/application/goal-references.ts`                           | `latestCompletionsOf` returns a Map; `[]` reads nothing                                                                                                                                                    | AC-2, 5    |
| `focus/application/weekly-plan-assembler.ts`                     | `positionOf` replaces `weekOf`; private `inactiveGoalIdsOf` (completions and both `dayBounds` only for a current or future week with a Completed Goal, Current version only); `causesNeedsReview`, reasons | AC-1..5    |
| `focus/presentation/weekly-plan.response.dto.ts`                 | `causesNeedsReview`, `needsReviewReasons` (enum array), new `needsReview` text; snapshot and row carry them                                                                                                | AC-1, 3, 5 |
| `packages/api-client/openapi.json`, `src/generated/types.gen.ts` | regenerated with `openapi:generate`                                                                                                                                                                        | AC-5       |

No use case, controller, module, schema or migration change.

## Deviations from the plan

None.

## Green run

After the last edit, from the repo root (local Docker PostgreSQL via `pnpm db:up`).

| Command                                                        | Exit | Result                                                             |
| -------------------------------------------------------------- | ---- | ------------------------------------------------------------------ |
| `pnpm exec prettier --check` (3 files of this round)           | 0    | formatted                                                          |
| `node scripts/pattern-check.mjs --gate` / `--width`            | 0    | nothing found (40 files)                                           |
| `pnpm turbo run lint typecheck test --filter=@archipelago/api` | 0    | 4/4 tasks; 159 files, 3642 tests passed; lint 0 warnings, 0 errors |
| `pnpm --filter @archipelago/api test:int`                      | 0    | 97 files, 1002 tests passed                                        |
| `pnpm --filter @archipelago/api test:e2e`                      | 0    | 55 files, 1320 tests passed                                        |

## Test repairs

| Test file                              | What changed                                                                                    | Why it is technical                                                                             |
| -------------------------------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `test/focus-plan-versions.e2e-spec.ts` | `type GoalRow = Entry & { causesNeedsReview: boolean }` (was a type without `plannedAttention`) | the `(g as GoalRow)` casts did not typecheck against `Entry[]` (TS2352); no expectation touched |

## Notes for review

- A Goal completed in the plan's week is exempt through `start <= latestCompletedAt < end` with the
  bounds from `dayBounds(weekStart).start` and `dayBounds(weekEnd).end` (weekEnd is the Sunday).
- `assembleVersions` reads completions for the Current version's Goals only; earlier items call
  `needsReviewOf` with no inactive Goal.
- Module map rows `focus` and `goals` are for HUMAN_ACCEPTANCE (spec Open points).
