---
artifact_type: context
story: US-08-10-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-26T19:48:08Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-08/US-08-10-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/api/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/api/docs/api-patterns.md, commit: 05430b17797e }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 327695232163 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: f50d890b4edd }
  - { path: apps/api/docs/patterns/06-persistence-logging.md, commit: 7edde32158c0 }
  - { path: docs/architecture/module-map.md, commit: 33ea415719ac }
---

# US-08-10-api — Context

## Story in one line

Finalizing also keeps the names and states of the Goals and Projects that the confirmed review showed,
and the review of a finalized week is read with them, so no later change of a Goal or Project alters it.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-009

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status, progress or Weekly Focus; restore is immediate.

> - **Rule (cont., D43):** Archiving a Project also archives, in the same operation, every Goal of it that is not archived yet, Active or Completed. Restoring the Project restores exactly the Goals archived together with it; a Goal archived on its own before that stays archived. Goals of Projects archived before this rule are archived as if together with their Project.

#### BR-010

> - **Rule:** Status (Active/Completed) and Archived are independent. **Mark as Completed** only for an Active, non-archived Goal at 100% with confirmation; reaching 100% never completes automatically. Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event. Completed Goals may still have metadata edited.

#### BR-017

> - **Rule:** Exactly one immutable event per successful change with previous %, new %, server timestamp, optional note ≤500. Events cannot be edited, deleted or backdated (no Effective Date); Contributions never create events; corrections append a new event. Event week = week containing its server timestamp.

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.

#### BR-029

> - **Rule:** Manual, confirmed, atomic, idempotent, irreversible. Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers. The only exception to immutability is self-service account deletion (FR-046), which removes all of the user's data. Allowed without a plan and/or without Contributions. A change of the data under review — the week's Contributions, its historical Progress or plan state, the Reflection draft revision or the week status — made after the user confirmed and before the finalization is committed invalidates that confirmation and requires re-review (EPIC-08 D32, §7.2, WR-AC-44).

#### BR-030

> - **Rule:** Start = latest Progress Event strictly before week start (else 0%); End = latest event strictly before week end (else Start); Change = End − Start (pp, may be negative). Goal set: deduplicated union of Original and Current Focus Goals; without a plan, Goals with Contributions or Progress Events in the week.

#### FR-041

> - Given a pending week, then attention uses the same formulas as the Dashboard with an Original/Current toggle.

> - Given the toggle is switched, then the Progress Review Goal set does not change.

> - Given a past week with recorded time, then the week page shows Weekly Attention: the time recorded on each day of the week by Goal, as a stacked bar per day (By day) or as a grid of Goals and days (By goal), with a filter of the Goals shown; it changes no share, deviation or progress value, and it is not shown for a week with no recorded time (D76).

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### NFR-004

> - **Requirement:** Passwords, tokens (including Google codes and ID tokens), session IDs and reflection text never appear in logs or analytics.

### docs/product/Archipelago_PRD_v1.2.md

#### §11 — finalizing

> - Finalizing a week derives its progress review from historical events, never from current goal progress, and never changes goals, contributions or plans.

#### §16 — snapshots

> - Preserve immutable historical plan versions, events and finalized snapshots.

### docs/epics/EPIC-08_Weekly_Reflection.md

#### §3 — D10, D21, D27

> | D10 | After finalization, reflection answers and historical weekly data are read-only. The only exception is self-service account deletion (BRD FR-046, BR-029), which removes all of the user's data. |

> | D21 | Finalization uses one atomic server transaction that checks week state, persists Reflection, marks the week Finalized, and enforces subsequent write restrictions. |

> | D27 | Finalized weeks cannot be reopened in the MVP. |

#### §5.2 — historical display

> - The display is historical: a Goal's current progress today must not overwrite its historical week-end value.

> - Completed/Archived Goals already present in an applicable historical plan remain visible in the review.

> - With no confirmed plan, include Goals with Contributions or Progress Events in that week; do not add all user Goals without relevant activity.

#### §7.2 — atomicity, repeat, no reopening

> - The check and state transition must be atomic relative to competing writes. All endpoints that mutate week-owned historical data must enforce the finalized state and coordinate with the finalization transaction; a UI-only lock is insufficient.

> - An idempotent repeat request must not create duplicate finalized records, notifications, or other side effects.

> - On a definitive transaction failure, leave the week Pending and preserve the Draft. On an ambiguous network failure, retry safely and resolve authoritative server status rather than assuming failure or success.

> - Finalized weeks cannot be reopened in MVP; all relevant historical records and answers remain read-only.

#### §8 — WR-13

> | WR-13 | View Finalized Reflection | Display historical metrics and answers in read-only mode. |

#### §9 — WR-AC-18, 29, 32, 34, 53

> | WR-AC-18 | Reflection does not modify Goal Progress, Goal Status, or Contributions. |

> | WR-AC-29 | Server finalization is atomic with eligibility and concurrency checks. |

> | WR-AC-32 | A failed finalization does not mark the week Finalized. |

> | WR-AC-34 | Finalized Reflection is read-only. |

> | WR-AC-53 | Archive, Restore and Edit of a Project, and Archive, Restore, Complete and Reopen of a Goal, leave a finalized Reflection, its answers and the finalized week's review unchanged (EPIC-02 PRJ-AC-028, 034, 041; EPIC-03 GOAL-AC-36; D-02-04, D-03-05). |

#### §11 — EPIC-02, EPIC-03

> - Archive, Restore and Edit of a Project, and Archive, Restore, Complete and Reopen of a Goal, never delete or rewrite a finalized Reflection, its answers or the review of a finalized week (EPIC-02 PRJ-BR-020, PRJ-AC-028, 034, 041; EPIC-03 GOAL-AC-36).

> - EPIC-02 and EPIC-03 tested only their own records and handed this proof to the epics that own the data (D-02-04, D-03-05): the tests for Reflections and finalized weeks are written in this epic (WR-AC-53).

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-020, PRJ-AC-028, 034, 041

> | PRJ-BR-020 | Archiving/restoring does not delete Contributions, Progress Events or historical/finalized Weekly Reflections. |

> - **PRJ-AC-028:** Archive does not delete or rewrite Contributions, Progress Events, saved Weekly Plans or finalized Reflections.

> - **PRJ-AC-034:** Restore does not rewrite finalized historical records.

> - **PRJ-AC-041:** Changes to current Project state do not retroactively modify finalized weeks or stored plan versions.

### docs/epics/EPIC-03_Goals_Management.md

#### GOAL-AC-36

> - **GOAL-AC-36:** Archive, Restore, Complete and Reopen do not rewrite finalized Contributions, Progress Events, weekly plan versions or Reflections.

### docs/epics/EPIC-05_Progress_Tracking.md

#### PRG-AC-33

> - **PRG-AC-33:** Finalizing a week does not modify existing Progress Events.

### docs/epics/EPIC-07_Alignment_Dashboard.md

#### AD-AC-54

> - **AD-AC-54:** Each Goal of the Focus Goals section shows, in the ADR-020 duration format, the time recorded on it in the selected week — the minutes its Actual share is calculated from, `0 min` when there are none — and the time recorded on it in all weeks. The all-time value is the sum of all Contributions of the Goal as it is now, also for the Previous Week and for a finalized week; it changes no share, deviation or insight, and the Original/Current choice does not change it (BRD D73).

### docs/stories/epic-02/decisions.md

#### D-02-04

> - **Decision:** EPIC-02 tests that Archive, Restore and Edit change only the Project's own record.
> The cross-epic tests the epic's Definition of Done asks for — Project operations never delete or
> rewrite Contributions, Progress Events, saved Weekly Plan versions or finalized Reflections
> (PRJ-BR-020, PRJ-AC-028, PRJ-AC-034, PRJ-AC-041) — are written by the epics that own that data,
> once it exists.

### docs/stories/epic-03/decisions.md

#### D-03-05 — lifecycle and finalized records

> - Lifecycle actions never rewrite finalized Contributions, Progress Events, plan versions or
> Reflections (GOAL-AC-36) → EPIC-04, 05, 06, 08.

### docs/stories/epic-06/decisions.md

#### D-06-03

> - **Decision:** Proposed placement of the carry-overs D-02-03, D-02-04, D-03-05 and D-05-04. The
> warnings for a Focus Goal that is Completed, archived or of an archived Project are read live
> by the plan read (US-06-03-api) and shown on the read view (US-06-03-web) and in Edit
> (US-06-07-api, US-06-07-web); a priority change moves Expected only (US-06-05-api). That
> Project, Goal, progress and Contribution operations never rewrite a stored version is proven by
> one cross-module test story (US-06-12-api). A version stores Goal IDs and allocations, no
> priority, which answers EPIC-02 §13.5.

### docs/stories/epic-08/decisions.md

#### D-08-01 item 2

> 2. Finalizing is four api stories: the transaction with its eligibility (US-08-08-api), the refusal
> of a changed week with the races (US-08-09-api), the review kept as it was (US-08-10-api), the
> proof in the other modules (US-08-11-api). No web story calls the endpoint before the refusal
> exists.

#### D-08-02

> - **Decision:** It keeps them. WR-AC-53 leaves the finalized week's review unchanged by Edit,
> Archive and Restore of a Project and by Archive, Restore, Complete and Reopen of a Goal; the page
> approved on 2026-12-25 says of a finalized week "The review of this week and your answers, as they
> were when it was finalized.", and its note "later changes of a Goal or its Project do not alter it
> (WR-AC-53)", which covers a new name of a Goal too. A pending week is read live. The Dashboard and
> Weekly Focus stay live. Finalizing therefore stores what the review shows and could still change;
> US-08-10-api does it. If the owner wants live names here as well, the gate is the place to say so:
> US-08-10-api then shrinks to tests.

#### D-08-05

> - **Decision:** The user confirms the week as the page shows it. The version the finalization is
> checked against covers all of it, whichever read brought it: the attention of both plan versions,
> the Goals' progress, the time by Goal and day, the answers and the status of the week. Whether a
> new name or state of a Goal or Project counts too is left to the CLARIFICATION of US-08-09-api:
> epic D32 does not name it, and D-08-02 keeps it for good. US-08-09-api settles which response
> carries it and in what form; US-08-02-api to US-08-04-api and US-08-06-api leave room for it.

#### D-08-06 item 3

> 3. D-02-04, D-03-05 (PRJ-BR-020, PRJ-AC-028, 034, 041, GOAL-AC-36): US-08-10-api.

#### D-08-09

> - **Decision:** US-00-41-api adds a test that reads the catalog and fails for an `app` table with
> `workspace_id` that the command of D-08-04 neither moves nor lists as having no week. A later
> story that adds such a table (Reflection drafts, US-08-06-api; the kept review, US-08-10-api)
> makes that test pass in its own scope: it adds the table to the move or to the list.

#### D-08-11

> - **Decision:** The review of a past week is one read, `GET /reflections/weeks/{week}`. US-08-02-api
> gives it with the attention; US-08-03-api (the Goals' progress) and US-08-04-api (the time by day)
> extend that read and add no read of their own. The week is checked once, and a confirmation
> (D-08-05) covers one response. The answers of US-08-06-api may stay a separate read.

#### D-08-13

> - **Decision:** In the Weekly Attention of a past week the Goals of the Current Plan come first, in
> plan order; the Goals outside it follow, most minutes in the week first, ties by Goal ID, as the
> Dashboard's Unplanned Attention orders them. A week without a confirmed plan orders all its Goals
> that way. The api gives the list in this order; the web keeps it, so the first eight Goals of the
> list are the ones with a colour of their own.

#### D-08-14

> - **Decision:** The three answers of a past week and their `version` are read by
> `GET /reflections/weeks/{week}/answers`; the review read `GET /reflections/weeks/{week}`
> (D-08-11) does not carry them. A week with no saved draft answers `200` with three empty answers
> and `version: 0`, the value the first save sends. A reload after a conflict reads the answers
> only; what a confirmation covers (D-08-05) takes the draft `version` from this read.

#### D-08-15

> - **Decision:** The answers of a past week are one row per Workspace and week, written by
> US-08-06-api. The finalization does not copy them: the same row is the finalized Reflection's
> answers, read-only because its week is finalized (`WeekLock.assertOpen`). The state of the week
> is held by `weeks` only. US-08-08-api adds no second table of answers and settles how the
> finalization reads this row through the `reflections` contract (ADR-014).

#### D-08-16

> - **Decision:** In the finalization transaction `reflections` writes nothing. The saved answers row,
> untouched, is the stored Reflection once its week is finalized (D-08-15). A week with no answers
> row gets none: its answers read keeps giving three empty answers at `version: 0` (D-08-14). The
> one write of US-08-08-api is the mark on the week row; "stores the Reflection" (epic D21, ADR-014)
> means this.

#### D-08-17

> - **Decision:** The finalization compares the confirmation with the review as the page shows it, not
> with every change of the records behind it: a change the review does not show (a Contribution's
> note), changes that cancel out and a change undone before Finalize do not refuse it. Every save
> of the answers counts, through their `version`. A new name or state (completed, archived) of a
> Goal or Project in the review, made after the user read it, counts as a change and refuses the
> finalization until the review is read and confirmed again. US-08-10-api keeps the very names and
> states that were compared; the conflict banner of US-08-10-web mentions Goals and Projects.

#### D-08-18

> - **Decision:** "`reflections` writes nothing" in D-08-16 means nothing to the answers. In the
> finalization transaction `reflections` stores, through its contract, the names and states of the
> Goals and Projects that were compared (D-08-02, D-08-17). The review of a finalized week reads only
> those kept values: a Goal of it without them is a broken invariant and answers
> `500 internal_error`, never the live name. Such a week exists only in local data finalized before
> US-08-10-api or by SQL; tests seed kept values or finalize through the application, and the manual
> pass finalizes its week on the page (step P-13 of `docs/runbooks/keyboard-verification.md`). The
> module map rows `reflections` and `week-finalization` are corrected at the acceptance of
> US-08-10-api.

### docs/adr/ADR-005-id-strategy.md

#### Decision — primary key

> - Every `app` table's primary key is `id uuid` with default `uuidv7()`; in Prisma:
> `id String @id @default(dbgenerated("uuidv7()")) @db.Uuid`.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — calendar dates

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
> in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
> name (e.g. `Europe/Kyiv`) is stored next to it.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — ownership column

> - **Ownership column.** Every table that holds Workspace data carries `workspace_id uuid NOT NULL`
> with a foreign key to `app.workspaces` — child tables too (a Goal, a Contribution, a Progress
> Event, a plan version, a Reflection), not only the root of an aggregate. A child's
> `workspace_id` equals its parent's; where both tables belong to one module this is enforced by a
> composite foreign key `(parent_id, workspace_id)`. Indexes and unique constraints that scope by
> Workspace start with `workspace_id`.

#### Amendment — revision trigger

> - **Every new table with `workspace_id` carries the trigger.** An integration test reads the
> catalog and fails when such a table has none.

> - **One Workspace per transaction.** The triggers are deferred, so the Workspace row is locked
> at `COMMIT`, after every lock of ADR-014's order; a transaction that writes rows of two
> Workspaces is not supported.

### docs/adr/ADR-014-weeks-module.md

#### Decision — finalized state and the lock

> - Finalization takes an exclusive lock on the same row, so it waits for running mutations and
> later mutations see the finalized state. Neither side can slip between check and write.

> - Lock order, to avoid deadlocks: week rows first, in ascending `week_start`, then the module's
> own rows. This extends api-patterns §1.

#### Decision — Finalization

> EPIC-08 adds `src/workflows/week-finalization/`: one Unit of Work that validates the review,
> stores the finalized Reflection through the `reflections` contract and marks the week finalized
> through the `weeks` contract (AGENTS.md §3.9). `reflections` does not write week state itself.

### docs/adr/ADR-016-idempotent-mutations.md

#### Decision §4

> - A transition whose target state is already reached is a **success**: `200` with the current
> resource, no change, no `version` increment, no outbox event or other side effect. This holds
> for Archive, Restore, Complete, Reopen and **Finalize** (EPIC-08 D23, WR-AC-30).

> - Finalize repeated on a finalized week returns the finalized status even when the confirmation
> it carries is out of date; on a week that is still open, a stale confirmation is refused as
> EPIC-08 describes (D32).

## Existing code

Paths are under `apps/api/`.

| What | Where | Use |
| --- | --- | --- |
| `FinalizeWeek`: `ReviewableWeek.of`, `WeekFinalization.lock`, `WeekConfirmation.assertCurrent` (open week only), `mark` | `src/workflows/week-finalization/finalize-week.ts` | keeping belongs in this Unit of Work, only on the path where `lock` gave `null` |
| `WeekConfirmation.assertCurrent` builds the `WeekReviewRead`, compares it and returns `void` | `src/modules/reflections/application/week-confirmation.ts` | keep the values of this very read (D-08-17). A second read could hold others: writers of names and states take no week lock |
| `WeekReview.of({ caller, week, finalizedAt }, tx)` | `src/modules/reflections/application/week-review.ts` | the one calculation behind the endpoint and the comparison; reads names live also for a finalized week. The change of the read goes here |
| Where a review shows a Goal (`goalId`, `name`, `completed`, `archived`, `project { id, name, archived }`) | `attention.goals`; `goals` and `unplannedGoals` of `original` and `current`; `progress`, Goals with only an Event included; `weeklyAttention` | every place needs the kept values. The same Goal has the same values in all of them |
| `GoalReferences.summariesOf` | `src/modules/goals/application/goal-references.ts` | the live source: called by `WeekAttention.of`, and by `WeekReview` for the Event-only Goals |
| `WeekAttention.of` | `src/modules/analytics/application/week-attention.ts` | shared with the Dashboard and `GET /analytics/weeks/{week}/attention`, which stay live: its result must not change for them |
| `reviewFingerprintOf(read)` gives `reviewVersion` | `src/modules/reflections/application/review-fingerprint.ts` | part of the response, so it must stay equal too: kept values are in the read before it is hashed |
| `GetWeekReview` reads the finalized time first, then the rest | `src/modules/reflections/application/get-week-review.ts` | `READ COMMITTED`: once the time is seen, what the same transaction kept is visible to later statements |
| `app.reflection_answers`: migration, model, repository | `prisma/migrations/20261226103011_add_reflection_answers/`, `prisma/schema.prisma`, `src/modules/reflections/infrastructure/` | model for a `reflections` table keyed by Workspace and week |
| Names and states change in: Edit, Archive, Restore, Complete, Reopen of a Goal; Edit, Archive, Restore of a Project (Archive and Restore also change its Goals) | `src/modules/goals`, `src/modules/projects`, `src/workflows/project-archiving` | unchanged by this story |

**If a table is added** (pattern 06, D-08-09): the revision trigger in its migration; an `id` column,
also because `accountRowsOf` orders by it; `MOVED_COLUMNS` or `TABLES_WITHOUT_WEEK` of
`scripts/move-test-account-back.ts` (the command refuses an account with a finalized week, so it never
meets such rows); a delete in `cleanIdentity()` (`test/support/identity-fixtures.ts`) before the rows it
references.

**Test support to reuse:** `postGoalAction`, `seedGoal`
(`goal-transition-e2e.ts`), `confirmationOf` (`week-e2e.ts`), `accountRowsOf`, `addWeekData`
(`account-rows.ts`). Models to follow, both local to their file: the `operations` table of
`test/focus-plan-independence.e2e-spec.ts` (each Goal, Project and progress operation against a stored
plan) and `WatchedWeeks` with a failure after the mark (`week-finalization.int-spec.ts`).

**Existing tests the story may make wrong**

- `test/reflections-week-finalize.e2e-spec.ts`, "changes no Goal, Progress Event, Contribution, plan or
  answers row (AC-1)": compares every table with `workspace_id` except `weeks` and `workspaces`, so a new
  table with rows fails it. It covers the finalization part of AC-4, not the review read or the save.
- Tests that finalize by SQL (`insertWeek(…, true)`, `finalizeWeek`) and then read the review: in
  `test/reflections-week-review.e2e-spec.ts` "answers finalized with the instant of finalization…" and
  "gives the cells of a finalized week"; in `test/reflections-week-finalize-confirmation.e2e-spec.ts` "asks
  a finalized week for a well-formed confirmation…" (a week without Goals). Their weeks have nothing kept (Q1).
- `src/modules/reflections/application/get-week-review.spec.ts` and
  `test/support/week-finalization-test-module.ts` build `WeekReview`, `GetWeekReview` and
  `WeekConfirmation` directly.

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | A name or state changed after the review the user confirmed (story Notes, "For CLARIFICATION")? | Settled: it refuses the finalization, and the values that were compared are kept | D-08-17; delivered by US-08-09-api |
| R2 | A change that commits between the comparison and the mark? | It counts as made after the finalization; the compared values are kept | US-08-09-api `spec.md` → Persistence |
| R3 | Does Edit of a Goal count, which WR-AC-53 does not list? | Yes, a new name of a Goal too | D-08-02, AC-2 |
| R4 | Can the Goal's Project change? | No, Edit takes name, description, priority and deadline | `update-goal.request.dto.ts` |
| R5 | Must priority, description, deadline or live progress be kept? | No, the review does not show them | `week-review.ts` |
| R6 | Can the figures, the Goal set or the order of a finalized week change? | Not through the application: Contributions and answers are locked, plans of past weeks are read-only, Events are immutable and take the server's time; order comes from plan, minutes and ID. The story keeps names and states and calculates the figures from those records | story Notes; BR-017, BR-020, BR-029; D-08-13 |
| R7 | Do the answers need keeping? | No, their row is read-only once the week is finalized | D-08-15, D-08-16 |
| R8 | Which module keeps the names? | `reflections`, through its contract, in the workflow's transaction; `weeks` holds only the state of the week. No new module, so no ADR | ADR-014, module map |
| R9 | Does a repeated Finalize keep the names again? | No, it writes nothing | ADR-016 §4 |
| R10 | Do the Dashboard and Weekly Focus change for a finalized week? | No, names and states stay live there | D-08-02, D-06-03 |
| R11 | Does the response get a new field? | None is asked for: same shape, other source of the values | AC-1 to AC-3, D-08-11 |

## Questions for the human

### Q1 [data]

- **Question:** What does the review show for a finalized week for which no names were kept?
- **Why it matters:** Finalize cannot make such a week after this story. It exists only in local data:
  weeks finalized since US-08-08-api, and weeks finalized by SQL, as step P-13 of
  `docs/runbooks/keyboard-verification.md` and several tests do. The answer decides whether the code has a
  second path, and what those tests must seed.
- **Recommended:** no special path: a Goal without its kept values is a broken invariant and the review
  answers `500 internal_error`, as a missing Goal does today. Falling back to live names would hide a
  real loss of kept data behind names that look right. Cost: the review of such a local week stops
  opening until its data are removed; the tests above seed kept values or finalize through the
  application; the manual pass (US-08-01-ops) finalizes P-13's week on the page before it opens its
  review.
- **Alternative:** show live names for such a week. Nothing local breaks, but one branch stays for good.

### Q2 [terminology]

- **Question:** D-08-16 says that in the finalization transaction `reflections` writes nothing. May it be
  read as "nothing to the answers", so that `reflections` stores the kept names there?
- **Why it matters:** D-08-16 names this story under Affects, and the module map repeats the sentence.
  Taken literally it forbids what D-08-02 and D-08-17 ask of this story.
- **Recommended:** yes. The title of D-08-16 speaks of the answers, ADR-014 lets the workflow store
  through `reflections`, and D-08-09 already expects a table for "the kept review, US-08-10-api". The
  module map rows `reflections` and `week-finalization` are corrected at acceptance.

## Needs an ADR

None.

## Drift

- D-08-16 and the module map ("this module writes nothing in it") against D-08-02, D-08-09 and D-08-17:
  see Q2. The later decision D-08-17 states what this story keeps.
- Story Notes, "For CLARIFICATION": answered since by D-08-17 (R1).
