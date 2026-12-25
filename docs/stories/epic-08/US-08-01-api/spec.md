---
artifact_type: specification
story: US-08-01-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-25T19:42:11Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-08/US-08-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-api/clarification.md, version: 1 }
feedback:
  - { at: 2026-12-25T19:41:31Z, from: SPEC_REVIEW, key: changes_required }
risk: high
---

# US-08-01-api — List the past weeks with their reflection status

## Summary

A signed-in user can read their past weeks from the first week of use, newest first and paged, each
`pending` or `finalized`, together with the date the first week ends. It is the first code of the
module `reflections`; it writes nothing and adds no table.

Terms: **first week** = the first week of use, the smallest `effectiveFromWeek` of the Workspace's
timezone history (A2). **Current week** = the week of the Workspace's today (ADR-014 Amendment).
**Listed range** = first week ≤ week < current week.

## Acceptance criteria

- **AC-1** Given past weeks, when the list is read, then it holds every week of the listed range,
  newest first, with no gap or repeat over the pages, also a week without a plan, a Contribution or
  a week row; the current week is absent. A page has at most 25 weeks by default, at most `limit`
  when given; `nextCursor` leads to the next page and is `null` on the last one. _(WR-AC-02, WR-AC-49,
  D03, D62, BR-028, ADR-013)_
- **AC-2** Given a past week, then its item gives its Monday, its Sunday, the timezone fixed for
  that week, and either `pending` with `finalizedAt: null` or `finalized` with the time of
  finalization. Two weeks on different sides of a timezone change each keep their own timezone.
  _(WR-AC-04, WR-AC-07, BR-018, D04, D25, D-08-10)_
- **AC-3** Given an account in its first week, then `items` is empty, `nextCursor` is `null` and
  `firstWeekEnd` is the Sunday of that week. The same `firstWeekEnd` is on every page of an account
  with past weeks. _(WR-AC-46, D59, C1)_
- **AC-4** Given Contributions or week rows before the first week, then those weeks are not listed.
  Another Workspace's first week, week rows and finalized state never change the caller's list.
  _(WR-AC-48, D61, NFR-002, ADR-011)_
- **AC-5** Given a pending past week in the list, then a first plan, a Contribution and a progress
  update of the current week are accepted. _(WR-AC-05, D04, BR-028)_
- **AC-6** Given a malformed `limit` or `cursor`, or an unknown query key, then the answer is
  `400 validation_failed` with `fieldErrors` for that key; a cursor that holds a date other than a
  Monday is malformed. _(ADR-013, D-04-25, C2)_
- **AC-7** Given a well-formed cursor of any Monday, then the answer is `200` and the page holds only
  weeks of the listed range before that Monday; it may be empty. _(C2)_

## Out of scope

| What | Where it belongs |
| --- | --- |
| Opening one week, `?week=` validation, Dashboard "Review Week" (rest of FR-040) | US-08-02-api and the web stories |
| Drafts; setting `finalized_at` and its immutability (Glossary Finalized Week) | US-08-06-api; US-08-08-api |
| The `/reflection` page, its table, badges, empty-state text and Load more (WR-01, D59 text, design README EPIC-08 Overview) | US-08-01-web |
| A Pending / Finalized filter, a total count, figures of the week | none: clarification, Out of scope |
| The Dashboard's `not_finalized` / `finalized` / `outside_reflection` | unchanged (D-08-10) |
| Refusing or changing Contributions before the first week | unchanged (D61) |

## Design — api

### Endpoints

| Method and path | Auth | Success |
| --- | --- | --- |
| `GET /api/v1/reflections/weeks` | `SessionGuard` (bearer) | `200`, `Cache-Control: no-store` as the reads of `weeks`, `focus` and `analytics` |

OpenAPI: tag `reflections`, `operationId: listPastWeeks`; `200`, `400` and `401` documented.

### Request DTO

Query only. No Workspace ID is accepted.

| Field | Type | Rules |
| --- | --- | --- |
| `limit` | integer, optional | `digitsToNumber`, `@IsInt`, `@Min(1)`, `@Max(100)`; default 25 applied in the controller |
| `cursor` | string, optional | registered as `invalidCursor`; the `nextCursor` of an earlier page |

Cursor: `encodeCursor([weekStart])` of the last item, the whole sort tuple (the Monday is unique in a
Workspace and is the week's ID, BR-018; R5). It is well-formed when `decodeCursor` answers exactly
one string that passes `isCalendarDate` and `isMonday`. `LAST_WEEK_START` is not applied: C2 accepts
any Monday.

### Response DTO

`PastWeekPageResponseDto` extends `pageOf(PastWeekResponseDto, …)` with one more property, as
`GoalProgressEventPageResponseDto` does with `totalCount`.

| Field | Type | Content |
| --- | --- | --- |
| `items` | `PastWeekResponseDto[]` | descending `weekStart` |
| `nextCursor` | string or `null` | `null`: no further week |
| `firstWeekEnd` | `YYYY-MM-DD` | the Sunday of the first week, always present |

| `PastWeekResponseDto` | Type | Content |
| --- | --- | --- |
| `weekStart` | `YYYY-MM-DD` | the Monday |
| `weekEnd` | `YYYY-MM-DD` | the Sunday |
| `timeZone` | string | IANA name fixed for the week |
| `status` | `pending` \| `finalized` | `finalized` exactly when `finalizedAt` is not `null` |
| `finalizedAt` | date-time or `null` | ISO 8601 UTC with milliseconds and `Z` (ADR-006) |

### Errors

Body per ADR-008. No other refusal exists: no resource is read by ID, so there is no `403` or `404`.

| ID | Status, code | When | `fieldErrors` |
| --- | --- | --- | --- |
| E1 | `400 validation_failed` | `limit` is `0` / `101` | `limit: ["min"]` / `["max"]` |
| E2 | `400 validation_failed` | `limit` is not plain digits (`abc`, `1.5`, `-1`, empty) or is repeated | `limit` contains `is_int` (other codes may stand beside it: `stopAtFirstError` is `false`) |
| E3 | `400 validation_failed` | `cursor` is empty, repeated, undecodable, of another shape, or holds no real date or a date that is not a Monday | `cursor: ["invalid_cursor"]` |
| E4 | `400 validation_failed` | an unknown key, e.g. `workspaceId` | that key: `["whitelist_validation"]` |
| E5 | `401 session_invalid` / `session_expired` | the guard refuses | none |
| E6 | `500 internal_error` | no timezone entry owns the current instant, an invariant breach (R10) | none |

### Authorization

| Question | Answer |
| --- | --- |
| Who | any signed-in user, for their own Workspace |
| Workspace | `CallerWorkspace.of(principal.userId, tx)` inside the Unit of Work (ADR-011, pattern 08) |
| Another Workspace | not addressable; both reads filter by the resolved `workspaceId` |
| ADR-011 Tests | every user has their own calendar weeks, so a foreign list is not "empty": isolation is proven by the AC-4 row "another Workspace". Nothing is read or changed by ID, so the `403` half does not apply |

### Domain rules

| Rule | Owner |
| --- | --- |
| Which weeks are past, their boundaries and timezones (BR-018, BR-028) | `weeks/domain`: a pure function over the history and the instant |
| First week, current week | `weeks/domain`: existing `firstWeekOf`, `todayOf` + `mondayOf` |
| Clamp (C2): the page starts at the week before the earlier of the cursor's Monday and the current Monday, and ends at the first week | `weeks/domain`, same function |
| `pending` / `finalized` from the time of finalization (D-08-10) | `reflections/domain` |

The weeks come from the calendar, never from `app.weeks` or Contributions (R1): a missing row is
`pending`, and a row outside the listed range is not asked for.

### Contracts and modules

| Part | What |
| --- | --- |
| `WeekCalendar.pastWeeks(workspaceId, { before: string \| null, take: number }, tx)` | new; `{ weeks: { weekStart, weekEnd, timeZone }[], firstWeekEnd }`, at most `take` weeks, newest first; one history read and one `Clock` read for the page |
| `WeekStatus.finalizedAtOf({ workspaceId, weekStarts: string[] }, tx)` | new; `ReadonlyMap<string, Date>` with the finalized weeks only; no lock, no row created, no query for an empty list |
| `WeekStatus.finalizedOf`, `WeekCalendar.relativeWeek` | unchanged; other modules use them |
| `ListPastWeeks` (`reflections/application`) | one `UnitOfWork.run`: Workspace, `pastWeeks` with `take = limit + 1`, `finalizedAtOf` for the kept weeks |
| `ReflectionsModule` | registered in `AppModule`; imports `DatabaseModule`, `IdentityModule`, `WorkspacesModule`, `WeeksModule`; exports nothing |

`reflections` imports the `contracts/` of `identity`, `workspaces` and `weeks`; `weeks` never imports
`reflections` (ADR-014, R8). No `Temporal` type leaves `weeks/domain` (ADR-017).

### Persistence

| Topic | Fact |
| --- | --- |
| Schema | no change, no migration |
| Read of `app.weeks` | one raw query by `workspace_id` and the page's Mondays (at most 100), `finalized_at IS NOT NULL`; `week_start` through `to_char` (pattern 06); served by the unique index `(workspace_id, week_start)` |
| Queries per request | fixed: Workspace, timezone history, week rows (none for an empty page), whatever the number of past weeks; at most 101 weeks computed and 100 rows read (NFR-010, ADR-013) |

### Side effects

None: no write, lock, outbox event or log call.

### Shared vectors

None: no web form mirrors these query rules.

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1: order, no gaps, current week absent, weeks without any record | e2e | an account with several past weeks and no week row gets exactly the expected Mondays, newest first |
| AC-1: default page | e2e | 26 past weeks: 25 items and a cursor, then the oldest week and `null` |
| AC-1: `limit`, page walk, exact fit | unit (use case) | following `nextCursor` gives every week once; `nextCursor` is `null` when exactly `limit` weeks remain |
| AC-1: `limit` reaches the use case | e2e | `limit=2` with more than two past weeks answers exactly the two newest and a cursor; the same `limit` with that cursor answers the next weeks |
| Persistence: fixed number of reads | unit (use case, with the real `WeekCalendar` and `WeekStatus` over counting fakes) | a page of several weeks reads the Workspace, the timezone history, the `Clock` and the week rows once each; an empty page reads the first three once and the week rows never |
| AC-1, AC-3: end of the first week | unit (`weeks/domain`) | in a zone other than UTC, no week at the last millisecond of the first Sunday; the first week at the next Monday 00:00 |
| AC-2: item of a finalized, an open and a missing row | e2e | the whole item: a seeded `finalized_at` comes back as the same instant with `finalized`; the other two are `pending` with `null` |
| AC-2: timezone change | unit (`weeks/domain`) | weeks before the change keep the old zone, from its week on the new one |
| AC-2: read of the finalization times | integration | the exact instant per finalized week; open, missing and another Workspace's weeks absent; no week row created |
| AC-3: first week | e2e | `{ items: [], nextCursor: null, firstWeekEnd }` with the Sunday of the first week |
| AC-3: every page | e2e | the first and the last page of the 26 weeks give the same `firstWeekEnd` |
| AC-4: before the first week | e2e | with a Contribution in one earlier week and a finalized row in another, the list ends at the first week |
| AC-4: another Workspace | e2e | a user with an earlier first week and a finalized week W: the caller's list does not reach further back and shows W as `pending` |
| AC-5 | e2e | the list shows a `pending` past week; then the first plan (`201`), a Contribution (`201`) and a progress update (`200`) of the current week succeed |
| AC-6: E1, E2, E3, E4 | unit (query DTO) | each value is refused with its Errors row; `limit` `1` and `100` pass; the cursors of an ordinary Monday, `0001-01-01` and `9999-12-27` (after `LAST_WEEK_START`) pass |
| AC-6: wiring of E1 and E3 | e2e | `limit=101` and a cursor of a Tuesday answer `400` with their `fieldErrors` |
| AC-7: cursor of the current Monday, a later Monday, `9999-12-27` | unit (`weeks/domain`) | the page starts at the week before the current one |
| AC-7: cursor of the first Monday, an earlier Monday, `0001-01-01` | unit (`weeks/domain`) | no week, and `firstWeekEnd` is still given |
| AC-7: over HTTP | e2e | a cursor of a future Monday answers `200` with the first page; one of the first Monday `200` with empty `items`, `null` and `firstWeekEnd` |
| E5 | e2e | no token and an invalid token answer `401 session_invalid`; `session_expired` is the guard's own case, covered by `test/session-guard.e2e-spec.ts`, "lets a JWT through 1 ms before the absolute deadline and answers 401 session_expired at it (AC-3, C4)" |
| E6 | e2e | a Workspace without a timezone entry answers `500 internal_error` |
| Contract | e2e (`test/openapi.e2e-spec.ts`) | the operation has optional `limit` (1–100, default 25) and `cursor`, `200` with `no-store`, `400` and `401`; `status` has two values, `finalizedAt` is nullable, `firstWeekEnd` is required |
| Response header | e2e | the `200` has `Cache-Control: no-store` |

## Feedback addressed

Round of 2026-12-25T19:41:31Z, `spec-review.md` version 1.

| Finding | Change |
| --- | --- |
| F1 | Tests: new row "Persistence: fixed number of reads", for a page of several weeks and an empty page |
| F2 | Tests: new e2e row "AC-1: `limit` reaches the use case" |
| F3 | Tests: the AC-6 query DTO row names the accepted edge cursors `0001-01-01` and `9999-12-27` |
| F4, F5 (non-blocking) | No design change; recorded under Open points for acceptance and for PLANNING |

## Open points

- `WeekRepository` gains an abstract read, so its fakes in `week-lock.spec.ts` and
  `week-status.spec.ts` need the method.
- `insertWeek` and `finalizeWeek` (`test/support/week-fixtures.ts`) write the database `now()`; the
  AC-2 cases seed the finalized week (D-04-10) with a given instant.
- `createUserWithWorkspace` starts its history on 2000-01-03; use `weekCaller` with explicit entries.
- `packages/api-client` (`openapi.json` and the generated types) is regenerated and committed
  (pattern 07).
- `todayOf` runs before `firstWeekOf`: on an empty history the first throws the constant invariant
  error, the second a bare `reduce` error.
- PLANNING weighs one repository read that returns the time, with `finalizedOf` answering from it and
  its contract unchanged, against a second read beside `finalizedAmong` (F5).
- At acceptance: the `reflections` and `weeks` rows of the module map, and the Week row of
  api-patterns §4; the owner decides whether the `finalizedOf` line of pattern 01 also names
  `finalizedAtOf` (F4).
