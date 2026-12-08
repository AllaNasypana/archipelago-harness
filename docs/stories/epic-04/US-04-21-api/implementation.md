---
artifact_type: implementation_report
story: US-04-21-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-08T20:02:20Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-21-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-21-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-api/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-api/tests.md, version: 1 }
feedback:
  - { at: 2026-12-08T19:57:43Z, from: HUMAN_ACCEPTANCE, comment: "перенести коментар у deadline.ts:3 під ширину файла (F1)" }
  - { at: 2026-12-08T20:01:44Z, from: HUMAN_ACCEPTANCE, comment: "перенести коментарі create-goal.ts:16 і update-goal.ts:21 (F3)" }
---

# US-04-21-api — Implementation

## Changes

Paths under `apps/api/src/modules/goals/` unless stated.

| File | Change | AC |
| --- | --- | --- |
| `domain/errors.ts` | `GoalDeadlineBeforeTodayError` (already added by TEST_FIRST, final form) | 1, 3 |
| `domain/goal-deadline.ts` | `isDeadlineRefused` filled: set/changed and before today (BR-008, D-04-18) | 1, 3, 5 |
| `application/create-goal.ts` | `WeekCalendar` dependency; after Project-archived check and before write, reads today only when `deadline !== null`; doc comment wrapped to ≤ 99 characters (review F3) | 1, 2, 6 |
| `application/update-goal.ts` | `WeekCalendar` dependency; stale pre-check (C1) then changed-Deadline check, before write; zero-row mapping kept; doc comment wrapped to ≤ 99 characters (review F3) | 3, 4, 5, 6 |
| `goals.module.ts` | `WeekCalendar` appended to `CreateGoal`, `UpdateGoal` providers | 1, 3 |
| `presentation/goals.controller.ts` | maps the error to `422 goal_deadline_before_today` with `fieldErrors.deadline`; `@ApiUnprocessableEntityResponse` on create and update | 1, 3, 7 |
| `packages/shared/src/validation-vectors/deadline.ts` | comment only: set is format only, header wrapped to the file's width (review F1); case values unchanged | 7 |
| `packages/api-client/openapi.json`, `src/generated/types.gen.ts` | regenerated with `openapi:generate` (422 on both operations) | 7 |

## Deviations from the plan

None.

## Green run

| Command | Result |
| --- | --- |
| `pnpm --filter @archipelago/api lint` | exit 0 |
| `pnpm --filter @archipelago/api typecheck` | exit 0 |
| `pnpm --filter @archipelago/api test` | exit 0, 2299 passed |
| `pnpm --filter @archipelago/api test:e2e` | exit 0, 738 passed (36 files) |
| `pnpm --filter @archipelago/api test:int` | exit 0, 556 passed (58 files) |
| `pnpm --filter @archipelago/api build` | exit 0 |
| `pnpm format:check` | exit 0 |
| `openapi:generate` | only `packages/api-client` changed |

Re-entry round (F3, comment-only change): `pnpm exec prettier --check` on `create-goal.ts`, `update-goal.ts` clean; no line over 99 characters in either file; `pnpm --filter @archipelago/api lint` exit 0; `typecheck` exit 0; `vitest run src/modules/goals` in api 19 files / 510 passed. The full runs above are from version 1 and were not repeated.

## Test repairs

None.

## Feedback addressed

| Item | What changed |
| --- | --- |
| HUMAN_ACCEPTANCE comment, review F3 | `create-goal.ts` lines 15-17 and `update-goal.ts` lines 20-22: doc comments re-wrapped to at most 99 characters; wording and code unchanged |

## Notes for review

- `UpdateGoal` stale check compares the loaded `version` with the command before the Deadline check (C1); the conditional UPDATE still guards concurrent writers (ADR-012).
- Today is read only when a Deadline is set or changed, so Goals without it never depend on the timezone entry (spec F1).
- No stubs remain: `goal-deadline.ts` was the only one.
