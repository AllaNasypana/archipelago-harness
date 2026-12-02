---
artifact_type: implementation_report
story: US-03-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-02T22:00:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-03/US-03-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-01-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-01-api/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-01-api/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-01-api/tests.md, version: 1 }
---

# US-03-01-api — Implementation

Paths under `apps/api/`; `m/` = `src/modules/`.

## Changes

| File                                                                                                                                    | Change                                                                                                             | AC            |
| --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------- |
| `src/common/priority.ts`                                                                                                                | stub filled: moved `PRIORITIES`, `Priority`, `priorityToColumn`, `priorityFromColumn` (plan 1)                     | AC-1          |
| `src/common/text-fields.ts`                                                                                                             | new: `trimToNull`, `NoControlCharactersExceptTabAndLineBreaks` (plan 3)                                            | AC-2          |
| `m/projects/{domain/priority.ts, infrastructure/priority-column.ts, priority-column.spec.ts, presentation/project-field.validators.ts}` | deleted (moved to `common/`); imports repointed in 8 projects files (plan 4, 5)                                    | —             |
| `m/projects/application/project-repository.ts`, `infrastructure/prisma-project-repository.ts`                                           | `findForShare`: `$queryRaw … FOR SHARE`, bound id (plan 6, 8)                                                      | AC-5, AC-6    |
| `m/projects/application/project-references.ts`, `contracts/index.ts`, `projects.module.ts`                                              | `ProjectReferences.lockForNewChild`; provided and exported (plan 9–11); `.gitkeep` removed                         | AC-5, AC-6    |
| `m/goals/application/create-goal.ts`                                                                                                    | `CreateGoal`: caller workspace, lock, archived check, insert, one `UnitOfWork.run`                                 | AC-1, 5, 6, 7 |
| `m/goals/infrastructure/prisma-goal-repository.ts`                                                                                      | raw `INSERT … RETURNING`, `to_char` deadline, `P2010` + `UniqueConstraintViolation` + index → `GoalNameTakenError` | AC-1, 3, 4    |
| `m/goals/presentation/{goal-field.validators, create-goal.request.dto, goal.response.dto, goals.controller}.ts`                         | `IsCalendarDate` (`calendarDate`), request/response DTOs, `POST /goals` with 404/403/409 mapping                   | AC-1, 2, 3, 5 |
| `m/goals/goals.module.ts`, `src/app.module.ts`                                                                                          | module wiring (imports `ProjectsModule`), added to `AppModule`; `.gitkeep` of filled dirs removed                  | AC-1          |
| `prisma/schema.prisma`, `prisma/migrations/20261202215027_add_goals/migration.sql`                                                      | `Goal`, `GoalStatus`, back-relations; migration plus hand-added `goals_priority_check`, `goals_progress_check`     | AC-1, 3       |
| `packages/api-client/openapi.json`, `src/generated/*`                                                                                   | regenerated (`openapi:generate`); drift check green                                                                | AC-1          |

Unchanged: TEST_FIRST files (vectors, fixtures, test module, unit-fake stubs), apart from the repair below.

## Deviations from the plan

None. `contracts/` of `goals` keeps its `.gitkeep` (plan 23).

## Green run

| Command                                                        | Exit | Result                                                      |
| -------------------------------------------------------------- | ---- | ----------------------------------------------------------- |
| `pnpm --filter @archipelago/shared build`, `prisma:generate`   | 0    | ok                                                          |
| `pnpm --filter @archipelago/api lint` / `typecheck`            | 0    | clean                                                       |
| `pnpm --filter @archipelago/api test`                          | 0    | 86 files, 1668 passed                                       |
| `pnpm --filter @archipelago/api test:int` (DB up)              | 0    | 41 files, 395 passed                                        |
| `pnpm --filter @archipelago/api test:e2e`                      | 0    | 26 files, 488 passed (incl. `openapi.e2e-spec` drift check) |
| `pnpm --filter @archipelago/api openapi:generate` (second run) | 0    | no further diff; `api-client` typecheck 0                   |
| `pnpm format:check`                                            | 0    | all files formatted                                         |
| `git diff -- apps/api/prisma/migrations` (existing migrations) | 0    | no change to committed `migration.sql`                      |

Not run: `pnpm build`, web checks (web out of scope).

## Test repairs

| Test file                       | What changed                                                                                                                                                            | Why it is technical                                                                                                                                                                                                                  |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `test/goals-create.e2e-spec.ts` | `session_expired` case: added `setSessionGeneration(user.id, 1)` (import added) and `generation: 1` in `insertSession` and `issue`, as `projects-list.e2e-spec.ts` does | Sign-in bumps the user's `session_generation`, so generation 0 failed as `session_invalid` before the expiry check. Setup only: status, code and "no row" expectations are unchanged. Hash in `tests.md` is now stale for this file. |

## Notes for review

- Process slip: `git rm` (index-only) was used to delete the four moved `projects` files, so those deletions are staged; no commit or other Git write. The working tree is as planned.
- The Goal insert relies on column defaults for `status`, `progress`, `version`, `created_at`, `updated_at` (plan 15, F8); `deadline` is a string end to end.
- `findForShare` and `lockForNewChild` take `FOR SHARE`, which conflicts with Archive's `FOR NO KEY UPDATE`: AC-6 tests (a) and (b) pass on two real connections.
- The migration is not applied to the dev database `archipelago`; the test DB was migrated by `globalSetup`. It needs the separate review (AGENTS §7).
- A non-`P2010` or non-matching index (CHECK, FK) is rethrown unchanged and surfaces as `500`.
