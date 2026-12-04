---
artifact_type: implementation_report
story: US-03-12-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-04T11:32:51Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-03/US-03-12-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-12-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-12-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-12-api/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-12-api/tests.md, version: 1 }
---

# US-03-12-api — Implementation

Paths under `apps/api/` unless stated.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `src/modules/goals/domain/overdue.ts` | stub replaced: Active, not archived, Deadline < today (string compare) | 1, 2 |
| `src/modules/goals/application/goal-repository.ts` | `GoalReadView` | 1 |
| `src/modules/goals/application/get-goal.ts` | `WeekCalendar` as last argument; `today(workspaceId, tx)` after `summaryOf`; returns `overdue` | 1-4, 6, 7 |
| `src/modules/goals/presentation/goal.response.dto.ts` | `GoalReadResponseDto` (+ `overdue`) | 1, 2, 5 |
| `src/modules/goals/presentation/goals.controller.ts` | `GET :id` answers `GoalReadResponseDto` | 1, 5 |
| `src/modules/goals/goals.module.ts` | imports `WeeksModule`, injects `WeekCalendar` into `GetGoal` | 1 |
| `packages/api-client` (`openapi.json`, `generated/index.ts`, `types.gen.ts`) | regenerated with `openapi:generate` | 5 |

## Deviations from the plan

None. Stub in `overdue.ts` removed (the only one in `tests.md`).

## Green run

| Command | Result |
| --- | --- |
| `pnpm --filter @archipelago/api lint` | exit 0 |
| `pnpm --filter @archipelago/api typecheck` | exit 0 |
| `pnpm --filter @archipelago/api test` | 102 files, 2088 passed |
| `pnpm --filter @archipelago/api test:e2e` | 34 files, 671 passed |
| `pnpm --filter @archipelago/api test:int` | 56 files, 534 passed |
| `prettier --check` on changed ts files | clean |

## Test repairs

| Test file | What changed | Why it is technical |
| --- | --- | --- |
| `test/goals-get.e2e-spec.ts` (AC-4 clock case) | `clock.set(23:59Z)` moved before `caller()` | Setup: the access token issued at START had expired after the clock jump (`401 session_invalid`); expectations unchanged |
| `test/goals-{archive,complete,reopen,restore,update}.e2e-spec.ts` (one case each) | `expect(read.body).toEqual(response.body)` became `toEqual({ ...response.body, overdue: false })` | The by-ID read now carries `overdue` (D-03-34) and mutation responses must not; the compared Goals are not overdue. The "mutation agrees with GET" check is kept, the key is the spec-mandated difference |
| `src/modules/weeks/infrastructure/prisma-time-zone-history-repository.int-spec.ts` | `createUserWithWorkspace({ withTimeZone: false })` in all 6 calls | Fixture default (plan #8) now inserts a UTC entry; this spec needs a Workspace with no entries. Assertions unchanged |

## Notes for review

- The weeks int-spec and the five mutation e2e files were not in the test-writer's list; they broke through the plan #8 fixture default and the new `overdue` key (see repairs).
- `goals` → `weeks/contracts` is the only new import edge; `weeks` imports nothing from `goals`.
- Missing timezone entry yields the plain `Error` from `today`, so `500` (AC-7), no fallback.
- api-client diff: `overdue` on `getGoal` response and the new `GoalReadResponseDto` schema only.
