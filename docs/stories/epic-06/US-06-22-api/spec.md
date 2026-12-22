---
artifact_type: specification
story: US-06-22-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-19T20:43:48Z
produced_by: spec-writer
risk: high
inputs:
  - { path: docs/stories/epic-06/US-06-22-api/story.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-22-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-22-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-12-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-19T19:47:15Z, from: SPEC_REVIEW, key: changes_required }
  - {
      at: 2026-12-19T20:40:49Z,
      from: HUMAN_ACCEPTANCE,
      comment: 'спочатку взяти блокування рядка проєкту (наприклад, SELECT … FOR UPDATE у ProjectLifecycle), і лише після цього читати годинник, зберігаючи один at для проєкту й цілей',
    }
---

# US-06-22-api — Archive a Project with its Goals and restore them together

## Summary

Archive and Restore Project move from the `projects` module into the workflow
`workflows/project-archiving/` (module map, planned), which archives the Project and every Goal of it
not archived yet, or restores the Project and exactly the Goals marked as archived with it, in one
Unit of Work (BR-009 D43, PRJ-BR-013, PRJ-BR-018). A new column `goals.archived_with_project` (C1)
carries the mark; a migration backfills the Goals of Projects already archived (D-06-27, C2, C3).
Routes, `operationId`s and the response stay as they are (R2); plans, Contributions and Progress
Events are untouched (R8).

## Acceptance criteria

- **AC-1** Given an Active Project with an Active Goal, a Completed Goal and a Goal archived on its
  own, when `POST /projects/:id/archive` succeeds, then the answer is `200` with the archived
  Project; the Active and Completed Goals have `archived_at` = the Project's `archived_at`, the
  mark set, `version + 1`, status and progress unchanged, and one `archived` transition each at
  that instant; the Goal archived before keeps every column (mark `false`) and gets no transition.
  _(PRJ-AC-025, PRJ-BR-013, BR-009 D43, D-06-29, UF-04, EPIC-02 §7, EPIC-03 §2.3.9, §7, R3, R4)_
- **AC-2** Given a Project archived with its Goals and a Goal of it archived on its own before,
  when `POST /projects/:id/restore` succeeds, then `200` with the Active Project; exactly the
  marked Goals have `archived_at` cleared, the mark cleared, `version + 1`, status and progress
  unchanged and one `restored` transition each at the restore instant; the Goal archived before
  stays archived with no change and no transition. _(PRJ-AC-032, PRJ-BR-018, GOAL-AC-35, BR-011,
  FR-015, UF-06, EPIC-03 §2.3.10, D-02-03 superseded by D-06-29, R11)_
- **AC-3** Atomic and repeat-safe: a failure while the Goals are written leaves the Project and
  every Goal and transition row as before and the error is rethrown unchanged; an Edit Goal or a
  Goal's own Archive Goal that holds the Project lock (`lockOfChild`) commits first and the cascade
  sees its result (the edited Goal is archived with its edit; the Goal archived on its own is
  skipped, mark `false`); an Edit Goal that comes after the Project row lock waits, then is refused
  `409 project_archived` (`GoalProjectArchivedError`) and leaves the Goal as the cascade wrote it; a
  repeated Archive or Restore answers `200` with the current Project and writes nothing (no Goal,
  transition or `version` change); another Workspace's Project is `403 forbidden`, an unknown one `404 project_not_found`, both changing nothing.
  The instant `at` is read once, after the Project row is locked: the Project's `archived_at` and
  every cascade transition carry it, and it is not earlier than the `occurred_at` of a Goal
  transition committed by a writer that held the Project lock first.
  _(PRJ-AC-025, EPIC-02 §9, PRJ-AC-036, NFR-002, NFR-003, ADR-016 §4, ADR-012, ADR-011, R5, R12)_
- **AC-4** Given, before the migration, an archived Project with an Active and a Completed Goal not
  archived and a Goal archived on its own, and an Active Project with an Active Goal, then after it
  the two Goals of the archived Project have `archived_at` = the Project's `archived_at`, the mark,
  `version + 1`, `updated_at` = migration time and one `archived` transition at the Project's
  `archived_at`; every other Goal row and transition is unchanged; every existing Goal not
  backfilled has the mark `false`. _(BR-009 D43, BR-014 D23, D-06-27, C1, C2, C3, R9)_
- **AC-5** After Archive and after Restore, Contributions, Progress Events and stored plans are
  deep-equal to before; the US-06-12-api independence checks follow the new rule: after Project
  archive Goal A shows `archived: true` and `project.archived: true`; after Project restore of a
  Goal A archived with Project A it shows `archived: false` and `project.archived: false`; a Goal A
  archived on its own before stays `archived: true`. _(PRJ-AC-028, PRJ-AC-034, PRJ-AC-041,
  PRJ-BR-020, GOAL-AC-36, D-02-04, D-06-02, R8)_
- **AC-6** Given a Goal archived with its Project, one Active (progress 100) and one Completed:
  a change answers `409 project_archived` and changes nothing (D-06-28) — for either Goal Restore
  Goal, Edit (`PATCH /goals/:id`) and Progress (`PATCH /goals/:id/progress`, open week); Complete
  of the Active one; Reopen of the Completed one; a Contribution add, edit or delete on the Active
  one (`lockForNew` / `lockForExisting`, Project first). A transition whose target the Goal
  already holds answers `200` with the Goal and no change, before any Project lock (ADR-016 §4,
  D-03-27; `archive-goal.ts`, `complete-goal.ts`, `reopen-goal.ts`): Archive Goal of either (R13),
  Complete of the Completed one, Reopen of the Active one. After Restore Project, a Contribution
  dated wholly inside the archived period answers `422 goal_not_active_on_date`, one dated on the restore day is accepted. _(BR-011, BR-014 D23,
  GOAL-AC-34, EPIC-03 §2.4, D-06-28, R6, R7, R13; D-03-07 binds a Goal not archived, a state D43
  removes)_

## Out of scope

- FR-015 confirmation text, Goal count and affected weeks; PRJ-AC-024 (Cancel): the impact read
  US-06-21-api (unchanged; it must agree with the cascade set, see Tests) and US-06-22-web.
- Needs Review of a plan with an inactive Goal: US-06-20-api; EPIC-06 §7/§8 "existing plans keep
  their Goals, nothing is rebuilt" is met by AC-5 (no plan write).
- Telling a Goal archived with its Project apart in a read, and the design README note
  (EPIC-03 Goals List): US-06-23-api, US-06-23-web. No response DTO exposes the mark here.
- New transition kinds, a change to `wasEligibleDuring` (C1, R7); week rows and `assertOpen` (R10).
- Changing paths, `operationId`s, tags or `ProjectResponseDto` (R2); the web BFF and client.
- `module-map.md` row `delivered`, pattern promotion: HUMAN_ACCEPTANCE.

## Design — api

### Endpoints

| Method, path (`/api/v1`)      | Auth                   | Success                    | Owner                                        |
| ----------------------------- | ---------------------- | -------------------------- | -------------------------------------------- |
| `POST /projects/{id}/archive` | `SessionGuard`, Bearer | `200` `ProjectResponseDto` | `ProjectArchivingController.archive` (moved) |
| `POST /projects/{id}/restore` | `SessionGuard`, Bearer | `200` `ProjectResponseDto` | `ProjectArchivingController.restore` (moved) |

Kept verbatim from `ProjectsController` (`projects/presentation/projects.controller.ts`):
`@ApiTags('projects')`, `@Controller('projects')`, `@HttpCode(200)`, `operationId`
`archiveProject` / `restoreProject`, the `@Api…Response` decorators and their descriptions, the
error mapping. Both methods and the `ArchiveProject` / `RestoreProject` use cases leave
`projects`; its `Clock` provider stays, for `ProjectLifecycle`. `generate-openapi.ts`
sorts every object key (`sortKeys`); the only order-bearing arrays are per-operation `tags` and
the empty top-level `tags`, so `openapi.json` and the generated client stay byte-equal.

### Request / response DTO

- Path: `ProjectIdParamDto` (`id`, `@IsUUID()`); no body (an unknown body is ignored as today).
- Response: `ProjectResponseDto` (D-02-10). Both DTOs are re-exported from `projects/contracts`
  (precedent: `identity/contracts` and `weeks/contracts` re-export `presentation/` items). A
  deviation from pattern 01's "a workflow owns its DTOs": D-02-10 fixes one Project shape, and a
  workflow-owned copy would add or rename the schema and its `$ref` (R2).

### Errors (ADR-008)

| Status | Code                                  | When                                                        |
| ------ | ------------------------------------- | ----------------------------------------------------------- |
| `400`  | `validation_failed`                   | `id` not a UUID (`fieldErrors.id: ['is_uuid']`)             |
| `401`  | `session_invalid` / `session_expired` | guard, as today                                             |
| `403`  | `forbidden`                           | `WorkspaceAccessDeniedError` (Project of another Workspace) |
| `404`  | `project_not_found`                   | `WorkspaceResourceNotFoundError`                            |

No new code. Archive or Restore has no refusal of its own: a repeat is `200` (ADR-016 §4).

### Authorization

`CallerWorkspace.of` then load-then-check of the Project by ID through the `projects` contract,
inside the Unit of Work, before any write (ADR-011, pattern 08); the `warn` line of the helper on
`403`. The Goal operations filter by `project_id` **and** `workspace_id` of the caller (R12).

### Workflow `workflows/project-archiving/`

| File                                  | Role                                                                                                                                         |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `project-archiving.module.ts`         | imports `DatabaseModule`, `IdentityModule`, `WorkspacesModule`, `ProjectsModule`, `GoalsModule`; `provide(...)` wiring; added to `AppModule` |
| `project-archiving.controller.ts`     | the two moved routes                                                                                                                         |
| `archive-project.ts` `ArchiveProject` | `execute({ userId, projectId }): Promise<ProjectView>`                                                                                       |
| `restore-project.ts` `RestoreProject` | `execute({ userId, projectId }): Promise<ProjectView>`                                                                                       |

Use case, in one `UnitOfWork.run` (pattern 01, AGENTS §3.9): `CallerWorkspace.of` →
`ProjectLifecycle.archive` (or `restore`), which locks the Project row, then reads `at` → only when
it reports `changed`, `GoalArchiving.archiveWithProject` (or `restoreWithProject`) with the `at` it
returned → return the Project. The workflow reads no `Clock`; `ProjectLifecycle` does, after the
lock (`Clock` → `SystemClock` in `ProjectsModule`, not `ProjectArchivingModule`). No `forwardRef`;
`goals` → `projects` stays the only module edge; neither module imports the workflow.

### Contract operations

New classes in `application/`, exported from `contracts/` and added to the module's `exports`
(`ProjectsModule`: `ProjectLifecycle`; `GoalsModule`: `GoalArchiving`); `ProjectView` is
exported from `projects/contracts` as a type.

- `ProjectLifecycle` is built with `ProjectRepository` and `Clock`.
- `ProjectLifecycle.archive(ref: { projectId; caller }, tx): Promise<{ project: ProjectView; changed: boolean; at: Date }>`
  — in order: `ProjectRepository.findForUpdate(id)` + `assertWorkspaceResource` (load-then-check
  on the locked row; `404` / `403` before any clock read or write); `at = clock.now()` once;
  `ProjectRepository.archive(id, at)`; `null` → re-read in `tx`, `changed: false` (pattern 01).
- `ProjectLifecycle.restore(ref, tx)` — same steps and shape, `ProjectRepository.restore(id)`;
  `at` is returned for the Goal half only.
- `GoalArchiving.archiveWithProject(ref: { projectId; caller }, at: Date, tx): Promise<string[]>`
  — `GoalRepository.archiveWithProject(projectId, workspaceId, at)`; the IDs changed.
- `GoalArchiving.restoreWithProject(ref, at, tx): Promise<string[]>` — `GoalRepository.restoreWithProject`.

`GoalReferences.unarchivedOfProject` is not reused: it answers `[]` once the Project is archived
(`goal-references.ts`).

### Domain rules (owner: `goals` for the Goal half, `projects` for the Project half)

| Rule                                                                                                                      | IDs                     |
| ------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| Archive cascades to Goals with `archived_at IS NULL` (Active or Completed) of that Project and Workspace                  | D43, PRJ-BR-013, R4     |
| A cascaded Goal: `archived_at = at`, mark `true`, `version + 1`, `updated_at = now()`, `archived` transition at `at`      | R4, ADR-012, EPIC-03 §7 |
| Restore selects `archived_with_project = true` only; clears `archived_at` and the mark, `version + 1`, `restored` at `at` | PRJ-BR-018, R11         |
| Status and progress never written                                                                                         | PRJ-AC-025, PRJ-AC-032  |
| Repeat (project write matched no row) → no Goal statement runs                                                            | ADR-016 §4, R5          |
| Goal's own `archive` leaves the mark `false`; its own `restore` also sets it `false` (keeps the CHECK below true)         | C1                      |
| Refusals under an archived Project unchanged: `project_archived` first                                                    | D-06-28, R6, R13        |

**Lock order (R3).** The Project row `SELECT … FOR UPDATE` first: it waits for every `FOR SHARE`
holder, and every later holder waits for the cascade's commit. Then the clock, then the Project's
conditional `UPDATE`, then the Goals. So `at` is read after every earlier Goal writer committed,
and the history `wasEligibleDuring` replays stays in time order. No deadlock: every Goal writer
locks the Project before the Goal, the same order: `lockOfChild` in `archive-goal.ts` and
`restore-goal.ts`, `GoalReferences.lockForPlan` (Projects then Goals, ascending) and
`GoalReferences` private `lock` (Contributions). The Goal set is read after the Project lock
(READ COMMITTED, so a Goal archived on its own by a writer that held the lock is seen and skipped);
the Goal statement locks the set in ascending `id` (`SELECT … ORDER BY id FOR UPDATE` subquery) and
writes it with one `UPDATE … RETURNING`, then one `INSERT` of the transitions for the returned rows.
No week row is touched (R10).

### Persistence (`app` schema)

| Change                                                     | Detail                                                                                                |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `Goal.archivedWithProject`                                 | `Boolean @default(false) @map("archived_with_project")`; `goals`-owned (C1)                           |
| CHECK `goals_archived_with_project_check`                  | `NOT archived_with_project OR archived_at IS NOT NULL`; hand-written (pattern 06), header comment why |
| `ProjectRepository.findForUpdate`                          | `findById`'s shape, by ID only; raw `SELECT … FOR UPDATE` (`findForShare` form)                       |
| `GoalRepository.archiveWithProject` / `restoreWithProject` | raw SQL as above (pattern 01 raw-transition form), `Promise<string[]>`                                |
| Migration `<ts>_archive_goals_with_project`                | `--create-only`, statements in this order:                                                            |

1. `ALTER TABLE goals ADD COLUMN archived_with_project boolean NOT NULL DEFAULT false`.
2. `ADD CONSTRAINT goals_archived_with_project_check`.
3. Backfill, one statement `WITH backfilled AS (UPDATE goals … FROM projects … RETURNING …) INSERT
INTO goal_transitions … SELECT … FROM backfilled`, so it is atomic however Migrate runs the file
   (C3), where the Project's `archived_at IS NOT NULL` and the
   Goal's `archived_at IS NULL`: `archived_at` = Project `archived_at` (D-06-27), mark `true`,
   `version + 1`, `updated_at = now()` (C2); one transition each (`archived`, `occurred_at` = Project `archived_at`).

Deviation from pattern 06's three statements, stated in the header: every existing row's value is
the constant `false`, and no `ALTER` may follow a row write — the deferred
`goals_bump_workspace_revision` / `goal_transitions_bump_workspace_revision` triggers leave pending
events that refuse a later `ALTER` (pattern 03, US-05-13-api). The default is kept: inserts that do
not name the column (`PrismaGoalRepository.create` raw `INSERT INTO app.goals`, `insertGoal` in
`test/support/goal-fixtures.ts`) get `false`. One transaction over all Workspaces is allowed (C3);
each touched Workspace's revision rises once at commit. No new index: the set is read by
`project_id` within one Project.

### Side effects

None: no outbox event, no email. The deferred revision triggers on `projects`, `goals`,
`goal_transitions` raise the caller's Workspace revision at commit (pattern 06).

### Shared vectors

None: no validation rule is added.

## Tests

- **AC-1** (e2e): `200`; each cascaded Goal per AC-1 (`archived_at` from FakeClock, mark, `version + 1`, status, progress, one `archived` in `goalTransitionsOf`); the Goal archived before deep-equal, no transition
- **AC-1: set = impact read** (e2e): `goalCount` of `GET /focus/impact/project-archive/{id}` before Archive = Goals changed
- **AC-2** (e2e): `200` `status: active`; marked Goals per AC-2, one `restored` each; the Goal archived before deep-equal, no transition
- **AC-2 + AC-4: backfilled shape** (e2e): a Goal seeded as the backfill leaves it (mark, Project's `archived_at`, `archived` transition) comes back with Restore
- **AC-3: repeat Archive, repeat Restore** (e2e): `200` current Project; Project, Goal, transition rows deep-equal
- **AC-3: `403`, `404`, `400`, `401`** (e2e): the Errors rows; the foreign Project's Goals deep-equal; one `warn` on `403`
- **AC-3: failure part-way** (int): real adapters, `archiveWithProject` (then `restoreWithProject`) rejecting via `Object.assign`, as `workflows/registration/register-account.int-spec.ts`: same error; Project, Goals, transitions deep-equal
- **AC-3: Edit first** (int): `UpdateGoal` holding `lockOfChild` commits first; the cascade then archives that Goal with the edited name, mark `true`, `version` + 2 from the seed
- **AC-3: own Archive first** (int): `ArchiveGoal` holding `lockOfChild` commits first; the cascade skips it (mark `false`, one `archived` transition only); Restore Project leaves it archived
- **AC-3: Edit after** (int): `UpdateGoal` started after the cascade's Project lock waits, then throws `GoalProjectArchivedError`; the Goal row is what the cascade wrote (old name, mark `true`)
- **AC-3: clock after lock** (int): a Reopen (then a Complete) holds `lockOfChild` at FakeClock T1; Archive Project starts and blocks; clock → T2; the writer commits: Project `archived_at` and the cascade's `archived` transitions = T2, after the writer's transition at T1. Restore Project against a holder the same way: `restored` at T2
- **AC-3: lifecycle order** (unit, `ProjectLifecycle`): `findForUpdate` → `clock.now()` → write with that instant, `at` returned; unknown / foreign: rejected with no clock read and no write; repeat: re-read, `changed: false`
- **AC-3: use-case order** (unit): fakes: no `GoalArchiving` call when `changed: false`; one `tx` for all calls; the Goal call gets the `at` the Project half returned; no `Clock` in the workflow
- **`findForUpdate`** (int): returns the row of any Workspace and state, `null` for an unknown ID; a second transaction's `FOR SHARE` waits until the holder ends
- **AC-4** (int): committed `migration.sql` on `TEMP` `projects`, `goals`, `goal_transitions` (pattern 06), `goals` and `goal_transitions` with a deferred constraint trigger so an `ALTER` after a write fails: rows per AC-4
- **AC-4: real column** (int): `information_schema`: boolean, NOT NULL, default `false`; the CHECK refuses mark `true` with `archived_at` NULL
- **AC-5** (e2e): `contributionFullRowsOf`, `progressEventFullRowsOf`, `planFullRowsOf` deep-equal across Archive and Restore
- **AC-5: independence row 1** (e2e): `focus-plan-independence.e2e-spec.ts` row "Project archive", open and finalized: `live` becomes `{ archived: true, project: { archived: true } }`; stored plan equal
- **AC-5: independence row 2** (e2e): row "Project restore" (Goal A archived on its own, then Project A): unchanged, `live` `{ archived: true, project: { archived: false } }`
- **AC-5: independence new row** (e2e): new row "Project restore, Goal archived with it", open and finalized: setup `POST /projects/A/archive`; operation `POST /projects/A/restore`; `live` `{ archived: false, project: { archived: false } }`; stored plan equal
- **AC-6: refusals** (e2e): `it.each` over the AC-6 changes (Active: Restore Goal, Edit, Progress, Complete, Contribution add / edit / delete of one made before Archive Project; Completed: Restore Goal, Edit, Progress, Reopen): `409 project_archived`; Goal row, its transitions and Contribution rows deep-equal
- **AC-6: repeats** (e2e): Archive Goal of both, Complete of the Completed one, Reopen of the Active one: `200` with the Goal; Goal row and transitions deep-equal
- **AC-6: BR-014** (e2e): after Restore Project, a date inside the archived period `422 goal_not_active_on_date`; the restore day `201`
- **R2** (e2e): `test/openapi.e2e-spec.ts` passes with `openapi.json` unchanged
- **Own Restore clears the mark** (int): `PrismaGoalRepository.restore` leaves `archived_with_project = false`

## Open points

- Existing tests the new rule makes wrong (Archive/Restore Project that expect an unarchived Goal,
  imports of the removed `projects` use cases, `test/support/projects-test-module.ts`, the
  `*.archive-race.int-spec.ts` files racing `archiveProject.execute`): PLANNING lists them as
  Changes from context.md "Existing code"; this spec does not enumerate them.
- AC-6 "dated wholly inside the period" needs an archive and a restore on different days
  (FakeClock moves between them); PLANNING picks the dates.
- Fixtures that seed an archived Project with an unarchived Goal by SQL still run; that state no
  longer arises in production and is not refused by the database.

## Feedback addressed

- **HUMAN_ACCEPTANCE comment** (lock the Project row first, then read the clock, one `at`): v2
  read `at` in the workflow before the Project half, so a Goal transition that held
  `lockOfChild` could commit later than the cascade's `archived_at`. Now `ProjectLifecycle`
  locks the row (`ProjectRepository.findForUpdate`, new), checks it, then reads `at` and returns
  it; the workflow passes it to the Goal half. Changed: AC-3, Workflow, Contract operations, Lock
  order, Persistence, Tests rows "AC-3: …" and "`findForUpdate`". `review.md` N1 (non-blocking) needs no spec change.
