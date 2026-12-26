---
artifact_type: specification
story: US-08-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T08:57:08Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-08/US-08-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-04-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-04-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-api/spec.md, version: 2 }
risk: high
---

# US-08-04-api — Read a past week's recorded time by Goal and day

## Summary

The review of a past week, `GET /reflections/weeks/{week}`, also gives the minutes of each Goal on
each of the seven days. The cells and the Tracked Time of one answer come from the rows of one
statement, so they always add up. No endpoint, table or rule of the week check is added. The risk
stays `high`: the read spans `contributions`, `analytics`, `weeks` and `reflections` (D-08-01).

Terms: **cell** = the minutes of one Goal on one day. **Goal with time** = a Goal with at least one
Contribution dated in the week.

## Acceptance criteria

- **AC-1** Given a reviewable week with Contributions, pending or finalized, when its review is
  read, then `weeklyAttention` has one item per Goal with time, in any Goal or Project state, with its
  live name, state and Project and exactly seven `days`, Monday to Sunday, each with its date and the
  sum of the Goal's Contributions of that date, `0` for a day without time. The day is the stored
  date of the Contribution. _(FR-041; WR-AC-54, 55, 56; BR-013, BR-018,
  BR-028; D25; D76; ADR-006; C1)_
- **AC-2** Given any answer, then the sum of all cells is its `attention.trackedMinutes`, the sum of
  a Goal's cells is its `minutes` in `attention.goals`, and both lists have the same Goals, also when
  a Contribution is committed while the review is read. _(WR-AC-17, 55; BR-024; D26;
  epic §5.1, §11, §12)_
- **AC-3** Given a confirmed plan, then the items are the Goals of the Current Plan with time in plan
  order, then the other Goals with time, most minutes in the week first, ties by Goal ID; a Goal only
  in the Original Plan is one of the others. Without a confirmed plan all Goals with time come most
  minutes first, ties by Goal ID. _(epic §5.3; BR-020; D-08-13)_
- **AC-4** Given a week without recorded time, planned or not, then `weeklyAttention` is `[]`.
  Contributions of another Workspace, or dated outside Monday to Sunday of the week, are never
  counted. _(WR-AC-54; NFR-002; ADR-011)_
- **AC-5** Given the same data as before the story, then every other field of the review and the
  answers of `GET /analytics/dashboard` and `GET /analytics/weeks/{week}/attention` are unchanged.
  _(D76 "changes no share, deviation, progress value or insight"; clarification, Spec checklist)_

## Out of scope

| What | Where it belongs |
| --- | --- |
| The section, its place, By day, By goal, hours, tooltip, "–", the filter, Select all (WR-AC-57, rest of WR-AC-54 to 56; design README) | US-08-04-web, US-08-05-web |
| Colours, the limit of eight and Other goals; Recharts | US-08-04-web, US-08-05-web; the api gives every Goal with time (R9) |
| Totals per day or Goal | not sent (C1): sums of the cells, and the filter changes them |
| Names and states kept for a finalized week (D-08-02) | US-08-10-api; live here for both statuses |
| The version a confirmation is checked against (D22, D32, D-08-05; "version vector" of epic §12) | US-08-09-api; the answer stays an object it can extend |
| "Not in the future" and the default date of BR-013 | delivered by `contributions`; this read only uses the stored date |
| Measuring NFR-010 on the D67 profile | no benchmark here; the number of reads stays fixed (Persistence) |

## Design — api

### Endpoints

| Method and path | Auth | Success |
| --- | --- | --- |
| `GET /api/v1/reflections/weeks/{week}` (existing, `operationId: getWeekReview`) | `SessionGuard`, unchanged | `200`, `Cache-Control: no-store`, one more field (D-08-11) |

### Request DTO

Unchanged: `WeekReviewParamsDto`, no new parameter.

### Response DTO

`WeekReviewResponseDto` today is the past week with `attention` and `progress` (US-08-03-api). It gains:

| Field | Type | Content |
| --- | --- | --- |
| `weeklyAttention` | item[], required, not nullable | order of AC-3; `[]` without recorded time |

| Part | Fields, all required and not nullable |
| --- | --- |
| item | `goalId`, `name`, `completed`, `archived`, `project { id, name, archived }`, `days`: day[], exactly 7 (`minItems` and `maxItems` 7), Monday first |
| day | `date`: `YYYY-MM-DD` string (ADR-006), described as `weekStart` is; `minutes`: integer, minimum 0 |

- An item has no `minutes`, share or `plannedAttention`. Its class omits `minutes` from
  `AttentionGoalResponseDto` and maps with `liveGoalOf`, as `WeekReviewGoalProgressResponseDto` does.
- `minutes` of a day has no maximum: 1440 bounds one Contribution, not a day.
- Schemas are keyed by class name: `WeekReviewGoalDaysResponseDto` (item) and
  `WeekReviewDayResponseDto` (day) are free; `WeekAttentionResponseDto` is taken by `analytics`.

### Errors

Unchanged: E1 to E5 of the US-08-02-api spec (`400 validation_failed` with `calendar_date`, `monday` or
`week_not_reviewable`, `401`, `500`; D-08-12). The story adds no failure.

### Authorization

Unchanged. The caller's Workspace comes from `CallerWorkspace.of` (ADR-011); the new read filters by
that `workspace_id`. Nothing is read by an ID from the request, so there is no `403` or `404`.

### Domain rules

| Rule | Owner |
| --- | --- |
| The seven dates of a week (BR-018, ADR-014, ADR-017) | `weeks/domain`, new pure function |
| Minutes per Goal as the sum of its cells | `analytics/domain`, new pure function in front of `weekAttentionOf`, whose signature and formulas do not change |
| Tracked Time, shares, plan order, most minutes first with ties by Goal ID (BR-024, D-06-23, D-07-01) | `analytics/domain/week-attention.ts`, existing `weekAttentionOf` |
| Order of `weeklyAttention`, a cell for every day (AC-1, AC-3) | `reflections/domain`, new pure functions |

The order needs no new sort, because `weekAttentionOf` already orders its parts:

- with a plan: `current.goals` with `minutes` above 0, then `current.unplannedGoals`. A Goal only in the
  Original Plan is in `current.unplannedGoals`;
- without a plan: `attention.goals`.

### Contracts and modules

| Part | Change |
| --- | --- |
| `contributions/contracts`, `ContributionMinutes` | `byGoalAndDay({ workspaceId, from, before }, tx): Promise<{ goalId, date, minutes }[]>` takes the place of `byGoal`, with its port method `minutesByGoalAndDay` in place of `minutesByGoal`. `WeekAttention.of` is the only caller of `byGoal` under `src`, so none is left. `allTimeByGoal` stays |
| `weeks/contracts`, `WeekCalendar` | `weekDaysOf(weekStart): string[]`, synchronous beside `weekEndOf`: seven `YYYY-MM-DD` dates from the Monday on; `RangeError` for a day that is not a Monday, as `weekEndOf` |
| `analytics/contracts`, `WeekAttention.of` | makes that one read and derives every figure from it. `WeekAttentionRead` gains `dayMinutes: { goalId, date, minutes }[]`: the rows read, no order promised, no row for a day without time |
| `GetWeekReview` | also takes `WeekCalendar`; adds `weeklyAttention` to its answer |

- `reflections` does not call `contributions`: a second read would break AC-2 under READ COMMITTED
  (pattern 01, R2). There is no new module dependency.
- AC-5 holds by construction: `WeekAttentionResponseDto.from` and `GetDashboard.execute` name each field
  they return, so `dayMinutes` does not reach their answers.

`GetWeekReview` keeps its order in one `tx`: Workspace, reviewable week, status, attention, progress.
`weeklyAttention` is computed from the attention already read. The status still comes before the
minutes, so `finalized` comes with final cells.

### Persistence

| Topic | Fact |
| --- | --- |
| Schema | no change, no migration, no new index |
| The read | one raw statement (pattern 06): `workspace_id`, `date >= from AND date < before`, grouped by `goal_id` and `date`, the date through `to_char`, no Goal-state filter; `from` is the Monday, `before` is `weekAfter(weekStart, 1)`, as today |
| Index | existing `contributions_workspace_id_date_id_idx` covers the Workspace and the range |
| Size | at most seven rows per Goal with time, also for the two `analytics` reads |
| Reads per request | the same number as before the story (NFR-010) |
| Locks and rows | none taken, none written (WR-AC-18) |

### Side effects

None: no write, outbox event or log call.

### Shared vectors

None: no web form mirrors a rule of this story.

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1, AC-2, AC-3: with a plan | e2e | a literal `weeklyAttention` for a pending week whose Current differs from its Original: a planned Goal with two Contributions on one day and one on Sunday; a Goal only in the Original, with more minutes than the planned ones, after them; a Goal of the Current without time absent; live fields of a Completed and an archived Goal, both with time; seven dates each, zeros included; items without other fields; the sum of all cells equals `attention.trackedMinutes`, and each Goal's sum equals its `minutes` in `attention.goals` |
| AC-1: finalized week | e2e | a `finalized` week with time gives its literal `weeklyAttention` |
| AC-1: the read | integration (contributions adapter) | two Contributions of a Goal on one day are one row with their sum as a number; two days are two rows with `YYYY-MM-DD` dates; two Goals on one day are two rows; a Completed, an archived and an archived-Project Goal are counted |
| AC-1: seven dates | unit (`weeks/domain`) | a week across a month end, one across a year end, one with 29 February and the last week `9999-12-20` each give seven dates, Monday to Sunday; a Tuesday throws `RangeError` |
| AC-1: a cell for every day | unit (`reflections/domain`) | days without a row are `0`, in the order of the dates given, whatever the order of the rows; another Goal's row is not taken |
| AC-2: one source | unit (`GetWeekReview` over fakes) | one review calls the minutes read once, and `trackedMinutes`, `attention.goals` and `weeklyAttention` all follow the rows it answered |
| AC-2: minutes per Goal | unit (`analytics/domain`) | several days of one Goal become one row with their sum; no rows give none |
| AC-3: order | unit (`reflections/domain`) | plan order wins over more minutes; a planned Goal without time is left out; Goals outside the Current Plan follow in the order given; without a plan the order given is kept |
| AC-3: most minutes first, ties by Goal ID | unit, existing | `analytics/domain/week-attention.spec.ts`, "lists only Goals with minutes above 0, most minutes first, a tie by goalId ascending (AC-1)" and "lists as unplannedGoals every Goal with minutes outside the version, most minutes first, a tie by goalId (AC-2)" |
| AC-3: without a plan | e2e | three Goals, two with equal minutes, come most minutes first, the equal ones by Goal ID |
| AC-4: no time | e2e | `[]` for a week with a plan and for a week without one |
| AC-4: range | integration (contributions adapter) | the Monday and the Sunday of the week are counted; the Sunday before and the Monday after are not. That `WeekAttention.of` asks for this range is covered by `week-attention.spec.ts`, "reads the week of the caller Workspace from the week start to the Monday after, in the caller transaction (AC-1, AC-7)" |
| AC-4: another Workspace | integration (contributions adapter), e2e | the read gives only the rows of the Workspace asked for; over HTTP a caller without time gets `[]` while another Workspace has time in the same week |
| AC-5 | e2e, existing | each compares the whole body or its exact top-level keys, with the values of today: `test/reflections-week-review.e2e-spec.ts`, "answers the whole review, Original and Current with unrounded shares and deviations (AC-1)" (only `weeklyAttention` is added to it); `test/analytics-dashboard.e2e-spec.ts`, "compares the same Tracked Time with the Original and the Current version, unrounded, with deviations (AC-2)"; `test/analytics-week-attention.e2e-spec.ts`, "answers 200 no-store with the minutes and the Focus, Unplanned and actual shares of the Original and the Current version, unrounded (AC-2, AC-7)" |
| Status before the minutes | unit, existing | `get-week-review.spec.ts`, "does not read the minutes until the finalized state has resolved (AC-1)" |
| Contract | e2e (`test/openapi.e2e-spec.ts`) | `weeklyAttention` is a required array; item and day have exactly the fields of Response DTO, all required and not nullable; `days` has 7 as both bounds; `minutes` is an integer with minimum 0 |

WR-AC-17 on this read (a Contribution added, edited, deleted) is covered by the existing case "shows
the new Actual after a Contribution of a pending week is added, edited and deleted (AC-3)" of
`test/reflections-week-review.e2e-spec.ts` together with the row "AC-2: one source".

A commit between two statements is not staged in a test: with one minutes read there is no second
statement to disagree, which is what the row "AC-2: one source" asserts.

## Open points

- Existing tests that name `byGoal` or `minutesByGoal`, the fakes of `ContributionRepository`, and
  cases that compare a whole review or a whole `WeekAttentionRead` with `toEqual` change with the
  contract; PLANNING lists them. Their expected minutes and shares do not change.
- `packages/api-client` (`openapi.json` and the generated types) is regenerated and committed
  (pattern 07).
- At acceptance: the `contributions`, `weeks`, `analytics` and `reflections` rows of the module map, and
  the Week row of `api-patterns.md` §4 (`weekDaysOf`).
