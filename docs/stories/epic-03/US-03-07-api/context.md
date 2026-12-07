---
artifact_type: context
story: US-03-07-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T19:54:22Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-07-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: f7a2f45b7440 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 876a4643c716 }
  - { path: apps/api/docs/patterns/06-persistence-logging.md, commit: b3a60a5069d8 }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 69b342d1171d }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 8ec7c99ebc6d }
  - { path: docs/architecture/module-map.md, commit: 692015888890 }
---

# US-03-07-api — Context

## Story in one line

Two payload-free state transitions of the `goals` module — Archive and Restore a Goal of the
caller's Workspace — that flip only the Goal's own archive flag (status and progress kept), are
idempotent on the target state, refuse Restore under an archived Project, and start the Goal
lifecycle history (time of every transition) that US-03-08-api extends and EPIC-04 queries.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-009

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status/flags or Weekly Focus; restore is immediate and does not restore archived Goals.

#### BR-010 (first sentence)

> - **Rule:** Status (Active/Completed) and Archived are independent.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### BR-014 (what the lifecycle history must later answer)

> - **Rule:** Current Goal Active (not Completed, not Archived) and current Project Active; target week unfinalized; for dates on/after Goal creation the Goal must have been Active and not archived during part of that date; for dates before Goal creation the historical check is waived (approved exception).

> - **Rule (cont., D23):** The historical check reads only the Goal's own state. The Project must be Active now; periods in which the Project was archived in the past are not checked and no Project archive history is kept for this rule.

#### FR-020

> - **Acceptance criteria:** Archive Active or Completed Goal with confirmation; Goal stays in current Weekly Focus with an Archived warning; Restore blocked while Project archived.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

### docs/epics/EPIC-03_Goals_Management.md

#### §2.3 Archive and Restore (items 1, 4, 6–9, 11, 12)

> 1. Either an Active or Completed Goal may be archived; archive state is independent of completion status.

> 4. Archive preserves Goal status, progress, Contributions, Progress Events, Weekly Focus membership and finalized history.

> 6. Restore Goal is immediate (no confirmation); no success notification is shown (BRD FR-049).
> 7. Restore preserves the Goal's previous Active/Completed status and progress.
> 8. Restore Goal is prohibited while its parent Project is archived. Restore the Project first.
> 9. Restoring a Project does not automatically restore Goals that were independently archived.

> 11. Archiving or restoring a Goal never modifies finalized Contributions, Progress Events, weekly plans or Reflections.
> 12. Delete Goal is not offered in the UI or public MVP API.

#### §2.4 Archived parent

> - An archived parent Project prevents editing Goal metadata, adding Contributions, updating progress, completing, reopening or restoring the Goal while the parent remains archived. The child's own status and archive flag are unchanged.

#### GF-07 step 3, GF-08 steps 3–4

> 3. Cancel leaves state unchanged; confirm sets archive flag.

> 3. Restore immediately, without a success toast; previous status and progress remain.
> 4. If parent Project is Archived, disable/block Restore Goal and direct user to Restore Project first.

#### GOAL-AC-27, 30, 33–37

> - **GOAL-AC-27:** Both Active and Completed Goals may be archived.

> - **GOAL-AC-30:** Archive preserves the underlying Active/Completed status and progress.

> - **GOAL-AC-33:** Restore Goal requires no confirmation, shows no success notification (BRD FR-049) and preserves status/progress.
> - **GOAL-AC-34:** Restore Goal is prohibited while the parent Project is archived.
> - **GOAL-AC-35:** Restoring Project never automatically restores independently archived Goals.
> - **GOAL-AC-36:** Archive, Restore, Complete and Reopen do not rewrite finalized Contributions, Progress Events, weekly plan versions or Reflections.
> - **GOAL-AC-37:** Delete Goal is absent from the MVP UI and public API.

#### GOAL-AC-39–41

> - **GOAL-AC-39:** Every read and mutation is authorized for the correct Workspace; cross-Workspace access is rejected.
> - **GOAL-AC-40:** Backend rejects mutations prohibited by Goal or parent Project state even if a client bypasses UI restrictions.
> - **GOAL-AC-41:** Duplicate submissions and concurrent name collisions do not create duplicate Goals.

#### §7 Goal lifecycle history

> - **Goal lifecycle history (contract for EPIC-04):** Contribution eligibility needs to know whether a Goal was Active and not Archived during part of a past date (BRD BR-014, EPIC-04 §3). The Goals module therefore keeps the time of every Complete, Reopen, Archive and Restore transition and answers that question through its `contracts/`; other modules never read Goal tables. Recording starts with the first transition story of this epic, so no history is missing when EPIC-04 arrives. The storage design is an engineering choice.

#### §7 Cross-module coordination

> - **Cross-module coordination:** honor the established modular-monolith contracts and preserve historical data; do not directly mutate other modules' historical records during Goal transitions.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-AC-025

> - **PRJ-AC-025:** Archiving preserves Goal statuses and each Goal's own archive flag.

#### PRJ-AC-032

> - **PRJ-AC-032:** Restore does not change individual Goal states or automatically change Weekly Focus.

### docs/adr/ADR-016-idempotent-mutations.md

#### §4 State transitions — the target state

> - A transition whose target state is already reached is a **success**: `200` with the current
>   resource, no change, no `version` increment, no outbox event or other side effect. This holds
>   for Archive, Restore, Complete, Reopen and **Finalize** (EPIC-08 D23, WR-AC-30).
> - A transition that is not allowed from the current state (Complete an archived Goal, a mutation
>   in a finalized week) stays a `409` with the resource's own code.
> - The adapter still writes conditionally (`WHERE … AND archived_at IS NULL`); zero rows leads to a
>   re-read that decides between the two cases above.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Column

> A Goal has one `version` for its metadata, status, archive flag and
> progress.

#### Decision — State transitions without a payload

> - **State transitions without a payload** (archive, restore, complete, reopen) do not take
>   `version`. Their conditional write checks the state they start from (`WHERE … AND archived_at IS
NULL`) and increments `version`. A transition whose target state is already reached is a
>   success with the current resource and no change; one that is not allowed from the current state
>   is a `409` with the resource's own code, named in that story's spec (ADR-016 §4; amended
>   2026-11-25).

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — Ownership column

> - **Ownership column.** Every table that holds Workspace data carries `workspace_id uuid NOT NULL`
>   with a foreign key to `app.workspaces` — child tables too (a Goal, a Contribution, a Progress
>   Event, a plan version, a Reflection), not only the root of an aggregate. A child's
>   `workspace_id` equals its parent's; where both tables belong to one module this is enforced by a
>   composite foreign key `(parent_id, workspace_id)`. Indexes and unique constraints that scope by
>   Workspace start with `workspace_id`.

#### Decision — single resource by ID

> - **A single resource by ID** is loaded by ID, then checked:
>   1. no row → `404 <resource>_not_found`;
>   2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
>   3. otherwise the use case continues.

> A write uses the same load-then-check inside its
> transaction before it changes anything.

#### Decision — Tests

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its
>   resources as a user of another Workspace and expects `403`, and lists them and expects an empty
>   result.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — Instants and "now"

> - **Instants** (a moment: created, expires, next attempt): PostgreSQL `timestamptz`
>   (`@db.Timestamptz(3)` in Prisma), JavaScript `Date` in code, ISO 8601 UTC with milliseconds and
>   `Z` on the wire (`2026-11-12T16:19:01.000Z`). All arithmetic and comparisons are in UTC.

> - **"Now"** comes from an injectable `Clock` port (`now(): Date`) in `src/common/`; domain and
>   application code never call `new Date()` / `Date.now()` directly, so tests control time. The
>   first story that needs it adds it.
> - **Database "now"**: a column default `now()` is allowed for audit timestamps (`created_at`,
>   `updated_at`); rule decisions (expiry, eligibility) use the `Clock`.

### docs/adr/ADR-005-id-strategy.md

#### Decision — primary key

> - Every `app` table's primary key is `id uuid` with default `uuidv7()`; in Prisma:
>   `id String @id @default(dbgenerated("uuidv7()")) @db.Uuid`.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status → code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

### docs/stories/epic-03/decisions.md

#### D-03-05 — What Goal states do to data of later epics

> - **Decision:** EPIC-03 delivers the Goal's own record and its lifecycle history, and tests that
>   Create, Edit, Archive, Restore, Complete and Reopen change only them. The rest is delivered and
>   tested by the epics that own that data, once it exists:
>   - Contributions blocked for a Completed or Archived Goal and for a Goal of an Archived Project
>     (GOAL-AC-25, 29, BR-014) → EPIC-04; the Goal lifecycle history starts recording with
>     US-03-07-api (Archive, Restore) and US-03-08-api (Complete, Reopen); the contract method that
>     answers "was the Goal Active and not archived during part of this date" is added by the
>     EPIC-04 story that needs it (epic §7).

> - Lifecycle actions never rewrite finalized Contributions, Progress Events, plan versions or
>   Reflections (GOAL-AC-36) → EPIC-04, 05, 06, 08.

#### D-03-07 — Archiving a Goal whose Project is archived (OPEN)

> - **Question:** BR-011 and epic §2.4 list what an archived Project blocks for its Goals — edit,
>   complete, reopen, restore, progress, Contributions — and do not list Archive. The approved
>   mockup shows no actions on a Goal of an archived Project (design README → EPIC-03 "Archived
>   parent"). May the api archive such a Goal?
>   - (a) **Recommended:** no: `409 project_archived`, like every other change of a Goal under an
>     archived Project; the UI and the api agree.
>   - (b) Yes: archiving is allowed (the rules do not forbid it); only the UI offers no action.

#### D-03-14 — Creating under a Project that is being archived

> - **Decision:** The `projects` contract method that `goals` uses to resolve the parent Project
>   reads the Project row `FOR SHARE` inside the caller's Unit of Work. A concurrent Archive
>   Project then either waits for the Goal to commit, or the create waits for the archive and
>   answers `409 project_archived`; a Goal is never committed under a Project archived before it
>   (BR-009, GOAL-AC-40, NFR-003). An integration test proves the order. Whether the later Goal
>   mutations that depend on the Project's state (BR-011) use the same locking read is asked at
>   their own CLARIFICATION.

#### D-03-15 — Goal response shape

> - **Decision:** A Goal in an API response is `{ id, projectId, name (stored form), description:
string | null, priority: "P1"|"P2"|"P3", status: "active"|"completed", archived: boolean,
progress: integer 0–100, deadline: "YYYY-MM-DD" | null, version, createdAt }`. `status` and
>   `archived` are separate fields (epic §2.1); `name_key` is never returned; the shape carries no
>   Project name or Project state, and a read story adds what its screen needs.

#### D-03-17 — Goal details shape and which endpoints return it

> - **Decision:** The Goal details shape is the D-03-15 shape unchanged (`projectId` kept) plus
>   `project: { id, name (stored form), archived: boolean }`, read through the `projects` contract.
>   `GET /goals/:id` and every later single-Goal endpoint (Edit, Archive, Restore, Complete,
>   Reopen) return it; Create keeps the base D-03-15 shape as delivered by US-03-01-api.

#### D-03-25 — Which refusal wins on a Goal mutation

> - **Decision:** A Goal mutation that BR-011 forbids under an archived Project (Edit, Complete,
>   Reopen, Restore Goal) and that several refusals apply to answers, in this order:
>   `409 project_archived` → the Goal's own state code (`409 goal_archived` for Edit) →
>   `409 stale_write`. Both archived codes are answered whatever the `version` (D-02-17 precedent).
>   The Project's code comes first because recovery is "Restore Project, then Restore Goal" (BR-011).

## Existing code

| What                                                                                                                                | Where (`apps/api/…`)                                                                                                                                                | Use                                                                                                                            |
| ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `UpdateGoal` (load-then-check, `lockOfChild`, D-03-25 order, `summaryOf` for the details shape)                                     | `src/modules/goals/application/update-goal.ts`                                                                                                                      | model for both use cases                                                                                                       |
| `GoalRepository` port (`findById`, `update`), `GoalView`, `GoalDetailsView`                                                         | `src/modules/goals/application/goal-repository.ts`, `infrastructure/prisma-goal-repository.ts` (raw SQL; `deadline` as `to_char`, pattern 06)                       | extend with archive / restore + history write                                                                                  |
| `GoalArchivedError`, `GoalProjectArchivedError`, `GoalStaleWriteError`                                                              | `src/modules/goals/domain/errors.ts`                                                                                                                                | reuse `GoalProjectArchivedError` → `409 project_archived`                                                                      |
| `GoalsController` (error mapping 404 `goal_not_found` / 403 `forbidden` / 409), `GoalIdParamDto` (UUID → 400)                       | `src/modules/goals/presentation/`                                                                                                                                   | add two routes, `GoalDetailsResponseDto.from`                                                                                  |
| `ArchiveProject` / `RestoreProject`, adapter `setArchivedAt` (conditional `updateMany`, `version + 1`, `null` on 0 rows → re-read)  | `src/modules/projects/application/archive-project.ts`, `restore-project.ts`, `infrastructure/prisma-project-repository.ts`                                          | precedent of the transition shape; routes `POST :id/archive`, `POST :id/restore`, `@HttpCode(200)` in `projects.controller.ts` |
| `ProjectReferences.lockOfChild` (`FOR SHARE`, missing → 500, foreign → 403), `summaryOf`                                            | `src/modules/projects/application/project-references.ts` (via `projects/contracts`)                                                                                 | Project state check and details `project` field                                                                                |
| `CallerWorkspace`, `assertWorkspaceResource`; `WorkspaceResourceType` already has `'goal'`                                          | `src/modules/workspaces/contracts/`                                                                                                                                 | reuse                                                                                                                          |
| `Clock` / `SystemClock`; `GoalsModule` does not provide it yet (`ProjectsModule` does: `{ provide: Clock, useClass: SystemClock }`) | `src/common/clock.ts`, `src/modules/goals/goals.module.ts`                                                                                                          | transition time                                                                                                                |
| `Goal` model: `status` enum, `archivedAt timestamptz(3)`, `version`, no history table                                               | `prisma/schema.prisma`; last migration `20261202215027_add_goals`                                                                                                   | new history model + migration                                                                                                  |
| Tests to mirror                                                                                                                     | `goals/application/update-goal.archive-race.int-spec.ts`, `test/goals-update.e2e-spec.ts`, `test/projects-archive.e2e-spec.ts`, `test/projects-restore.e2e-spec.ts` | race, cross-Workspace and e2e shape                                                                                            |

## Answered by the repository

| #   | Question                                                         | Answer                                                                                                                                                                                                                            | Source                                                 |
| --- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| R1  | Routes and body?                                                 | `POST /goals/:id/archive`, `POST /goals/:id/restore`, `@HttpCode(200)`, no body and no `version`                                                                                                                                  | pattern 01 (last bullet), ADR-012                      |
| R2  | Response shape (also for a repeat)?                              | The D-03-17 details shape (with `project: { id, name, archived }`)                                                                                                                                                                | D-03-17, ADR-016 §4                                    |
| R3  | Does Restore read the Project with a lock?                       | Yes: `ProjectReferences.lockOfChild` (`FOR SHARE`) in the transition's Unit of Work, so a concurrent Archive Project serializes with it. Settles D-03-14's "asked at their own CLARIFICATION" for Restore (veto at CLARIFICATION) | pattern 08 (parent-reference bullet), D-03-14          |
| R4  | Does Archive refuse a Goal-state?                                | No: Active and Completed may both be archived; the only non-success outcomes are 404/403 (and Q1)                                                                                                                                 | §2.3 item 1, GOAL-AC-27                                |
| R5  | `stale_write` on a transition?                                   | Never: no `version` in the request; a 0-row conditional write is re-read and decides target-state `200` or the resource's own `409`                                                                                               | ADR-012, ADR-016 §4, pattern 01                        |
| R6  | Concurrent Archive and Restore of the same Goal?                 | The loser's conditional write matches 0 rows; the re-read returns `200` with the current Goal, no retry                                                                                                                           | pattern 01 (last bullet)                               |
| R7  | When is a history entry written?                                 | Only when the conditional write changed the row, in the same transaction; a target-state repeat writes none (AC-4)                                                                                                                | ADR-016 §4 "no … other side effect"                    |
| R8  | Time of the transition?                                          | One `Clock.now()` instant for `archived_at` and the history entry (`timestamptz(3)`); never `now()` in SQL                                                                                                                        | ADR-006, `ArchiveProject`                              |
| R9  | History table shape constraints?                                 | `id uuid` `uuidv7()`, `workspace_id` NOT NULL + composite FK `(goal_id, workspace_id)` to `goals` (needs a unique `(id, workspace_id)` on `goals`), snake_case via `@@map`; storage design otherwise SPECIFICATION's              | ADR-005, ADR-011, pattern 06, epic §7, story           |
| R10 | Backfill of history for existing Goals?                          | None: no transition endpoint existed before this story, so every Goal has been Active and not archived since `createdAt`; "Recording starts with the first transition story"                                                      | epic §7, `goals.controller.ts`                         |
| R11 | Contract method for EPIC-04 now?                                 | No: added by the EPIC-04 story that needs it; this story adds no `goals/contracts` export and no read endpoint for the history                                                                                                    | D-03-05                                                |
| R12 | Does Archive/Restore Project change any Goal (AC-3 second half)? | No: `setArchivedAt` touches only `projects`; AC-3 needs a regression test, not a change                                                                                                                                           | BR-009, PRJ-AC-025/032, `prisma-project-repository.ts` |
| R13 | Invalid ID in the path?                                          | `400 validation_failed` from `GoalIdParamDto`; unknown UUID → `404 goal_not_found`; foreign → `403 forbidden` + one `warn` from the helper                                                                                        | ADR-011, pattern 08, `GoalIdParamDto`                  |
| R14 | Delete endpoint?                                                 | None is added                                                                                                                                                                                                                     | GOAL-AC-37, §2.3 item 12                               |
| R15 | Story AC-2 "`version` - 1"?                                      | A line-wrap artifact of "`version` + 1" (as AC-1); restore increments `version`                                                                                                                                                   | ADR-012, pattern 01                                    |
| R16 | Effects on Contributions, Progress Events, Weekly Focus?         | Out of this story: those modules do not exist yet; tests prove only the Goal row and its history change                                                                                                                           | D-03-05, GOAL-AC-36                                    |

## Questions for the human

### Q1 [rules] — blocking (D-03-07)

- **Question:** May the api archive a Goal whose Project is archived? (a) No: `409
project_archived`; (b) Yes: archive is allowed, only the UI offers no action.
- **Why it matters:** decides whether Archive calls `lockOfChild` and refuses, the AC-3 tests,
  and the US-03-07-web dialog states; closes D-03-07.
- **Recommended:** (a) — BR-011 and §2.4 make an archived Project's Goals read-only for every
  other change, the mockup shows no action there, and it gives Archive the same refusal order as
  Restore (D-03-25).

### Q2 [errors] — blocking

- **Question:** A repeat on a Goal already in the target state while its Project is archived:
  Restore of a non-archived Goal (and, if Q1 = (a), Archive of an archived Goal) — `200` with the
  current Goal and no effect, or `409 project_archived`?
- **Why it matters:** NFR-003 D30 and ADR-016 §4 say a repeat on an item already in that state
  succeeds; D-03-25 puts `project_archived` first for Restore. The order of checks in both use
  cases and the AC-3 / AC-4 tests change.
- **Recommended:** `200`, no change, no `version` increase, no history entry — the BRD rule wins
  over an epic decision (BRD → epic), and D-03-25 orders refusals of a change that would
  happen; nothing is restored or archived here. Only an actual transition is refused.

## Needs an ADR

None. The history storage is an engineering choice (epic §7) settled at SPECIFICATION; IDs,
times, scoping, concurrency and repeats are covered by ADR-005, 006, 011, 012, 016.

## Drift

None.
