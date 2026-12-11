---
artifact_type: context
story: US-04-17-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-11T07:16:59Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-17-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 28a663ec822b }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 55684421d422 }
  - { path: docs/architecture/module-map.md, commit: aac2a7419425 }
---

# US-04-17-api — Context

## Story in one line

Prove, with tests against the delivered endpoints, that Contribution Create / Edit / Delete never
change the Goal (progress, `version`, lifecycle history) and that Goal Archive / Restore / Complete
/ Reopen and Project Archive / Restore never change Contributions — the cross-epic hand-offs
D-02-04 and D-03-05 owe to EPIC-04, and the time-only half of CON-AC-31 (Progress Events: EPIC-05,
D-04-10). Expected to pass on the first run; no production code is added just to make a test fail.

## Sources

### docs/product/archipelago-business-requirements.md

#### §6 Contribution, Progress Event

> - **Contribution** — Goal fixed at creation; Date/Duration/Note editable only while week open and Goal/Project not archived; hard-deleted with confirmation; never touches Progress. Source S4.
> - **Progress Event** — append-only; created only by Update Progress; never by Contributions, Reopen, or Reflection. Source S5.

#### BR-009

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status/flags or Weekly Focus; restore is immediate and does not restore archived Goals.

#### BR-010

> - **Rule:** Status (Active/Completed) and Archived are independent. **Mark as Completed** only for an Active, non-archived Goal at 100% with confirmation; reaching 100% never completes automatically. Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event. Completed Goals may still have metadata edited.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### BR-014 (D24)

> - **Rule (cont., D24):** "Current Goal Active" applies to creating a Contribution. An existing Contribution of a Completed, non-archived Goal in an unfinalized week can still be edited and deleted; an Archived Goal or Project blocks both (BR-011).

#### BR-015

> - **Rule:** No create/edit/delete in a finalized week; cross-week date change requires both weeks unfinalized, else the whole update is rejected atomically. Restoring an entity never unlocks a finalized Contribution.

#### BR-016

> - **Rule:** Absolute integer 0–100; may increase or decrease without confirmation; unchanged value cannot be saved; independent of Contributions in both directions.

#### BR-017

> - **Rule:** Exactly one immutable event per successful change with previous %, new %, server timestamp, optional note ≤500. Events cannot be edited, deleted or backdated (no Effective Date); Contributions never create events; corrections append a new event. Event week = week containing its server timestamp.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.
> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

### docs/epics/EPIC-04_Contributions_Management.md

#### §1 Out of scope

> - Automatic progress percentage changes based on time.
> - Deleting or modifying Progress Events as a side effect of Contribution operations.

#### §3 Restoring archived entities

> - Restoration never makes a finalized Contribution mutable.

#### CON-AC-28

> - **CON-AC-28:** Restoring an entity never unlocks a finalized Contribution.

#### CON-AC-31

> - **CON-AC-31:** Delete does not delete or modify manual Progress Events.

#### §10 EPIC-02

> - Project archive blocks Contribution creation, editing, and deletion through its Goals.
> - Restore Project does not change existing Contributions or independently archived Goals.

#### §10 EPIC-05

> - Contribution time and manual Goal percentage progress are separate.
> - Contribution deletion or duration changes never automatically modify Progress Events.

#### §11 Goal lifecycle history

> - **Goal lifecycle history** comes from the Goals module contract (EPIC-03 §7); this module does not read Goal tables. Only the Goal's own state is checked historically; the Project must be Active now and no Project archive history is needed (BR-014, D23).

#### §14 Definition of Done (last clause)

> server-side lifecycle/finalization/security checks are enforced; cross-epic aggregate behavior is consistent; and no Contribution operation mutates manual Progress Events or finalized historical records.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-020

> | PRJ-BR-020 | Archiving/restoring does not delete Contributions, Progress Events or historical/finalized Weekly Reflections. |

#### PRJ-AC-028

> - **PRJ-AC-028:** Archive does not delete or rewrite Contributions, Progress Events, saved Weekly Plans or finalized Reflections.

#### PRJ-AC-034

> - **PRJ-AC-034:** Restore does not rewrite finalized historical records.

#### PRJ-AC-041

> - **PRJ-AC-041:** Changes to current Project state do not retroactively modify finalized weeks or stored plan versions.

#### Cross-epic — EPIC-04 and EPIC-05

> - An Archived Project blocks new Contributions and changes to Goal Progress, enforced on the NestJS side.
> - Historical Contributions and Progress Events are retained.

### docs/epics/EPIC-03_Goals_Management.md

#### §2.2 item 10

> 10. New Contributions cannot be added to a Completed Goal until it is reopened. Historical Contributions remain intact.

#### §2.3 items 4, 11

> 4. Archive preserves Goal status, progress, Contributions, Progress Events, Weekly Focus membership and finalized history.

> 11. Archiving or restoring a Goal never modifies finalized Contributions, Progress Events, weekly plans or Reflections.

#### GOAL-AC-26

> - **GOAL-AC-26:** Reopen changes Completed to Active without resetting progress or deleting history.

#### GOAL-AC-36

> - **GOAL-AC-36:** Archive, Restore, Complete and Reopen do not rewrite finalized Contributions, Progress Events, weekly plan versions or Reflections.

#### §7 Goal lifecycle history

> - **Goal lifecycle history (contract for EPIC-04):** Contribution eligibility needs to know whether a Goal was Active and not Archived during part of a past date (BRD BR-014, EPIC-04 §3). The Goals module therefore keeps the time of every Complete, Reopen, Archive and Restore transition and answers that question through its `contracts/`; other modules never read Goal tables. Recording starts with the first transition story of this epic, so no history is missing when EPIC-04 arrives. The storage design is an engineering choice.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — Tests

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its
>   resources as a user of another Workspace and expects `403`, and lists them and expects an empty
>   result.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Column

> - **Column.** A resource the user edits and that an epic protects against stale writes has
>   `version integer NOT NULL DEFAULT 1`. In MVP: Project, Goal, Contribution (added by the owner
>   on 2026-12-07: Edit Contribution carries `version`; Delete does not), the Weekly Plan of a
>   week, the Reflection draft of a week. A Goal has one `version` for its metadata, status, archive flag and
>   progress.

#### Decision — State transitions

> - **State transitions without a payload** (archive, restore, complete, reopen) do not take
>   `version`. Their conditional write checks the state they start from (`WHERE … AND archived_at IS
NULL`) and increments `version`. A transition whose target state is already reached is a
>   success with the current resource and no change; one that is not allowed from the current state
>   is a `409` with the resource's own code, named in that story's spec (ADR-016 §4; amended
>   2026-11-25).

### docs/adr/ADR-014-weeks-module.md

#### Decision — Finalized state

> - Until EPIC-08 ships nothing sets `finalized_at`, but every mutation written from EPIC-04 on
>   already calls the contract.

### docs/adr/ADR-016-idempotent-mutations.md

#### §4 State transitions

> - A transition whose target state is already reached is a **success**: `200` with the current
>   resource, no change, no `version` increment, no outbox event or other side effect. This holds
>   for Archive, Restore, Complete, Reopen and **Finalize** (EPIC-08 D23, WR-AC-30).

### docs/stories/epic-04/decisions.md

#### D-04-10

> - **Decision:** Nothing can finalize a week before EPIC-08 (ADR-014). The finalized-week rules
>   (CON-AC-12, 17–20, 28, 41) are proven with a week whose `finalized_at` is set by the test or a
>   seed, and the race with a running mutation with a concurrent lock in an integration test.
>   EPIC-08 proves the same with its Finalize action and its workflow. Likewise no Progress Event
>   exists before EPIC-05: US-04-17-api proves that Create, Edit and Delete leave the Goal's
>   progress and `version` untouched; EPIC-05 proves that Progress Events are untouched
>   (CON-AC-31).

> - **Hands off to:** EPIC-05 (CON-AC-31 with real Progress Events, after US-04-17-api), EPIC-08
>   (finalization racing a Contribution mutation through the Finalize workflow), EPIC-09 (a profile
>   timezone change never moves a Contribution to another week)

#### D-04-12 item 5

> 5. **Goal/Project lifecycle and Contributions leave each other unchanged** (the old AC-4 of
>    Delete) is its own api story, US-04-17-api, `risk: normal`, after Delete.

### docs/stories/epic-02/decisions.md

#### D-02-04

> - **Decision:** EPIC-02 tests that Archive, Restore and Edit change only the Project's own record.
>   The cross-epic tests the epic's Definition of Done asks for — Project operations never delete or
>   rewrite Contributions, Progress Events, saved Weekly Plan versions or finalized Reflections
>   (PRJ-BR-020, PRJ-AC-028, PRJ-AC-034, PRJ-AC-041) — are written by the epics that own that data,
>   once it exists.

### docs/stories/epic-03/decisions.md

#### D-03-05

> - Lifecycle actions never rewrite finalized Contributions, Progress Events, plan versions or
>   Reflections (GOAL-AC-36) → EPIC-04, 05, 06, 08.

## Existing code

| What                                                                                                                                                                       | Where                                                                                                               | Use                                                                                          |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Contribution endpoints `POST /contributions`, `PATCH /contributions/:id`, `DELETE /contributions/:id`                                                                      | `apps/api/src/modules/contributions/presentation/contributions.controller.ts`                                       | AC-1 drives them over HTTP                                                                   |
| `ContributionGate.run` — future date → `weeks` `assertOpen` → `goals` `lockForNew` / `lockForExisting` → write                                                             | `apps/api/src/modules/contributions/application/contribution-gate.ts`                                               | the one path every mutation takes to the Goal                                                |
| `GoalReferences` (`lockForNew`, `lockForExisting`, `refOf`)                                                                                                                | `apps/api/src/modules/goals/application/goal-references.ts` via `goals/contracts/index.ts`                          | reads and `FOR SHARE` locks only                                                             |
| Goal transitions `POST /goals/:id/{archive,restore,complete,reopen}`                                                                                                       | `apps/api/src/modules/goals/presentation/goals.controller.ts`; writes in `infrastructure/prisma-goal-repository.ts` | AC-2 drives them; each writes `app.goals` (`version + 1`) and one `app.goal_transitions` row |
| Project transitions `POST /projects/:id/{archive,restore}`; `PATCH /projects/:id`                                                                                          | `apps/api/src/modules/projects/presentation/projects.controller.ts`                                                 | AC-3 drives them                                                                             |
| Goal lifecycle history = table `app.goal_transitions` (append-only, `kind`, `occurred_at`)                                                                                 | `apps/api/prisma/schema.prisma` → `GoalTransition`                                                                  | "lifecycle history" of AC-1                                                                  |
| Contribution row `version`, `updated_at`, `created_at`, `request_id`; FK `(goal_id, workspace_id)` → goals `ON DELETE RESTRICT ON UPDATE CASCADE`                          | `schema.prisma` → `Contribution`; `prisma/migrations/20261208215408_add_contributions/migration.sql`                | what "unchanged" can compare; no trigger in any migration                                    |
| e2e helpers: `signedInCaller`, `postGoalAction`, `seedGoal`, `snapshotOf(projectId, goalId)` (Goal row + history)                                                          | `apps/api/test/support/goal-transition-e2e.ts`                                                                      | reuse for AC-1 and AC-2                                                                      |
| `goalRowsOf` (`SELECT *`, incl. `progress`, `version`, `updated_at`), `goalTransitionsOf`, `insertGoal({ progress, status, archived, createdAt })`, `insertGoalTransition` | `apps/api/test/support/goal-fixtures.ts`                                                                            | reuse                                                                                        |
| `contributionRowsOf` (no `created_at` / `updated_at` selected), `insertContribution`                                                                                       | `apps/api/test/support/contribution-fixtures.ts`                                                                    | reuse; a whole-row comparison needs the timestamps (Q2)                                      |
| `insertWeek(workspaceId, weekStart, finalized)`, `finalizeWeek`                                                                                                            | `apps/api/test/support/week-fixtures.ts`                                                                            | seed a finalized week (D-04-10)                                                              |
| `weekCaller`, `getWith`; `insertProject({ archived })`; `FakeClock`; `createE2eApp`                                                                                        | `apps/api/test/support/week-e2e.ts`, `project-fixtures.ts`, `fake-clock.ts`, `e2e-app.ts`                           | the setup `test/contributions-*.e2e-spec.ts` already use                                     |

## Answered by the repository

| #   | Question                                                                    | Answer                                                                                                                                                              | Source                                                                   |
| --- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| R1  | Does any Contribution mutation write the Goal row?                          | No: the gate calls `lockForNew` / `lockForExisting`, which `SELECT … FOR SHARE` and never `UPDATE app.goals`; `version` moves only on Goal edits and transitions    | `contribution-gate.ts`, `prisma-goal-repository.ts`; ADR-012 Column      |
| R2  | Does a Goal or Project transition write `app.contributions`?                | No: the goals and projects repositories touch only their own tables and `goal_transitions`; no trigger exists; Goal IDs never change, so the FK cascade never fires | repositories, migrations; module map (one-way `contributions` → `goals`) |
| R3  | What is "lifecycle history"?                                                | The `app.goal_transitions` rows of the Goal (`completed`, `reopened`, `archived`, `restored`)                                                                       | `schema.prisma`; EPIC-03 §7                                              |
| R4  | Are Progress Events in scope?                                               | No: they do not exist before EPIC-05, which finishes CON-AC-31 (BR-017 "Contributions never create events")                                                         | D-04-10                                                                  |
| R5  | May Edit / Delete run on a Completed Goal's Contribution in a test of AC-1? | Yes (BR-014 D24), and Complete needs `progress = 100` — seed with `insertGoal({ progress: 100 })`                                                                   | BR-010, BR-014 D24                                                       |
| R6  | How is a finalized week obtained?                                           | Seeded: `insertWeek(…, true)` / `finalizeWeek`; nothing else sets `finalized_at` before EPIC-08                                                                     | D-04-10, ADR-014                                                         |
| R7  | Is a new endpoint, DTO, migration or error code needed?                     | No: the story only verifies delivered behaviour; if a test exposes a defect, the fix stays in the module that owns the written table                                | story Notes; root AGENTS.md §3.6                                         |
| R8  | Is a new 403 test needed (NFR-002, ADR-011 Tests)?                          | No: each delivered endpoint already has its cross-Workspace 403 test (`contributions-*`, `goals-*`, `projects-*` e2e)                                               | `apps/api/test/`                                                         |
| R9  | Is there a lint or dependency-cruiser rule on module imports?               | No automated boundary rule exists in `apps/api`; the boundary is the review's (apps/api/AGENTS.md)                                                                  | repository search                                                        |

## Questions for the human

### Q1 [scope] — blocking

- **Question:** D-02-04 hands EPIC-04 the cross-epic tests of Project **Archive, Restore and
  Edit** (it lists PRJ-AC-041: changes to current Project state never modify finalized weeks).
  Story AC-3 names only Archive and Restore, and AC-2 does not name Edit Goal (GOAL-AC-36 lists
  only the four transitions). Do Edit Project (`PATCH /projects/:id`) and Edit Goal
  (`PATCH /goals/:id`) join AC-3 and AC-2?
- **Why it matters:** without it, PRJ-AC-041 for Contributions is handed to EPIC-04 and delivered
  by no story; EPIC_REVIEW checks hand-offs. Adds two test cases, no code.
- **Recommended:** Yes — add Edit Project to AC-3 (PRJ-AC-041) and Edit Goal to AC-2 (cheap, same
  helpers, closes D-02-04 fully). Story change: AC-2 "Archive, Restore, Complete, Reopen or Edit",
  AC-3 "Archive, Restore or Edit".

### Q2 [acceptance] — "unchanged" is which columns?

- **Question:** AC-1 names the Goal's progress, `version` and lifecycle history; AC-2/AC-3 say
  "Contributions are unchanged". Is the assertion the whole row (every column, `updated_at`
  included) and the whole `goal_transitions` list, or only the named fields?
- **Why it matters:** decides the snapshot helpers (`contributionRowsOf` lacks `created_at` /
  `updated_at`) and how strong the proof is.
- **Recommended:** Whole rows: the Goal row deep-equal before/after (`goalRowsOf`, incl.
  `progress`, `version`, `status`, `archived_at`, `updated_at`) plus its `goal_transitions`; every
  Contribution row of the Goal deep-equal including `version` and `updated_at` (the test extends
  the fixture's select). Same idea as the archive-repeat test of `projects-archive.e2e-spec.ts`.

### Q3 [acceptance] — open and finalized weeks

- **Question:** GOAL-AC-36 and PRJ-AC-034 speak of **finalized** Contributions; PRJ-AC-028 and
  story AC-2/AC-3 of all Contributions. Which weeks must the AC-2/AC-3 tests cover?
- **Why it matters:** with only an open-week entry the finalized wording of GOAL-AC-36 /
  PRJ-AC-034 is untested.
- **Recommended:** Both: one Contribution in an open week and one in a seeded finalized week
  (D-04-10), each asserted unchanged after every transition; and after Restore the finalized one
  still refuses Edit/Delete with `409 week_finalized` (CON-AC-28) — already covered by
  `contributions-update.e2e-spec.ts` for a Goal, so only for Project Restore if not covered.

### Q4 [scope] — test level and file

- **Question:** The story Notes say "integration tests in this module call the delivered Goal and
  Project transitions through their endpoints or use cases". The transitions are not in the
  `goals` / `projects` `contracts/`, so a `contributions` `*.int-spec.ts` importing their use cases
  reaches into other modules' `application/`. Which level?
- **Why it matters:** pattern 03 puts HTTP flows in `test/*.e2e-spec.ts`; module boundaries
  (apps/api/AGENTS.md) bar importing another module's internals.
- **Recommended:** One e2e file, `apps/api/test/contributions-lifecycle.e2e-spec.ts`, driving every
  operation over HTTP with the existing helpers; no int-spec, no production change.

### Q5 [authz] — another Workspace's data

- **Question:** Should the tests also assert that a second Workspace's Goal and Contributions stay
  unchanged by these operations (NFR-002)?
- **Why it matters:** cheap extra guard that a transition never writes outside its own rows; not
  required by any AC.
- **Recommended:** Yes, one bystander Workspace with a Goal and a Contribution, snapshot compared
  once per AC; no new 403 test (R8).

## Needs an ADR

None.

## Drift

None. The story's AC-2/AC-3 ("Contributions are unchanged") are broader than GOAL-AC-36 /
PRJ-AC-034 ("finalized"), consistent with PRJ-AC-028 and PRJ-BR-020; see Q3.
