---
artifact_type: implementation_plan
story: US-06-23-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-19T21:34:40Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-23-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-23-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-23-api/spec-review.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-22-api/spec.md, version: 3 }
---

# US-06-23-api — Plan

## Approach

`GoalView` gains `archivedWithProject`; `PrismaGoalRepository` selects `archived_with_project` in
every Goal projection and `toGoalView` maps it. `GoalDetailsResponseDto` declares the property and its
`from` sets it, so Edit, Archive, Restore, Complete, Reopen, Progress, `GET /goals/:id` and the
`GET /goals` items carry it with no use-case change (they spread the repository view). Create's
body must not carry it: `GoalResponseDto.from` today is `Object.assign(new, view)`, which would copy
the new field, so it is changed to copy the base fields by name and `GoalDetailsResponseDto.from`
adds the new one. Read-only: no migration, no write path, no new endpoint. OpenAPI and the client are
regenerated.

## Changes

| #   | File (create / modify)                                                         | What and why                                                                                                                                                                                                                                                                                       | AC                  |
| --- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| 1   | `apps/api/src/modules/goals/application/goal-repository.ts` (modify)           | `GoalView` adds `archivedWithProject: boolean`. `GoalDetailsView` / `GoalReadView` inherit it.                                                                                                                                                                                                    | AC-1..4             |
| 2   | `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.ts` (modify) | `GoalRow` adds `archived_with_project: boolean`; `toGoalView` maps it; add `archived_with_project` beside `archived_at IS NOT NULL AS archived` in `goalColumns` and in the SELECT of `findById`, `list` and the RETURNING of `create` and `update` (one row type, so `create` selects it too; its DTO drops it). The cascade and `transition` writes are unchanged (Archive Goal leaves the column `false`, Restore resets it). | AC-1..4 |
| 3   | `apps/api/src/modules/goals/presentation/goal.response.dto.ts` (modify)        | `GoalResponseDto.from(view: GoalView)` copies the 11 base fields by name instead of `Object.assign(view)` (no `archivedWithProject`, AC-4 Create). `GoalDetailsResponseDto` adds `@ApiProperty({ description }) archivedWithProject!: boolean` (description in spec "Request / response DTO"); its `from` assigns it from the view beside `project`. `GoalReadResponseDto` and `GoalPageResponseDto` need no edit. | AC-1..4 |
| 4   | `packages/api-client/openapi.json` and generated client (regenerate)                 | `pnpm --filter @archipelago/api openapi:generate` (it runs the client generate); `openapi.e2e-spec.ts` drift check compares it; never edited by hand. Required boolean in `GoalDetailsResponseDto` and `GoalReadResponseDto`, none in `GoalResponseDto`.                                                                                  | OpenAPI             |
| 5   | Typed `GoalView` fixtures (modify, setup only; the list is what `pnpm --filter @archipelago/api typecheck` flags) | Add `archivedWithProject: false` to each factory that builds a `GoalView`: `goal-cursor.spec.ts`, `get-goal.spec.ts`, `get-goal.overdue.spec.ts`, `list-goal-progress-events.spec.ts`, `list-goals.spec.ts`, `update-goal.spec.ts`, `update-goal.deadline.spec.ts`, `update-goal-progress.spec.ts`, `create-goal.spec.ts` (all in `modules/goals/application/`), `test/support/goal-status-unit.ts`, `goal-transition-unit.ts`, `goal-references-fakes.ts` (the `as GoalView` literal). No expectation changes. | AC-4 |

No domain, workflow, module-wiring or contracts change. `modules/goals/contracts/index.ts` does not
export `GoalView` (checked by typecheck).

## Impact

- Existing e2e whole-body `toEqual` of Goal answers fail until they gain the key: they are the
  `update` rows in the matrix (TEST_FIRST changes them; IMPLEMENTATION does not).
- Existing int specs: `toMatchObject` / name-only checks (`list-goals.int-spec.ts`,
  `prisma-goal-repository.*.int-spec.ts`) need no change; any `toEqual` of a whole view that
  typecheck or the run flags gets the key as setup only if the expectation is unchanged, else it is
  an `update` row added by TEST_FIRST.
- `goals-create.e2e-spec.ts` body stays as is and is the guard that `GoalResponseDto.from` leaks no key.
- Other modules (`focus`, `contributions`, `analytics`) use their own references, not `GoalView`;
  `apps/web` is untouched (a new required property does not break its typecheck, spec R10).
- Fixture support exists: `insertGoal({ archivedWithProject })` (`test/support/goal-fixtures.ts`).

## Patterns

| §   | Topic                         | How the plan follows it (Changes #)                                                                                         |
| --- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| 03  | tests                         | e2e for the HTTP contract, int for the adapter mapping; shared fixture `goal-fixtures.ts` reused, none added: matrix; #5     |
| 07  | http errors                   | no new error, status or code; `403` / `404` paths untouched: #1-#3                                                          |
| 08  | authentication                | `SessionGuard` and `assertWorkspaceResource` unchanged; no new read path: #2                                                 |
| 01  | persistence (conditional write) | read-only change; the guarded writes of `transition` / `cascade` are not edited: #2                                         |
| —   | DTO responses                 | view fields are copied by name where a shape must not widen (Create, D-03-15): #3                                           |

## Migration

None. The column and CHECK come from US-06-22-api.

## Decisions

- `GoalResponseDto.from` picks fields by name (option chosen) rather than deleting the key in
  `GoalDetailsResponseDto`'s parent chain or making `create` return another type: the smallest
  change that keeps Create's body at D-03-15 and stays correct if `GoalView` grows again.
- `create` RETURNING selects the column (spec Open points, option 1): one `GoalRow`, no special case;
  unobservable in Create's body.
- No library, ADR or new pattern. Nothing project-wide is introduced.

## AC → test matrix

| AC                                  | Test level | Test file                                                                                                                                              | Cases                                                                                                                                                         |
| ----------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1                                | e2e        | `apps/api/test/goals-get.e2e-spec.ts`, `apps/api/test/goals-list.e2e-spec.ts`                                                                          | Active Goal under a Project archived via `POST /projects/:id/archive`: GET by ID and `view=archived` item `true/true`                                          |
| AC-1 repeat answers                 | e2e        | `apps/api/test/project-archiving.e2e-spec.ts`                                                                                                          | after Project archive: Archive of Active A and Completed C, Complete of C, Reopen of A all `200`, `true/true`, row unchanged                                      |
| AC-2                                | e2e        | `apps/api/test/project-archiving.e2e-spec.ts`, `apps/api/test/goals-get.e2e-spec.ts` (update)                                                          | own Archive then Project Archive reads `true/false`; existing "Archived Goal" case gains `archivedWithProject: false`; Active Goal `false/false`                   |
| AC-3                                | e2e        | `apps/api/test/project-archiving.e2e-spec.ts`                                                                                                          | Restore Project: A `false/false`, B (own) `true/false`; `POST /goals/B/restore` `200`, `false/false`                                                          |
| AC-4 mutations                      | e2e        | `apps/api/test/goals-update.e2e-spec.ts`, `goals-archive`, `goals-restore`, `goals-complete`, `goals-reopen`, `goals-progress`, `goals-get`, `goals-list` (each `.e2e-spec.ts`, update) | `update`: whole-body `toEqual` gains `archivedWithProject: false`; archive also asserts row `archived_with_project` equals body                              |
| AC-4 Create                         | e2e        | `apps/api/test/goals-create.e2e-spec.ts`                                                                                                               | body `toEqual` unchanged: no `archivedWithProject` key                                                                                                         |
| AC-4 mapping                        | int        | `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.archive-with-project.int-spec.ts`                                                    | `findById`, `list`, a transition RETURNING (restore) and `update` RETURNING: marked row `true`, unmarked `false`                                              |
| AC-5                                | e2e        | `apps/api/test/goals-get.e2e-spec.ts`, `apps/api/test/goals-list.e2e-spec.ts`                                                                          | existing other-Workspace 403, unknown 404, other-Workspace list empty: pass unchanged                                                                         |
| OpenAPI                             | e2e        | `apps/api/test/openapi.e2e-spec.ts`                                                                                                                    | required boolean in `GoalDetailsResponseDto` and `GoalReadResponseDto`, absent from `GoalResponseDto` (extend if it does not already compare `openapi.json`)  |

`update` rows (expectation changes, TEST_FIRST records their hash): `goals-update`, `goals-archive`,
`goals-restore`, `goals-complete`, `goals-reopen`, `goals-progress`, `goals-get`, `goals-list` e2e
specs, the cases that assert a whole Goal body. No deferred manual check.

## Checks

`pnpm --filter @archipelago/api openapi:generate` then `git diff` of `packages/api-client` shows only the new property; `pnpm --filter @archipelago/api test:int` and
`test:e2e` (need `pnpm db:up`); `pnpm turbo run lint typecheck test --filter=@archipelago/api --filter=@archipelago/api-client`;
`pnpm --filter @archipelago/web typecheck` (unchanged web must still compile against the regenerated client).
