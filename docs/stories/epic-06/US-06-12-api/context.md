---
artifact_type: context
story: US-06-12-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-16T11:15:16Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-12-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 2d4e26ab8685 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 587742a7567f }
  - { path: docs/architecture/module-map.md, commit: fd7f0cc00e8e }
---

# US-06-12-api — Context

## Story in one line

A test-only story (as US-05-05-api): it proves that Project archive, restore and priority
edits, Goal archive, restore, complete, reopen and edits, progress updates and Contribution
add, edit and delete never change a stored plan version, its Goals, its Planned Attention or
the plan's order. The operations run through the application's own use cases. It also covers a
seeded finalized week. This closes the carry-overs D-02-03, D-02-04, D-03-05 and D-05-04
(D-06-03). It adds no endpoint, DTO, error or migration.

## Sources

### docs/product/archipelago-business-requirements.md

#### §6 Plan Version

> - **Plan Version** — immutable; created only by explicit Confirm/Save Changes for current/future weeks. Source S6.

#### BR-009

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status/flags or Weekly Focus; restore is immediate and does not restore archived Goals.

#### BR-010

> - **Rule:** Status (Active/Completed) and Archived are independent. **Mark as Completed** only for an Active, non-archived Goal at 100% with confirmation; reaching 100% never completes automatically. Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event. Completed Goals may still have metadata edited.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### BR-015

> - **Rule:** No create/edit/delete in a finalized week; cross-week date change requires both weeks unfinalized, else the whole update is rejected atomically. Restoring an entity never unlocks a finalized Contribution.

#### BR-016

> - **Rule:** Absolute integer 0–100; may increase or decrease without confirmation; unchanged value cannot be saved; independent of Contributions in both directions.

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.

#### BR-022

> - **Rule:** Newly added Goals must be Active in an Active Project; Goals already in a confirmed plan that later become Completed/Archived may be retained in later versions with a warning.

#### BR-024 — Progress

> - **Rule:** trackedMinutes = Σ minutes of all Contributions in week W. With a confirmed version V and trackedMinutes > 0: Actual(G) = 100·minutes(G)/tracked; Focus = 100·minutes(Goals ∈ V)/tracked; Unplanned = 100 − Focus. Classification is relative to the selected version (Original or Current). Progress never affects these values.

#### BR-029

> - **Rule:** Manual, confirmed, atomic, idempotent, irreversible. Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers. The only exception to immutability is self-service account deletion (FR-046), which removes all of the user's data. Allowed without a plan and/or without Contributions. Any relevant data change after confirmation invalidates it and requires re-review.

#### FR-014

> - **Acceptance criteria:** Only Active Projects; Priority change updates recommendations but not saved plan versions; archived-meanwhile update is rejected.

#### FR-020

> - **Acceptance criteria:** Archive Active or Completed Goal with confirmation; Goal stays in current Weekly Focus with an Archived warning; Restore blocked while Project archived.

#### FR-031 — priority after confirmation

> - Given a priority changes after confirmation, then recommendations update and saved versions do not.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003 — first bullet

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### Decisions 13, 22, 25

> 13. Every confirmation or subsequent save stores a complete, immutable snapshot of the plan.

> 22. Finalized weeks' plan versions are permanently read-only. The only exception is self-service account deletion (BRD FR-046, BR-029), which removes all of the user's data.

> 25. Expected Attention recommendations are computed from current Project and Goal priorities; changing priorities does not rewrite saved Planned Attention.

#### §3 Plan Version, Order, Finalized Week

> | Order of Focus Goals | Set by the user; the tie-break of Expected Attention and the order of every view. It belongs to the plan of the week, not to a Plan Version (BRD D41). |

> | Plan Version | Immutable, full snapshot of Focus Goal IDs, their allocation percentages, version number and server confirmation timestamp. |

> | Finalized Week | Week finalized through Reflection; historical records are immutable. |

#### §4.4 Finalized weeks

> - Finalized weeks: plan history remains permanently read-only; do not offer reopening of a finalized plan.

#### §4.5 Contributions and Progress Events

> - Contributions may be created/edited/deleted only under EPIC-04 rules; permitted changes recompute Actual without creating plan versions. Progress Events (EPIC-05) do not affect Actual.

#### WF-AC-13, 19, 28, 35, 39

> - **WF-AC-13:** Original Plan remains unchanged after later edits.

> - **WF-AC-19:** Previous versions cannot be modified.

> - **WF-AC-28:** Finalized weeks and their versions remain permanently immutable.

> - **WF-AC-35:** Priority changes do not modify saved plan snapshots.

> - **WF-AC-39:** Actual changes do not create Weekly Plan versions.

#### Additional approved invariants

> **Additional approved invariants applying throughout AC testing:** previously confirmed Goals that later become inactive can remain in new versions with warnings; new ineligible Goals cannot be added; no backdated confirmation; version snapshots are immutable.

#### §8 EPIC-02 — Projects

> - Archived Project prevents newly selecting its Goals; existing confirmed plan references remain historically visible.
> - Priority changes affect live recommendations only.

#### §8 EPIC-03 — Goals

> - A confirmed Goal becoming Completed/Archived may remain in later saved versions with a warning.
> - Keep Goal IDs in snapshots and resolve display names carefully; the snapshot's allocation and membership are immutable even if metadata changes. Whether to snapshot display names is an implementation choice.

#### §8 EPIC-04 — Contributions

> - Respect historical timezone and finalized-week editing restrictions.
> - Recalculate Actual when a permitted Contribution is created/edited/deleted; do not mutate Weekly Plan versions.

#### §8 EPIC-05 — Progress Tracking

> - Progress Events and Goal progress percentage are independent of attention allocation.
> - Progress updates do not change Planned or Actual Attention.

#### §9 rows

> | Confirmed Goal later inactive | Keep in later versions with warning; block newly adding inactive Goals. |

> | Priority changed after confirmation | Update recommendation only, never stored plan snapshot. |
> | Contribution edited in open week | Recompute Actual; no plan version. |

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-017, PRJ-BR-019, PRJ-BR-020

> | PRJ-BR-017 | Goals belonging to an archived Project remain in the current Weekly Focus, marked Archived with a warning; plans are not automatically changed. |

> | PRJ-BR-019 | Changing Project Priority affects current attention recommendations, but does not rewrite saved Weekly Plan versions. |
> | PRJ-BR-020 | Archiving/restoring does not delete Contributions, Progress Events or historical/finalized Weekly Reflections. |

#### PRJ-AC-021

> - **PRJ-AC-021:** Priority changes update current recommendations without rewriting stored Weekly Plan versions.

#### PRJ-AC-027, PRJ-AC-028

> - **PRJ-AC-027:** Goals already in Weekly Focus remain in place and display Archived status/warning.
> - **PRJ-AC-028:** Archive does not delete or rewrite Contributions, Progress Events, saved Weekly Plans or finalized Reflections.

#### PRJ-AC-032

> - **PRJ-AC-032:** Restore does not change individual Goal states or automatically change Weekly Focus.

#### PRJ-AC-034

> - **PRJ-AC-034:** Restore does not rewrite finalized historical records.

#### PRJ-AC-041

> - **PRJ-AC-041:** Changes to current Project state do not retroactively modify finalized weeks or stored plan versions.

#### §7 EPIC-06

> - Archiving a Project does not remove its Goals from an existing Weekly Focus or silently alter the current/saved plan.
> - Such entries display Archived state and a warning.
> - Priority changes may influence current attention recommendations, but Original Plan and other saved versions are not overwritten.
> - Restoring a Project does not automatically rebuild Weekly Focus.

### docs/epics/EPIC-03_Goals_Management.md

#### §2.4 Weekly Focus

> - A Completed Goal already in the current Weekly Focus stays there until the user manually saves a changed plan in Weekly Focus; completion does not automatically remove it. Weekly Reflection never changes plans (C13).
> - An archived Goal already in Weekly Focus stays there with an Archived warning.
> - Goal Priority updates can affect current recommendations but must not rewrite saved Weekly Focus plan versions.

#### GOAL-AC-31, GOAL-AC-32

> - **GOAL-AC-31:** Archive retains Goal in current Weekly Focus with Archived warning.
> - **GOAL-AC-32:** Completed Goals remain in current Weekly Focus until a manual plan change in Weekly Focus (Reflection does not modify plans).

#### GOAL-AC-36

> - **GOAL-AC-36:** Archive, Restore, Complete and Reopen do not rewrite finalized Contributions, Progress Events, weekly plan versions or Reflections.

### docs/epics/EPIC-04_Contributions_Management.md

#### §7 EPIC-06

> - Contributions feed Actual Attention calculations.
> - Changing Contributions in open weeks updates current aggregates, not stored Original Plan or plan versions.

### docs/epics/EPIC-05_Progress_Tracking.md

#### PRG-AC-34

> - **PRG-AC-34:** Progress Updates do not alter Weekly Focus plans or Contributions.

#### §7 EPIC-06

> | EPIC-06 — Weekly Focus Planning | Progress may inform goal-completion analytics, but does not change focus selection, Expected Attention or saved Weekly Plan versions. |

### docs/epics/EPIC-08_Weekly_Reflection.md

#### Finalized-state checks

> - **Finalized-state checks already exist when this epic starts.** Contributions (EPIC-04), Progress Events (EPIC-05) and Weekly Plans (EPIC-06) are delivered earlier and check "week finalized" through the `weeks` module introduced for EPIC-04 (ADR-014). This epic adds the Reflection, its Draft and the finalization workflow (`workflows/week-finalization/`: Reflection and week state in one Unit of Work); the draft `revision` is the `version` of ADR-012; it does not retrofit checks into the other modules. Its review verifies each of those mutations against a really finalized week (§7.2, WR-AC-39, WR-AC-40).

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — state transitions without a payload

> - **State transitions without a payload** (archive, restore, complete, reopen) do not take
>   `version`. Their conditional write checks the state they start from (`WHERE … AND archived_at IS
NULL`) and increments `version`. A transition whose target state is already reached is a
>   success with the current resource and no change; one that is not allowed from the current state
>   is a `409` with the resource's own code, named in that story's spec (ADR-016 §4; amended
>   2026-11-25).

### docs/adr/ADR-014-weeks-module.md

#### Decision — finalized state and the lock

> - A mutation of week-owned data calls "assert open" for every week it touches (both weeks of a
>   cross-week Contribution edit) before changing anything. The call ensures the row exists and
>   takes a shared row lock on it; a finalized week raises the module's error, which the caller
>   maps to its own `409` code (EPIC-04 "Week finalized").

> - Until EPIC-08 ships nothing sets `finalized_at`, but every mutation written from EPIC-04 on
>   already calls the contract.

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

#### D-06-11

> - **Decision:** BR-020 D41: the plan holds one row per Goal ever in it, with its `position`,
>   separate from the version rows `(version, goal, planned attention)`. A new order alone rewrites
>   positions only, with no new version. A Goal a later version drops keeps a position after the
>   current members; how History shows it is settled by US-06-10-api.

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

#### D-03-05

> - **Decision:** EPIC-03 delivers the Goal's own record and its lifecycle history, and tests that
>   Create, Edit, Archive, Restore, Complete and Reopen change only them. The rest is delivered and
>   tested by the epics that own that data, once it exists:

> - Weekly Focus keeps Archived and Completed Goals with a warning (GOAL-AC-31, 32) → EPIC-06.
> - Lifecycle actions never rewrite finalized Contributions, Progress Events, plan versions or
>   Reflections (GOAL-AC-36) → EPIC-04, 05, 06, 08.

### docs/stories/epic-05/decisions.md

#### D-05-04

> - **Decision:** Proposed placement. PRG-AC-34 has two parts. "Progress updates do not alter
>   Contributions" is proven here (US-05-05-api). "Progress updates do not alter Weekly Focus plans"
>   (and EPIC-05 §7: no change of focus selection, Expected Attention or saved plan versions) needs
>   plans, which EPIC-06 creates; its backlog proves it.

## Existing code

| What                                           | Where                                                                                                                                                                | Use                                                                                                                                                                                                             |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Confirm, save, read, History of a plan         | `POST`/`PUT`/`GET /focus/plans/{week}`, `GET …/versions` (`focus/presentation`)                                                                                      | make v1 (Original) and v2 (Current) over HTTP; read the plan and its versions before and after each operation                                                                                                   |
| Expected read                                  | `GET /focus/expected-attention?goalId=…` (D-06-15)                                                                                                                   | AC-1 (a priority change moves it), AC-3 (progress leaves it as it was)                                                                                                                                          |
| Attention read (dependency, US-06-11-api spec) | `GET /analytics/weeks/{week}/attention`, contract `WeekAttention`                                                                                                    | consumed only if the spec checks that Actual moves while versions stay (AC-4); its int test already asserts `planRowsOf` unchanged after a Contribution add, edit or delete in an open week (US-06-11-api AC-6) |
| Project operations                             | `POST /projects/:id/archive`, `…/restore`, `PATCH /projects/:id` (`{ name, priority, version }`)                                                                     | AC-1                                                                                                                                                                                                            |
| Goal operations                                | `POST /goals/:id/archive`, `…/restore`, `…/complete`, `…/reopen`, `PATCH /goals/:id`, `PATCH /goals/:id/progress` (`{ progress, version }`)                          | AC-2, AC-3                                                                                                                                                                                                      |
| Contribution operations                        | `POST /contributions` (with `requestId`), `PATCH /contributions/:id` (with `version`), `DELETE /contributions/:id`                                                   | AC-4                                                                                                                                                                                                            |
| Plan rows                                      | `test/support/weekly-plan-fixtures.ts` → `planRowsOf` (the four plan tables without `id`/`created_at`), `seedGoals`, `insertPlanVersion`                             | "unchanged" checks (see Q3); `insertPlanVersion` is not used (story Notes; US-06-11-api Tests)                                                                                                                  |
| Week rows                                      | `test/support/week-fixtures.ts` → `insertWeek`, `finalizeWeek`, `weekRowsOf`                                                                                         | the seeded finalized week (D-06-02)                                                                                                                                                                             |
| e2e callers and Goal helpers                   | `test/support/week-e2e.ts` → `weekCaller`, `getWith`; `goal-transition-e2e.ts` → `postGoalAction`, `seedGoal`, `snapshotOf`; `project-fixtures.ts` → `insertProject` | seeding and state changes, as `test/goals-progress-independence.e2e-spec.ts`                                                                                                                                    |
| Whole-row precedent                            | `contributionFullRowsOf`, `progressEventFullRowsOf`, `expectUnchanged` in `test/goals-progress-independence.e2e-spec.ts` (US-05-05-api)                              | the model for a whole-row plan fixture and the one-file layout                                                                                                                                                  |
| Clock                                          | `test/support/fake-clock.ts` (`FakeClock.set`)                                                                                                                       | move the clock to a later week before a sign-in (pattern 03)                                                                                                                                                    |

## Answered by the repository

| #   | Question                                                                     | Answer                                                                                                                                                                                                                                                | Source                                                                    |
| --- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| R1  | Does any module outside `focus` write the plan tables?                       | No. Only `focus` writes them; `goals` mentions plans only in comments of `goal-references.ts`. The behaviour already holds, so the tests should pass on their first run, as US-05-05-api's did. No production code is added just to make a test fail. | grep of `projects`, `goals`, `contributions`, `weeks`                     |
| R2  | Can a priority or name edit reach a version?                                 | No. A version stores Goal IDs and Planned Attention only, with no priority or name. Names and flags are read live.                                                                                                                                    | D-06-03; `schema.prisma` `WeeklyPlanVersionGoal`; module map → `focus`    |
| R3  | Does the order count as plan data that must stay unchanged?                  | Yes. Positions are plan rows apart from versions (D-06-11). No operation of this story may change them either.                                                                                                                                        | D-06-11; `planRowsOf().positions`                                         |
| R4  | Which plan `version` do lifecycle transitions bump?                          | Their own resource's `version` (Goal or Project), never the plan's.                                                                                                                                                                                   | ADR-012 state transitions                                                 |
| R5  | How are the Goals read after an archive or complete?                         | `GET /focus/plans/{week}` and `…/versions` show live `completed`, `archived` and `project.archived` with the stored allocations. The Expected read refuses no Goal for its lifecycle.                                                                 | US-06-03-api, US-06-10-api, D-06-15                                       |
| R6  | What happens to a progress update or Contribution write in a finalized week? | `assertOpen` on the week of now (progress) or of the date (Contribution) refuses it with `409 week_finalized`. If the test finalizes the **current** week, AC-3 and AC-4 operations become refusals instead of successes.                             | ADR-014; `update-goal-progress.ts`, `contribution-gate.ts`; BR-015        |
| R7  | How is a finalized week with versions made?                                  | Through the use cases: confirm (and save v2) while W is current. The confirm's `assertOpen` creates the week row. Then move the `FakeClock` into a later week and call `finalizeWeek(W)` (D-06-02).                                                   | D-06-02; `week-fixtures.ts`; pattern 03 (set the clock before signing in) |
| R8  | Contribution dates?                                                          | Not after today (`422 date_in_future`, BR-013), so Contributions are dated on or before the clock's day.                                                                                                                                              | `contributions.controller.ts`                                             |
| R9  | Contract, vector set, migration, OpenAPI change?                             | None. A test-only story; no shared vectors (no validation rule, ADR-004).                                                                                                                                                                             | story Notes; US-05-05-api precedent                                       |
| R10 | Restore order when both are archived?                                        | Restore Project, then Restore Goal (BR-011). Goal Restore under an archived Project is refused, so the test follows that order.                                                                                                                       | BR-011, FR-020                                                            |

## Questions for the human

### Q1 [acceptance] — blocking

- **Question:** In AC-4, does "none of these operations" mean only the Contribution operations,
  or every operation of AC-1…AC-3 against a plan whose week is finalized?
- **Why it matters:** PRJ-AC-034, PRJ-AC-041, GOAL-AC-36, WF-AC-28 and BR-029 all name finalized
  history. The answer sets how many finalized cases the tests have and how the week is made
  (R6, R7).
- **Recommended:** Every operation, one case each. A plan with v1 and v2 is confirmed in week W
  while W is current. The clock then moves to W + 1 (the test signs in again) and
  `finalizeWeek(W)` runs. These operations run at W + 1 and succeed: Project archive, restore and
  priority edit; Goal archive, restore, complete, reopen and edit; a progress update; a
  Contribution add, edit and delete in W + 1. A Contribution add, edit and delete in W is refused
  `409 week_finalized` (BR-015). After each one, W's plan rows equal their snapshot.

### Q2 [scope]

- **Question:** One new e2e file that drives every operation over HTTP, or int tests on the use
  cases? Should it re-prove what other tests already show? US-06-11-api AC-6 covers
  Contributions in an open week at int level, and US-06-05-api AC-3 covers priorities, but
  changes them with SQL `UPDATE`.
- **Why it matters:** The test level, the file and how much the story overlaps with existing
  tests.
- **Recommended:** One new `test/focus-plan-independence.e2e-spec.ts`, modelled on
  `test/goals-progress-independence.e2e-spec.ts` (US-05-05-api). Projects and Goals are seeded
  with fixtures (`insertProject`, `seedGoals`), as US-05-05-api did. The plan, v2, every state
  change, progress update and Contribution go through HTTP (story Notes: "through the
  application's own use cases"). It re-proves the open-week Contribution and priority cases over
  HTTP and leaves the existing tests as they are.

### Q3 [data]

- **Question:** What does "every stored version is unchanged" compare?
- **Why it matters:** `planRowsOf` leaves out `id` and `created_at`, so a delete and re-insert
  with equal values would pass.
- **Recommended:** Add a fixture `planFullRowsOf(workspaceId)` to `weekly-plan-fixtures.ts`. It
  takes whole `SELECT *` rows of the four plan tables, like `progressEventFullRowsOf`. Snapshot
  it before each operation and require deep equality after. Also assert that the plan read and
  History bodies keep their stored parts (`version`, numbers, `confirmedAt`, Goal IDs, Planned
  Attention, order), with only the live flags changed. Compare one bystander Workspace's plan
  rows per AC, as US-05-05-api did.

### Q4 [acceptance]

- **Question:** WF-AC-19 ("Previous versions cannot be modified") is in `epic_refs`, but no AC
  states how it is proven. Should the story also prove that no endpoint edits or deletes a
  version, as US-05-05-api did for Progress Events (OpenAPI check plus probes)?
- **Why it matters:** It adds an OpenAPI assertion: paths under `/focus/plans` offer only
  `get`, `post` and `put`, and `…/versions` only `get`. It also adds `PATCH` and `DELETE`
  probes on `/focus/plans/{week}/versions/…` that answer `404 route_not_found` and leave the
  rows equal. If included, pattern 07 joins `rules`.
- **Recommended:** Yes, both checks. This matches the decision recorded at US-05-05-api Q1.

### Q5 [rules]

- **Question:** For AC-1 (new priority) and AC-2 (Goal edit), should the test also assert that
  Expected **does** change, not only that versions do not?
- **Why it matters:** PRJ-AC-021, FR-014, FR-031 and §9 say a priority change "updates
  recommendation only". US-06-05-api AC-3 proved this only with SQL updates.
- **Recommended:** Yes. Read `GET /focus/expected-attention` before and after the `PATCH`; the
  values move and the plan rows stay equal.

## Needs an ADR

None.

## Drift

None.
