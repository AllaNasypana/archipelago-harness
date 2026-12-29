---
artifact_type: specification
story: US-08-03-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-26T06:48:24Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-08/US-08-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-03-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-03-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-26T06:47:58Z, from: SPEC_REVIEW, key: changes_required }
risk: high
---

# US-08-03-api — Read the Goals' progress at the start and end of a past week

## Summary

The review of a past week, `GET /reflections/weeks/{week}`, also gives each reviewed Goal's progress
at the start and at the end of that week and the change between them. The values come from the stored
Progress Events and from the week's boundaries as instants, never from the Goal's current progress.
Nothing is written and no table or column is added.

Terms: **week start / week end** = the instants of Domain rules → Boundaries; an Event is **in the
week** when week start ≤ its timestamp < week end. A Contribution is in the week
by its date, Monday to Sunday, as in `attention.goals` (ADR-006). **Event-only Goal** = a Goal with an
Event in the week and no Contribution in it.

## Acceptance criteria

- **AC-1** Given Progress Events, when the review is read, then each item of `progress` has `start`,
  the new value of the last Event before the week start, or `0` without one; `end`, the new value of
  the last Event before the week end, or `0` without one; and `change` = `end − start`, also when
  negative. An Event exactly at a boundary is not before it. Of two Events with one timestamp the one
  with the greater ID is the last. Later Events and the Goal's current progress change nothing, and
  the current progress is not in the response. _(WR-AC-11, 13, 14; FR-041; BR-016, BR-017, BR-030;
  PRG-AC-32; D13, D14, D15; epic §12; C2)_
- **AC-2** Given no Event in the week, then `end` equals `start` and `change` is `0`, also when
  `start` is not `0`. _(WR-AC-12, 42; D30)_
- **AC-3** Given a confirmed plan, then `progress` has the Goals of the Original and the Current Plan,
  each once, also when now Completed or archived, and no other Goal, even one with time or an Event in
  the week. Order: the Current Plan's Goals in plan order, then those only in the Original Plan in its
  order. There is one list, not one per version. _(WR-04; WR-AC-15, 41; D16, D29; C1)_
- **AC-4** Given no confirmed plan, then `progress` has the Goals with a Contribution or an Event in the
  week, in any state, and no other. Order: Goals with time, most minutes first, ties by Goal ID; then
  Event-only Goals by Goal ID. Without either the list is `[]`. Another Workspace's Goals and Events
  never appear. _(WR-AC-16; D16; BR-030; NFR-002; ADR-011; C1, C2)_
- **AC-5** Given a profile timezone change to the east or to the west, then each Event counts in the one
  week that `WeekCalendar.weeksOfInstants` gives for its instant: it is in that week and in neither
  neighbour. _(WR-AC-52; BR-018; D-03-33, D-05-07, D48, D25; ADR-014)_

## Out of scope

| What | Where it belongs |
| --- | --- |
| The check of the week, its status, `attention` and its late Contributions (D26), the past-week range (BR-020, BR-028) | delivered by US-08-02-api, unchanged |
| Time by Goal and day | US-08-04-api (D-08-11) |
| Names, states and progress kept for a finalized week | US-08-10-api (D-08-02); until then they are read live |
| The version the user confirms | US-08-09-api (D-08-05); the response stays an object that can be extended |
| Finalize racing a progress update (PRG-AC-33, epic §12) | the finalization stories |
| The page: colour of the Change, muted 0 pp, layout below 640 px (design README) | US-08-03-web |
| Writing a timezone entry | EPIC-09; the test writes the second entry |

## Design — api

### Endpoints, Request DTO, Errors, Authorization

Unchanged: `GET /api/v1/reflections/weeks/{week}` keeps the path parameter, `no-store`, errors E1–E5
and the authorization of US-08-02-api `spec.md`; no endpoint is added (D-08-11). Nothing new
can fail for the caller. No resource is read by a client-given ID, so the `403` half of ADR-011 → Tests does not apply; its isolation half is
an AC-4 row.

### Response DTO

`WeekReviewResponseDto` gets one required field beside `attention`:

| Field | Type | Content |
| --- | --- | --- |
| `progress` | item[], required | the set and order of AC-3 / AC-4; `[]` without a plan and activity |

| Item field | Type | Content |
| --- | --- | --- |
| `goalId`, `name`, `completed`, `archived`, `project { id, name, archived }` | as in an `attention` Goal | live |
| `start`, `end` | integer 0–100 | percent |
| `change` | integer −100…100 | percentage points |

No field is nullable. An item has no `minutes`, share or current progress. The Goal fields reuse
`AttentionGoalResponseDto` of `analytics/contracts` without `minutes`; no second copy of them. The
boundaries as instants are internal and not in the response.

### Domain rules

| Rule | Owner |
| --- | --- |
| Boundaries of a week as instants | `weeks/domain`, beside `ownerOf` and `weekOfInstant` |
| Last value before an instant, `0` without one, tie by greater ID (BR-016, BR-017, PRG-AC-32) | `goals` |
| Goal set, order and `change` (BR-030) | `reflections/domain`, pure, over the reads of the use case |

**Boundaries.** The start of week W is the earlier of two instants: the start of the local Monday W in
the timezone fixed for the week before W, and the same in the timezone fixed for W (`timeZoneOfWeek`).
The end of W is the start of the week after it. The two instants differ only when a timezone entry
takes effect in W:

| Change taking effect on 2026-11-02 | Start of week 2026-11-02 = end of week 2026-10-26 | Whose Monday |
| --- | --- | --- |
| east, New York → Kyiv | `2026-11-01T22:00:00.000Z` | the new timezone's |
| west, Kyiv → New York | `2026-11-01T22:00:00.000Z` | the old timezone's |

- For the first week of use both timezones are the earliest entry's (`timeZoneOfWeek`), so its start is
  that entry's own start. `weekOfInstant` throws before it, and
  `UpdateGoalProgress` asks for the week of every Event, so no Event is older.
- "Start of the local Monday" is the first instant of the day, also where 00:00 does not exist
  (ADR-017): the rule takes it from the existing `dayBoundsOf` (`weeks/domain/week.ts`), never by
  adding hours.
- `dayBounds` of Monday and Sunday is not used: around a change it gives each week its own local Monday,
  which epic §4 excludes (R3).

**End carries Start forward** by construction: the last Event before the week end is the one before the
week start when the week has none. No branch for it.

### Contracts and modules

| Part | What |
| --- | --- |
| `WeekCalendar.pastWeek(workspaceId, weekStart, tx)` (new, `weeks`) | answers `{ weekStart, weekEnd, timeZone, bounds: { start: Date, end: Date } }`, or `null` when the Monday is not a past week from the first week of use on. Range from the existing `pastWeeksOf`, bounds from the rule above; one history read and one `Clock` read. No `Temporal` type crosses it (ADR-017). It is the ADR-014 operation "the boundaries of a week as instants" for its first reader |
| `ReviewableWeek` (`reflections`) | calls `pastWeek` instead of `pastWeeks`, answers the same object, and throws `WeekNotReviewableError` on `null`; accepted and refused weeks stay the same |
| `WeekCalendar.pastWeeks`, `ListPastWeeks` | unchanged |
| `GoalReferences.goalIdsWithProgressIn({ caller, from, before }, tx)` (new, `goals`) | distinct IDs of the Workspace's Goals with an Event in `[from, before)`, any Goal state, in no stated order (D-05-02, D-08-06 item 1) |
| `GoalReferences.startAndEndProgressOf({ caller, goalIds, from, before }, tx)` (new, `goals`) | a map with `{ start, end }` for every given ID: the new value of the last Event before `from` / `before`, else `0` (D-05-02, PRG-AC-32). The IDs come from Workspace-scoped reads; Events of another Workspace are never read |
| `GoalRepository` | one port method behind each of the two; no lock |
| `ReflectionsModule` | also imports `GoalsModule` for `GoalReferences`; `goals` imports neither `reflections` nor `analytics`, so there is no cycle (R12) |

Two contract methods and no mode flag: with a plan only the second is needed. The bounds come with the
reviewable week because a separate operation would read the timezone history a second time in one
request (`apps/api/AGENTS.md` → Queries).

Steps of `GetWeekReview`, all with the same `tx`:

1. Workspace, reviewable week (now with `bounds`), status, `attention`: as today, in that order.
2. The Goals to review: with a plan, from `attention.current.goals` and `attention.original.goals`.
   Without one, from `attention.goals`, then the IDs of `goalIdsWithProgressIn` that are not in it.
3. `summariesOf` for the Event-only Goals alone, only without a plan and only when there are any; every
   other Goal has its live fields in `attention`.
4. `startAndEndProgressOf` for the whole set, only when it has a Goal, then `change`; an empty set gives
   `progress: []` without the call.

Progress is read after the status, as the minutes are: a progress update holds the week open
(`WeekLock.assertOpen` in `update-goal-progress.ts`), so under READ COMMITTED an answer of `finalized`
always has the final Events. The reverse, `pending` with final values, is accepted, as in US-08-02-api.

### Persistence

| Topic | Fact |
| --- | --- |
| Schema | no table or column change; an index is the plan's decision (Open points) |
| Reads added, whatever the number of Goals and Events (NFR-010, D67) | with a plan: one (start and end). Without a plan: one for the Event IDs; one for start and end when there is a Goal; one Goal and one Project summary read when there is an Event-only Goal |
| Size | `startAndEndProgressOf` returns at most two values per Goal, never a Goal's whole history |
| Not repeated | timezone history, `Clock`, plan and minutes are read once per request, as today |
| Locks and writes | none: no Event, Goal, Contribution or week row is changed or created (WR-AC-18) |

### Side effects

None: no write, outbox event or log call.

### Shared vectors

None: no web form mirrors this rule.

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1: boundaries | integration (`goals`) | with Events at 1 ms before `from`, at `from`, 1 ms before `before` and at `before`, `start` is the first value and `end` the third |
| AC-1: one timestamp | integration (`goals`) | of two Events with one timestamp and given IDs, inserted in either order, the greater ID gives the value |
| AC-1: no Event before the week; several Goals | integration (`goals`) | one call gives each Goal its own values, a Goal whose first Event is in the week `start: 0`, and a Goal without Events `0` / `0`; another Workspace's Goal ID gives `0` / `0` despite its Events |
| AC-1: whole response | e2e | the whole body, `attention` included: 20 before and 35 in the week give `20`, `35`, `15`; a fall from 60 to 45 gives `change: -15`; an Event after the week and a different current progress change nothing; each item has exactly the fields of Response DTO |
| AC-2 | e2e | a Goal with its last Event before the week has `start` = `end` = that value, not `0`, and `change: 0`; a Goal without Events has `0`, `0`, `0` |
| AC-3: set and order | unit (`reflections/domain`) | Current Goals in plan order, then the Goals only in the Original in its order, a Goal of both once; the two versions order their common Goals differently |
| AC-3: wiring | e2e | with two versions, a Goal only in the Original, one now Completed and one now archived are listed with their state; a Goal outside both with time and an Event in the week is not |
| AC-4: set and order | unit (`reflections/domain`) | the Goals with time keep the order of `attention.goals`, then the Event-only Goals by ID, their IDs being given unsorted; a Goal with both is listed once |
| AC-4: Goals with an Event in the week | integration (`goals`) | an Event at `from` counts and one at `before` does not; a Goal with several Events is given once; Completed and archived Goals are given; another Workspace's Goals are not |
| AC-4: wiring | e2e | without a plan: a Goal with time only, an Event-only Goal and an archived Event-only Goal are listed with their live name, state and Project; a Goal with Events only before and after the week is not |
| AC-4: nothing; no write | e2e | without a plan and activity `progress` is `[]` and no week row exists after the read |
| AC-4: another Workspace | e2e | another user's plan, time and Events of the same week leave the caller's `progress` `[]` |
| AC-5: Boundaries | unit (`weeks/domain`) | for one timezone over a DST change (Kyiv, week `2026-03-23`: `2026-03-22T22:00:00.000Z` to `2026-03-29T21:00:00.000Z`), for the table's change east and west, and for the first week of use: the literal start and end; the end of each week is the start of the next; `weekOfInstant` gives W at its start and 1 ms before its end, and the previous week 1 ms before its start (not asked for the first week) |
| AC-5: `pastWeek` | unit (`weeks/application`) | the week with Sunday, timezone and bounds from one history and one `Clock` read; `null` for the current week and for the week before the first |
| AC-5: east | e2e | New York, then Kyiv from `2026-03-09`: an Event at `2026-03-08T23:00:00.000Z` is the `change` of week `2026-03-09`; week `2026-03-02` does not have it |
| AC-5: west | e2e | Kyiv, then New York from `2026-03-09`: an Event at `2026-03-09T00:00:00.000Z` is the `change` of week `2026-03-09`, not its `start`; week `2026-03-02` does not have it |
| Persistence: fixed number of reads | unit (use case, counting fakes) | with a plan and several Goals: history, `Clock`, Goal summaries and start-and-end once each, Event IDs not read. Without a plan and with several Event-only Goals: Event IDs and start-and-end once each, the second summaries call has only the Event-only Goals; when every Goal has time there is no second call; without plan and activity only the Event IDs are read, with no start-and-end or summaries call |
| Status before progress | unit (use case) | neither progress method is called until the status has resolved |
| A refusal reads nothing more | unit (use case) | a week that is not reviewable reads no progress |
| Contract | e2e (`test/openapi.e2e-spec.ts`) | `progress` is required; its item requires all its fields, none nullable, `start`, `end` and `change` integers with their bounds, and has no `minutes` |

E1–E5, `no-store` and the accepted and refused weeks stay covered by
`test/reflections-week-review.e2e-spec.ts`, `week-review.params.dto.spec.ts` and
`reviewable-week.spec.ts`; a day without 00:00 by `week.spec.ts`, "a day whose 00:00 does not exist starts
at its first instant, 01:00 local (AC-6)".

## Feedback addressed

Round of 2026-12-26T06:47:58Z, `spec-review.md` version 1.

| Finding | Change |
| --- | --- |
| F1 | Step 4 runs only when the set has a Goal, as Persistence and the Tests row "fixed number of reads" say; the empty-list clause of `startAndEndProgressOf` is removed, since no caller passes an empty list |
| F2 (non-blocking) | Kept: `0` / `0` for an ID without Events of the Workspace needs no extra Goal read, and the integration row tests the isolation |

## Open points

- **Index (R16).** `goalIdsWithProgressIn` filters a whole Workspace by time, while the only index of
  `goal_progress_events` starts with `goal_id`. The plan adds an index or says why none is needed;
  `startAndEndProgressOf` can use the present one.
- Existing expectations change by design: the whole-body assertions of
  `reflections-week-review.e2e-spec.ts` (`progress`) and the exact object in `reviewable-week.spec.ts`
  (`bounds`). The fakes of `get-week-review.spec.ts` and the fake `GoalRepository` in
  `test/support/goal-references-fakes.ts` need the new methods.
- OpenAPI schemas are keyed by class name: the item class needs a name no other module uses.
  `packages/api-client` is regenerated and committed (pattern 07).
- At acceptance, module map: `reflections` (the `progress` part, the dependency on `goals`), `goals` (the
  two reads) and `weeks` (`pastWeek` with the boundaries as instants); `api-patterns.md` §4, the ADR-014
  row (what is delivered).
