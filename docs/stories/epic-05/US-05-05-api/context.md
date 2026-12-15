---
artifact_type: context
story: US-05-05-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-12T15:08:54Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-05/US-05-05-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: af8c74a8eb06 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 39424207d8a8 }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 029257e94af5 }
  - { path: docs/architecture/module-map.md, commit: af8c74a8eb06 }
---

# US-05-05-api — Context

## Story in one line

A test-only story in module `goals`, modeled on US-04-17-api. One HTTP e2e file shows that the
delivered endpoints keep three things apart. Contribution Create, Edit and Delete never touch a
Goal's progress, `version` or Progress Events, and Update Progress never touches Contributions.
Goal Complete and Reopen at 100% create no Event and keep 100%. Goal Archive, Restore, Complete,
Reopen and Edit, and Project Archive, Restore and Edit, leave every Progress Event row unchanged,
in open and in seeded finalized weeks. A week the test sets finalized changes no Event, and the
history read still lists that week's Events with `finalized: true`. No endpoint edits or deletes
an Event. A bystander Workspace stays unchanged throughout. The behavior already holds, so the
tests are expected to pass on their first run. No production code is added only to make a test
fail.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-009

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status/flags or Weekly Focus; restore is immediate and does not restore archived Goals.

#### BR-010

> - **Rule:** Status (Active/Completed) and Archived are independent. **Mark as Completed** only for an Active, non-archived Goal at 100% with confirmation; reaching 100% never completes automatically. Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event. Completed Goals may still have metadata edited.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### BR-016

> - **Rule:** Absolute integer 0–100; may increase or decrease without confirmation; unchanged value cannot be saved; independent of Contributions in both directions.

#### BR-017

> - **Rule:** Exactly one immutable event per successful change with previous %, new %, server timestamp, optional note ≤500. Events cannot be edited, deleted or backdated (no Effective Date); Contributions never create events; corrections append a new event. Event week = week containing its server timestamp.

#### BR-029 — what finalization locks

> Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers. The only exception to immutability is self-service account deletion (FR-046), which removes all of the user's data.

#### §6 — Contribution

> - **Contribution** — Goal fixed at creation; Date/Duration/Note editable only while week open and Goal/Project not archived; hard-deleted with confirmation; never touches Progress. Source S4.

#### §6 — Progress Event

> - **Progress Event** — append-only; created only by Update Progress; never by Contributions, Reopen, or Reflection. Source S5.

#### FR-019

> - **Acceptance criteria:** Mark as Completed visible only at 100% for an eligible Active Goal and requires confirmation; Reopen keeps progress and creates no event.

#### FR-025

> - **Acceptance criteria:** Confirmation states that Progress Events are not affected; blocked in finalized weeks or for archived Goal/Project.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003 — first bullet

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

### docs/epics/EPIC-05_Progress_Tracking.md

#### PRG-AC-16

> - **PRG-AC-16:** Existing Progress Events cannot be edited or deleted.

#### PRG-AC-25

> - **PRG-AC-25:** Reopen preserves Progress and does not create a Progress Event.

#### PRG-AC-30

> - **PRG-AC-30:** Finalized Progress Events remain immutable and viewable.

#### PRG-AC-33

> - **PRG-AC-33:** Finalizing a week does not modify existing Progress Events.

#### PRG-AC-34

> - **PRG-AC-34:** Progress Updates do not alter Weekly Focus plans or Contributions.

#### §1 Out of scope — Contributions

> - Creating Progress Events from Contributions (D1).

#### §2.1 rule 7

> 7. A Completed Goal's progress is locked until **Reopen Goal**. Reopening preserves the current percentage and does not create a Progress Event.

#### §2.1 rule 9

> 9. Progress is independent of Contributions. Creating, editing, or deleting Contributions never automatically modifies Goal progress or Progress Events.

#### §2.2 — immutable

> - Events cannot be backdated, edited, or deleted.

#### §2.2 — no Event for Reopen

> - No Event is created for unchanged values, failed saves, or Reopen Goal.

#### §2.3 rule 2

> 2. A finalized week's Events remain immutable and viewable. The only exception is self-service account deletion (BRD FR-046, BR-029), which removes all of the user's data.

#### §2.3 rule 8

> 8. Finalizing a week does not rewrite previous Events or retroactively change saved Weekly Plans/Reflections.

#### §7 — EPIC-03 row

> | EPIC-03 — Goals Management | Owns Active/Completed lifecycle, Mark as Completed confirmation, Reopen, Archive and Restore; EPIC-05 respects those states. |

#### §7 — EPIC-04 row

> | EPIC-04 — Contributions Management | Time records and manual progress are independent. Contribution changes never create, alter or delete Progress Events. |

#### §7 — EPIC-08 row

> | EPIC-08 — Weekly Reflection & Finalization | Uses immutable Events and week-specific timezone boundaries for historical reporting; finalized weeks are not rewritten. |

#### §8 — append-only

> - All Events are append-only and independent of Contribution mutations.

#### §9 QA — Reopen

> - [ ] Completed Goal blocks updates; Reopen preserves progress without Event.

#### §9 QA — Contributions

> - [ ] Contribution changes never modify progress or event history.

### docs/epics/EPIC-04_Contributions_Management.md

#### CON-AC-31

> - **CON-AC-31:** Delete does not delete or modify manual Progress Events.

#### §1 Out of scope

> - Deleting or modifying Progress Events as a side effect of Contribution operations.

#### Delete — on success

> - On success, remove the Contribution and recalculate affected duration aggregates; **Progress Events remain unchanged**.

#### §10 — EPIC-05

> - Contribution time and manual Goal percentage progress are separate.
> - Contribution deletion or duration changes never automatically modify Progress Events.

### docs/epics/EPIC-03_Goals_Management.md

#### GOAL-AC-26

> - **GOAL-AC-26:** Reopen changes Completed to Active without resetting progress or deleting history.

#### GOAL-AC-36

> - **GOAL-AC-36:** Archive, Restore, Complete and Reopen do not rewrite finalized Contributions, Progress Events, weekly plan versions or Reflections.

#### §2.2 rule 6

> 6. Confirming completion changes status to `Completed` and preserves progress and history.

#### §2.2 rule 8

> 8. Reopen changes status to `Active` without resetting progress, including when progress is 100%.

#### §2.3 rule 4

> 4. Archive preserves Goal status, progress, Contributions, Progress Events, Weekly Focus membership and finalized history.

#### §2.3 rule 11

> 11. Archiving or restoring a Goal never modifies finalized Contributions, Progress Events, weekly plans or Reflections.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-020

> | PRJ-BR-020 | Archiving/restoring does not delete Contributions, Progress Events or historical/finalized Weekly Reflections. |

#### PRJ-AC-028

> - **PRJ-AC-028:** Archive does not delete or rewrite Contributions, Progress Events, saved Weekly Plans or finalized Reflections.

#### PRJ-AC-034

> - **PRJ-AC-034:** Restore does not rewrite finalized historical records.

#### PRJ-AC-041

> - **PRJ-AC-041:** Changes to current Project state do not retroactively modify finalized weeks or stored plan versions.

#### §7 — EPIC-04 and EPIC-05

> - Historical Contributions and Progress Events are retained.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — tests

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its resources as a user of another Workspace and expects `403`, and lists them and expects an empty result.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — one version per Goal

> A Goal has one `version` for its metadata, status, archive flag and progress.

#### Decision — state transitions

> - **State transitions without a payload** (archive, restore, complete, reopen) do not take `version`. Their conditional write checks the state they start from (`WHERE … AND archived_at IS NULL`) and increments `version`.

### docs/adr/ADR-014-weeks-module.md

#### Decision — contract: mark finalized

> | mark a week finalized                       | Only the finalization workflow of EPIC-08                                            |

#### Decision — nothing finalizes before EPIC-08

> - Until EPIC-08 ships nothing sets `finalized_at`, but every mutation written from EPIC-04 on already calls the contract.

### docs/stories/epic-05/decisions.md

#### D-05-01 item 4

> 4. The history read (US-05-04-api) and the independence checks (US-05-05-api, after US-04-17-api) are separate, `normal`.

#### D-05-02 — what this story keeps

> EPIC-05 keeps what makes it computable: every Event stores its previous and new value and a server timestamp, and Events are never changed (US-05-02-api, US-05-05-api).

#### D-05-03 — seeded finalized weeks

> - **Decision:** Proposed placement, as D-04-10. Nothing can finalize a week before EPIC-08 and nothing changes the profile timezone before EPIC-09. PRG-AC-30, PRG-AC-31, the defensive refusal of C14 (§2.3.4) and the Finalized marker are proven with a week whose `finalized_at` is set by the test or a seed;

#### D-05-03 — PRG-AC-33 in part

> PRG-AC-33 is proven here only as "setting a week finalized changes no Event"; EPIC-08 proves it with its Finalize workflow, and the race of a Finalize with a running progress update.

#### D-05-04

> - **Decision:** Proposed placement. PRG-AC-34 has two parts. "Progress updates do not alter Contributions" is proven here (US-05-05-api). "Progress updates do not alter Weekly Focus plans" (and EPIC-05 §7: no change of focus selection, Expected Attention or saved plan versions) needs plans, which EPIC-06 creates; its backlog proves it.

#### D-05-09

> - **Decision:** Besides the port without an update or delete method (US-05-02-api), the database refuses every `UPDATE` and `DELETE` of a row of `app.goal_progress_events` with an error: a `BEFORE UPDATE OR DELETE` trigger added by US-05-08-api. Test cleanup gets past it only in test support, never in `apps/api/src`;

#### D-05-11

> - **Decision:** The database also refuses `TRUNCATE app.goal_progress_events` with an error: a statement-level `BEFORE TRUNCATE` trigger added by US-05-08-api next to the row trigger of D-05-09. No test cleanup truncates the table; it removes only its own Workspaces' Events.

### docs/stories/epic-04/decisions.md

#### D-04-10 — hand-off of CON-AC-31

> Likewise no Progress Event exists before EPIC-05: US-04-17-api proves that Create, Edit and Delete leave the Goal's progress and `version` untouched; EPIC-05 proves that Progress Events are untouched (CON-AC-31).

### docs/stories/epic-03/decisions.md

#### D-03-05 — Progress bullet

> - Progress updates blocked for a Completed or Archived Goal, 100% never completing, Reopen creating no Progress Event (GOAL-AC-22, 25, 26, 29) → EPIC-05.

#### D-03-05 — GOAL-AC-36 bullet

> - Lifecycle actions never rewrite finalized Contributions, Progress Events, plan versions or Reflections (GOAL-AC-36) → EPIC-04, 05, 06, 08.

### docs/stories/epic-02/decisions.md

#### D-02-04

> - **Decision:** EPIC-02 tests that Archive, Restore and Edit change only the Project's own record. The cross-epic tests the epic's Definition of Done asks for — Project operations never delete or rewrite Contributions, Progress Events, saved Weekly Plan versions or finalized Reflections (PRJ-BR-020, PRJ-AC-028, PRJ-AC-034, PRJ-AC-041) — are written by the epics that own that data, once it exists.

## Existing code

Later stages read the `dependency_spec` (US-05-04-api `spec.md`) whole. This story uses one part
of it: `GET /api/v1/goals/:id/progress-events`, whose per-Event `finalized` and `weekStart` serve
AC-4 ("still listed with the Finalized flag"). It also drives the delivered
`PATCH /api/v1/goals/:id/progress` (body `{ progress, note?, version }`, US-05-02-api). There is
no vector set, because no validation rule is involved.

| What | Where | Use |
| --- | --- | --- |
| US-04-17-api e2e: `seedWorkspace` (open + seeded finalized Contribution, `FakeClock` 2026-03-18), `bystander()`, `expectUnchanged(call, capture, captureBystander)` (asserts 2xx, then deep-equal) | `apps/api/test/contributions-lifecycle.e2e-spec.ts` | the template; the plan picks a new file or an extension of this one |
| `snapshotOf(projectId, goalId)` (Goal row `SELECT *` + `goal_transitions`), `seedGoal`, `postGoalAction(app, token, id, 'archive'\|'restore'\|'complete'\|'reopen')` | `test/support/goal-transition-e2e.ts` | Goal row for AC-1, Goal actions for AC-2 and AC-3 |
| `contributionFullRowsOf(workspaceId)`: every column, timestamps included | `test/support/contribution-fixtures.ts` | Contribution snapshot for AC-1, second half |
| `insertGoal({ progress, status, archived })`, `insertProgressEvent({ workspaceId, goalId, previousProgress, newProgress, note?, occurredAt, id? })` (raw `INSERT`; the trigger allows `INSERT`) | `test/support/goal-fixtures.ts` | seeds Events in any week, including a finalized one |
| `progressEventsOf(goalId)`: selects only `previous_progress, new_progress, note, occurred_at, workspace_id` | same | **not whole-row**: it lacks `id` and `goal_id` |
| **Missing:** a full-row Event snapshot (every column of `app.goal_progress_events`, per Workspace or Goal, ordered `occurred_at, id`) | — | needed for "whole-row equality" (story Notes); additive, like `contributionFullRowsOf` |
| `weekCaller(app, entries?)` (UTC from `2000-01-03`, signed in), `getWith` | `test/support/week-e2e.ts` | callers and bystander |
| `insertWeek(ws, monday, finalized)`, `finalizeWeek(ws, monday)` (`UPDATE app.weeks SET finalized_at`), `weekRowsOf` | `test/support/week-fixtures.ts` | seeded finalized weeks (D-05-03); AC-4 "set finalized by the test" |
| `cleanIdentity()` → `deleteProgressEventsOf(workspaceIds)` | `test/support/identity-fixtures.ts` | cleanup past the trigger (D-05-09, D-05-11; pattern 03) |
| Only writer of `app.goal_progress_events`: `PrismaGoalRepository.appendProgressEvent` (called by `UpdateGoalProgress`) | `goals/infrastructure/prisma-goal-repository.ts` | basis of the "holds already" expectation |
| `transition()` (archive, restore, complete, reopen) writes `app.goals` (+`version`) and `app.goal_transitions`; `update()` and `setProgress()` write `app.goals` only | same | Goal `version` changes in AC-2 and AC-3; only Events and Contributions are compared there |
| Triggers `goal_progress_events_refuse_row_change` (`BEFORE UPDATE OR DELETE`) and `…_refuse_truncate` | `prisma/migrations/20261212134755_refuse_goal_progress_event_changes` | the database half of PRG-AC-16 (US-05-08-api), already tested by `goal-progress-events-immutability.int-spec.ts` |
| Routes on `goals.controller.ts`: `GET :id/progress-events`, `PATCH :id/progress` and no other progress-event route; an unknown route answers `404 route_not_found` | `goals/presentation/goals.controller.ts`, `src/common/api-exception.filter.ts` | AC-4 "no endpoint edits or deletes" |
| `buildOpenApiDocument()`; `document.paths[...]` | `src/openapi.ts`, `test/openapi.e2e-spec.ts` | optional proof of AC-4 from the contract |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Can a Contribution operation write a Goal or an Event? | No. `contributions` reaches a Goal only through `GoalReferences` `lockForNew` / `lockForExisting` (`FOR SHARE`, no write), and only `appendProgressEvent` inserts Events | module map; `prisma-goal-repository.ts` |
| R2 | Does AC-1 compare the whole Goal row? | Yes for Contribution operations: `progress`, `version`, `updated_at` and history are unchanged, as in US-04-17-api. The Events of that Goal are compared as whole rows too | story AC-1; D-04-10 |
| R3 | Is the Goal row unchanged in AC-2 and AC-3? | No. Lifecycle and Edit increment `version` and set `updated_at`, so these ACs compare Events (and AC-2 `progress = 100`), not the Goal row | ADR-012; story AC-2, AC-3 |
| R4 | Which Contributions does AC-1's progress update leave unchanged? | All of the Goal's (open and seeded finalized week) and the bystander's. The update writes only the Goal, one Event and the current week row | story AC-1; `UpdateGoalProgress` |
| R5 | How is a finalized-week Event made? | Seeded: `insertProgressEvent` at an instant in a past week, then `insertWeek(…, true)` or `finalizeWeek`. `PATCH …/progress` can only write in the current open week | D-05-03; ADR-014 |
| R6 | How is PRG-AC-33 shown "in part"? | Seed Events in a week with an open row, snapshot them, `finalizeWeek`, compare, then `GET …/progress-events` shows them with `finalized: true` | D-05-03; US-05-04-api spec AC-3 |
| R7 | Is Reopen at 100% an Event? | No: AC-2 is Complete (seeded `progress: 100` + Events), then Reopen; `progress` stays 100 and the Event rows deep-equal their snapshot | PRG-AC-25; BR-010; FR-019 |
| R8 | Bystander? | One other Workspace with a Goal, Events and Contributions, compared once per AC, as US-04-17-api AC-4. No new `403` test, since ADR-011 tests exist per endpoint | story Notes; NFR-002; ADR-011 |
| R9 | Which Goal and Project operations does AC-3 drive? | `POST /goals/:id/{archive,restore,complete,reopen}`, `PATCH /goals/:id`, `POST /projects/:id/{archive,restore}`, `PATCH /projects/:id`, each answering 2xx | story AC-3; US-04-17-api spec |
| R10 | Tests fail first? | Not required. They are expected to pass on the first run; TEST_FIRST records that, and a failing test names a defect in the module that wrote the row | story Notes |
| R11 | Weekly Focus untouched, Finalize action, Finalize race? | Out of scope: EPIC-06 (D-05-04), EPIC-08 (D-05-03; NFR-003 race part) | D-05-03, D-05-04 |
| R12 | Cleanup? | `cleanIdentity()` only; never `TRUNCATE` | D-05-11; pattern 03 |
| R13 | New file or an extension of `contributions-lifecycle.e2e-spec.ts`? | PLANNING decides; the story asks for one e2e file for its operations | story Notes |

## Questions for the human

### Q1 [acceptance] — non-blocking

- **Question:** How does AC-4 prove "no endpoint edits or deletes a Progress Event"? An absence
  has no response to assert.
- **Why it matters:** It decides the test file and its assertions. The database refusal is
  already proven by US-05-08-api (D-05-09). PRG-AC-16 for this story is about the HTTP surface
  only (backlog: "no edit or delete endpoint").
- **Recommended:** Make both checks, because each catches a different regression:
  - **Contract check:** in the OpenAPI document (`buildOpenApiDocument`), every path containing
    `progress-events` has only `get`.
  - **HTTP probe:** `PATCH` and `DELETE /api/v1/goals/:id/progress-events/:eventId` with a real
    Event ID answer `404 route_not_found`, and the Event rows still deep-equal their snapshot.

## Needs an ADR

None. Scoping (ADR-011), concurrency (ADR-012), weeks and seeded finalization (ADR-014, D-05-03)
and test cleanup (D-05-09, D-05-11, pattern 03) are all decided.

## Drift

None. GOAL-AC-36 and PRJ-AC-034/041 speak of *finalized* records. Story AC-3 also requires
Events in open weeks to stay unchanged. This widening is required by BR-017 and §2.2 ("Events
cannot be … edited, or deleted"), so it is not a conflict.
