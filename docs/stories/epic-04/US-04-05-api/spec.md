---
artifact_type: specification
story: US-04-05-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-09T19:38:25Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-04/US-04-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-05-api/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-05-api/clarification.md, version: 1 }
---

# US-04-05-api — List Contributions with filters

## Summary

A signed-in user reads their Contributions with `GET /api/v1/contributions`: cursor pages of 25,
newest date first, filtered by `from`, `to`, `projectId` and `goalId` (a plain AND). With no date
parameter the page shows the current week. Each item carries its Goal, Project, `version` and
whether its week is finalized. The story also publishes the `dateRangeVectors` set for the web.

## Acceptance criteria

- **AC-1** Given neither `from` nor `to`, when I list, then only Contributions dated in the current
  week (Monday–Sunday, the week containing today, in that week's fixed timezone, from `weeks`) are
  returned, 25 per page by default (`limit` 1–100), ordered `date` desc then `id` desc;
  `nextCursor` is non-null exactly when a row follows and returns the next rows with no repeat or
  gap; the last page has `nextCursor: null`; there is no `totalCount`.
  _(FR-023, CON-AC-34, D15, BR-018, D-04-14, ADR-013)_
- **AC-2** Given a Contribution, then its item carries `id`, `date`, `durationMinutes`, `note`,
  `version`, its Goal and Project (`id`, `name`, `archived`) and `weekFinalized` (true when the
  week of its date is finalized, false otherwise, also for a week with no row).
  _(CON-AC-33, CON-AC-18, BR-015, ADR-012, D-04-03, D-04-10)_
- **AC-3** Given `from`, `to`, `projectId` and `goalId`, alone or combined, then only matching
  Contributions are returned; both dates are inclusive; `to` alone means every day up to it and
  `from` alone every day from it (the current week does not apply when either is given); a
  `from` or `to` after today is accepted. _(CON-AC-35, epic §5, D-04-04, D-04-25)_
- **AC-4** Given `from` later than `to`, then `400 validation_failed` with `date_range_order` under
  both `from` and `to` (checked only when both are valid calendar dates); given a malformed value
  (`from`/`to` not a calendar date, `projectId`/`goalId` not a UUID, `limit` not an integer
  1–100, an undecodable `cursor`, an unknown or repeated key) then `400 validation_failed` with
  `fieldErrors` for that field; nothing is normalized. `dateRangeVectors` is published.
  _(D-04-02, D-04-25, epic §13 Q2, ADR-004, ADR-013)_
- **AC-5** Given a `goalId` whose Goal is in another Project than `projectId`, or a `projectId` or
  `goalId` that is unknown or of another Workspace, then `200` with `items: []` and
  `nextCursor: null`. _(D-04-06, ADR-011)_
- **AC-6** Given Contributions of another Workspace, then none is ever listed, whatever the filters;
  the answer is never `403`; without a valid session the answer is `401`.
  _(NFR-002, ADR-011, CON-AC-40)_

## Out of scope

- A total count or totals of the range (US-04-06-api, R9); Edit/Delete; any change to Create.
- Normalizing malformed URL values and mapping `date_range_order` to text (US-04-09-web, D-04-25).
- Finalizing a week (EPIC-08): tests seed `finalized_at` (D-04-10).
- Context quotes BR-013 (Today), NFR-010 (latency): met by AC-1 and the new index; no further work.

## Design — api

### Endpoints

| Method, path                | Auth                                  | Success |
| --------------------------- | ------------------------------------- | ------- |
| `GET /api/v1/contributions` | `SessionGuard`, `@CurrentPrincipal()` | `200`   |

`operationId: listContributions`, tag `contributions`; error responses `ApiErrorBody` for `400`, `401`.

### Request DTO — `ListContributionsQueryDto` (query, `presentation/`)

| Field       | Type / rules                                                                                               |
| ----------- | ---------------------------------------------------------------------------------------------------------- |
| `from`      | optional; `@IsCalendarDate()` (no `max`, A1) → `calendar_date`; `@IsDateRangeOrdered()`                    |
| `to`        | optional; `@IsCalendarDate()`; `@IsDateRangeOrdered()`                                                     |
| `projectId` | optional; `@IsUUID()` → `is_uuid`                                                                          |
| `goalId`    | optional; `@IsUUID()`                                                                                      |
| `limit`     | optional; `@Transform(digitsToNumber)`, `@IsInt() @Min(1) @Max(100)`; default 25 applied in the controller |
| `cursor`    | optional; `@IsContributionCursor()` registered as `invalidCursor` → `invalid_cursor`                       |

- `IsDateRangeOrdered` (`presentation/date-range.validator.ts`, registered name `dateRangeOrder` →
  `date_range_order`) is put on both `from` and `to`. It passes when either value is absent or not a
  calendar date (the format code reports that), else requires `from <= to` (string compare of
  `YYYY-MM-DD`, same as `IsCalendarDate` `max`). With `stopAtFirstError: false` both fields get the code.
- No trim or case change; `from`/`to` are ASCII `YYYY-MM-DD` only (full-width and Arabic-Indic digits
  rejected, as `deadlineVectors`). Unknown and repeated keys fail via the global pipe (pattern 07).

### Response DTO

`ContributionPageResponseDto extends pageOf(ContributionListItemDto, 'ContributionPageResponseDto')`
(pattern 10): `{ items, nextCursor: string | null }`.

| `ContributionListItemDto` field | Type                                                                       |
| ------------------------------- | -------------------------------------------------------------------------- |
| `id`                            | uuid                                                                       |
| `date`                          | `YYYY-MM-DD` string                                                        |
| `durationMinutes`               | integer                                                                    |
| `note`                          | string, nullable                                                           |
| `version`                       | integer (ADR-012)                                                          |
| `goal`                          | `{ id: uuid, name: string, archived: boolean }` (`ContributionGoalDto`)    |
| `project`                       | `{ id: uuid, name: string, archived: boolean }` (`ContributionProjectDto`) |
| `weekFinalized`                 | boolean                                                                    |

`ContributionResponseDto` (Create) is unchanged. No `requestId`, `workspaceId` or Prisma type leaves.

### Errors

| Status | Code                                  | When                                                                                                                                                                                          |
| ------ | ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 400    | `validation_failed`                   | `fieldErrors`: `from`/`to` `calendar_date` or `date_range_order`; `projectId`/`goalId` `is_uuid`; `limit` `is_int`/`min`/`max`; `cursor` `invalid_cursor`; unknown key `whitelist_validation` |
| 401    | `session_invalid` / `session_expired` | no or stale session (`SessionGuard`, pattern 08)                                                                                                                                              |
| 500    | `internal_error`                      | invariant breach: a Goal or Project of a stored row missing, or no timezone entry                                                                                                             |

No `403`/`404`: foreign or unknown filters give an empty page (AC-5).

### Authorization

`SessionGuard`; the Workspace comes from `CallerWorkspace.of(userId, tx)` inside the Unit of Work and
is never accepted from the client (ADR-011). Every SQL read filters `workspace_id`; Goal and Project
reads are scoped to the same Workspace by the contracts below.

### Domain rules and flow — `ListContributions` (`contributions/application/`)

`execute({ userId, from, to, projectId, goalId, limit, after })` → `Page<ContributionListItem>`, one
`unitOfWork.run` (read only, pattern 01):

1. `workspaceId` from `CallerWorkspace`.
2. Range: if `from` and `to` are both null, `WeekCalendar.currentWeek(workspaceId, tx)` → `{ from: Monday, to: Sunday }`; else the given values (either may stay null).
3. Goal filter: `projectId` → `GoalReferences.idsOfProject`; with `goalId` the set is `[goalId]` if it is in
   the Project's IDs else `[]`; `goalId` alone → `[goalId]`; neither → no filter. An empty set returns
   `{ items: [], nextCursor: null }` without reading Contributions (D-04-06).
4. `ContributionRepository.list` with `take = limit + 1`; keep `limit` rows. No rows → empty page.
5. One `GoalReferences.summariesOf` for the page's distinct Goal IDs and one
   `WeekStatus.finalizedOf` for its distinct dates (one query each, D-03-22 style).
6. Items in row order; `nextCursor = formatContributionCursor(last kept)` when `rows.length > limit`, else `null`.

Cursor: `application/contribution-cursor.ts` — `ContributionCursor = { date, id }`;
`formatContributionCursor` → `encodeCursor([date, id])`; `parseContributionCursor(raw)` returns `null`
unless the tuple is `[calendar date string, UUID]` (model: `goal-cursor.ts`); the validator
`@IsContributionCursor()` (`presentation/`) wraps it. Filters are not in the cursor; it is valid with the same filters (ADR-013).

The week and its finalized state are decided by `weeks` alone; `contributions` does no timezone or
Monday arithmetic (ADR-017). The Goal's own state is not checked: a list shows archived and Completed
Goals' Contributions (BR-014, R14).

### Contract operations (module map updated)

| Module  | New operation (`contracts/index.ts`)                                                                                         | Behavior                                                                                                                                                                                                                                                                |
| ------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `goals` | `GoalReferences.idsOfProject({ projectId, caller }, tx): Promise<string[]>`                                                  | the Project's Goal IDs of the caller's Workspace, any archive state or status, no lock; `[]` for a foreign or unknown Project                                                                                                                                           |
| `goals` | `GoalReferences.summariesOf({ goalIds, caller }, tx): Promise<ReadonlyMap<string, GoalSummary>>`                             | `GoalSummary = { id, name, archived, project: { id, name, archived } }`, one Goal query plus one Project query (`ProjectReferences.summariesOf`), no lock; empty input → empty map; a missing or foreign ID → plain `Error` (`500`), as `ProjectReferences.summariesOf` |
| `weeks` | `WeekCalendar.currentWeek(workspaceId, tx): Promise<{ weekStart, weekEnd }>`                                                 | `mondayOf(today)` and `weekEndOf` of it (domain, `today` via the Workspace's history); throws when no entry owns now                                                                                                                                                    |
| `weeks` | new `WeekStatus.finalizedOf({ workspaceId, dates }, tx): Promise<ReadonlySet<string>>` (provider in `WeeksModule`, exported) | the subset of `dates` whose week (`mondayOf`) has `finalized_at` set; no lock, no row creation; a week without a row is open; empty input → empty set                                                                                                                   |

The Goal read goes through a new port method `GoalRepository.summariesOf(goalIds, workspaceId, tx)` (Prisma, joins `projects` for name/archived only if
the existing repository already reads Project columns; otherwise `GoalReferences` composes it with `ProjectReferences.summariesOf` — planner picks, the contract above is fixed).
`WeekRepository.finalizedAmong(workspaceId, weekStarts, tx)` is the unlocked read (`SELECT week_start ... WHERE finalized_at IS NOT NULL`).
Dependencies stay unidirectional: `contributions` → `goals`, `weeks` (module map); `GoalsModule` already imports `projects`.

### Persistence

- No column change. `ContributionRepository.list(filter, tx)` (Prisma adapter, raw SQL as the date is a
  string, pattern 06): input `{ workspaceId, from, to, goalIds | null, after, take }`; output
  `StoredContribution[]`. `WHERE workspace_id = … [AND date >= from::date] [AND date <= to::date]
[AND goal_id = ANY(goalIds::uuid[])] [AND (date < after.date::date OR (date = after.date::date AND id < after.id::uuid))]
ORDER BY date DESC, id DESC LIMIT take`; `date` read as `to_char(date, 'YYYY-MM-DD')`. Never `OFFSET`.
  Every value is a bound parameter (`Prisma.sql`), no string concatenation.
- Migration (index only, no data change, A2): `@@index([workspaceId, date(sort: Desc), id(sort: Desc)], map: "contributions_workspace_id_date_id_idx")` in `model Contribution`.
  `projectId` needs no column (A3).

### Side effects

None: a read; no outbox, no logging of note text (AGENTS.md §7: log user IDs only, if at all).

### Shared vectors

Set `dateRangeVectors` in `packages/shared/src/validation-vectors/date-range.ts`, re-exported from
`index.ts`; comment names D-04-02, D-04-25 (the epic's rule has no BR ID); written at TEST_FIRST (ADR-004). New pair types
`DateRangeVector = { value: { from: string | null; to: string | null }; note: string }` and `DateRangeVectorSet`
(`accept`, `reject`). Format cases stay in `deadlineVectors`; every pair uses valid dates.

| Side   | `{ from, to }`             | Reason                      |
| ------ | -------------------------- | --------------------------- |
| accept | `2026-11-09`, `2026-11-09` | equal dates, one-day range  |
| accept | `2026-11-01`, `2026-11-09` | ordinary range              |
| accept | `2026-12-31`, `2027-01-01` | across a year end           |
| accept | `2028-02-28`, `2028-03-01` | across a leap day           |
| accept | `0001-01-01`, `9999-12-31` | widest range                |
| accept | `2026-11-09`, `null`       | `from` alone                |
| accept | `null`, `2026-11-09`       | `to` alone (D-04-04)        |
| accept | `null`, `null`             | no range (current week)     |
| reject | `2026-11-10`, `2026-11-09` | `from` one day after `to`   |
| reject | `2027-01-01`, `2026-12-31` | across a year end, reversed |
| reject | `2028-03-01`, `2028-02-29` | leap day, reversed          |
| reject | `9999-12-31`, `0001-01-01` | widest range, reversed      |

The DTO spec iterates both sides (accept → no `date_range_order`; reject → code under `from` and `to`).

### Tests (for the plan)

Unit: use case with fakes (range, Goal-ID set logic, `limit + 1`, empty short-circuit), cursor parser, DTO
(vectors; format codes; `limit`; unknown key). Integration: repository keyset (order, ties on `date`,
inclusive bounds, other Workspace), `goals`, `weeks` reads (seeded `finalized_at`), migration index
present. E2E (`test/`): AC-1 to AC-6 over HTTP, `401`, a second Workspace, OpenAPI drift test (commit
`openapi.json` and the regenerated client).

## Open points

- The Goal-ID list for `projectId` is unbounded but a Project's Goals are few (MVP, ~100 users); revisit only if a Project grows large.
- `goals` reading Project columns versus composing `ProjectReferences` is a planning choice; the contract is fixed.
- Module map rows for `contributions`, `weeks` and `goals` are updated at implementation (docs).
