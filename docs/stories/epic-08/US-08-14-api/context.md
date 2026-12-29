---
artifact_type: context
story: US-08-14-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-28T16:51:39Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-08/US-08-14-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/api/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/api/docs/api-patterns.md, commit: 05430b17797e }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 327695232163 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: f50d890b4edd }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: fa221db7ad01 }
  - { path: docs/architecture/module-map.md, commit: 788695e5912b }
---

# US-08-14-api — Context

## Story in one line

With a confirmed plan, `progress` of the week review covers the Goals of the Current Plan and every
other Goal with a Contribution or a Progress Event in the week; a Goal only in the Original Plan without
activity leaves it, and finalizing still keeps the names of every Goal the review shows anywhere.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary

> | Original Plan | First confirmed version (v1) of a week | Current Plan | S6 D3 |

> | Current Plan | Latest confirmed version of a week | Original Plan | S6 §3 |

#### BR-017

> - **Rule:** Exactly one immutable event per successful change with previous %, new %, server timestamp, optional note ≤500. Events cannot be edited, deleted or backdated (no Effective Date); Contributions never create events; corrections append a new event. Event week = week containing its server timestamp.

#### BR-029

> - **Rule:** Manual, confirmed, atomic, idempotent, irreversible. Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers. The only exception to immutability is self-service account deletion (FR-046), which removes all of the user's data. Allowed without a plan and/or without Contributions. A change of the data under review — the week's Contributions, its historical Progress or plan state, the Reflection draft revision or the week status — made after the user confirmed and before the finalization is committed invalidates that confirmation and requires re-review (EPIC-08 D32, §7.2, WR-AC-44).

#### BR-030

> - **Rule:** Start = latest Progress Event strictly before week start (else 0%); End = latest event strictly before week end (else Start); Change = End − Start (pp, may be negative). Goal set: the Focus Goals of the Current Plan and the Goals with Contributions or Progress Events in the week (D77; until 2026-12-28 the deduplicated union of Original and Current Focus Goals); without a plan, Goals with Contributions or Progress Events in the week.

#### FR-041

>   - Given a Goal with last event 20% before the week and 35% inside it, then Start 20%, End 35%, Change +15 pp; with no event inside the week, Change 0 pp.

>   - Given the toggle is switched, then the Progress Review Goal set does not change.

>   - Given a past week with recorded time, then Weekly Attention names every Goal while they are at most 11, and ten and "Other goals" from 12 on, never a Goal of the Current Plan among "Other goals"; its third view, Goal progress, shows Start, End and Change of every Goal of the Current Plan and of every Goal with a Contribution or a Progress Event in the week, and the week page has no Goal Progress table (D77).

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### D77

> - **Decision:** D77 — It changes D76 and BR-030. (1) **Goals shown by name.** With at most 11 Goals with recorded time in the week, each has its own entry and colour. With 12 or more, ten have and the others are shown together as "Other goals". The Goals of the Current Plan come first and are never part of "Other goals": each of them keeps its own entry, also when they are more than ten; the places left up to ten go to the Goals outside the plan with the most time in the week, so "Other goals" holds the Goals with the least time. This replaces "at most eight Goals have their own colour". (2) **Goal progress** is a third view of the section, next to By day and By goal, and the Goal Progress table of the week page is removed: a line per Goal from its Start to its End with the Change in percentage points; a fall is drawn in red and keeps its minus sign. Start, End and Change are those of BR-030. (3) **Its Goal set** is the Goals of the Current Plan and the Goals with a Contribution or a Progress Event in the week; a Goal that is only in the Original Plan and has neither is no longer reviewed. The view shows every Goal of the set by name, with no "Other goals", and the filter of the Goals does not act on it. (4) A week with no recorded time shows no Weekly Attention, as before, and therefore no progress of the week either. Affects BR-030, FR-041, EPIC-08 (§5.2, §5.3, D16, D29, WR-AC-15, WR-AC-41, WR-AC-57, WR-AC-58).

### docs/epics/EPIC-08_Weekly_Reflection.md

#### D13–D16, D21, D25, D29, D30, D32

> | D13 | Start Progress is the latest Progress Event strictly before the week start; if none exists, use 0%. |

> | D14 | End Progress is the latest Progress Event strictly before the week end (exclusive), even when finalization happens later. |

> | D15 | Weekly Progress Change = End Progress − Start Progress, in pp; negative changes are valid. |

> | D16 | Progress Review includes the Goals of the Current Plan and the Goals with Contributions or Progress Events during the week; when no confirmed plan exists, the Goals with Contributions or Progress Events during the week (BRD D77; until 2026-12-28: Goals in Original or Current Plan). |

> | D21 | Finalization uses one atomic server transaction that checks week state, persists Reflection, marks the week Finalized, and enforces subsequent write restrictions. |

> | D25 | Historical week boundaries use that week's fixed timezone, not the current profile timezone. |

> | D29 | Progress Review shows the same Goals regardless of comparison-toggle selection, without duplicates (BRD D77; until 2026-12-28: the union of Goals in Original and Current Plans). |

> | D30 | With no Progress Event inside the week but a prior event, Start = End = prior value and Change = 0 pp. |

> | D32 | Any relevant change to Contributions, historical Progress/Plan state, Draft revision, or week status invalidates Finalize Confirmation and requires renewed review and confirmation. |

#### §4 — boundaries of a week

> Reflection takes the week of a Progress Event and the start and end of a week from that contract and computes no boundary of its own.

#### §5.1 — the toggle

> - **Original vs Current toggle:** changes the selected planned baseline, and therefore potentially Focus/Unplanned classification and aggregates; it does not change underlying Contribution minutes or Tracked Time.

#### §5.2

> - **Start:** last Progress Event timestamp strictly before week start; default 0% when no earlier event exists. Week start and week end are the instants of §4 (D-03-33, D-05-07).
> - **End:** last Progress Event timestamp strictly before week end (exclusive); if there is no event within the week, carry forward the start value.
> - **Change:** End − Start in pp, including negative values.
> - The display is historical: a Goal's current progress today must not overwrite its historical week-end value.
> - With a confirmed plan, review the Goals of the **Current Plan** and the Goals with Contributions or Progress Events in that week, without duplicates (BRD D77); changing the attention-comparison toggle must not change this set. A Goal that is only in the Original Plan and has neither is not reviewed.
> - With no confirmed plan, include Goals with Contributions or Progress Events in that week; do not add all user Goals without relevant activity.
> - Completed/Archived Goals already present in an applicable historical plan remain visible in the review.
> - The review is shown as the **Goal progress** view of Weekly Attention (§5.3), not as a table of its own (BRD D77). A week with no recorded time shows no Weekly Attention and therefore no progress review.
> - Reflection never creates or edits Progress Events and does not derive progress percentages from tracked time.

#### §5.3 — Goal progress; no recorded time

> - **Goal progress** (the third view, BRD D77): a line per Goal from its Start to its End (§5.2) with the Change in pp; a fall is drawn in red and keeps its minus sign. It shows every Goal of §5.2 by name, with no Other goals; the filter does not act on it and is not shown with it.

> - A week with no recorded time does not show the section.

> - It is a display of recorded time: it changes no share, deviation, Progress value or the finalization, and it is read-only in every state.

#### §7.2

> - The server revalidates the selected week, authorization, Draft revision, and a coherent version/snapshot of all Reflection-relevant data (Contributions, historical Progress/Plan state, week status) when executing finalization.

> - The check and state transition must be atomic relative to competing writes. All endpoints that mutate week-owned historical data must enforce the finalized state and coordinate with the finalization transaction; a UI-only lock is insufficient.

> - If any relevant data changed since the user confirmed, **do not finalize**. Present refreshed review data and require another explicit confirmation.

> - Finalized weeks cannot be reopened in MVP; all relevant historical records and answers remain read-only.

#### WR-AC-11…16, 18

> | WR-AC-11 | Start Progress is the last event before week start, or 0% if none. |

> | WR-AC-12 | End Progress is the last event before the exclusive week end, carrying forward the start value if no event occurs during the week. |

> | WR-AC-13 | Weekly Progress Change equals End − Start in pp. |

> | WR-AC-14 | Negative weekly Progress Change is supported. |

> | WR-AC-15 | With a confirmed plan, Progress Review includes the Goals of the Current Plan and the Goals with Contributions or Progress Events during the week (BRD D77). |

> | WR-AC-16 | Without a confirmed plan, Progress Review includes Goals with Contributions or Progress Events during the week. |

> | WR-AC-18 | Reflection does not modify Goal Progress, Goal Status, or Contributions. |

#### WR-AC-29…32, 34, 41, 42, 44, 53

> | WR-AC-29 | Server finalization is atomic with eligibility and concurrency checks. |

> | WR-AC-30 | Repeated finalization requests are idempotent. |

> | WR-AC-31 | Concurrent changes affecting review data prevent finalization until re-review. |

> | WR-AC-32 | A failed finalization does not mark the week Finalized. |

> | WR-AC-34 | Finalized Reflection is read-only. |

> | WR-AC-41 | Progress Review lists each Goal once and does not change the Goal set when the attention comparison toggle changes. |

> | WR-AC-42 | If no Progress Event occurs during the week, End carries forward Start and Change is 0 pp, including when Start is nonzero. |

> | WR-AC-44 | Finalize confirmation is invalidated by relevant Contributions, Progress/Plan state, Draft revision, or week-status changes. |

> | WR-AC-53 | Archive, Restore and Edit of a Project, and Archive, Restore, Complete and Reopen of a Goal, leave a finalized Reflection, its answers and the finalized week's review unchanged (EPIC-02 PRJ-AC-028, 034, 041; EPIC-03 GOAL-AC-36; D-02-04, D-03-05). |

#### §11 — EPIC-02, EPIC-03, EPIC-05, EPIC-06

> - Archive, Restore and Edit of a Project, and Archive, Restore, Complete and Reopen of a Goal, never delete or rewrite a finalized Reflection, its answers or the review of a finalized week (EPIC-02 PRJ-BR-020, PRJ-AC-028, 034, 041; EPIC-03 GOAL-AC-36).

> - Historical Start/End values use event timestamps and fixed week boundaries, not current Goal progress.

> - Goals present in historical plans remain eligible for review even if currently Completed or Archived.

#### §12 — ties and a consistent read

> - Derive historical progress at the fixed local-week boundaries converted to instants; define deterministic ordering for Progress Events with identical timestamps (e.g., timestamp plus stable ID).

> - Use a server-authoritative week identifier and revision/version for Draft writes; use a consistent read snapshot or version vector for review and finalize confirmation.

### docs/stories/epic-08/decisions.md

#### D-08-02

> - **Decision:** It keeps them. WR-AC-53 leaves the finalized week's review unchanged by Edit,
>   Archive and Restore of a Project and by Archive, Restore, Complete and Reopen of a Goal; the page
>   approved on 2026-12-25 says of a finalized week "The review of this week and your answers, as they
>   were when it was finalized.", and its note "later changes of a Goal or its Project do not alter it
>   (WR-AC-53)", which covers a new name of a Goal too. A pending week is read live. The Dashboard and
>   Weekly Focus stay live. Finalizing therefore stores what the review shows and could still change;
>   US-08-10-api does it. If the owner wants live names here as well, the gate is the place to say so:
>   US-08-10-api then shrinks to tests.

#### D-08-05

> - **Decision:** The user confirms the week as the page shows it. The version the finalization is
>   checked against covers all of it, whichever read brought it: the attention of both plan versions,
>   the Goals' progress, the time by Goal and day, the answers and the status of the week.

#### D-08-11

> - **Decision:** The review of a past week is one read, `GET /reflections/weeks/{week}`. US-08-02-api
>   gives it with the attention; US-08-03-api (the Goals' progress) and US-08-04-api (the time by day)
>   extend that read and add no read of their own. The week is checked once, and a confirmation
>   (D-08-05) covers one response.

#### D-08-13

> - **Decision:** In the Weekly Attention of a past week the Goals of the Current Plan come first, in
>   plan order; the Goals outside it follow, most minutes in the week first, ties by Goal ID, as the
>   Dashboard's Unplanned Attention orders them. A week without a confirmed plan orders all its Goals
>   that way. The api gives the list in this order; the web keeps it, so the first eight Goals of the
>   list are the ones with a colour of their own.

#### D-08-16

> - **Decision:** In the finalization transaction `reflections` writes nothing. The saved answers row,
>   untouched, is the stored Reflection once its week is finalized (D-08-15).

#### D-08-17

> - **Decision:** The finalization compares the confirmation with the review as the page shows it, not
>   with every change of the records behind it: a change the review does not show (a Contribution's
>   note), changes that cancel out and a change undone before Finalize do not refuse it. Every save
>   of the answers counts, through their `version`. A new name or state (completed, archived) of a
>   Goal or Project in the review, made after the user read it, counts as a change and refuses the
>   finalization until the review is read and confirmed again. US-08-10-api keeps the very names and
>   states that were compared; the conflict banner of US-08-10-web mentions Goals and Projects.

#### D-08-18

> - **Decision:** "`reflections` writes nothing" in D-08-16 means nothing to the answers. In the
>   finalization transaction `reflections` stores, through its contract, the names and states of the
>   Goals and Projects that were compared (D-08-02, D-08-17). The review of a finalized week reads only
>   those kept values: a Goal of it without them is a broken invariant and answers
>   `500 internal_error`, never the live name. Such a week exists only in local data finalized before
>   US-08-10-api or by SQL;

#### D-08-22, items 1–3

> - **Decision:**
>   1. The rules are BRD D77 and EPIC-08 §5.2, §5.3. They replace the eight Goals of D-08-13 and D-08-19:
>      every Goal with recorded time is named up to 11; from 12 on ten and Other goals, never a Goal of
>      the Current Plan among them, also when they are more than ten (US-08-15-web).
>   2. The progress review covers the Goals of the Current Plan and those with a Contribution or a
>      Progress Event in the week (US-08-14-api). It is the third view of Weekly Attention, Goal
>      progress, and the table is removed (US-08-14-web). A week with no recorded time shows neither.
>   3. The filter chips are not shown with Goal progress. The owner asked for the simpler
>      implementation: the chips are built from the Goals with time and from Other goals, and this view
>      has other Goals and no Other goals.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — Resolution; lists

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.

> - **Lists and searches** always filter by `workspace_id`. They never return a row of another
>   Workspace and never answer `403`.

### docs/adr/ADR-014-weeks-module.md

#### Decision → Finalized state and the lock

> - A mutation of week-owned data calls "assert open" for every week it touches (both weeks of a
>   cross-week Contribution edit) before changing anything. The call ensures the row exists and
>   takes a shared row lock on it; a finalized week raises the module's error, which the caller
>   maps to its own `409` code (EPIC-04 "Week finalized").

> - Finalization takes an exclusive lock on the same row, so it waits for running mutations and
>   later mutations see the finalized state. Neither side can slip between check and write.

> - Lock order, to avoid deadlocks: week rows first, in ascending `week_start`, then the module's
>   own rows. This extends api-patterns §1.

#### Decision → Finalization

> EPIC-08 adds `src/workflows/week-finalization/`: one Unit of Work that validates the review,
> stores the finalized Reflection through the `reflections` contract and marks the week finalized
> through the `weeks` contract (AGENTS.md §3.9). `reflections` does not write week state itself.

### docs/adr/ADR-016-idempotent-mutations.md

#### 4. State transitions — the target state

> - A transition whose target state is already reached is a **success**: `200` with the current
>   resource, no change, no `version` increment, no outbox event or other side effect. This holds
>   for Archive, Restore, Complete, Reopen and **Finalize** (EPIC-08 D23, WR-AC-30).

> - Finalize repeated on a finalized week returns the finalized status even when the confirmation
>   it carries is out of date; on a week that is still open, a stale confirmation is refused as
>   EPIC-08 describes (D32).

## Existing code

`R/` = `apps/api/src/modules/reflections/`, `T/` = `apps/api/test/`.

| What | Where | Use |
| --- | --- | --- |
| `WeekReview.progressOf` | `R/application/week-review.ts` | with a plan it takes `plannedGoals(current.goals, original.goals)` and never asks for Events; without a plan `activeGoals`. The set changes here |
| `activeGoals`, `liveGoals` | same file | timed Goals, then Event-only ones: fields of the latter from `GoalReferences.summariesOf` (pending) or the kept values (finalized). Reuse for the plan case |
| `plannedGoalIdsOf`, `activeGoalIdsOf`, `progressChangeOf` | `R/domain/goal-progress.ts` | pure set and order rules; `plannedGoalIdsOf` is the old union and has no other caller |
| `goalsWithTimeOf` | `R/domain/weekly-attention.ts` | the delivered order "Current Plan, then `current.unplannedGoals`" (D-08-13), only for Goals with time |
| `WeekAttention.of` | `apps/api/src/modules/analytics/contracts` | `goals` (every Goal with time, most minutes first, ties by ID), `original` / `current` with `goals` (plan order, with their names) and `unplannedGoals` (time, not in that version). A Goal of either version or with time already has its fields; only an Event-only Goal in neither version needs `summariesOf`. Do not change it: the Dashboard shares it |
| `GoalReferences.goalIdsWithProgressIn` | `apps/api/src/modules/goals/contracts` | one query, Workspace-scoped, any Goal state, `[from, before)`, **no stated order**; called only without a plan today, now needed in both cases |
| `GoalReferences.startAndEndProgressOf` | same | Start and End of the given Goals, one call; `0` without an earlier Event; ties by the greater ID. Unchanged |
| `WeekConfirmation.confirm` | `R/application/week-confirmation.ts` | keeps `attention.goals` and `progress` of the compared read ("Between them they hold every Goal the review shows"). **No longer true:** an Original-only Goal without activity is only in `attention.original.goals`. It must be kept too, or the finalized week answers `500` (AC-4) |
| `withKept`, `keptGoalOf` | `R/application/week-review.ts` | a finalized review looks up every Goal of `goals`, both versions and the Event-only ones; a missing one throws, `500 internal_error` |
| `KeptGoalsRepository`, `app.reflection_goals` | `R/application`, `R/infrastructure` | one row per Workspace, week and Goal (unique); `insertAll` needs each Goal once. No schema change |
| `reviewFingerprintOf` | `R/application/review-fingerprint.ts` | hash of the whole read, so the new set is covered without a change; it needs a fixed order of `progress` |
| `FinalizeWeek` | `apps/api/src/workflows/week-finalization/finalize-week.ts` | lock, `confirm`, `mark` in one Unit of Work; unchanged |
| `WeekReviewResponseDto.progress` | `R/presentation/week-review.response.dto.ts` | its description ("The planned Goals in plan order; without a plan, …") becomes false. It stands in `packages/api-client/openapi.json` and `src/generated/types.gen.ts` too: `openapi:generate`, or `openapi.e2e-spec.ts` fails on drift |
| `insertKeptGoals`, `plannedWeek` | `T/support/reflection-goals-fixtures.ts`, `T/reflections-week-kept-review.e2e-spec.ts` | kept values by SQL; a planned week with a timed, an idle, an Original-only idle ("dropped") and an outside Goal |

Consumed from US-08-10-api: `GET /reflections/weeks/{week}`, `POST …/finalize`, its error E8 (`500`
without kept values), `409 week_review_changed`. No vector set.

**Existing tests the new set makes wrong**

| Test | Why |
| --- | --- |
| `R/domain/goal-progress.spec.ts`, `plannedGoalIdsOf` | the old union |
| `R/application/get-week-review.spec.ts`, "… and no Event IDs with a plan (Persistence)" | the Event IDs are read with a plan too |
| `T/reflections-week-review.e2e-spec.ts`, "answers the whole review, …" | the outside Goal with time (`c`) joins `progress` |
| `T/reflections-week-kept-review.e2e-spec.ts`, "keeps the old names in every place of a week with a plan, …" and "shows after Finalize the confirmed review of a week with a plan, …" | both expect the dropped Goal in `progress`; it stays in `original.goals`. The `500` case of the dropped Goal still holds, through `original.goals` |
| `T/reflections-week-finalize-confirmation.e2e-spec.ts`, `UNSHOWN_CHANGES`: "a Goal outside the plan gets a Progress Event" | its week has a plan, so the change is now **shown** and refuses the confirmation (R3) |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Is a Goal in the review when it is Completed or archived, or its Project is? | Yes; the reads take any state | AC-1, epic §5.2, `goalIdsWithProgressIn` |
| R2 | A Goal only in the Original Plan with time or an Event? | It is in `progress`, once, as any Goal outside the Current Plan | AC-2, BR-030, D77 |
| R3 | Does an Event or a new name of a Goal outside the plan now refuse a confirmation read before it? | Yes: the review shows that Goal, and the version covers the whole read | BR-029, D32, D-08-17 |
| R4 | Does the dropped Goal's name still count and stay kept? | Yes: `attention.original.goals` shows it | AC-2, AC-4, D-08-02, D-08-17 |
| R5 | Is `progress` empty for a week without recorded time? | No, the api gives it as before; the page does not show it | AC-3, US-08-14-web AC-4; "… at a timezone change …" in `T/reflections-week-review.e2e-spec.ts` |
| R6 | Weeks with a plan finalized before this story and an Event-only Goal outside it? | `500`, no backfill and no live fallback: local data only | D-08-18, story Notes |
| R7 | Can an Event of the week slip in between the comparison and the mark? | No: a progress update takes the week lock, also for a Goal outside the plan | ADR-014, `week-finalization.race.int-spec.ts` (US-08-09-api AC-4) |
| R8 | A new endpoint, field, table, error code or log line? | None | story Notes, D-08-11 |
| R9 | What does the web do until US-08-14-web? | The delivered table draws `progress` as the api gives it; its texts change in that story | US-08-14-web Notes |

## Questions for the human

### Q1 [response] — blocking

- **Question:** In what order does `progress` give the Goals outside the Current Plan?
- **Why it matters:** the web keeps the order of the api, so it is the order of the rows of Goal
  progress; it is also asserted by tests and hashed into `reviewVersion`. BR-030, D77 and epic §5.2
  give no order; D-08-13 orders Goals with time only. Today an Original-only Goal follows the Current
  Plan in the order of the Original Plan.
- **Recommended:** the Goals of the Current Plan in plan order; then the others with time, most minutes
  first, ties by Goal ID; then those with only a Progress Event, by Goal ID. An Original-only Goal has no
  place of its own. This is the order of the other views of Weekly Attention (D-08-13) and, without a
  plan, the delivered one (US-08-03-api), so one rule serves both cases.

## Needs an ADR

None.

## Drift

- Epic §8 WR-04 still says "See union of plan Goals"; BR-030, D77 and epic §5.2 (2026-12-28) win.
- `US-08-10-api/spec.md` (read whole as `dependency_spec`): "Which Goals are kept" says `progress` has
  all planned Goals, and its test rows expect the dropped Goal in `progress`. Both are superseded by
  D77; the rest of that spec holds.
- The module map row `reflections` ("Start, End and Change of the planned Goals, or without a plan …")
  describes the old set; it is corrected at the acceptance of this story.
