---
artifact_type: implementation_plan
story: US-08-14-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-28T17:13:32Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-08/US-08-14-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-14-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-api/spec-review.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-api/spec.md, version: 2 }
---

# US-08-14-api — Implementation plan

## Approach

One pure rule in `reflections/domain` gives the reviewed Goals and their order for a week with and
without a plan; it replaces two functions. `WeekReview` loses its branch on the plan: it always asks which
Goals have a Progress Event in the week, and reads fields only for the Goals that the attention read does
not already have. `WeekConfirmation` keeps one more list, the Goals of the Original Plan, because a dropped
Goal is no longer in `progress`. This is the simplest way: the code gets one path instead of two, and no
endpoint, field, table, port or module contract changes.

## Changes

Paths are under `apps/api/` unless they start with `packages/`; **R** = `src/modules/reflections`.

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 1 | `R/domain/goal-progress.ts` (modify) | `reviewedGoalIdsOf(goals: { planned: string[]; withTime: string[]; withEvent: string[] }): string[]` replaces `plannedGoalIdsOf` and `activeGoalIdsOf`: the three lists one after another, each ID at its first place, `withEvent` sorted by ID in a copy. `progressChangeOf` stays | 1, 2, 3, 5 |
| 2 | `R/application/week-review.ts` (modify) | `progressOf` always takes its Goals from `activeGoals`, renamed `reviewedGoals`, which now gets the attention read instead of the timed Goals. It asks `goalIdsWithProgressIn` once and calls #1 with `current.goals` (empty without a plan), `goals` and the Event IDs. The fields known without a read come from `goals`, `original.goals` and `current.goals`; only an ID in none of them goes to `liveGoals` (pending) or the kept values (finalized). `plannedGoals` goes. The early return for no Goal stays. The doc comments of both methods state the new set | 1, 2, 3, 5 |
| 3 | `R/application/week-confirmation.ts` (modify) | `confirm` keeps the Goals of `attention.goals`, `attention.original.goals` (none without a plan) and `progress` of the compared read, each once. The comment above names the three lists and why the Original is one of them | 4 |
| 4 | `R/presentation/week-review.response.dto.ts` (modify) | the description of `progress` only, text in spec → Response DTO | 1, 5 |
| 5 | `packages/api-client/openapi.json`, `packages/api-client/src/generated/types.gen.ts` (regenerate) | `openapi:generate`; the only difference is that description | 1, 5 |

## Impact

**Must not change**

- `WeekAttention.of`, the Dashboard and Weekly Focus; the order of `weeklyAttention`; `FinalizeWeek`,
  `GetWeekReview`, `review-fingerprint.ts`, `KeptGoalsRepository`; codes and their precedence.
- A week without a plan: same Goals, order and number of reads.
- `reviewVersion` of a pending week with a plan can change with the deployment. A confirmation read before
  it is then refused once with `409` and read again, as the contract already provides.

**Data access and concurrency (AGENTS.md §5.2)**

| Question | Answer |
| --- | --- |
| Reads added | with a plan, one `goalIdsWithProgressIn`: one query that probes the index `(goal_id, occurred_at, id)` per Goal of the Workspace, IDs only. With an outside Event-only Goal in a pending week, one more `summariesOf` (Goals, then Projects). Fixed number, none per Goal |
| Under the week lock | both also run in `confirm`, because they must agree with the mark (spec → Persistence) |
| Two requests, a retry, a failure halfway | unchanged: the exclusive week lock, the repeat that compares and keeps nothing, one transaction |
| A row changed since it was read | the hash of the whole read covers the new Goals: `409 week_review_changed` |
| Another Workspace | `goalIdsWithProgressIn` filters by `workspace_id` |
| A Goal in two of the kept lists | kept once; the unique constraint would otherwise roll the finalization back |

**What could regress**

- #2 without #3 makes every finalized week with a dropped Goal answer `500`; the AC-4 cases guard it.
- Fields known only from the timed Goals would read an Event-only Goal of a plan version twice; the unit
  case with Events of planned Goals guards it.
- Accepted (D-08-18, spec-review → For the human): a week with a plan finalized before this story that has
  an outside Event-only Goal answers `500`. Local data only, no backfill.

**Existing tests that need only setup** (TEST_FIRST; no expectation changes)

- **KEEP**, `plannedWeek`: a fifth Goal `eventOnly`, outside the plan, with one Progress Event in the week.
  "answers 500 for a finalized week with no kept values of %s (AC-7)" then needs it in its list `all`, or
  the closing `200` check fails.
- **UNIT**, the fake `keptGoals.find` returns only `a`, `d`, `y`, `z`. A finalized week with a plan also
  looks up `b` and `c`: add them.

**Not affected:** `week-finalization.int-spec.ts` and `.race.int-spec.ts` (weeks without a plan),
`reflections-week-finalize.e2e-spec.ts` and `reflections-week-locked.e2e-spec.ts` (no outside or dropped
Goal), `apps/web` (a comment of a generated type).

**At acceptance:** the module map row `reflections` states the old set of `progress` (spec → Open points).

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | Unit of Work | the added reads get the caller's `tx`; what is kept is written in the transaction that compared it: #2, #3 |
| 3 | Test levels | the rule in a unit test without a database, the reads with fakes, set, keeping and refusal over HTTP: matrix |
| 4 | Conventions | ADR-011: the Workspace of the caller in every read, #2. ADR-014: the week lock before the reads and the insert, order unchanged, #3 |
| 7 | HTTP and errors | no new code; the document comes from the decorator and both generated files are committed: #4, #5 |

## Decisions

No library, no migration, no project-wide decision. Two local choices:

- **The sort by ID stays in the domain rule**, not in the SQL: `goalIdsWithProgressIn` states no order in its
  contract, and the order is a rule of `reflections` (spec → Domain rules).
- **`confirm` names its three lists itself.** `week-review.ts` needs another set of lists for the known
  fields, so a shared helper would serve neither better.

## AC → test matrix

What each case asserts is in spec → Tests. Under `apps/api/`:
**RULE** = `R/domain/goal-progress.spec.ts`, **UNIT** = `R/application/get-week-review.spec.ts`,
**REV** = `test/reflections-week-review.e2e-spec.ts`,
**KEEP** = `test/reflections-week-kept-review.e2e-spec.ts`,
**CONF** = `test/reflections-week-finalize-confirmation.e2e-spec.ts`.

**New cases and changed expectations**

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1, AC-5 | unit | `update` RULE | both describes go with their functions; `reviewedGoalIdsOf`: with a plan, `withEvent` unsorted and Goals repeated between all three lists; the same with `planned` empty |
| AC-1, AC-2, AC-5 | e2e | REV | new, the mixed week of the spec: exact `progress`; O3 and X4 absent; O1, O2, O3 in `attention.original.goals` with their figures |
| AC-1, AC-3 | e2e | `update` REV | "answers the whole review, Original and Current with unrounded shares and deviations (AC-1)": `progress` is a, d, b, then c with 0, 10, +10; b keeps its -15 |
| AC-4 | e2e | `update` KEEP | "keeps the old names in every place of a week with a plan, the dropped Goal included (AC-1, AC-2)": the Event-only Goal is renamed too; the dropped Goal is in `original.goals` with its old name and not in `progress`; the Event-only Goal is in `progress` with its old name |
| AC-4 | e2e | KEEP | new: the dropped and the Event-only Goal are archived after the finalization; same places, both not archived there, archived in the Goals' own reads |
| AC-4 | e2e | `update` KEEP | "shows after Finalize the confirmed review of a week with a plan, a completed and an archived Goal (AC-5)": in both reviews the dropped Goal is in `original.goals` and not in `progress`, the Event-only Goal is in `progress` |
| AC-4, E8 | e2e | KEEP | new row "the outside Event-only Goal" in "answers 500 for a finalized week with no kept values of %s (AC-7)": `500`, then `200` with its values |
| AC-6 | e2e | `update` CONF | "a Goal outside the plan gets a Progress Event" moves from `UNSHOWN_CHANGES` to `SHOWN_CHANGES`: `409` instead of `200` |
| AC-6 | e2e | CONF | new, one case each. Outside Event-only Goal: renamed; completed; archived; its Project alone archived. Dropped Goal: renamed; completed; archived; its Project alone renamed. All through `expectRefused` |
| Persistence | unit | `update` UNIT | "reads the Workspace, … once each, and no Event IDs with a plan (Persistence)": the Event IDs once, with Events of `b` (Original only) and `d` (time only); still one `summariesOf`. The title loses "no Event IDs" |
| Persistence | unit | UNIT | new, with a plan and an outside Event-only Goal: pending, a second `summariesOf` for that ID alone; finalized, one `summariesOf` and the kept name in `progress` |

**Existing tests that stay as they are** (cited by the spec; nothing to write)

| AC | Test level | Test file | Cases |
| --- | --- | --- | --- |
| AC-3 | e2e | REV | "lists without a plan the Goals with time, then those with only an Event, with their live state (AC-4)"; "carries the Start of a Goal without an Event in the week to its End, and 0 without any Event (AC-2)" |
| AC-3 | integration | `src/modules/goals/application/goal-references.progress-in-week.int-spec.ts` | "takes the last value before each boundary, an Event at a boundary not being before it (AC-1)"; Workspace scope: "gives once each Goal of the Workspace, in any state, … (AC-4)" |
| AC-4, E8 | e2e | KEEP | "answers 500 … (AC-7)", its row "the dropped Goal", now through `original.goals` |
| AC-5 | unit | `src/modules/analytics/domain/week-attention.spec.ts` | the two ties by Goal ID named in spec → Tests |
| AC-6 | integration | `src/workflows/week-finalization/week-finalization.race.int-spec.ts` | the two progress update cases "(AC-4)" |
| Response DTO | e2e | `test/openapi.e2e-spec.ts` | "equals the committed packages/api-client/openapi.json (drift check)"; "keeps the committed generated types current with openapi.json (US-07-03-api AC-5)" |

**Notes for TEST_FIRST**

- **Red run.** The AC-6 cases of the dropped Goal and its Project pass before the code:
  `original.goals` is in the hash today. They are regression guards; record them as such. Every other new
  or `update` row is red.
- **REV, mixed week.** `liveRowsOf` gives every Goal the one active Project "Health", so X3 needs its own
  `seedGoals` call and its own Project in the expected row. Set states by SQL after the plan is confirmed.
  Choose the IDs so that ID order differs from plan order (P1 after P2), from most minutes first (X1 after
  O1) and from "Original first" (O2 after X2).
- **CONF, dropped Goal.** `addWeekData` puts one Goal in both versions. Build the week with `confirmIn` and
  `insertPlanVersion` number 2, as `plannedWeek` does. The dropped and the Event-only Goal each get a
  Project of their own, or another shown Goal would cause the refusal. Change states by SQL, so that
  archiving a Project does not archive its Goal.

## Checks

PostgreSQL up (`pnpm db:up`); `test:int` and `test:e2e` one after the other.

- `pnpm --filter @archipelago/shared build`, then `pnpm --filter @archipelago/api test:int`
- `pnpm --filter @archipelago/api test:e2e`
- `pnpm --filter @archipelago/api openapi:generate`: a second run changes neither generated file
- `pnpm turbo run lint typecheck test --filter=@archipelago/web`: the generated types still fit the web
