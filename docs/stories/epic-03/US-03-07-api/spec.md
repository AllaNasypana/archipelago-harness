---
artifact_type: specification
story: US-03-07-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T20:01:43Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-03/US-03-07-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-07-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-07-api/clarification.md, version: 1 }
---

# US-03-07-api — Archive and restore a Goal

## Summary

Two payload-free transitions of the `goals` module: `POST /goals/:id/archive` and
`POST /goals/:id/restore`. Each flips only the Goal's own archive flag (status and progress kept),
is idempotent on the target state, refuses a real change under an archived Project, and records
the time of the transition in a new Goal lifecycle history (epic §7, D-03-05) that US-03-08-api
extends and EPIC-04 later queries.

## Acceptance criteria

- **AC-1** Given my Active or Completed Goal, when I archive it, then `200` with the Goal details
  shape (D-03-17): `archived: true`, `status` and `progress` unchanged, `version` + 1, and one
  history entry `archived` holding the transition instant. _(GOAL-AC-27, GOAL-AC-30, epic §2.3
  items 1, 4, 11, §7)_
- **AC-2** Given my archived Goal whose Project is Active, when I restore it, then `200` at once
  (no confirmation) with `archived: false`, `status` and `progress` as before, `version` + 1, and
  one history entry `restored`. _(GOAL-AC-33, epic §2.3 items 6, 7, §7)_
- **AC-3** Given my Goal whose Project is archived, when I archive it (not archived) or restore it
  (archived), then `409 project_archived` and nothing changes (Goal row and history). Archiving or
  restoring a Project changes no Goal's `status` or archive flag, so a restored Project keeps an
  archived Goal archived (regression test, no code change). _(GOAL-AC-34, GOAL-AC-35, GOAL-AC-40,
  BR-009, BR-011, D-03-07, D-03-25, PRJ-AC-025, PRJ-AC-032)_
- **AC-4** Given a Goal already in the target state, whether its Project is Active or archived,
  when archive or restore is repeated, then `200` with the current Goal details, no write, no
  `version` increase, no history entry. Two concurrent opposite or equal transitions: the loser
  matches 0 rows, re-reads and answers `200` with the current Goal; it never retries.
  _(GOAL-AC-41, NFR-003 D30, ADR-016 §4, ADR-012, D-03-27, C1)_
- **AC-5** Given a Goal of another Workspace, `403 forbidden`; an unknown ID, `404 goal_not_found`;
  a non-UUID ID, `400 validation_failed`; no valid session, `401`. In every case nothing changes.
  No delete route exists. _(GOAL-AC-39, GOAL-AC-36, GOAL-AC-37, NFR-002, ADR-011)_

## Out of scope

- Complete and Reopen (US-03-08-api); the history table is created here with their kinds so that
  story adds no enum migration.
- A `goals/contracts` method or endpoint reading the history; no backfill (every existing Goal has
  been Active and not archived since `createdAt`, as no transition existed). _(D-03-05, §7, R10, R11)_
- Effects on Contributions, Progress Events, Weekly Focus, plans, Reflections (EPIC-04, 05, 06, 08;
  D-03-05, GOAL-AC-36); the tests prove only that the Goal row and its history change.
- BR-014's historical check (EPIC-04); UI dialogs and warnings (US-03-07-web); FR-020 Weekly Focus
  warning (EPIC-06).

## Design — api

### Endpoints

| Method, path (`/api/v1`)  | Auth           | Success | operationId   |
| ------------------------- | -------------- | ------- | ------------- |
| `POST /goals/:id/archive` | `SessionGuard` | `200`   | `archiveGoal` |
| `POST /goals/:id/restore` | `SessionGuard` | `200`   | `restoreGoal` |

`@HttpCode(200)`, `@ApiBearerAuth()`, tag `goals`, same Swagger decorators style as `update` (pattern 01,
US-02-05-api precedent).

### Request DTO

None: no body, no `version` (ADR-012). Path `:id` is `GoalIdParamDto` (UUID → `400`).

### Response DTO

`GoalDetailsResponseDto` unchanged (D-03-17): the D-03-15 Goal fields plus
`project: { id, name, archived }`. Same shape for a repeat.

### Errors

| Status | Code                                  | When                                                                                                                                        |
| ------ | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| 400    | `validation_failed`                   | `:id` not a UUID                                                                                                                            |
| 401    | `session_invalid` / `session_expired` | no valid session (SessionGuard)                                                                                                             |
| 403    | `forbidden`                           | Goal of another Workspace (`WorkspaceAccessDeniedError`), one `warn` from the helper                                                        |
| 404    | `goal_not_found`                      | unknown ID (`WorkspaceResourceNotFoundError`)                                                                                               |
| 409    | `project_archived`                    | a real transition (archive of a non-archived, restore of an archived Goal) under an archived Project (`GoalProjectArchivedError`, existing) |

No new domain error, no `stale_write`, no `goal_archived`. Controller maps as `update` does;
`@ApiConflictResponse` documents `project_archived`.

### Authorization

Any signed-in user, own Workspace only: load the Goal by ID, then `assertWorkspaceResource` with
`resourceType: 'goal'` (404 → 403 → continue) inside the Unit of Work, before any change (ADR-011).

### Domain rules and use cases

Module `goals` owns both. `ArchiveGoal` and `RestoreGoal` (`application/`), each one
`UnitOfWork.run`; constructor `(UnitOfWork, CallerWorkspace, GoalRepository, ProjectReferences, Clock)`;
`execute({ userId, goalId }): Promise<GoalDetailsView>`. Order of checks (C1):

1. `callerWorkspace.of`; `goals.findById`; `assertWorkspaceResource` (404 / 403).
2. Target state already reached (archive: `archived`; restore: `!archived`) → return the Goal with
   `projectReferences.summaryOf` as `project` (`200`, no lock, no write; D-03-27).
3. `projectReferences.lockOfChild({ projectId, caller }, tx)` (`FOR SHARE`; D-03-14, R3). `archived`
   → `GoalProjectArchivedError`. A concurrent Archive Project waits for the commit, or the
   transition sees it archived and refuses; a Goal never changes under a Project archived before it.
4. `goals.archive(id, clock.now(), tx)` / `goals.restore(id, clock.now(), tx)`; one instant for
   `archived_at` and the history entry (ADR-006).
5. `null` (0 rows: a concurrent transition won) → `goals.findById` again and return that Goal with
   `summaryOf` (`200`, no retry). A row → return it with `summaryOf`.

Status and Archived stay independent (BR-010): neither write touches `status`, `progress` or
`deadline`. Nothing in this story edits `projects`, `contributions` or any other module's data
(epic §7 cross-module).

### Persistence

`GoalRepository` port (extend; names are signatures, bodies are the implementor's):

- `archive(id: string, at: Date, tx): Promise<GoalView | null>`
- `restore(id: string, at: Date, tx): Promise<GoalView | null>`

Each is one conditional raw `UPDATE app.goals SET archived_at = $at | NULL, updated_at = now(),
version = version + 1 WHERE id = $id AND archived_at IS NULL | IS NOT NULL RETURNING …` (same
column list and `to_char(deadline)` as `update`; pattern 06). Only when a row is returned the adapter
inserts the history row (same `tx`, same instant, `workspace_id` from the returned row). 0 rows →
`null`, no history. No pre-read inside the adapter.

Prisma (`schema.prisma`, `app` schema), new migration after `20261202215027_add_goals`:

| Change                    | Detail                                                                                                                                                                                                                                                                                     |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Goal` unique             | `@@unique([id, workspaceId], map: "goals_id_workspace_id_key")` — target of the composite FK (ADR-011)                                                                                                                                                                                     |
| enum `GoalTransitionKind` | `@@map("goal_transition_kind")`: `completed`, `reopened`, `archived`, `restored` (epic §7 lists all four)                                                                                                                                                                                  |
| model `GoalTransition`    | `@@map("goal_transitions")`: `id` uuid `uuidv7()` (ADR-005); `workspaceId` uuid NOT NULL → `workspaces` (Restrict); `goalId` uuid NOT NULL; `kind` enum; `occurredAt` `@map("occurred_at") @db.Timestamptz(3)` NOT NULL (no default: the `Clock` supplies it); `createdAt` default `now()` |
| Composite FK              | `(goal_id, workspace_id)` → `goals(id, workspace_id)` ON DELETE RESTRICT (ADR-011)                                                                                                                                                                                                         |
| Index                     | `(goal_id, occurred_at)` — EPIC-04 asks "Active and not archived during part of a date" per Goal; `workspace_id` index not needed yet                                                                                                                                                      |

Append-only: no update or delete path. Migration is additive only, no data change.

### Module wiring

`GoalsModule`: add `{ provide: Clock, useClass: SystemClock }` (as `ProjectsModule`), and
`provide(ArchiveGoal, [UnitOfWork, CallerWorkspace, GoalRepository, ProjectReferences, Clock])`,
same for `RestoreGoal`; `GoalsController` takes both.

### Side effects

None: no outbox event, no email. History is written in the transition's transaction.

### Shared vectors

None: no input rule a web form mirrors (ADR-004 does not apply).

## Open points

- Tests for TEST_FIRST/PLANNING (patterns 03): e2e per AC (`test/goals-archive.e2e-spec.ts`, shape of
  `projects-archive.e2e-spec.ts`; 401, 400, 403, 404, 409, repeat); integration: archive/restore
  transition writes exactly one history row with equal `archived_at`/`occurred_at`, a repeat none;
  concurrent Archive Project vs Archive/Restore Goal (mirror `update-goal.archive-race.int-spec.ts`);
  concurrent Archive vs Restore of one Goal; cross-Workspace `403` per route; Project archive/restore
  leaves Goals untouched; composite FK rejects a mismatched `workspace_id`.
- `risk: normal` kept; the migration is additive (new table, unique index on `goals`). AGENTS.md §7
  asks for review of database migrations: the plan lists it so REVIEW checks it.
- Existing `GoalView` is reused; `updated_at = now()` in SQL is an audit column (ADR-006), the rule
  instant is `Clock`.
