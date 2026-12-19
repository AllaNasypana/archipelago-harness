---
artifact_type: context
story: US-06-22-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-19T10:57:50Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-22-api/story.md, version: 1 }
rules:
  - { path: AGENTS.md, commit: 05553d9f0884 }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: d8ff700121af }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 327695232163 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 587742a7567f }
  - { path: apps/api/docs/patterns/06-persistence-logging.md, commit: 587742a7567f }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: fd7f0cc00e8e }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: docs/architecture/module-map.md, commit: 1f6b446de751 }
---

# US-06-22-api — Context

## Story in one line

BRD D43 makes Archive Project a cascade: in one transaction, run by the planned workflow
`project-archiving` (module map), the Project and every Goal of it not archived yet (Active or
Completed) are archived, each Goal keeping status and progress and getting an `archived` row in
its lifecycle history; Restore Project brings back exactly those Goals, never one archived on its
own before. A migration marks the Goals of Projects already archived as archived with them, at the
Project's archive time (D-06-27), so BR-014 (D23) treats that period as archived. Refusals for a
Goal of an archived Project stay `409 project_archived` (D-06-28); plans, Contributions and
Progress Events are untouched.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-009

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status, progress or Weekly Focus; restore is immediate.

> - **Rule (cont., D43):** Archiving a Project also archives, in the same operation, every Goal of it that is not archived yet, Active or Completed. Restoring the Project restores exactly the Goals archived together with it; a Goal archived on its own before that stays archived.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. A Goal archived together with its Project comes back with Restore Project (BR-009, D43). A Goal archived on its own before its Project: Restore Project, then Restore Goal.

#### BR-014

> - **Rule:** Current Goal Active (not Completed, not Archived) and current Project Active; target week unfinalized; for dates on/after Goal creation the Goal must have been Active and not archived during part of that date; for dates before Goal creation the historical check is waived (approved exception).

> - **Rule (cont., D23):** The historical check reads only the Goal's own state. The Project must be Active now; periods in which the Project was archived in the past are not checked and no Project archive history is kept for this rule. A Goal archived together with its Project (D43) is itself archived for that period, so after Restore a date that lies wholly inside the period is refused.

#### FR-015

> - **Acceptance criteria:** Archive requires confirmation explaining effects; Cancel changes nothing; restore is immediate, without a confirmation or a success notification (FR-049); Goals keep their status and progress.
>   - Given a Project with Goals that are not archived, when Archive is chosen, then the confirmation states how many Goals will be archived with it and, if any of them is in a plan that will need a review, names those weeks; on confirmation the Project and these Goals are archived together.
>   - Given a Project is restored, then the Goals archived together with it are restored and the Goals archived before it stay archived.
>   - Given the affected Goals and plans cannot be read, then Archive cannot be confirmed and the user can try again.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### D43

> - **Decision:** D43 — Archiving a Project archives every Goal of it that is not archived yet, Active or Completed, in one operation; restoring it restores exactly those Goals. Goals of Projects archived before this rule are archived as if together with their Project. Supersedes "archiving does not cascade". Accepted consequence: the Goal is archived for that period in the historical check of BR-014. Affects BR-009, BR-011, BR-014, FR-015, EPIC-02, EPIC-03, EPIC-04.

### docs/epics/EPIC-02_Projects_Management.md

#### Out of scope — Goal status on archive

> - Changing Goal status or progress on Project archive/restore (the archive flag does follow the Project, PRJ-BR-013).

#### PRJ-BR-013, PRJ-BR-018, PRJ-BR-020

> | PRJ-BR-013 | Archiving a Project also archives every Goal of it that is not archived yet, Active or Completed, in the same operation; each Goal keeps its status and progress (BRD BR-009, D43). |

> | PRJ-BR-018 | Restoring a Project makes it Active and restores exactly the Goals archived together with it; a Goal archived on its own before stays archived. Saved plans are not modified (BRD D43). |

> | PRJ-BR-020 | Archiving/restoring does not delete Contributions, Progress Events or historical/finalized Weekly Reflections. |

#### UF-04 step 4, UF-06 step 4

> 4. **Archive Project** marks the Project and its Goals that are not archived yet Archived, together; historical records and plan versions are preserved.

> 4. The Goals archived together with the Project are restored with their statuses and progress; Goals archived before it stay archived. Saved plans and finalized history remain unchanged; a plan that needed a review only because of these Goals no longer does.

#### PRJ-AC-024, PRJ-AC-025, PRJ-AC-028

> - **PRJ-AC-024:** Canceling confirmation does not change the Project or its Goals.

> - **PRJ-AC-025:** Archiving archives every Goal of the Project that is not archived yet, Active or Completed, in one atomic operation, and preserves Goal statuses and progress.

> - **PRJ-AC-028:** Archive does not delete or rewrite Contributions, Progress Events, saved Weekly Plans or finalized Reflections.

#### PRJ-AC-032, PRJ-AC-034, PRJ-AC-036, PRJ-AC-041

> - **PRJ-AC-032:** Restore restores exactly the Goals archived together with the Project, leaves Goals archived before it archived, and does not change Goal status, progress or saved plans.

> - **PRJ-AC-034:** Restore does not rewrite finalized historical records.

> - **PRJ-AC-036:** NestJS verifies Workspace authorization and ownership/membership on every relevant operation; guessing an ID does not grant access.

> - **PRJ-AC-041:** Changes to current Project state do not retroactively modify finalized weeks or stored plan versions.

#### §7 EPIC-03

> - Project archive/restore cascades to the Goal archived flag (PRJ-BR-013, PRJ-BR-018) and must **not** change Goal status or progress. Both run in one transaction across the two modules, and each Goal change is recorded in the Goal lifecycle history (EPIC-03 §7).

#### §7 EPIC-06

> - Archiving a Project does not remove its Goals from an existing Weekly Focus or silently alter the current/saved plan.

> - Restoring a Project does not automatically rebuild Weekly Focus.

#### §9 atomic transitions

> - Ensure state transitions are atomic; do not partially modify Project/Goal state during Archive/Restore.

### docs/epics/EPIC-03_Goals_Management.md

#### §2.3 items 9, 10

> 9. Archiving a Project archives its Goals that are not archived yet; restoring the Project restores exactly those Goals, and not Goals that were independently archived before (BRD BR-009, D43).

> 10. A Goal archived together with its Project comes back with **Restore Project**. A Goal archived on its own before its Project: **Restore Project → Restore Goal**.

#### §2.4 archived parent

> - An archived parent Project prevents editing Goal metadata, adding Contributions, updating progress, completing, reopening, archiving or restoring the Goal while the parent remains archived (archiving: owner decision D-03-07, `409 project_archived`). The child's own status is unchanged; its archive flag is set with the Project (§2.3 item 9).

#### GOAL-AC-34, GOAL-AC-35, GOAL-AC-36

> - **GOAL-AC-34:** Restore Goal is prohibited while the parent Project is archived.

> - **GOAL-AC-35:** Restoring Project restores the Goals archived together with it and never the Goals archived independently before.

> - **GOAL-AC-36:** Archive, Restore, Complete and Reopen do not rewrite finalized Contributions, Progress Events, weekly plan versions or Reflections.

#### §7 Goal lifecycle history

> - **Goal lifecycle history (contract for EPIC-04):** Contribution eligibility needs to know whether a Goal was Active and not Archived during part of a past date (BRD BR-014, EPIC-04 §3). The Goals module therefore keeps the time of every Complete, Reopen, Archive and Restore transition and answers that question through its `contracts/`; other modules never read Goal tables. Recording starts with the first transition story of this epic, so no history is missing when EPIC-04 arrives. The storage design is an engineering choice.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §8 EPIC-02

> - Archived Project prevents newly selecting its Goals; existing confirmed plan references remain historically visible. Archiving a Project archives its Goals (BRD D43); the affected plans follow decision 33.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — single resource by ID

> - **A single resource by ID** is loaded by ID, then checked:
>   1. no row → `404 <resource>_not_found`;
>   2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
>   3. otherwise the use case continues.
>      The check is one shared application helper used by every module's use cases, so the order and
>      the codes cannot differ between modules. A write uses the same load-then-check inside its
>      transaction before it changes anything.

#### Decision — tests

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its
>   resources as a user of another Workspace and expects `403`, and lists them and expects an empty
>   result.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — column

> - **Column.** A resource the user edits and that an epic protects against stale writes has
>   `version integer NOT NULL DEFAULT 1`. In MVP: Project, Goal, Contribution (added by the owner
>   on 2026-12-07: Edit Contribution carries `version`; Delete does not), the Weekly Plan of a
>   week, the Reflection draft of a week. A Goal has one `version` for its metadata, status, archive flag and
>   progress.

#### Decision — state transitions

> - **State transitions without a payload** (archive, restore, complete, reopen) do not take
>   `version`. Their conditional write checks the state they start from (`WHERE … AND archived_at IS
NULL`) and increments `version`. A transition whose target state is already reached is a
>   success with the current resource and no change; one that is not allowed from the current state
>   is a `409` with the resource's own code, named in that story's spec (ADR-016 §4; amended
>   2026-11-25).

### docs/adr/ADR-016-idempotent-mutations.md

#### Decision §4 State transitions

> - A transition whose target state is already reached is a **success**: `200` with the current
>   resource, no change, no `version` increment, no outbox event or other side effect. This holds
>   for Archive, Restore, Complete, Reopen and **Finalize** (EPIC-08 D23, WR-AC-30).

> - A transition that is not allowed from the current state (Complete an archived Goal, a mutation
>   in a finalized week) stays a `409` with the resource's own code.

### docs/design/README.md

#### EPIC-03 — Goals List, archived Project

> - **A Goal of an archived Project** is archived with it (BRD D43), so it is in the Archived view,
>   with "Archived" next to its Project, and has no Edit.

### docs/stories/epic-06/decisions.md

#### D-06-02

> - **Decision:** Proposed placement, as D-05-03. Nothing finalizes a week before EPIC-08, so the
>   finalized-week cases of this epic (WF-AC-28; past-week banners; refusals) are tested on weeks
>   whose `finalized_at` the test sets. Nothing changes a profile timezone before EPIC-09, so
>   WF-AC-32 is tested with a second timezone entry written by the test. WF-AC-31 (Reflection may
>   finalize a past week without a confirmed plan) is an EPIC-08 behaviour: nothing in this epic
>   blocks it, and it is delivered and tested there.

#### D-06-03

> - **Decision:** Proposed placement of the carry-overs D-02-03, D-02-04, D-03-05 and D-05-04. The
>   warnings for a Focus Goal that is Completed, archived or of an archived Project are read live
>   by the plan read (US-06-03-api) and shown on the read view (US-06-03-web) and in Edit
>   (US-06-07-api, US-06-07-web); a priority change moves Expected only (US-06-05-api). That
>   Project, Goal, progress and Contribution operations never rewrite a stored version is proven by
>   one cross-module test story (US-06-12-api). A version stores Goal IDs and allocations, no
>   priority, which answers EPIC-02 §13.5.

#### D-06-27

> - **Decision:** The archive time of the Project. The migration records each such Goal as archived at
>   the time its Project was archived, so BR-014 refuses Contribution dates wholly inside that period
>   after Restore, as for a Goal archived with its Project from now on.

#### D-06-28

> - **Decision:** The refusal stays `409 project_archived` for a Goal of an archived Project, whether it
>   was archived together with the Project or before it. `409 goal_archived` stays the refusal for an
>   archived Goal of an Active Project.

#### D-06-29

> - **Decision:** The owner's rule of 2026-12-17, written as BRD v1.10 D43–D45 (Q44–Q46): archiving a
>   Project archives its Goals that are not archived yet and Restore Project brings back exactly
>   those; the Current Plan of the current or a future week with an inactive Goal is marked Needs
>   Review, except a Goal completed during that week; the existing confirmations of Archive Project,
>   Archive Goal and Mark as Completed name the Goals and the weeks. Placement in this backlog:
>   US-06-20-api (the Needs Review rule, one function), US-06-21-api (the read of what an action
>   affects, on the `focus` side), US-06-22-api (the cascade in the workflow `project-archiving`,
>   `risk: high`, with the migration), US-06-23-api (a Goal archived with its Project is told
>   apart); US-06-20-web (`focus`), US-06-21-web and US-06-23-web (`goals`), US-06-22-web
>   (`projects`); US-06-24-ops corrects the runbook rows P-7, P-9 and those using G-Gamma.
>   Partly supersedes, for this epic, D-02-03 ("Restore rebuilds nothing" now restores the Goals
>   archived with the Project; plans are still not rebuilt) and the EPIC-03 statement that a Goal's
>   own archive flag is unchanged by its Project.

### docs/stories/epic-02/decisions.md

#### D-02-03

> - **Decision:** In EPIC-02, Archive, Restore and Edit change only the Project's own record. The
>   Weekly Focus behavior — Goals of an Archived Project stay in the current Weekly Focus marked
>   Archived with a warning, Restore rebuilds nothing, a Priority change updates current
>   recommendations but never a saved plan version (PRJ-BR-017, PRJ-BR-019, PRJ-AC-021,
>   PRJ-AC-027, epic §7 EPIC-06, §13.5) — is delivered and tested by EPIC-06.

#### D-02-04

> - **Decision:** EPIC-02 tests that Archive, Restore and Edit change only the Project's own record.
>   The cross-epic tests the epic's Definition of Done asks for — Project operations never delete or
>   rewrite Contributions, Progress Events, saved Weekly Plan versions or finalized Reflections
>   (PRJ-BR-020, PRJ-AC-028, PRJ-AC-034, PRJ-AC-041) — are written by the epics that own that data,
>   once it exists.

### docs/stories/epic-03/decisions.md

#### D-03-07

> - **Decision:** (a) No. Archive Goal under an archived Project is `409 project_archived`, like
>   every other change of a Goal under an archived Project; it joins the D-03-25 refusal order
>   (`project_archived` first).

## Existing code

- `ArchiveProject`, `RestoreProject` (load-then-check, conditional `archive` / `restore` of the Project, repeat → re-read `200`; Restore has no `Clock`) — `apps/api/src/modules/projects/application/archive-project.ts`, `restore-project.ts` — the Project half the workflow keeps; today they change only the Project
- `POST /projects/:id/archive`, `/restore` (`archiveProject` / `restoreProject`, `200` `ProjectResponseDto`, `404 project_not_found`, `403 forbidden`) — `apps/api/src/modules/projects/presentation/projects.controller.ts` — paths, operationIds and response kept (story Notes)
- `ProjectRepository.archive` / `restore` (sets / clears `archived_at`, `version + 1`, `null` when no row matched) — `projects/application/project-repository.ts`, `infrastructure/prisma-project-repository.ts` — `archived_at` is cleared on Restore: the archive time exists only while archived
- `projects/contracts` exports only `ProjectReferences` (`lockOfChild` `FOR SHARE`, `stateOf`, `summaryOf`, …) — `projects/application/project-references.ts` — no archive/restore operation in any contract yet
- `GoalRepository.archive` / `restore` (`transition()`: guarded `UPDATE … archived_at`, `version + 1`, one `goal_transitions` row at `at`, only when a row came back) — `goals/application/goal-repository.ts`, `infrastructure/prisma-goal-repository.ts` — per-Goal write to reuse or mirror for the cascade
- `GoalRepository.unarchivedOfProject` (the Project's Goals not archived, any status, no Project check); `GoalReferences.unarchivedOfProject` returns `[]` once the Project is archived (`stateOf` first) — `goals/application/goal-repository.ts`, `goal-references.ts` — the contract method is the pre-action read (US-06-21-api `goalCount`); after the Project `UPDATE` it answers `[]`, so the cascade needs its own `goals` contract operation over the repository set
- `goals/contracts` (`GoalReferences`: `lockForPlan`, `refOf`, `summariesOf`, `latestCompletionsOf`, …; no archive/restore) — `goals/contracts/index.ts` — new contract operations needed for the cascade
- `goals` table: `archived_at`, `status`, `version`; `goal_transitions` (kinds `completed`, `reopened`, `archived`, `restored`) — `apps/api/prisma/schema.prisma`; migrations `20261202215027_add_goals`, `20261203210000_add_goal_transitions` — no column says "archived with its Project" today
- `wasEligibleDuring` (BR-014 D23: replays the Goal's own transitions only) — `goals/domain/goal-activity.ts` — unchanged; a recorded `archived` … `restored` pair makes the period archived
- Goal use cases: Project lock (`lockOfChild`) checked before the Goal's own flag → `project_archived` first — `update-goal.ts`, `update-goal-progress.ts`, `complete-goal.ts`, `reopen-goal.ts`, `restore-goal.ts`, `goal-references.ts` (`refusalOf`) — D-06-28 already holds
- `ArchiveGoal`: an already archived Goal answers `200` before any Project lock (pattern 01, D-03-27) — `goals/application/archive-goal.ts` — see R13
- Workflow precedent (module owns controller, DTOs, use case; `provide(...)` wiring; contracts only) — `apps/api/src/workflows/registration/` — shape of `workflows/project-archiving/`
- Deferred revision triggers on `goals`, `goal_transitions`, `projects` — pattern 06; `20261214160000_add_workspaces_revision` — the cascade and the backfill raise the Workspace revision at commit
- Dependency US-06-12-api: `test/focus-plan-independence.e2e-spec.ts` rows 1 (Project archive: Goal A `project.archived: true`) and 2 (Project restore with Goal A archived first), `planFullRowsOf` in `test/support/weekly-plan-fixtures.ts` — spec of US-06-12-api — AC-5: rows follow the new rule; plan tables stay equal
- Impact read `GET /focus/impact/project-archive/{projectId}` (`goalCount`, `weeks`) — `focus` (US-06-21-api) — not changed; must agree with the cascade's set

Tests that archive or restore a Project and are candidates for the plan's Changes (grep, not yet
judged): `test/projects-archive.e2e-spec.ts`, `projects-restore.e2e-spec.ts`,
`goals-archive.e2e-spec.ts` (the PRJ-AC-025/032 "no Goal changes" case), `goals-progress.e2e-spec.ts`,
`focus-plan-save.e2e-spec.ts`, `workspace-revision.e2e-spec.ts`, `focus-plan-independence.e2e-spec.ts`;
`test/support/projects-test-module.ts` (wires `ArchiveProject`); `projects/application/archive-project.spec.ts`,
`.int-spec.ts`, `restore-project.spec.ts`; the goals `*.archive-race.int-spec.ts` files and
`goal-references.race.int-spec.ts` (race Goal writes against `archiveProject.execute`); focus
`confirm-first-plan.race`, `get-weekly-plan`, `save-plan-changes`, `save-plan-changes.race` int-specs;
contributions e2e that restore an entity (`contributions-create`, `-update`, `-delete`, `-lifecycle`)
for the BR-014 period after Restore. Fixtures that seed an archived Project with an unarchived Goal by
SQL still run, but that state no longer arises.

## Answered by the repository

- **R1** Where do Archive and Restore Project live? — In `apps/api/src/workflows/project-archiving/` (controller, use cases), calling new operations of the `projects` and `goals` contracts with one `tx`; `goals` → `projects` stays the only module edge; no `forwardRef` _(pattern 01 (workflow bullet); module map (workflow row, planned); root AGENTS §3.7, §3.9)_
- **R2** Do the routes or the response change? — No: same paths, `operationId`s, `@ApiTags('projects')` and `200` `ProjectResponseDto`, same `404`/`403`; the generated client and the web BFF stay as they are _(story Notes; FR-015 (restore immediate); ADR-011)_
- **R3** Lock order of the cascade — Project row first (its conditional `UPDATE` waits for every `lockOfChild` `FOR SHARE` holder), then the Goals in ascending ID; the set is read after the Project lock, so a Goal archived on its own by a concurrent request is skipped _(pattern 01; `lockForPlan` precedent; ADR-014 order (no week row is touched))_
- **R4** Does each cascaded Goal get `version + 1` and a history row? — Yes: `archived` / `restored` row at the Project's transition time, `version + 1`, status and progress untouched _(ADR-012 Column, State transitions; EPIC-02 §7; PRJ-AC-025)_
- **R5** Repeat of Archive or Restore — `200` with the current Project, no Goal touched, no history row, no `version` change _(ADR-016 §4; NFR-003 (cont.); pattern 01)_
- **R6** Refusal for a Goal of an archived Project after the cascade — `409 project_archived` (Project lock checked first); `goal_archived` only under an Active Project _(D-06-28; Existing code row "Goal use cases")_
- **R7** Contribution dates inside the archived period after Restore — Refused by the existing BR-014 check once the transitions exist; no new code _(BR-014 (cont., D23); D43; `wasEligibleDuring`)_
- **R8** Plans, Contributions, Progress Events — Untouched; Needs Review stays derived on read _(PRJ-AC-028, 034; GOAL-AC-36; EPIC-02 §7 EPIC-06; D-02-04)_
- **R9** Backfill time — The Project's `archived_at` for the Goal's `archived_at` and its transition `occurred_at` _(D-06-27)_
- **R10** Does a Project archive or restore touch week rows (`assertOpen`)? — No: Project and Goal lifecycle is not week-owned data; US-06-12-api AC-1 runs them against a finalized week _(ADR-014 (week-owned data); D-06-02; US-06-12-api spec)_
- **R11** Does Restore need a guard beyond the mark? — No: every change of a Goal is refused while its Project is archived, so Restore restores each marked Goal, clears the mark and records `restored` _(BR-011; D-06-28)_
- **R12** Cross-Workspace — Load-then-check before any write, `403` / `404` as today; the cascade only reads Goals of that Project and Workspace _(ADR-011; NFR-002)_
- **R13** Archive Goal on a Goal archived with its Project — `200` with the current Goal, no change, before any Project lock; code untouched. D-03-07 refuses a Goal that is not archived, a state D43 removes; the `goals-archive` D-03-07 case seeds it by SQL _(ADR-016 §4; pattern 01 (D-03-27); D-03-07; `archive-goal.ts`)_

## Questions for the human

### Q1 [data] — non-blocking

- **Question:** How is "archived together with its Project" stored on a Goal?
- **Why it matters:** Restore Project must select exactly those Goals (PRJ-AC-032), the migration
  must write it (D43), and US-06-23-api reads it. `goals` has only `archived_at` and four
  transition kinds today.
- **Recommended:** a `goals`-owned column on `app.goals` (e.g. `archived_with_project boolean NOT
NULL`, added per pattern 06's three statements, `false` for existing rows before the backfill),
  set by the cascade and the backfill, cleared by Restore. Keep the transition kinds as they are,
  so `wasEligibleDuring` and BR-014 stay untouched. Comparing `archived_at` with the Project's
  is rejected: Restore clears the Project's `archived_at`, and two equal times are not proof.
  EPIC-03 §7 leaves the storage design to engineering, so SPECIFICATION may settle it; asked because US-06-23-api consumes it.

### Q2 [data] — non-blocking

- **Question:** Does the backfill also raise each Goal's `version` and `updated_at`, and may one
  migration transaction write Goals of many Workspaces?
- **Why it matters:** ADR-012 ties the archive flag to `version`; pattern 06 says a transaction
  writes rows of one Workspace only, and the deferred revision triggers fire for every Workspace
  touched.
- **Recommended:** `version + 1` and `updated_at` = migration time, as for a cascaded Goal (an
  open edit form then gets `409`, not a silent overwrite); one migration transaction is
  acceptable: the pattern rule binds code under `src`, and each revision is raised once at commit.

## Needs an ADR

None. The workflow `project-archiving` is in the module map (planned, BR-009 D43); new contract
operations of `projects` and `goals` keep the `goals` → `projects` direction.

## Drift

- D-02-03 ("Restore rebuilds nothing", Archive changes only the Project) and EPIC-03's old "archive
  flag unchanged" statement are partly superseded by D-06-29 / BRD D43; plans are still not rebuilt.
- D-03-07 (`409 project_archived` for Archive Goal) vs ADR-016 §4 for a Goal now archived with its Project: settled by R13.
