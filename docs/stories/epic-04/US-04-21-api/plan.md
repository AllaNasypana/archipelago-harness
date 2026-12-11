---
artifact_type: implementation_plan
story: US-04-21-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T20:10:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-21-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-21-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-api/spec-review.md, version: 1 }
---

# US-04-21-api — Plan

## Approach

The rule is one pure function (`isDeadlineRefused`) in `goals/domain`, called from `CreateGoal` and
`UpdateGoal` after their existing refusals and before the write, with today from the existing
`WeekCalendar` (already used by `GetGoal`; `WeeksModule` already imported, so no new module edge).
`UpdateGoal` adds the stale pre-check (C1) so a stale `version` wins over the Deadline refusal; the
conditional `UPDATE … WHERE version` stays the concurrency guard (ADR-012). The controller maps the
new domain error to `422 goal_deadline_before_today` with `fieldErrors.deadline`, documented in
OpenAPI; the client is regenerated. Today is read only when a Deadline is set or changed, so Goals
without it stay independent of the timezone entry (spec F1: the `500` of AC-6 applies only to
requests that set or change a Deadline). No migration, no DTO change.

## Changes

| #   | File (create / modify)                                                                                         | What and why                                                                                                                                                                                                                                                                            | AC                   |
| --- | -------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| 1   | modify `apps/api/src/modules/goals/domain/errors.ts`                                                           | add `export class GoalDeadlineBeforeTodayError extends Error {}`                                                                                                                                                                                                                        | 1, 3                 |
| 2   | create `apps/api/src/modules/goals/domain/goal-deadline.ts`                                                    | `isDeadlineRefused(input: { deadline: string \| null; stored: string \| null }, today: string): boolean`; `deadline !== null && deadline !== stored && deadline < today`; doc comment cites BR-008, D-04-18 (beside `overdue.ts`)                                                   | 1, 3, 5              |
| 3   | modify `apps/api/src/modules/goals/application/create-goal.ts`                                                 | add last constructor dependency `weekCalendar: WeekCalendar` (import from `weeks/contracts`). After `GoalProjectArchivedError`, if `deadline !== null`: `today = await weekCalendar.today(workspaceId, tx)`; throw error when `isDeadlineRefused({deadline, stored: null}, today)`; doc names order | 1, 2, 6              |
| 4   | modify `apps/api/src/modules/goals/application/update-goal.ts`                                                 | add last constructor dependency `weekCalendar: WeekCalendar`. After `GoalArchivedError`: throw `GoalStaleWriteError` if `found.goal.version !== command.version`; then if `deadline !== null && deadline !== found.goal.deadline` read today and throw when refused (`stored = found.goal.deadline`). Keep the zero-row mapping; update doc comment order | 3, 4, 5, 6           |
| 5   | modify `apps/api/src/modules/goals/goals.module.ts`                                                            | append `WeekCalendar` to the `provide(CreateGoal, …)` and `provide(UpdateGoal, …)` lists                                                                                                                                                                                                 | 1, 3                 |
| 6   | modify `apps/api/src/modules/goals/presentation/goals.controller.ts`                                           | in `create` and `update` catch blocks map `GoalDeadlineBeforeTodayError` → `ApiErrorException(422, 'goal_deadline_before_today', { deadline: ['goal_deadline_before_today'] })`; add `@ApiUnprocessableEntityResponse({ type: ApiErrorBody, description })` to both operations (verb `PATCH :id`) | 1, 3, 7              |
| 7   | modify `packages/shared/src/validation-vectors/deadline.ts`                                                    | reword the header comment and the `1999-12-31` note to say the set is format only (position relative to today is a use-case rule, D-04-18); case values unchanged                                                                                                                      | 7 (spec Shared vectors) |
| 8   | regenerate `packages/api-client` (`pnpm --filter @archipelago/api openapi:generate`)                           | never hand-edited; picks up the 422 on `createGoal` and `updateGoal`                                                                                                                                                                                                                    | 7                    |

Test-support setup (TEST_FIRST owns it, listed for completeness): `apps/api/test/support/goals-test-module.ts` passes the existing `weekCalendar` as the new last argument of `new CreateGoal(...)` and `new UpdateGoal(...)`.

## Impact

- Existing tests with **setup only** changes: `create-goal.spec.ts` and `update-goal.spec.ts` (`new CreateGoal/UpdateGoal` gain a `WeekCalendar` over `RecordingHistory`/`FakeClock` from `test/support/week-use-case-fakes.ts` and the `get-goal.overdue.spec.ts` pattern; their deadlines `2026-06-15` / `2026-07-01` need a today before them, e.g. clock 2026-01-01); `goals-test-module.ts` (above). `*.int-spec.ts` that go through `compileGoalsTestModule` (`create-goal.int-spec`, `*archive-race*`) use the shared wiring; their deadlines, if any, must not be before the clock.
- Past deadlines seeded through `insertGoal` (direct insert) in list/get/archive e2e are unaffected (spec-review).
- Behavior that must not change: all existing codes and their order for requests without a past Deadline; Goals with `deadline: null` never read the timezone history; `deadlineVectors` case values; DTOs; success statuses.
- `deadlineVectors` hash question (spec Open point 3): no code in `scripts/`, `packages/shared` or `apps/web` hashes the vector set; harness test hashes cover test files, and this file is a shared source, not a recorded test file. A comment-only change needs no hash handling; TEST_FIRST need not record it.
- Web story US-04-21-web consumes the new code via the regenerated client; out of scope here.

## Patterns

| §   | Topic                | How the plan follows it (Changes #)                                                                                                                              |
| --- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | Unit of Work         | both checks run inside `unitOfWork.run` on the same `tx`, before any write; refusal leaves nothing saved: #3, #4                                                  |
| 03  | Tests                | unit with fakes for order/boundary, e2e for HTTP contract, fixtures reused from `test/support`: see matrix                                                        |
| 07  | HTTP errors          | domain error mapped only in the controller with `ApiErrorException`; `fieldErrors` like `goal_name_taken`; 422 documented via `@ApiUnprocessableEntityResponse`: #6 |
| 08  | Authentication       | refusal runs after workspace scoping (`lockForNewChild`, `assertWorkspaceResource`), so 404/403 stay first: #3, #4                                                 |
| —   | Backend rules (layers) | pure rule in `domain/`, use cases in `application/`, mapping in `presentation/`; `WeekCalendar` via `weeks/contracts` only, no `forwardRef`: #2–#6               |

Searched for repeats: no date-compare helper exists in `src/common/` or `goals`; `isOverdue` is the sibling and stays untouched (Overdue out of scope).

## Migration

None.

## Decisions

- Status `422` and code `goal_deadline_before_today` (spec, ADR-008). No new library, no new ADR.
- Conditional today read (only when Deadline set/changed): chosen in the spec; kept.
- Stale pre-check in `UpdateGoal` duplicates the zero-row mapping on purpose (C1 order); the conditional write stays authoritative under concurrency.

## AC → test matrix

| AC   | Test level  | Test file                                                          | Cases (incl. boundaries)                                                                                                                                                                              |
| ---- | ----------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | unit        | `apps/api/src/modules/goals/domain/goal-deadline.spec.ts` (new)    | past → refused; today, later → accepted; `null` → accepted; equal to stored past → accepted; stored `null` + past → refused; past A → past B → refused; past → `null` → accepted                       |
| 1, 3 | unit        | `apps/api/src/modules/goals/application/create-goal.spec.ts`       | past deadline throws `GoalDeadlineBeforeTodayError`, `goals.create` not called; today/later/`null` create; `null` does not read the history                                                          |
| 2    | unit        | `create-goal.spec.ts`                                              | project archived + past → `GoalProjectArchivedError`; past + taken name → Deadline error (insert not reached)                                                                                         |
| 3, 5 | unit        | `apps/api/src/modules/goals/application/update-goal.spec.ts`       | changed past → error, `goals.update` not called; changed today/later saved; stored `null` + past → error; past A → past B → error; same past date saved; `null` clears when stored past; no history read when unchanged or `null` |
| 4    | unit        | `update-goal.spec.ts`                                              | archived Project/Goal before; stale version + past → `GoalStaleWriteError`; version equal + past → Deadline error before write                                                                          |
| 6    | unit        | `apps/api/src/modules/goals/application/create-goal.deadline.spec.ts`, `update-goal.deadline.spec.ts` (new) | `FakeClock` + non-UTC timezone history (pattern of `get-goal.overdue.spec.ts`): 1 min before and after local midnight; day before today refused, today accepted, on Create and Update |
| 1    | e2e         | `apps/api/test/goals-create.e2e-spec.ts` (`update`)                | the `it.each` accept list loses `1999-12-31`, `0001-01-01` (keep `9999-12-31`, `2028-02-29`); a new case asserts both answer `422 goal_deadline_before_today` with `fieldErrors.deadline`; clock-day boundary: yesterday 422, today 201, later 201, `null`/absent 201; row not inserted |
| 2    | e2e         | `goals-create.e2e-spec.ts`                                         | archived Project + past → `409 project_archived`; past + taken name → 422; other Workspace's Project + past → 403/404                                                                                   |
| 3, 5 | e2e         | `apps/api/test/goals-update.e2e-spec.ts`                           | changed past → 422, row and `version` unchanged; today/later saved; stored past + same date saved with other fields; stored past + `null` and absent clear; stored `null` + past → 422                  |
| 4    | e2e         | `goals-update.e2e-spec.ts`                                         | stale version + past → `409 stale_write`; archived Goal/Project + past → their code; past + taken name → 422                                                                                           |
| 6    | e2e         | `goals-create.e2e-spec.ts`, `goals-update.e2e-spec.ts`             | Workspace without timezone entry + set/changed Deadline → `500 internal_error`; same Workspace with `null` Deadline → success                                                                           |
| 7    | e2e         | `apps/api/test/openapi.e2e-spec.ts`                                | `createGoal` and `updateGoal` list a 422 `ApiError` response; malformed `deadline` stays `400 validation_failed` on `deadline` (goals-create/update e2e existing cases, unchanged)                       |
| 7    | check       | regenerated `packages/api-client`                                  | `openapi:generate` leaves a clean tree afterwards; the generated 422 for both operations (Checks)                                                                                                      |

## Checks

- `pnpm --filter @archipelago/api openapi:generate` then `git status` shows only the expected `packages/api-client` change.
- `pnpm --filter @archipelago/api test:e2e` (goals-create, goals-update, openapi) and `pnpm --filter @archipelago/api test:int` (needs `pnpm db:up`).
- `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm format:check` for `@archipelago/api`, `@archipelago/shared` and `@archipelago/api-client`; `pnpm build` for the api.
