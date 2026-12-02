---
artifact_type: implementation_plan
story: US-03-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-02T21:40:19Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-03/US-03-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-01-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-01-api/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-01-api/spec-review.md, version: 3 }
risk: high
---

# US-03-01-api — Plan

## Approach

Fill the `goals` skeleton the way `projects` is built: one use case `CreateGoal` in one
`UnitOfWork.run`, a Prisma adapter, a controller that maps domain errors. The parent Project is
read through a new `projects` contract, `ProjectReferences.lockForNewChild`. It reads the row
`FOR SHARE` and runs `assertWorkspaceResource`, so 404/403 and the Archive race (D-03-14) are
settled in one call. The Goal insert is one raw `INSERT … RETURNING`, so `deadline` stays a
`YYYY-MM-DD` string end to end (ADR-006). A unique violation raised by that insert (`P2010`) becomes
`GoalNameTakenError`. `goals` needs three helpers that `projects` holds privately. They move to
`common/` instead of being copied (spec → Shared pieces), and `projects` keeps its behavior.

## Changes

Paths are under `apps/api/` (`projects/`, `goals/` under `src/modules/`) unless stated. Fields, codes, SQL and vectors: see the named spec section.

**common (move, behavior unchanged)**

1. `src/common/priority.ts` (create): `PRIORITIES`, `Priority`, `priorityToColumn(p: Priority): number`,
   `priorityFromColumn(c: number): Priority`, moved from `projects/domain/priority.ts` and
   `projects/infrastructure/priority-column.ts` (D-02-06).
2. `src/common/priority.spec.ts` (create): `priority-column.spec.ts` moved, cases unchanged.
3. `src/common/text-fields.ts` (create): `trimToNull` (now exported) and
   `NoControlCharactersExceptTabAndLineBreaks()`, moved from `create-project.request.dto.ts` and
   `project-field.validators.ts` (D-02-07, D-02-12).
4. Delete `projects/domain/priority.ts`, `projects/infrastructure/priority-column.ts` (+ `.spec.ts`)
   and `projects/presentation/project-field.validators.ts`.
5. Repoint imports to `common/` in `projects`: `create-project.ts`, `update-project.ts`,
   `project-repository.ts`, `project-cursor.ts`, `prisma-project-repository.ts`,
   `prisma-project-row.ts`, `create-project.request.dto.ts` (drop its private `trimToNull`),
   `project.response.dto.ts`.

**projects (contract, D-02-02, D-03-14)**

6. `projects/application/project-repository.ts` (modify): add
   `abstract findForShare(id: string, tx: TransactionContext): Promise<{ id: string; workspaceId: string; archived: boolean } | null>`.
7. The six unit fakes that extend `ProjectRepository` (`create-`, `list-`, `get-`, `update-`,
   `archive-`, `restore-project.spec.ts`): add a `findForShare` stub that throws. No case changes.
8. `projects/infrastructure/prisma-project-repository.ts` (modify): `findForShare`: one
   `$queryRaw` with a bound parameter (spec → `projects` contract, Port).
9. `projects/application/project-references.ts` (create): class `ProjectReferences(projects: ProjectRepository)`,
   `lockForNewChild(ref: { projectId: string; caller: { userId: string; workspaceId: string } }, tx: TransactionContext): Promise<{ archived: boolean }>`.
   It calls `findForShare` and `assertWorkspaceResource({ resourceType: 'project', … })`, and rethrows
   errors unchanged.
10. `projects/contracts/index.ts` (create; delete `.gitkeep`): re-exports `ProjectReferences`.
11. `projects/projects.module.ts` (modify): `provide(ProjectReferences, [ProjectRepository])`,
    `exports: [ProjectReferences]`.

**goals**

12. `goals/domain/errors.ts`: `GoalNameTakenError`, `GoalProjectArchivedError` (both `extends Error`).
13. `goals/application/goal-repository.ts`: `NewGoal` (`workspaceId, projectId, name, nameKey,
description, priority, deadline`), `GoalView` (spec → Response DTO fields; `createdAt: Date`,
    `deadline: string | null`), port
    `abstract create(goal: NewGoal, tx: TransactionContext): Promise<GoalView>`.
14. `goals/application/create-goal.ts`:
    `CreateGoal(unitOfWork, callerWorkspace: CallerWorkspace, projectReferences: ProjectReferences, goals: GoalRepository)`,
    `execute(command): Promise<GoalView>` with the four steps from spec → Domain rules.
15. `prisma/schema.prisma` (modify): model `Goal` and enum `GoalStatus` (spec → Persistence).
    `createdAt` and `updatedAt` copy Project: `@default(now())` (+ `@updatedAt`). The raw insert
    relies on the DB default for both timestamps (F8). Add back-relations `goals Goal[]` on
    `Project` and `Workspace`; these are schema-only, with no SQL change to their tables.
16. `prisma/migrations/<ts>_add_goals/migration.sql` (create): see Migration.
17. Prisma client: regenerate (`prisma:generate`).
18. `goals/infrastructure/prisma-goal-repository.ts`: `PrismaGoalRepository extends GoalRepository`.
    `create` is one `$queryRaw` `INSERT … RETURNING` (spec → Persistence, Deadline), using
    `priorityToColumn` / `priorityFromColumn` and `Number()` on the numeric columns. The private
    `isGoalNameConflict(error)` checks for `P2010` with
    `cause.kind === 'UniqueConstraintViolation'` and `cause.constraint.index === 'goals_project_id_name_key_key'`.
    If it matches, the adapter throws `GoalNameTakenError`; otherwise it rethrows the error.
19. `goals/presentation/goal-field.validators.ts`: `IsCalendarDate(): PropertyDecorator`,
    registered as `calendarDate` (spec → Request DTO). Pure arithmetic, never `Date`.
20. `goals/presentation/create-goal.request.dto.ts`: `CreateGoalRequestDto` (spec → Request DTO),
    with `@ApiProperty` metadata as in `CreateProjectRequestDto`. `deadline` is
    `{ type: String, format: 'date', nullable: true }`.
21. `goals/presentation/goal.response.dto.ts`: `GoalResponseDto`, `static from(view: GoalView)`
    (spec → Response DTO; `progress` and `version` integer, `createdAt` date-time).
22. `goals/presentation/goals.controller.ts`: `GoalsController.create` and its OpenAPI decorators
    (spec → Endpoints). Errors are mapped as in spec → Errors 3–6.
23. `goals/goals.module.ts`: imports `DatabaseModule, IdentityModule, WorkspacesModule, ProjectsModule`.
    Providers: `{ provide: GoalRepository, useClass: PrismaGoalRepository }` and
    `provide(CreateGoal, [UnitOfWork, CallerWorkspace, ProjectReferences, GoalRepository])`.
    Delete the `.gitkeep` files of the filled directories. `contracts/` stays empty.
24. `src/app.module.ts` (modify): add `GoalsModule`.
25. `packages/api-client/openapi.json` and `src/generated`: regenerate (`openapi:generate`).

**Test support and vectors (written at TEST_FIRST)**

26. `packages/shared/src/validation-vectors/deadline.ts` (create): `deadlineVectors: VectorSet`
    with a D-03-16 rule comment (spec → Shared vectors). Export it from `index.ts` (modify).
27. `test/support/identity-fixtures.ts` (modify): in `cleanIdentity`, before `app.projects`,
    `DELETE FROM app.goals WHERE workspace_id = ANY(…)`, guarded by `tableExists('goals')`.
28. `test/support/goal-fixtures.ts` (create): `goalRowsOf(projectId)` (`[]` before the table exists),
    and `insertGoal({ workspaceId, projectId, name, nameKey, priority, archived? }): Promise<string>`
    (raw SQL, for an archived Goal).
29. `test/support/goals-test-module.ts` (create): `compileGoalsTestModule()`. It wires by hand the
    real `PrismaGoalRepository`, `ProjectReferences`, `CreateGoal` and the projects pieces from
    `compileProjectsTestModule` (`ArchiveProject` for AC-6).

## Impact

- `projects`: only imports move (rows 1–5) and one port method is added (rows 6–8). Its endpoints,
  OpenAPI, errors and every existing test stay as they are (`priority-column.spec` is moved, not changed).
  `ArchiveProject` is unchanged. Its `updateMany` takes `FOR NO KEY UPDATE`, which conflicts with
  `FOR SHARE`.
- Module graph: `goals` → `projects`, `workspaces`, `identity` (contracts only). `projects` imports nothing
  from `goals`.
- OpenAPI: a new path `POST /goals`, tag `goals`, schemas `CreateGoalRequestDto` and `GoalResponseDto`.
  Existing schemas do not change. The web picks the client up in its own story.
- `cleanIdentity` now deletes Goals first, so every suite that creates Projects keeps cleaning up.
- Spec-review F8: answered in row 15 and in the AC-1 tests.
- Module-map row `goals` (planned → delivered) and the Promote candidate (spec → Open points):
  `HUMAN_ACCEPTANCE`, not this story's code.

## Migration (`app`)

- `pnpm db:up`, then `pnpm --filter @archipelago/api exec prisma migrate dev --create-only --name add_goals`.
- Append the two `CHECK`s by hand: `goals_priority_check` (`priority BETWEEN 1 AND 3`, comment
  D-02-06) and `goals_progress_check` (`progress BETWEEN 0 AND 100`, comment epic §2.1).
- Apply with `prisma migrate dev`. The test DB is migrated by `globalSetup`.
- Data effect: a new enum type `goal_status` and a new empty table `goals`, with FKs to `workspaces`
  and `projects` (`ON DELETE RESTRICT`) and the unique index `goals_project_id_name_key_key`. No
  existing table is altered and nothing is destructive. Never `migrate reset`.
- The migration needs the separate review (AGENTS §7) at `HUMAN_ACCEPTANCE`.

## Decisions

- No new library. Raw SQL for the Goal insert, because the typed client maps `@db.Date` to
  `DateTime` (spec → Persistence, ADR-006).
- Moves to `common/` (spec → Shared pieces): two concrete uses each (api AGENTS `common/`). They
  are technical helpers and an encoding, with no business rule.
- The row → `GoalView` mapping stays a private function of the adapter file until a second adapter
  method needs it.
- No new pattern. The Promote candidate is listed in spec → Open points.

## AC → test matrix

Files (`m/` = `apps/api/src/modules/`); vector tests need `pnpm --filter @archipelago/shared build`:

- **V** `packages/shared/src/validation-vectors/deadline.ts` (the set, spec → Shared vectors)
- **D** `m/goals/presentation/create-goal.request.dto.spec.ts`
- **C** `m/goals/presentation/goal-field.validators.spec.ts`
- **P** `apps/api/src/common/priority.spec.ts` (moved, cases unchanged)
- **R** `m/projects/application/project-references.spec.ts`
- **U** `m/goals/application/create-goal.spec.ts`
- **G** `m/goals/infrastructure/prisma-goal-repository.int-spec.ts`
- **I** `m/goals/application/create-goal.int-spec.ts`
- **A** `m/goals/application/create-goal.archive-race.int-spec.ts`
- **S** `m/projects/infrastructure/prisma-project-repository.find-for-share.int-spec.ts`
- **E** `apps/api/test/goals-create.e2e-spec.ts`; **O** `apps/api/test/openapi.e2e-spec.ts` (existing)

| AC      | Level | File | Cases                                                                                                                                    |
| ------- | ----- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| AC-2    | unit  | V, D | three vector sets (`stored` asserted); priority missing / `p1` / `P4` → `is_in`; non-UUID → `is_uuid`; `deadline` null ok                |
| AC-2    | unit  | C    | number, object fail; leap years 2000 / 1900 / 2028; month ends 28–31; code `calendar_date`                                               |
| —       | unit  | P    | P1↔1, P3↔3, unknown column throws                                                                                                        |
| AC-5    | unit  | R    | no row → `WorkspaceResourceNotFoundError`; foreign → `WorkspaceAccessDeniedError`; own Active / Archived → `archived` false / true       |
| AC-5    | unit  | U    | 404, 403, archived → `GoalProjectArchivedError`, `create` not called; Active → `create` gets caller `workspaceId` and `nameKey(name)`    |
| AC-1    | int   | G    | defaults (active, unarchived, 0, version 1, `updated_at`); deadline `0001-01-01`, `9999-12-31`, `2028-02-29`, null under TZ +14 / −11    |
| AC-3, 4 | int   | I    | taken key → `GoalNameTakenError`; archived Goal's key taken; other Project ok; CHECK (`'P4' as Priority`) rethrown; concurrent → one row |
| AC-5, 7 | int   | I    | foreign `projectId` → `WorkspaceAccessDeniedError`, no row; `workspace_id` = caller's = Project's                                        |
| AC-6    | int   | A    | (a) holder `FOR SHARE` → Archive waits → commit → archived; (b) uncommitted archive → create waits → `GoalProjectArchivedError`, no row  |
| AC-5    | int   | S    | unknown → null; Active / Archived → `archived` false / true + `workspaceId`; held lock makes an archive `UPDATE` wait                    |
| AC-1    | e2e   | E    | 201 D-03-15 body, no `nameKey` / `workspaceId` / `Location`; `createdAt` ISO UTC ms; optional fields on / off; one row                   |
| AC-2    | e2e   | E    | each field's code; several at once; `deadline: ""`; `workspaceId` / `status` / `progress` → `whitelist_validation`; non-object; no row   |
| AC-3    | e2e   | E    | case, NFC, spaces, `'` `’` `ʼ` → 409 `goal_name_taken` + `fieldErrors.name`; archived Goal's name; repeat; other Project → 201           |
| AC-5    | e2e   | E    | non-UUID 400; unknown 404; foreign 403; archived 409 `project_archived`, no `fieldErrors`, wins over a taken name; no row                |
| AC-7    | e2e   | E    | no token → 401 `session_invalid`; expired → `session_expired`; 401 before an invalid body                                                |
| AC-1    | e2e   | O    | no drift after regeneration                                                                                                              |

## Checks

1. `pnpm --filter @archipelago/shared build`, then `pnpm --filter @archipelago/api prisma:generate`.
2. `pnpm lint`, `pnpm typecheck` and `pnpm test` for api, shared and api-client.
3. `pnpm db:up`, then `pnpm --filter @archipelago/api test:int`, then `test:e2e` (serially).
4. `pnpm --filter @archipelago/api openapi:generate` leaves no diff in `packages/api-client`.
5. `pnpm format:check`.
6. `git diff --stat 49ffe26` shows no change to existing `migration.sql` files and no
   `projects` test case changed, beyond the stubs in row 7 and the move in row 2.
