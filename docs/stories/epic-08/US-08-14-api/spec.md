---
artifact_type: specification
story: US-08-14-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-28T17:01:12Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-08/US-08-14-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-14-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-10-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-28T17:00:41Z, from: SPEC_REVIEW, key: changes_required }
risk: high
---

# US-08-14-api — Review the progress of the Current Plan and the active Goals

## Summary

With a confirmed plan, `progress` of the week review lists the Goals of the Current Plan and every other
Goal that was worked on in the week. A Goal that is only in the Original Plan and had no activity leaves
the list. Finalizing still keeps the names and states of every Goal the review shows anywhere.

Terms: **the review** = the `200` body of `GET /reflections/weeks/{week}`. **Activity** = a Contribution
or a Progress Event in the week. **Event-only** = with a Progress Event and no Contribution in the week.
**Outside** = in neither plan version. **Dropped** = only in the Original Plan, without activity.
**Kept values** = as in US-08-10-api.

## Acceptance criteria

- **AC-1** Given a confirmed plan, then `progress` has each Goal of the Current Plan, with or without
  activity, and each other Goal with activity, in any Goal or Project state, each once and no other
  Goal. _(FR-041, WR-AC-15, WR-AC-41, BR-030, D16, D29, EPIC-08 §5.2, D-08-22 item 2)_
- **AC-2** Given a Goal that is only in the Original Plan, then it is in `progress` when it has a
  Contribution or a Progress Event in the week, and is not when it has neither; `attention.original.goals`
  names it with its figures in both cases. _(WR-AC-15, EPIC-08 §5.2, D77)_
- **AC-3** Given no confirmed plan, then `progress` has the Goals with activity, as before. With and
  without a plan, `start`, `end` and `change` of a Goal are calculated as before.
  _(FR-041, WR-AC-16, WR-AC-11 to 14, WR-AC-42, BR-030)_
- **AC-4** Given a week finalized through the api with a dropped Goal and an outside Event-only Goal,
  when either is later renamed or archived, then the review answers `200` exactly as it read after the
  finalization, both plan versions included, with the names and states that were confirmed.
  _(WR-AC-53, WR-AC-34, BR-029, D-08-02, D-08-18)_
- **AC-5** `progress` is ordered: the Goals of the Current Plan in plan order; then the others with a
  Contribution, most minutes first, ties by Goal ID; then the Event-only ones by Goal ID. A Goal that is
  only in the Original Plan has no place of its own. Without a plan the first group is empty. _(C1, D-08-13)_
- **AC-6** Given a week with a plan and a confirmation read before, when an outside Goal gets a Progress
  Event of the week, or an outside Event-only Goal or a dropped Goal, or its Project, gets a new name or
  state, then Finalize is refused with `409 week_review_changed` and changes nothing.
  _(BR-029, D32, WR-AC-31, WR-AC-44, D-08-05, D-08-17, context R3, R4)_

## Out of scope

| What | Where it belongs |
| --- | --- |
| The view Goal progress, its texts, no filter chips on it, no Goal Progress table, nothing shown for a week without recorded time (D77 items 2 to 4, D-08-22 items 2 and 3, EPIC-08 §5.3) | US-08-14-web. The api still gives `progress` for a week without recorded time (context R5) |
| Goals by name up to 11, Other goals from 12 (D77 item 1, D-08-22 item 1, that part of FR-041) | US-08-15-web; the order of `weeklyAttention` stays |
| The toggle Original / Current (EPIC-08 §5.1, WR-AC-41) | the web; `progress` stands beside both versions, so no choice changes it |
| A backfill or a live fallback for weeks finalized before this story | none: such a week with an outside Event-only Goal answers E8, local data only (D-08-18, context R6) |
| `WeekAttention.of`, the Dashboard and Weekly Focus | unchanged; they stay live (D-08-02) |
| The exception of account deletion (BR-029) | EPIC-09 |

## Design — api

### Endpoints

No endpoint is added; method, path, auth and success status stay (D-08-11).

| Method and path | Change of behaviour |
| --- | --- |
| `GET /api/v1/reflections/weeks/{week}` | with a plan, `progress` has another set of Goals |
| `POST /api/v1/reflections/weeks/{week}/finalize` | compares that set and keeps the values of every Goal shown |

### Request DTO

Unchanged.

### Response DTO

No field is added or removed. Only the description of `WeekReviewResponseDto.progress` changes, to:

> The Goals of the Current Plan in plan order, then the other Goals with time, most minutes first, then
> those with only a Progress Event; without a plan, the last two groups.

`openapi:generate` carries it into `packages/api-client/openapi.json` and `src/generated/types.gen.ts`;
both are committed (pattern 07).

### Errors

No status or code is added; codes and precedence of US-08-09-api and US-08-10-api stay.

| Status, code | When, as far as this story moves it |
| --- | --- |
| `409 week_review_changed` | also after the changes of AC-6 |
| `500 internal_error` (E8 of US-08-10-api) | also when a finalized week with a plan has an outside Event-only Goal without kept values; still for a dropped Goal without them, through `attention.original.goals` |

### Authorization

Unchanged (NFR-002, ADR-011): the Workspace comes from `CallerWorkspace.of`; `goalIdsWithProgressIn`,
now also called with a plan, reads by that `workspace_id`.

### Domain rules

| Rule | Owner |
| --- | --- |
| Which Goals are reviewed and in what order (AC-1, AC-2, AC-3, AC-5) | `reflections`, `domain/goal-progress.ts` |
| Which Goals are kept (AC-4) | `reflections`, `WeekConfirmation` |
| Start and End from the Events at the fixed bounds of the week, ties by the greater ID (BR-017, D13 to D15, D25, D30, EPIC-08 §4, §11, §12) | `goals` and `weeks` contracts, unchanged |
| Lock, one transaction, repeat (D21, §7.2, WR-AC-29, 30, 32, ADR-014, ADR-016 §4) | `workflows/week-finalization`, unchanged |

**One rule for both cases.** `reviewedGoalIdsOf({ planned, withTime, withEvent }): string[]` replaces
`plannedGoalIdsOf` and `activeGoalIdsOf`, which have no other caller than `week-review.ts`:

| Input | From | Order |
| --- | --- | --- |
| `planned` | `attention.current.goals`; empty without a plan | kept as given: plan order |
| `withTime` | `attention.goals` | kept as given: most minutes first, ties by Goal ID (`weekAttentionOf`, `mostMinutesFirst`) |
| `withEvent` | `GoalReferences.goalIdsWithProgressIn`, which states no order | sorted by Goal ID here |

The result is the three lists one after another, each Goal at its first place only.

### Use cases

All in `src/modules/reflections/application/`.

| Where | Change |
| --- | --- |
| `week-review.ts`, `WeekReview.progressOf` | no branch on the plan: it always asks `goalIdsWithProgressIn` once and takes the set from `reviewedGoalIdsOf`. `plannedGoals` goes; the lookup of `activeGoals` serves every week |
| Fields of a reviewed Goal | from what `WeekAttention.of` read: `attention.goals`, `original.goals` and `current.goals`. Only an outside Event-only Goal is in none of them: its fields come from `summariesOf` (pending) or the kept values (finalized) |
| An Event-only Goal of the Original Plan | takes its fields from `original.goals`. It is not read a second time, so one review cannot show two names of it |
| `week-confirmation.ts`, `WeekConfirmation.confirm` | keeps the Goals of `attention.goals`, `attention.original.goals` and `progress` of the compared read, each once (`insertAll` needs that); its comment "Between them they hold every Goal the review shows" names the three lists |
| `review-fingerprint.ts`, `FinalizeWeek`, `GetWeekReview`, `KeptGoalsRepository` | none. The version is a hash of the whole read, so the new set is compared without a change |

**Why those three lists are every Goal shown.** `current.goals` is part of `progress` (AC-1).
`unplannedGoals` of both versions and `weeklyAttention` hold only Goals with time, which are all in
`attention.goals`. `original.goals` is the one list that can hold a Goal of neither: the dropped one. This
replaces "Which Goals are kept" of US-08-10-api, which relied on `progress` having all planned Goals; the
rest of that spec holds.

### Persistence

No schema change, migration or index.

- Queries: a week with a plan gets one more read, `goalIdsWithProgressIn`, and only with an outside
  Event-only Goal in a pending week one more `summariesOf` (its Goals, then their Projects). The number
  does not depend on the number of Goals. A week without a plan reads as before.
- `goalIdsWithProgressIn` reads `goal_progress_events` by Goal of the Workspace and time; the index
  `(goal_id, occurred_at, id)` serves it. It is the delivered read of a week without a plan.
- These reads also run in `confirm`, under the exclusive week lock, because they must agree with the mark.
- Concurrency (NFR-003): a progress update takes the lock of its week before it writes, whatever the plan
  (`UpdateGoalProgress.execute`, `assertOpen`), so no Event of the week can commit between the comparison
  and the mark, also for an outside Goal. `insertAll` stores more Goals in the same ascending order; the
  lock reasoning of US-08-10-api stays.

### Side effects

None: no outbox event, no log call. The review still changes no Goal, Progress Event or Contribution
(WR-AC-18), and the answers stay untouched (D-08-16).

### Shared vectors

None: no input is added.

## Tests

The **mixed week** has two plan versions and time. Its Goals:

| Goal | Plan | Activity in the week |
| --- | --- | --- |
| P1 | both versions, first in the Current Plan | none |
| P2 | both versions, second | time, less than O1 and X1 |
| O1 | Original only | time, less than X1 |
| O2 | Original only | Event-only |
| O3, the dropped Goal | Original only | none |
| X1 | outside | time, the most |
| X2, X3 | outside; X2 Completed, X3 archived and in an archived Project | Event-only |
| X4 | outside | an Event before and one after the week only |

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-5, AC-1: the rule | unit, `reviewedGoalIdsOf` | `planned` in its order, then `withTime` in its order, then `withEvent` by ID, with `withEvent` given unsorted and Goals repeated between all three lists: each once; the same with `planned` empty |
| AC-5: the tie by Goal ID among Goals with time | unit, existing | `week-attention.spec.ts` of `analytics/domain`, "lists only Goals with minutes above 0, most minutes first, a tie by goalId ascending (AC-1)" and, with a plan, "orders the goals the same way when a plan exists and when tracked is 0 (AC-1)": the order of `attention.goals`, which is `withTime`; the unit row above asserts that it is kept |
| AC-1, AC-2, AC-5: the mixed week | e2e | `progress` deep-equals P1, P2, X1, O1, then O2, X2 and X3 by Goal ID, each with its own and its Project's state, `start`, `end` and `change`; O3 and X4 are not in it. `attention.original.goals` has O1, O2 and O3 with their figures, O3 with 0 minutes |
| AC-3: without a plan | e2e, existing | `reflections-week-review.e2e-spec.ts`, "lists without a plan the Goals with time, then those with only an Event, with their live state (AC-4)" |
| AC-3: Start, End, Change | e2e and integration, existing | `reflections-week-review.e2e-spec.ts`, "carries the Start of a Goal without an Event in the week to its End, and 0 without any Event (AC-2)"; `goal-references.progress-in-week.int-spec.ts`, "takes the last value before each boundary, an Event at a boundary not being before it (AC-1)" |
| AC-3: a fall | e2e, existing, its expected list changes | `reflections-week-review.e2e-spec.ts`, "answers the whole review, Original and Current with unrounded shares and deviations (AC-1)": a negative `change` as before; the outside Goal with time joins `progress` last |
| AC-4: later changes | e2e; extends the existing `reflections-week-kept-review.e2e-spec.ts`, "keeps the old names in every place of a week with a plan, the dropped Goal included (AC-1, AC-2)", whose expectation of the dropped Goal in `progress` changes; new are the outside Event-only Goal and the archive case | a planned week with a dropped and an outside Event-only Goal is finalized over HTTP; then, one case each, both are renamed, and both are archived. The Goals' own reads show the change; review and answers deep-equal those read after the finalization; the dropped Goal is in `original.goals` and not in `progress`, the Event-only Goal is in `progress`, both with the confirmed name and state |
| AC-4: as confirmed | e2e, existing, its expectation of the dropped Goal in `progress` changes: the same file, "shows after Finalize the confirmed review of a week with a plan, a completed and an archived Goal (AC-5)" | with an outside Event-only Goal in the week too: the reviews before and after Finalize are equal without `status`, `finalizedAt` and `reviewVersion` |
| AC-4: E8 | e2e | a planned week finalized by SQL with kept values of every Goal but the outside Event-only one: exactly `500` `{ code: "internal_error" }`; with that Goal's values too, `200` |
| AC-4: E8, the dropped Goal | e2e, existing | `reflections-week-kept-review.e2e-spec.ts`, "answers 500 for a finalized week with no kept values of %s (AC-7)", its case "the dropped Goal" |
| AC-6 | e2e | a week with a plan, one case each: an outside Goal gets its first Event of the week; an outside Event-only Goal is renamed; it is completed; it is archived; the dropped Goal is renamed; it is completed; it is archived; the Project of the dropped Goal alone is renamed; the Project of the outside Event-only Goal alone is archived. Each: `409` `{ code: "week_review_changed" }` and every row of the Workspace as before the call |
| AC-6: no Event slips in | integration, existing | `week-finalization.race.int-spec.ts`, "refuses Finalize after the end of the week when a progress update begun before it commits first (AC-4)" and "refuses a progress update of the week while Finalize holds it (AC-4)" |
| Persistence: reads with a plan | unit, `GetWeekReview` | `goalIdsWithProgressIn` and `startAndEndProgressOf` once each. With Events of Goals in either version or with time only, `summariesOf` once, for the attention; with an outside Event-only Goal a second time, for that ID alone; in a finalized week never a second time |
| Response DTO: the description | e2e, existing | `openapi.e2e-spec.ts`, "equals the committed packages/api-client/openapi.json (drift check)" and "keeps the committed generated types current with openapi.json (US-07-03-api AC-5)" |

Notes:

- The AC-4 cases fail with `500` when only `progress` changes and `confirm` does not: they guard that
  dependency.
- Another Workspace's Events: `goal-references.progress-in-week.int-spec.ts`, "gives once each Goal of the
  Workspace, in any state, with an Event from the start to before the end (AC-4)" covers the read that is
  now used with a plan too.

## Feedback addressed

SPEC_REVIEW, 2026-12-28T17:00:41Z:

| Finding | Change |
| --- | --- |
| F1 | the Tests row "AC-6" has a completed case for the outside Event-only Goal and one for the dropped Goal |
| F2 | a new Tests row "AC-5: the tie by Goal ID among Goals with time" cites the two existing tests of `week-attention.spec.ts` |

## Open points

- Existing tests the new set makes wrong are listed in `context.md` → "Existing tests the new set makes
  wrong"; PLANNING maps them. Two notes: the `UNSHOWN_CHANGES` case "a Goal outside the plan gets a
  Progress Event" now expects the refusal of AC-6, it is not merely removed; the `activeGoalIdsOf` case of
  `goal-progress.spec.ts` goes with its function, and the unit row of AC-5 covers its behaviour.
- The delivered web table draws `progress` as the api gives it until US-08-14-web (context R9).
- At acceptance the module map row `reflections` changes: the set and order of `progress`.
