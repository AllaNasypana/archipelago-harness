---
artifact_type: specification
story: US-04-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T11:16:34Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-04/US-04-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-02-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-02-api/clarification.md, version: 1 }
---

# US-04-02-api — Report today and the week of a date

## Summary

`weeks` gets its first HTTP surface: two protected, read-only reads. One reports the caller's
today and the current week (Monday–Sunday); the other reports the week of a given local date. Both
are computed only by `weeks` from the Workspace's timezone history, so the web never computes a
date or a week (ADR-014 → Web, D-04-08, D-04-16).

## Acceptance criteria

- **AC-1** Given a signed-in user, when `GET /api/v1/weeks/today` is called, then `200` returns
  `today` (the date in the timezone of the week that contains now), and `weekStart` (the Monday on
  or before `today`) and `weekEnd` (that Monday + 6 days), all `YYYY-MM-DD`; no other field.
  _(BR-013, BR-018, CON-AC-06, epic §5 default range, D-04-14, C2)_
- **AC-2** Given a signed-in user and a `date` in 0001-01-01…9999-12-26, when
  `GET /api/v1/weeks/of?date=` is called, then `200` returns `weekStart` and `weekEnd` (Monday and
  Sunday of that date's week), also for a future date, a date before the Workspace's first entry
  and a Monday or a Sunday. _(BR-018, CON-AC-19, D-04-17, C2, C3)_
- **AC-3** Given a missing, empty, malformed, impossible (`2026-02-30`), out-of-range
  (`0000-01-01`, `9999-12-27`…`9999-12-31`) or repeated `date`, or an unknown query parameter, when
  the week read is called, then `400 validation_failed`; `fieldErrors.date = [calendar_date]` for
  the `date` cases. _(AC-2 of the story, ADR-008, C3)_
- **AC-4** Given the clock just before or just after Monday 00:00 of the week's timezone (west
  and east of UTC, one DST week), when `today` is read, then `today`, `weekStart` and `weekEnd`
  follow that timezone, not UTC; a week across a DST change still ends on Sunday. _(BR-018,
  D-03-33, ADR-017 Daylight saving)_
- **AC-5** Given no valid session, then both reads answer `401` (`session_expired` or
  `session_invalid`); given two Workspaces with different timezone histories, each caller gets
  only the answer of its own Workspace, and no request field names a Workspace; every `200`
  carries `Cache-Control: no-store`. _(NFR-002, ADR-011, C4)_
- **AC-6** Given a Workspace with no timezone entry, then both reads answer `500 internal_error`
  (invariant breach, as `today`); neither read creates a week row nor takes the week lock.
  _(D-04-17, ADR-014 row on first use)_

## Out of scope

- A `timeZone` field in either answer (C2); the week's finalized state (A1): no consumer named by
  the story reads it from these reads; it is an additive field when one does.
- Creating a week row or taking `WeekLock` (read-only, context R5).
- A shared vector set (the web does not mirror the `date` rule, ADR-004, C3).
- Boundary behaviour after a profile timezone change (EPIC-09, D-04-14 hand-off; test with a
  second history entry follows D-04-10).
- The web side: BFF read and `DatePicker` (US-04-20-web), range line (US-04-06-web).
- Rejecting a future date as a Contribution date (Create's rule, CON-AC-07, not this read's).

## Design — api

### Endpoints

| Method and path (`/api/v1`) | Auth                               | Success | Notes                                      |
| --------------------------- | ---------------------------------- | ------- | ------------------------------------------ |
| `GET /weeks/today`          | `@UseGuards(SessionGuard)`, bearer | `200`   | `operationId: getToday`; no params         |
| `GET /weeks/of?date=`       | `@UseGuards(SessionGuard)`, bearer | `200`   | `operationId: getWeekOfDate`; query `date` |

- `WeeksController` (`@ApiTags('weeks')`, `@Controller('weeks')`) in `weeks/presentation/`;
  `@Header('Cache-Control', 'no-store')` on both and the header declared on `@ApiOkResponse`
  (`schema: { type: 'string', enum: ['no-store'] }`, as `auth.controller.ts`). The route `of` and
  `today` are static; no path parameter.
- `WeeksModule` imports `IdentityModule` and `WorkspacesModule` (C1), registers the controller and
  two use cases; controller imports `identity`/`workspaces` only through their `contracts/`.
- Regenerate `packages/api-client` (`openapi:generate`); the OpenAPI drift test must pass.

### Request DTO

`WeekOfQueryDto` (`presentation/week-of.query.dto.ts`):

| Field  | Type   | Rules                                                                                               |
| ------ | ------ | --------------------------------------------------------------------------------------------------- |
| `date` | string | `@IsCalendarDate({ max: '9999-12-26' })`, code `calendar_date`; no trim, no normalization; required |

- `IsCalendarDate` (strict `YYYY-MM-DD`, Gregorian, year 0001–9999, D-03-16) moves from
  `goals/presentation/goal-field.validators.ts` to `src/common/calendar-date.validator.ts` with its
  spec (second user: `weeks` cannot import `goals`, which depends on it; apps/api AGENTS). It
  gains one optional `max` (a `YYYY-MM-DD` string compared lexically) reported under the same
  code. `goals` imports from `common`; its behavior and `deadlineVectors` tests are unchanged.
- Why `9999-12-26`: the week of 9999-12-27…31 ends in year 10000, outside the wire format (ADR-006).
- The global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, ADR-008) rejects an unknown
  parameter (`timeZone`, `week`) with `400`; `?date=a&date=b` fails `calendar_date` (not a string).
- `today` takes no input.

### Response DTO

| DTO                | Fields (all `YYYY-MM-DD` strings) |
| ------------------ | --------------------------------- |
| `TodayResponseDto` | `today`, `weekStart`, `weekEnd`   |
| `WeekResponseDto`  | `weekStart`, `weekEnd`            |

- Plain classes with `@ApiProperty({ example, pattern })`; the use cases return `{ today, weekStart,
weekEnd }` / `{ weekStart, weekEnd }` read models; no `Temporal` type crosses the boundary
  (ADR-017 Boundary).

### Errors

| Status | Code                                | When                                                                     |
| ------ | ----------------------------------- | ------------------------------------------------------------------------ |
| 400    | `validation_failed`                 | `date` fails (AC-3): `fieldErrors.date = [calendar_date]`; unknown param |
| 401    | `session_expired`/`session_invalid` | `SessionGuard` (pattern 08)                                              |
| 500    | `internal_error`                    | Workspace without a timezone entry (AC-6); not mapped, no detail leaked  |

All declared with `ApiErrorBody` (`@ApiBadRequestResponse` on `of` only, `@ApiUnauthorizedResponse`
with the code description on both). No `403`/`404`: no resource by ID (context R8).

### Authorization

Any signed-in user, for their own Workspace only. The use case takes `principal.userId`
(`@CurrentPrincipal()`) and resolves the Workspace with `CallerWorkspace.of(userId, tx)` inside
`UnitOfWork.run` (ADR-011, patterns 01/08); no Workspace ID is accepted from URL, query or body.

### Domain rules

| Rule                                                                                                     | Where                                                                         |
| -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `today` = `WeekCalendar.today` (instant from `Clock` in the zone of the owning entry, D-03-33)           | existing, reused                                                              |
| Current week = `mondayOf(today)` … `weekEndOf(weekStart)`; never "now − 168 h"; DST-safe (calendar days) | `weeks/domain/week.ts`                                                        |
| Week of a date = `WeekCalendar.weekOf(workspaceId, date, tx).weekStart` … `weekEndOf`; zone not exposed  | existing `weekOf` (checks the history, D-04-17) + new fn                      |
| `weekEndOf(weekStart): string` = Monday + 6 calendar days (Sunday), `YYYY-MM-DD`; asserts a Monday       | new, `weeks/domain/week.ts` (only module importing the date library, ADR-017) |

- Use cases in `weeks/application/`: `GetToday.execute({ userId })` and
  `GetWeekOfDate.execute({ userId, date })`, each one `UnitOfWork.run` → `CallerWorkspace.of` →
  `WeekCalendar`; no repository write, no `WeekLock`, no `WeekRepository`.
- `WeekCalendar` and its contract are unchanged; the use cases are not exported from `contracts/`
  (HTTP-only; other modules keep using `WeekCalendar`).

### Persistence

None: no Prisma model, migration or index change (reads the existing timezone history).

### Side effects

None (no outbox event, no email).

### Shared vectors

None (C3, ADR-004): the web does not mirror the rule. Unit tests reuse `deadlineVectors` and add
the edges `9999-12-26` (accept) and `9999-12-27` (reject).

### Tests (for the AC → test matrix)

- Unit: `weekEndOf` (Monday, Sunday, month/year/leap-year ends, 0001-01-01, 9999-12-20); the two
  use cases with fake `Clock` and fake history (zones west and east of UTC around Monday 00:00,
  Kyiv DST week); `WeekOfQueryDto` with `deadlineVectors` plus the 9999 edge, missing, empty,
  array; the moved validator's spec.
- e2e (`createE2eApp({ clock })`, `FakeClock`, `createUserWithWorkspace`): AC-1/2 bodies and
  headers; AC-4 clock across Monday 00:00; AC-5 `401` without a session and two Workspaces with
  different histories (a second entry written by the test, D-04-10); AC-6 with
  `withTimeZone: false`; AC-3 `400` bodies. Read-only (AC-6): week row count unchanged.
- OpenAPI drift test and regenerated `packages/api-client`.

## Open points

- Module map: `weeks` row gains the presentation layer and the `identity`/`workspaces` imports,
  updated at acceptance (C1).
- `IsCalendarDate` moves to `src/common/` with an optional `max`; the plan lists the `goals`
  import changes only.
- If US-04-13-web needs the finalized state of a week from this read, an additive field comes in
  that story's backlog amend (A1).
