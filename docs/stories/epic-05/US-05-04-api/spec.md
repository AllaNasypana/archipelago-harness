---
artifact_type: specification
story: US-05-04-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-12T14:50:26Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-05/US-05-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-04-api/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-04-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-12T14:45:23Z, from: SPEC_REVIEW, key: changes_required }
  - {
      at: 2026-12-12T14:49:23Z,
      from: HUMAN_SPEC_APPROVAL,
      comment: 'read the page and totalCount in one consistent snapshot',
    }
---

# US-05-04-api — List a Goal's Progress History

## Summary

`GET /api/v1/goals/:id/progress-events` returns one page of a Goal's Progress Events of the
caller's Workspace, newest first, 10 by default, with `totalCount` on every page. Each Event
carries its week, the timezone that owns its timestamp and whether that week is finalized. Read
only, any Goal lifecycle state, no lock, no week row created.

## Acceptance criteria

- **AC-1** Given a Goal I own with Events, when I read its history, then the answer is `200` with
  `items` ordered `occurred_at` DESC, then `id` DESC, at most `limit` (default 10), `nextCursor`
  (null on the last page) and `totalCount` of all its Events, on every page, read in the same
  snapshot as `items` (C1, owner comment at spec approval). Following
  `nextCursor` until null returns every Event once and in order, including Events with the same
  `occurred_at`; a save between two pages does not repeat or skip an Event of the pages read. A
  Goal with no Event answers `items: []`, `nextCursor: null`, `totalCount: 0`.
  _(story AC-1; PRG-AC-01, 18, 20; FR-027; ADR-013; epic §8, §9 QA "pages", "new Goal")_
- **AC-2** Given an Event, then it carries `id`, `previousProgress`, `newProgress`, `note` (or
  `null`) and `occurredAt` (ISO 8601 UTC with ms); the signed change is not returned (C2).
  _(story AC-2; PRG-AC-13, 19; BR-017; ADR-005, ADR-006)_
- **AC-3** Given an Event, then it carries `weekStart` and `timeZone` as `weeksOfInstants` returns
  them for its `occurredAt` (the timezone of the history entry that owns the instant, D-05-07, C3)
  and `finalized`, true only when that Event's own week is finalized. A page mixing a finalized and
  an open week, and one mixing two timezones, marks and labels each Event by its own week. No
  `app.weeks` row is created and nothing is locked. _(story AC-3; PRG-AC-29, 30; BR-017, BR-018;
  §2.3 rules 1, 2, 6, 7; ADR-014, ADR-017, ADR-020; D-05-03, D-05-07)_
- **AC-4** Given a Completed, Archived or archived-Project Goal, then its history is still read
  (`200`). Given a Goal of another Workspace, then `403 forbidden`; given none, `404
goal_not_found` (ADR-011); both before any Event is read. Given an undecodable `cursor`, a
  `limit` outside 1–100 or not an integer, then `400 validation_failed` with `fieldErrors` and
  nothing is read. _(story AC-4; PRG-AC-39; NFR-002; ADR-008, ADR-011, ADR-013; §9 QA
  "lifecycle", "Workspace")_

## Out of scope

- The signed change as a field (C2); any write, lock or week row (read only).
- Fixing the eastward-move case of D-05-08; AC-3 tests seed only a second timezone entry a real
  change could write (R15).
- Any filter or sort parameter; a `version` on an Event (immutable, BR-017); the dialog, "Showing
  X of Y" and Load More UI (US-05-04-web, ADR-019).
- BR-029 locking is not touched: finalization only marks (D-05-03).
- No vector set: only `limit` and `cursor` are validated and no web form mirrors them (ADR-004).

## Design — api

### Endpoint

- `GET /api/v1/goals/:id/progress-events`, `@UseGuards(SessionGuard)`, `@ApiBearerAuth()`, `200`,
  operationId `listGoalProgressEvents`, param `GoalIdParamDto` (existing), method `listProgressEvents`
  on `GoalsController`. Path chosen here (epic §10 item 1): a sub-collection of the Goal, separate
  from `GET /goals/:id` (ADR-019), no clash with `counts` or `:id`.
- Swagger: `ApiOkResponse(GoalProgressEventPageResponseDto)`; `400`, `401`, `403`, `404` with
  `ApiErrorBody`, as `getGoal`. `openapi:generate` rewrites `packages/api-client/openapi.json` and
  `src/generated`, both committed; `test/openapi.e2e-spec.ts` passes (pattern 07).

### Query DTO `ListGoalProgressEventsQueryDto` (`presentation/list-goal-progress-events.query.dto.ts`)

- `limit?`: integer, Swagger min 1 / max 100 / default 10; `@Transform(digitsToNumber) @IsOptional()
@IsInt() @Min(1) @Max(100)`; the default 10 is applied in the controller (epic §2.2, §8).
- `cursor?`: opaque string; `@IsOptional() @IsProgressEventCursor()`, registered as `invalidCursor`
  so the code is `fieldErrors.cursor: ['invalid_cursor']` (ADR-013).
- No other parameter: `forbidNonWhitelisted` answers `whitelist_validation`.

### Cursor (`goals/application/progress-event-cursor.ts`, validator in `presentation/`)

- `ProgressEventCursor = { occurredAt: Date; id: string }`; `formatProgressEventCursor(item)` =
  `encodeCursor([occurredAt.toISOString(), id])`; `parseProgressEventCursor(raw)` returns `null`
  unless `decodeCursor` gives two strings, the first an ISO 8601 UTC instant with `Z` that parses
  to a valid `Date` and round-trips through `toISOString()`, the second a UUID (as
  `parseContributionCursor`). `IsProgressEventCursor()` mirrors `IsGoalCursor`. The cursor is valid
  only for the same Goal; a cursor of another Goal only moves the keyset within this Goal's rows.

### Response DTOs (`presentation/goal-progress-event.response.dto.ts`)

- `GoalProgressEventResponseDto`: `id` uuid string; `previousProgress`, `newProgress` integer 0–100;
  `note` string | null; `occurredAt` ISO string; `weekStart` `YYYY-MM-DD` (ADR-006); `timeZone` IANA
  name; `finalized` boolean. No Prisma type, no `workspaceId`, `goalId` or signed change.
- `GoalProgressEventPageResponseDto extends pageOf(GoalProgressEventResponseDto,
'GoalProgressEventPageResponseDto')` plus `totalCount: number` (integer, ≥ 0), with
  `static from(page)`; the ADR-013 exception for "Showing X of Y".

### Errors (ADR-008; mapped in `goals.controller.ts`, as `getGoal`)

| When                           | Domain error                     | HTTP                                                                     |
| ------------------------------ | -------------------------------- | ------------------------------------------------------------------------ |
| `limit` or `cursor` fails      | —                                | `400 validation_failed` + `fieldErrors`                                  |
| No / bad session               | —                                | `401` (guard, pattern 08)                                                |
| Goal of another Workspace      | `WorkspaceAccessDeniedError`     | `403 forbidden`                                                          |
| No Goal                        | `WorkspaceResourceNotFoundError` | `404 goal_not_found`                                                     |
| No timezone entry for an Event | —                                | `500 internal_error` (cannot happen: an Event is written under an entry) |

No new domain error.

### Authorization

Workspace from `CallerWorkspace.of(userId, tx)`; the Goal is loaded with `findById` (unlocked, no
archive or status filter) and checked with `assertWorkspaceResource({ resourceType: 'goal', … })`
before any Event is read (ADR-011, pattern 08). The Event queries also filter by `workspace_id`.

### Use case `ListGoalProgressEvents` (`goals/application/list-goal-progress-events.ts`)

`execute({ userId, goalId, limit, after: ProgressEventCursor | null }): Promise<ProgressEventPage>`
where `ProgressEventPage = Page<ProgressEventItem> & { totalCount: number }`, in one short
`unitOfWork.run` (no `assertOpen`, no `lockOfChild`; pattern 01):

1. `callerWorkspace.of` → `goals.findById` → `assertWorkspaceResource` (404/403).
2. `goals.progressEventPageOf({ goalId, workspaceId, after, take: limit + 1 }, tx)` → `{ rows,
totalCount }` from one SQL statement, so one snapshot (C1, owner comment).
3. `kept = rows.slice(0, limit)`; none kept → `{ items: [], nextCursor: null, totalCount }`.
4. One `weekCalendar.weeksOfInstants(workspaceId, kept.map(occurredAt), tx)` (input order) and one
   `weekStatus.finalizedOf({ workspaceId, dates: [...new Set(weekStarts)] }, tx)` per page (C3).
5. Item = row fields + `weekStart`, `timeZone`, `finalized: finalized.has(weekStart)`;
   `nextCursor = rows.length > limit ? formatProgressEventCursor(last kept) : null`.

- Wiring (`goals.module.ts`): `provide(ListGoalProgressEvents, [UnitOfWork, CallerWorkspace,
GoalRepository, WeekCalendar, WeekStatus])`; `WeekStatus` is exported by the already imported
  `WeeksModule`, but not yet used in `GoalsModule`. Register the use case in
  `test/support/goals-test-module.ts` as the other goal use cases are.
- `goals` does no timezone arithmetic (ADR-017); it never computes a week itself.

### Domain rules (module `goals`)

| Rule                                       | Where                              | IDs                     |
| ------------------------------------------ | ---------------------------------- | ----------------------- |
| newest first, `id` as last key, keyset     | `progressEventPageOf` SQL          | ADR-013, §8, PRG-AC-18  |
| Event belongs to the week of its timestamp | `weeksOfInstants` per page         | BR-017, BR-018, D-05-07 |
| Finalized marked per Event's own week      | `WeekStatus.finalizedOf`           | §2.3 rule 7, PRG-AC-30  |
| History readable in every lifecycle state  | no lifecycle check in the use case | §2.3 rule 2, PRG-AC-39  |

### Port `GoalRepository` — one new read method

- `progressEventPageOf(query: { goalId; workspaceId; after: ProgressEventCursor | null; take },
tx): Promise<{ rows: ProgressEventRow[]; totalCount: number }>`;
  `ProgressEventRow = { id; previousProgress; newProgress; note: string | null; occurredAt: Date }`.
- One raw statement, so page and count share one snapshot under `READ COMMITTED` (pattern 01; no
  stricter isolation level): `WITH total AS (SELECT count(*)::int AS n FROM
app.goal_progress_events WHERE goal_id = $1 AND workspace_id = $2) SELECT total.n, e.* FROM
total LEFT JOIN LATERAL (SELECT id, previous_progress, new_progress, note, occurred_at FROM
app.goal_progress_events WHERE goal_id = $1 AND workspace_id = $2 [AND (occurred_at, id) <
($3::timestamptz, $4::uuid)] ORDER BY occurred_at DESC, id DESC LIMIT $n) e ON true ORDER BY
e.occurred_at DESC, e.id DESC`.
- It always returns at least one row: an empty page is one row with null Event columns →
  `rows: []` with the count. Not `count(*) OVER ()` (counts only rows past the cursor) nor a
  scalar subquery in the select list (no row on an empty page).
- Both parts use the existing index `(goal_id, occurred_at DESC, id DESC)`.

### Persistence

No migration, no schema change: table and index exist (US-05-02-api, US-05-08-api). The cursor
precision (ms) equals `timestamptz(3)`, so the tuple comparison loses nothing.

### Side effects and logging

None; no outbox, no email. No new log line; the Note is never logged (AGENTS.md §7).

### Tests (pattern 03)

- **unit** `goals/application/progress-event-cursor.spec.ts` — round trip; rejects non-base64url,
  wrong length, a non-ISO or non-UTC date, an invalid date, a non-UUID id.
- **unit** `goals/presentation/list-goal-progress-events.query.dto.spec.ts` — AC-4: `limit` 1, 100,
  default absent accepted; 0, 101, `"x"`, `1.5` rejected; a good cursor accepted; `"!"` rejected as
  `invalid_cursor`.
- **unit** `goals/application/list-goal-progress-events.spec.ts` (in-memory fakes) — AC-1 `take` is
  `limit + 1`, `nextCursor` of the last kept row only when one more exists, `totalCount` passed
  through; empty page makes no `weeksOfInstants`/`finalizedOf` call; AC-3 one call of each per page
  and each item takes its own week, timezone and flag; AC-4 403/404 read no Event and any
  lifecycle state is read.
- **int** `goals/infrastructure/prisma-goal-repository.events.int-spec.ts` — AC-1 order, keyset
  across pages with equal `occurred_at` (no repeat, no skip), `take`, `totalCount` of all rows
  whatever the cursor; `totalCount` with an empty page, both for a Goal with no Event (`0`) and
  for a cursor past the last Event (`rows: []`, count > 0); another Goal's and another
  Workspace's Events excluded from rows and count. No race test: one statement is one snapshot
  by construction.
- **int** `goals/application/list-goal-progress-events.int-spec.ts` — AC-3 real adapters: a seeded
  finalized week (`insertWeek(..., true)`, D-05-03) and an open week mixed in one page, a second
  `app.workspace_time_zones` entry as in R15: `America/New_York` from `2026-11-02` after the `UTC`
  entry; an Event at `2026-11-02T02:00:00.000Z` (in the D-05-07 gap, before the New York Monday
  `05:00Z`) carries `weekStart` `2026-11-02` and `timeZone` `UTC`, one at
  `2026-11-03T12:00:00.000Z` carries `America/New_York`, no Event seeded after `05:00Z` under
  `UTC`; no
  `app.weeks` row created (`weekRowsOf` unchanged); AC-1 `totalCount` equals all rows on each page.
- **e2e** `test/goals-progress-events.e2e-spec.ts` (`createUserWithWorkspace`, `insertGoal`, new
  fixture `insertProgressEvent({ workspaceId, goalId, previousProgress, newProgress, note,
occurredAt })` in `test/support/goal-fixtures.ts`, a raw `INSERT`): AC-1 new Goal empty; 25
  Events → pages of 10, 10, 5 with `totalCount` 25 on each, no duplicate; `limit=3`; Events with the
  same instant ordered by `id` DESC; a real `PATCH …/progress` then the read shows the new Event
  first; a save between two pages: 12 Events seeded, page 1 (`limit` absent) read, then one Event
  with a later `occurredAt` appended (`insertProgressEvent`), then `nextCursor` followed — page 2
  holds the 2 oldest Events, pages 1 and 2 together hold each of the 12 seeded Events exactly once
  in order, the new Event is on neither, and page 2's `totalCount` is 13 against page 1's 12 (C1);
  AC-2 item fields and `note: null`; AC-3 finalized and open Events in one answer; AC-4
  Completed, Archived and archived-Project Goal read (`200`); another Workspace's Goal `403`
  (ADR-011 Tests); unknown ID `404`; `401`; `400` for `cursor=!!`, `limit=0`, `limit=101`.
  Cleanup uses `cleanIdentity()` (D-05-09, D-05-11).
- OpenAPI: `test/openapi.e2e-spec.ts` covers the new operation and schemas.

## Open points

- `weeksOfInstants` throws when no entry owns an instant; an Event cannot predate the Workspace's
  first entry, so no mapping is added.
- US-05-04-web reads `weekStart`/`timeZone` to format `occurredAt` (ADR-020) and computes the
  signed change; both stay out of this contract.

## Feedback addressed

| Comment                                                        | Change                                                                                                                                                                                                                                                                                                                |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "read the page and totalCount in one consistent snapshot" (F2) | AC-1 states one snapshot; the port's two methods become one `progressEventPageOf` (one CTE + `LEFT JOIN LATERAL` statement); use case step 2 is one call; int test covers `totalCount` on an empty page; the Open point that accepted the drift is removed. Not `REPEATABLE READ`: pattern 01 fixes `READ COMMITTED`. |
