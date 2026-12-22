---
artifact_type: implementation_plan
story: US-06-22-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-19T20:47:08Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-22-api/story.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-22-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-22-api/spec.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-22-api/spec-review.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-12-api/spec.md, version: 2 }
---

# US-06-22-api — Implementation plan

## Approach

Archive and Restore Project move out of `projects` into `workflows/project-archiving/`
(spec → Workflow): one `UnitOfWork.run` with `CallerWorkspace.of`, then the Project half
through a new `projects` contract class `ProjectLifecycle`, which locks the Project row
(`findForUpdate`, new), checks it, reads the `Clock` once and writes, returning `{ project,
changed, at }`; only when `changed`, the Goal half through a new `goals` contract class
`GoalArchiving` with that `at` (two raw-SQL repository methods: locked `UPDATE … RETURNING`,
one `INSERT` of transitions). The workflow reads no clock. The mark is one `goals` column with
a CHECK; one migration adds it and backfills in one statement. The controller moves verbatim (R2); the
Goal use cases already answer `project_archived` first (D-06-28).

## Changes

Paths under `apps/api/src/` (`m/` = `modules/`, `wf/` = `workflows/project-archiving/`) unless
stated. Fields, SQL shape and codes: the spec section named.

1. `apps/api/prisma/schema.prisma` (modify) — `Goal.archivedWithProject Boolean @default(false) @map("archived_with_project")`, doc comment (owner `goals`, CHECK in SQL). Spec → Persistence. _AC 1, 2, 4_
2. `apps/api/prisma/migrations/<ts>_archive_goals_with_project/migration.sql` (create) — `prisma migrate dev --create-only --name archive_goals_with_project`, then by hand statements 1–3 of spec → Persistence in that order, header comment naming the pattern-06 deviation and why. **Unqualified table names and the `'archived'` literal without a type cast**, so the file runs unchanged on the AC-4 `TEMP` tables. _AC 4_
3. regenerate Prisma client — `pnpm --filter @archipelago/api prisma:generate`; never edited.
4. `m/goals/application/goal-repository.ts` (modify) — port `archiveWithProject(projectId: string, workspaceId: string, at: Date, tx): Promise<string[]>` and `restoreWithProject(…same)` (IDs changed, ascending); `restore` doc: also clears the mark. _AC 1, 2, 3_
5. `m/goals/infrastructure/prisma-goal-repository.ts` (modify) — the two methods per spec → Lock order (`app.`-qualified; locked ascending-`id` subquery, one `UPDATE … RETURNING`, one `INSERT … SELECT` of transitions, none for an empty set). `transition('restored')` also sets `archived_with_project = false`. _AC 1, 2, 3_
6. `m/goals/application/goal-archiving.ts` (create) — `GoalArchiving(goals: GoalRepository)`: `archiveWithProject(ref: { projectId: string; caller: Caller }, at: Date, tx): Promise<string[]>`, `restoreWithProject(ref, at, tx)`; passes `caller.workspaceId` (R12). _AC 1, 2_
7. `m/goals/contracts/index.ts`, `m/goals/goals.module.ts` (modify) — export `GoalArchiving`; `provide(GoalArchiving, [GoalRepository])`, in `exports`. _AC 1, 2_
8. `m/projects/application/project-repository.ts`, `infrastructure/prisma-project-repository.ts` (modify) — `findForUpdate(id, tx): Promise<{ workspaceId: string; project: ProjectView } | null>`: `findById`'s shape, by ID only, raw `SELECT … FOR UPDATE` in the `findForShare` form (spec → Persistence). _AC 3_
9. `m/projects/application/project-lifecycle.ts` (create) — `ProjectLifecycle(projects: ProjectRepository, clock: Clock)`: `archive(ref: { projectId; caller }, tx): Promise<{ project: ProjectView; changed: boolean; at: Date }>`, `restore(ref, tx)` same shape. Order: `findForUpdate` → `assertWorkspaceResource` → `at = clock.now()` once → conditional write → on `null` re-read with `findById`, `changed: false` (spec → Contract operations). Local `Caller` type; never imports `goals`. _AC 1, 2, 3_
10. `m/projects/application/archive-project.ts`, `restore-project.ts` (delete) — moved to #13, #14.
11. `m/projects/contracts/index.ts`, `projects.module.ts`, `presentation/projects.controller.ts` (modify) — contracts add `ProjectLifecycle`, `type ProjectView`, `ProjectIdParamDto`, `ProjectResponseDto` (spec → DTO; F3). Module: drop `ArchiveProject`, `RestoreProject`; **keep** `{ provide: Clock, useClass: SystemClock }`; `provide(ProjectLifecycle, [ProjectRepository, Clock])`, exported. Controller: drop the two methods, their constructor params and imports. _AC 1, 2, 3_
12. `wf/project-archiving.controller.ts` (create) — `ProjectArchivingController`: the two methods moved verbatim (decorators, error mapping, `@ApiTags('projects')`, `@Controller('projects')`). _AC 1, 2, 3_
13. `wf/archive-project.ts` (create) — `ArchiveProject(unitOfWork, callerWorkspace, projects: ProjectLifecycle, goals: GoalArchiving)`, `execute({ userId, projectId }): Promise<ProjectView>`; passes the `at` the Project half returned to the Goal half; no `Clock`. _AC 1, 3_
14. `wf/restore-project.ts` (create) — `RestoreProject`, same constructor and shape. _AC 2, 3_
15. `wf/project-archiving.module.ts` (create), `app.module.ts` (modify) — imports and `provide(…)` per spec → Workflow, **no `Clock` provider**; doc comment as `registration.module.ts`; `AppModule` imports it. _AC 1, 2_

No new error, DTO, log field or index.

## Impact

- **Contract:** paths, `operationId`s, responses unchanged; `openapi.json` and `src/generated` stay
  byte-equal (R2). Web untouched.
- **`ProjectRepository`:** gains `findForUpdate` only; its other methods and int-specs unchanged.
- **Must not change:** the Goal refusal order
  (`project_archived` first, so no `focus-plan-save` refusal test moves); repeats before any lock
  (R13); `GoalReferences.unarchivedOfProject` and the US-06-21-api impact read.
- **Setup only (IMPLEMENTATION, recorded as a mock-shape repair):** every `extends GoalRepository`
  fake gains the two methods rejecting `'unused'`: `m/goals/application/{create-goal,update-goal,update-goal-progress,get-goal,list-goals,list-goal-progress-events,count-goals-by-project}.spec.ts`,
  `test/support/{goal-transition-unit,goal-references-fakes,goal-status-unit}.ts`; every
  `ProjectRepository` fake gains `findForUpdate` rejecting `'unused'`:
  `m/projects/application/{create-project,get-project,list-projects,update-project,project-references}.spec.ts`.
- **Rows:** `goalRowsOf` is `SELECT *` and now carries `archived_with_project`; every use compares a
  snapshot or `[]` (grep), so no literal breaks.
- **Re-run, unchanged** (reach Archive / Restore through M1 or HTTP; none asserts an unarchived
  Goal after it): `create-goal.archive-race`, `goal-references.race`, focus `*.race`,
  `save-plan-changes`, `get-weekly-plan`; e2e `projects-{archive,restore}`, `focus-plan-save`,
  `workspace-revision`, `contributions-lifecycle`, `goals-progress*`, `openapi`.
- **SQL-seeded** archived Project with an unarchived Goal (`goals-archive` D-03-07 case,
  `goals-progress` `archiveProjectRow`) still runs; that state no longer arises (spec Open points).
- **Lock order:** every Goal writer locks the Project first (spec → Lock order), so the cascade's
  Project `FOR UPDATE`, then Goals `FOR UPDATE` cannot deadlock with them; `at` is read after
  every earlier holder committed.
- **For the human:** spec-review F3 (DTO re-export, not workflow-owned DTOs) and F4 ("failure
  part-way" replaces one method of a real adapter) are kept per spec.

## Patterns

- **§1 Unit of Work** — one `run` per use case, `tx` passed to each contract call, no catch (#13,
  #14); the workflow owns controller and use cases and reaches modules only through `contracts/`
  (#12–#15); raw guarded write plus history in one `tx` (#5); a repeat runs no Goal statement (#13).
- **§3 Tests** — unit with fakes, int for adapters, locks, migration (TEMP + `information_schema`),
  atomicity and races, e2e for HTTP; `test:int` then `test:e2e`.
- **§4 ADR-011/012/016** — load-then-check on the locked row before the clock and the write (#9);
  `version + 1` per transition (#5); repeat `200` with no write (#9, #13).
- **§6 Persistence** — `@map` (#1); hand-written CHECK in a `--create-only` migration with a header
  comment, three-statement deviation stated (#2); raw lock read as `findForShare` (#8).
- **§7 HTTP errors** — mapping moved verbatim, `ApiErrorException` in the workflow controller
  (#12); `openapi.e2e-spec.ts` guards drift.
- **§8 Authentication** — `SessionGuard`, `@CurrentPrincipal()` from `identity/contracts`; module
  imports `IdentityModule`, `WorkspacesModule` (#12, #15); `assertWorkspaceResource` in #9.

Searched: no helper in `src/common/` or `goals` writes a Goal set; `provide()` and `SystemClock`
reused; layout as `workflows/registration/`; no `forwardRef`; the workflow imports only
`projects`, `goals`, `workspaces`, `identity` contracts and `src/common`.

## Migration (`app`)

- `<ts>_archive_goals_with_project`, `--create-only`, edited (#2), applied locally with
  `pnpm --filter @archipelago/api exec prisma migrate dev`; the test DB migrates in `globalSetup`.
- Data effect: every Goal gets mark `false`; each unarchived Goal of an archived Project is archived
  at the Project's `archived_at` (D-06-27) with mark, `version + 1`, `updated_at = now()` (C2) and
  one `archived` transition; one statement, all Workspaces (C3). Additive; no down migration.

## Decisions

- No library or project-wide convention added; class names and placement per spec.
- **Test support (M1):** `archiveProject` / `restoreProject` move from `ProjectsTestApp` to
  `GoalsTestApp` under the same keys, wired to the workflow classes with real `ProjectLifecycle`
  (given the test's clock) and `GoalArchiving` (both also exposed); the int-specs under Impact then need no edit.
- The spec's AC-3 race rows become cases of the existing `*.archive-race.int-spec.ts` files, not
  a second copy of the same race.
- **AC-6 dates** (spec Open point), UTC Workspace, week of Monday `2026-03-09` open: Goals created
  `2026-03-02`; the Contribution to edit/delete made `2026-03-09`; Archive Project at
  `2026-03-10T10:00Z`; Restore at `2026-03-13T10:00Z`, clock stays (today `2026-03-13`).
  `2026-03-11` → `422 goal_not_active_on_date`; `2026-03-13` → `201`.

## AC → test matrix

Paths under `apps/api/`; `g/`, `p/`, `wf/` = `src/modules/goals/`, `src/modules/projects/`, `src/workflows/project-archiving/`. **update** = existing expectation changes
(TEST_FIRST writes it). Cases by letter below.

| AC         | Level   | Test file                                                                                      | Cases                                       |
| ---------- | ------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------- |
| —          | support | update `test/support/{projects-test-module,goals-test-module,goal-fixtures}.ts`                | M1                                          |
| 1–3        | unit    | `wf/{archive,restore}-project.spec.ts`                                                         | A                                           |
| 1–3        | unit    | update (move) `p/application/{archive,restore}-project.spec.ts` → `project-lifecycle.spec.ts`  | B                                           |
| 1–3        | int     | update (move) `p/application/archive-project.int-spec.ts` → `wf/project-archiving.int-spec.ts` | C                                           |
| 3          | int     | `p/infrastructure/prisma-project-repository.find-for-update.int-spec.ts`                       | N                                           |
| 1–3        | int     | `g/infrastructure/prisma-goal-repository.archive-with-project.int-spec.ts`                     | D                                           |
| 2          | int     | `g/infrastructure/prisma-goal-repository.transition.int-spec.ts` (add)                         | own Restore leaves mark `false`             |
| 3          | int     | update `g/application/update-goal.archive-race.int-spec.ts`                                    | E                                           |
| 3          | int     | update `g/application/archive-goal.archive-race.int-spec.ts`                                   | F                                           |
| 3          | int     | update `g/application/{complete,reopen}-goal.archive-race.int-spec.ts`                         | G                                           |
| 3          | int     | update `g/application/update-goal-progress.archive-race.int-spec.ts`                           | (a) archive-project: Goal `archived_at` set |
| 2, 3       | int     | update `g/application/update-goal-progress.lifecycle.int-spec.ts`                              | H                                           |
| 4          | int     | `g/infrastructure/goals-archived-with-project-migration.int-spec.ts`                           | I                                           |
| 1, 2, 3, 5 | e2e     | `test/project-archiving.e2e-spec.ts`                                                           | J                                           |
| 5          | e2e     | update `test/focus-plan-independence.e2e-spec.ts`                                              | K                                           |
| 2          | e2e     | update `test/goals-archive.e2e-spec.ts`                                                        | L                                           |
| 6          | e2e     | `test/project-archiving-refusals.e2e-spec.ts`                                                  | spec Tests "AC-6" rows; dates per Decisions |
| R2         | e2e     | `test/openapi.e2e-spec.ts` (unchanged)                                                         | passes, `openapi.json` unchanged            |

- **M1** drop `archiveProject`/`restoreProject` from the Projects app; add them (workflow),
  `projectLifecycle`, `goalArchiving` to the Goals app; `GoalRow.archived_with_project`;
  `insertGoal({ archivedWithProject?, archivedAt? })` for the backfilled shape.
- **A** no `GoalArchiving` call when `changed: false`; one `tx` for all calls; the Goal call gets
  the `at` the `ProjectLifecycle` fake returned; no `Clock` in the constructor; its error rethrown.
- **B** `ProjectLifecycle` with a recording FakeClock: order `findForUpdate` → `clock.now()` once →
  write with that instant (archive), `at` returned, `changed: true`; target held or concurrent
  opposite won → `findById` re-read, `changed: false`, no retry; unknown → `WorkspaceResourceNotFoundError`,
  foreign → `WorkspaceAccessDeniedError`, no clock read, no write. Archive and restore each.
- **C** the old cases on the workflow (version + 1, Clock instant, repeat, two concurrent archives,
  `403`/`404` unchanged rows); spec "AC-3: failure part-way" for Archive and Restore; new
  "Restore clock after lock": a tx holds `findForShare` on an archived Project at T1, Restore
  waits, clock → T2, holder ends: `restored` transitions at T2 (no Goal write can commit there).
- **D** Active + Completed archived, archived Goal skipped, other Project and Workspace untouched,
  IDs ascending; restore picks marked only; empty set → `[]`, no transition.
- **E** (a) "Edit first": `{ name: 'Jog', version: 3, archived_with_project: true }`; new (c)
  "Edit after": the workflow's transaction holds after the Project `UPDATE`, `updateGoal` waits,
  then `GoalProjectArchivedError`, row = cascade's (old name, mark).
- **F** (a) archive = "own Archive first": mark `false`, `['archived']`, then Restore Project leaves
  it archived; (a) restore: ends archived, mark `true`, `['restored', 'archived']`.
- **G** (a): `['completed', 'archived']` / `['reopened', 'archived']`, Goal archived with mark;
  new (c) "clock after lock": FakeClock T1, holder's transition at T1, Archive Project waits,
  after `waitsForLock` clock → T2, commit: Project `archived_at` and the cascade's `archived` = T2, after T1.
- **N** row of any Workspace and state, `null` unknown; a second tx's `FOR SHARE` waits (`55P03`
  with `lock_timeout`, as `find-for-share.int-spec.ts`) until the holder ends.
- **H** "archiving the Project": status kept, `archived_at` set, version + 1; "(b) after Restore
  Project": update with the re-read version 3 → version 4.
- **I** spec "AC-4" and "AC-4: real column" rows; SQL found by folder suffix.
- **J** spec Tests rows AC-1, "set = impact read", AC-2, "AC-2 + AC-4", AC-3 repeat and
  `403`/`404`/`400`/`401`, AC-5 deep-equal.
- **K** row 1 `live` `{ archived: true, project: { archived: true } }`; new row "Project restore,
  Goal archived with it", open and finalized; row 2 unchanged.
- **L** "keeps an independently archived Goal…": `kept` deep-equal, no transitions; `other` ends
  unarchived, version + 2, `['archived', 'restored']`.

No deferred manual check.

## Checks

- `pnpm --filter @archipelago/api prisma:generate`; `pnpm db:up`.
- `pnpm --filter @archipelago/api test:int`, then `test:e2e` (serially).
- `pnpm --filter @archipelago/api openapi:generate`, then `git diff --exit-code packages/api-client` (R2).
- `node scripts/pattern-check.mjs --gate`; `pnpm turbo run lint typecheck test --filter=@archipelago/api`.

## Feedback addressed

Rerun on spec v3 / spec-review v3 (clock read after the Project row lock): #8 new; #9, #11, #13–#15
changed (`ProjectLifecycle` owns `Clock` and returns `at`; workflow has none); Impact (fakes,
`ProjectRepository`); matrix A, B, C, G changed, N new. Spec-review note on the Restore variant: C.
