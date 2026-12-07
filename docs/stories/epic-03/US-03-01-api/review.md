---
artifact_type: review
story: US-03-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-02T21:56:58Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-01-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-01-api/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-01-api/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-01-api/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-01-api/implementation.md, version: 1 }
verdict: PASS
---

# US-03-01-api — Review

## Verdict

PASS. Every check passes, every AC has a passing test, the diff matches spec v3 and plan v1, and there are no blocking findings.

## Checks

| Command                                            | Exit | Result                                                   |
| -------------------------------------------------- | ---- | -------------------------------------------------------- |
| `pnpm db:up`                                       | 0    | up                                                       |
| `pnpm --filter @archipelago/api prisma:generate`   | 0    | ok                                                       |
| `pnpm --filter @archipelago/web prisma:generate`   | 0    | ok                                                       |
| `pnpm format:check`                                | 0    | all matched files formatted                              |
| `pnpm turbo run lint typecheck test build`         | 0    | 12/12 tasks; api 86 files / 1668 tests, web 4210 passed  |
| `pnpm --filter @archipelago/api test:int`          | 0    | 41 files, 395 passed                                     |
| `pnpm --filter @archipelago/api test:e2e`          | 0    | 26 files, 488 passed (incl. `openapi.e2e-spec` drift)    |
| SHA-256 of the 14 files in `tests.md`              | —    | 13 match; `test/goals-create.e2e-spec.ts` differs (see Test repairs) |

Test repairs: the only changed test file is `test/goals-create.e2e-spec.ts`. In the `session_expired` case the repair adds `setSessionGeneration(user.id, 1)` and `generation: 1`, the setup `projects-list.e2e-spec.ts` uses. It is listed in `implementation.md` → Test repairs and leaves the status, code and no-row expectations unchanged, so it is a technical repair.

## AC coverage

| AC   | Test                                                                                                                   | Passing |
| ---- | ---------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | e2e `goals-create` (201 body D-03-15, no `Location`/`nameKey`/`workspaceId`, row, optional fields); int `prisma-goal-repository` (defaults, deadline round-trip at TZ +14/−11); OpenAPI case and drift | yes |
| AC-2 | unit `create-goal.request.dto.spec` (`storedNameVectors`, `descriptionVectors`, `deadlineVectors` with `stored`; `is_in`, `is_uuid`, unknown fields); unit `goal-field.validators.spec`; e2e per-field codes | yes |
| AC-3 | e2e (case, NFC, spaces, `'` `’` `ʼ`, archived Goal, repeat, other Project); int `create-goal.int-spec` (taken key → `GoalNameTakenError`, CHECK rethrown) | yes |
| AC-4 | int `create-goal.int-spec` concurrent → one row; e2e concurrent 201 + 409                                                | yes |
| AC-5 | unit `create-goal.spec` (order, `create` not called), `project-references.spec`; int `find-for-share`, cross-Workspace 403 no row; e2e 400/404/403/409 `project_archived` wins over taken name | yes |
| AC-6 | int `create-goal.archive-race` (a) and (b), both waits observed through `pg_stat_activity`                             | yes |
| AC-7 | e2e 401 `session_invalid` / `session_expired`, 401 before body validation; int `workspace_id` = the caller's Workspace = the Project's | yes |

## Findings

| #  | Severity     | Part        | File:line                                                         | Finding                                                                                                                                                                                         | Fix                                                                                                   |
| -- | ------------ | ----------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| N1 | non-blocking | Readability | `projects/application/project-references.ts:26`                   | `found!.archived` depends on the fact that `assertWorkspaceResource` throws on `null`. Its return type is `void`, not `asserts`, so the compiler cannot see that guarantee.                       | Optional: `if (!found) …` guard or an `asserts` signature in a later story; behavior is correct today |
| N2 | non-blocking | Process     | 4 deleted `projects` files (`git status` shows `D ` staged)       | The implementor ran `git rm`, a Git index write, against the stage rule. The deletions are planned (plan rows 4, 2), and the working tree is correct.                                           | None for the code; the orchestrator stages as usual                                                   |
| N3 | non-blocking | Readability | `goals/presentation/goals.controller.ts:37`                       | `@HttpCode(201)` on a `@Post()` is redundant. It follows the `ProjectsController.create` precedent (`:131`).                                                                                    | None                                                                                                  |

Boundaries: `goals` imports `common/`, `infrastructure/database` and the `contracts/` of `identity`, `workspaces` and `projects` only. Nothing in `projects` imports `goals`, and no `forwardRef` is used. Only the test `create-goal.spec.ts` imports `workspaces/application/workspace-repository` (as a type). That follows the existing projects unit specs and is test code.

Security: every path runs `SessionGuard`. The Workspace is resolved from the principal, and `forbidNonWhitelisted` rejects a `workspaceId` sent in the body. 404 and 403 are decided before any write. All raw SQL uses bound parameters only. The only log is the helper's `warn` on a `403`. No secret appears in the diff.

Contract: the OpenAPI and the generated client were regenerated, the drift test is green, and `GoalResponseDto` has exactly the D-03-15 fields. `deadlineVectors` is at the ADR-004 location and is re-exported from the index, and the DTO spec iterates it.

## Promote

- **P1**: `apps/api/docs/patterns/06-persistence-logging.md`, append after the ADR-015 line:
  "A calendar-date column (ADR-006, `@db.Date`) is written and read only in raw SQL: `${value}::date` in, `to_char(col, 'YYYY-MM-DD')` out, so the value is a `YYYY-MM-DD` string end to end and never a `Date`; the typed client never selects it. A unique violation raised by `$queryRaw` is `P2010`, not `P2002`: match `meta.driverAdapterError.cause.kind === 'UniqueConstraintViolation'` and `cause.constraint.index`; rethrow any other `P2010` (US-03-01-api)."
- **P2**: `apps/api/docs/patterns/08-authentication.md`, append after the `assertWorkspaceResource` line:
  "A reference to another module's parent in a create request (a `projectId` for a Goal) is resolved through the owner's contract inside the creating Unit of Work. The contract reads the parent row `FOR SHARE`, then calls `assertWorkspaceResource`, then returns the state the creator checks. A concurrent state transition (Archive) therefore serializes with the child's insert (D-03-14, `ProjectReferences.lockForNewChild`, US-03-01-api)."
- **P3**: `docs/architecture/module-map.md`.
  - Backend row: `| \`goals\` | Goals, their lifecycle history, progress value and Progress Events | delivered | EPIC-03, 05 | ADR-012, ADR-015 |`
  - Replace the bullet "`projects` publishes no contract yet …" with: "`projects` publishes `ProjectReferences` (`contracts/`): `lockForNewChild` resolves and locks the parent Project of a new Goal (D-02-02, D-03-14)."

## For the human

- **Migration review (AGENTS §7).** `apps/api/prisma/migrations/20261202215027_add_goals/migration.sql` adds the enum `goal_status` and the table `goals`. The table has two `RESTRICT` FKs, the unique index `goals_project_id_name_key_key`, and two hand-added `CHECK`s. It alters no existing table and is non-destructive. It has not been applied to the dev database `archipelago` yet, so run `prisma migrate dev` after accepting.
- **Where to look in the diff:**
  - `goals/infrastructure/prisma-goal-repository.ts`: the raw insert and the `P2010` match.
  - `projects/infrastructure/prisma-project-repository.ts` `findForShare`.
  - The move of `priority` and `text-fields` into `common/`: the projects behavior and tests are unchanged.
- **Residual risks:**
  - `isGoalNameConflict` depends on the shape of Prisma 7.10.1's `driverAdapterError`. A Prisma upgrade that changes it would turn `409` into `500`, and the int tests would catch that.
  - `goals` has no composite FK `(project_id, workspace_id)` (R7). The use case guarantees that the two Workspaces are equal.
- **Follow-ups:**
  - US-03-06-api (edit) must reject `projectId` in its DTO (GOAL-AC-09).
  - Each later mutation story decides whether it locks the Project (BR-011).
  - The ADR-011 list test comes with the read stories.
