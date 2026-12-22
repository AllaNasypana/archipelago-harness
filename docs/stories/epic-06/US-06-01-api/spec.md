---
artifact_type: specification
story: US-06-01-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-15T13:46:16Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-01-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-01-api/clarification.md, version: 1 }
feedback:
  - { at: 2026-12-15T13:45:35Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-01-api — Tell the planning state of a week

## Summary

A new protected read, `GET /api/v1/focus/planning-state?week=<Monday>`, answers for the caller's
Workspace the week (Monday, Sunday, fixed IANA timezone), its kind, whether it is finalized,
whether it is open for planning (current week + 4, BR-020 D40) and the two Mondays the web needs
to draw the range. `focus` owns the D40 rule and the read; `weeks` gains two calendar operations
only (D-06-08). No week row is created; `GET /weeks/today` and `GET /weeks/of` are unchanged.

## Acceptance criteria

- **AC-1** Given a Monday `W` of the caller's Workspace, when I `GET /focus/planning-state?week=W`,
  then `200` with exactly `weekStart` = `W`, `weekEnd` = its Sunday, `timeZone` = the IANA name
  fixed for that week, `kind` (`current` when `W` = the Monday of today in the Workspace's zone,
  `past` when earlier, `future` when later), `finalized`, `plannable`, `currentWeekStart`,
  `lastPlannableWeekStart`. The read writes no `app.weeks` row, for a past, current or future
  week alike. _(WF-AC-01, FR-032, BR-018, C1, C3, R1, R2, R5, R8)_
- **AC-2** Given `week` missing, empty, repeated (`?week=a&week=b`), not an ASCII `YYYY-MM-DD`
  calendar date (incl. full-width or Arabic-Indic digits), or above `9999-12-20` (the Monday
  `9999-12-27` and the non-Monday `9999-12-21` alike), then `400 validation_failed` with
  `fieldErrors` exactly `{ week: ['calendar_date'] }`; given a calendar date within the bound that
  is not a Monday, exactly `{ week: ['monday'] }`; in every case no `app.weeks` row is written.
  Given an unknown query parameter `<key>` (e.g. `workspaceId`) beside a valid Monday, then
  `400 validation_failed` with `fieldErrors` exactly `{ <key>: ['whitelist_validation'] }`.
  _(epic §3 Week identification, D-06-06, C2, ADR-008, ADR-011)_
- **AC-3** Given the current Monday `C`, then `C`, `C+1w` … `C+4w` have `plannable: true` and
  `lastPlannableWeekStart` = `C+4w`; `C+5w` and any later Monday is `200`, `kind: future`,
  `plannable: false`; every Monday before `C` is `kind: past`, `plannable: false`. When the clock
  moves into the next week, `currentWeekStart` and `lastPlannableWeekStart` move by one week.
  _(WF-AC-02, WF-AC-27, BR-020 D40, FR-032, D-06-08, C3, R3)_
- **AC-4** Given a past week whose row has `finalized_at` set (seeded by the test, D-06-02), then
  `finalized: true`; a past week with no row or an open row is `finalized: false`; a current or
  future week is always `finalized: false` (A1). Another Workspace's finalized week is never
  seen: the Workspace comes from the session only. _(WF-AC-28, BR-029, NFR-002, ADR-011, R4, R7)_
- **AC-5** Given a second `workspace_time_zones` entry starting after week `W` (written by the
  test, D-06-02), then `W` keeps its Monday, Sunday and the earlier entry's `timeZone`; the later
  week answers the later zone. _(WF-AC-32, BR-018 D22, R6)_
- **AC-6** Given no or an invalid session, then `401` (`session_invalid` / `session_expired`); the
  success response carries `Cache-Control: no-store`. Given a Workspace with no
  `workspace_time_zones` entry, then `500` with body exactly `{ code: 'internal_error' }` and no
  `app.weeks` row written, as `GET /weeks/of`. _(NFR-002, ADR-008, ADR-014, pattern 08)_

## Out of scope

- Any change to `GET /weeks/today`, `GET /weeks/of` (D-06-08, C1) or to what `/weekly-focus` shows
  for an invalid `?week=` (D-06-06, US-06-01-web).
- Refusing a plan write outside the range: the plan-write stories call `PlanningRange` (below).
- Creating, locking or finalizing a week row (R5; finalizing is EPIC-08); changing a profile
  timezone (EPIC-09). BR-029 and FR-032 are met only as the finalized flag and the range.
- BR-020 versions and `expectedCurrentVersion` (epic §8, `409 stale_write`): later plan-write
  stories.
- Mockups, strings, the calendar: web stories. The `module-map.md` row of `focus` is updated at
  acceptance, not here.

## Design — api

### Endpoints

| Method | Path                                       | Auth                                         | Success                                          |
| ------ | ------------------------------------------ | -------------------------------------------- | ------------------------------------------------ |
| GET    | `/api/v1/focus/planning-state?week=<date>` | `SessionGuard`, `@CurrentPrincipal()`, no ID | `200` `WeekPlanningStateResponseDto`, `no-store` |

`@ApiTags('focus')`, `operationId: getWeekPlanningState`, `@ApiOkResponse`, `@ApiBadRequestResponse`,
`@ApiUnauthorizedResponse` as `WeeksController`. The generated client (`packages/api-client`) is
regenerated, not edited (`pnpm --filter @archipelago/api openapi:generate`).

### Request DTO — `WeekPlanningStateQueryDto` (`focus/presentation/week-planning-state.query.dto.ts`)

| Field  | Type   | Rules (`class-validator`)                                                                                                                                                                           |
| ------ | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `week` | string | `@IsCalendarDate({ max: '9999-12-20' })` → `calendar_date`; `@IsMonday()` → `monday`, checked only for a value that is a calendar date within the bound, so a non-date yields `calendar_date` alone |

- `IsMonday` is a local decorator (`registerDecorator`, `name: 'monday'`) in
  `focus/presentation/monday.validator.ts`; it calls `isMonday` from `weeks/contracts` (no date
  arithmetic in `focus`, ADR-017). No trimming or case rule: the value is compared as sent.
- `9999-12-20` is the last Monday whose Sunday still fits `YYYY-MM-DD` (ADR-006), as `9999-12-26`
  of `WeekOfQueryDto`. Unicode digits and any non-ASCII form fail the `calendar_date` pattern.
- The global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`) is unchanged; the `RangeError`
  of `assertMonday` is unreachable from the DTO.

### Response DTO — `WeekPlanningStateResponseDto` (`focus/presentation/week-planning-state.response.dto.ts`)

| Field                    | Type                            | Derivation                                                      |
| ------------------------ | ------------------------------- | --------------------------------------------------------------- |
| `weekStart`              | `YYYY-MM-DD`                    | the requested Monday                                            |
| `weekEnd`                | `YYYY-MM-DD`                    | its Sunday (`weekEndOf`, R8)                                    |
| `timeZone`               | IANA name                       | `timeZoneOfWeek` of that week (C1; new read only)               |
| `kind`                   | `current` \| `past` \| `future` | Monday string compare against `currentWeekStart` (R2)           |
| `finalized`              | boolean                         | `WeekStatus.finalizedOf` for a past week, else `false` (R4, A1) |
| `plannable`              | boolean                         | `currentWeekStart <= weekStart <= lastPlannableWeekStart` (R3)  |
| `currentWeekStart`       | `YYYY-MM-DD`                    | Monday of today in the Workspace (`WeekCalendar.currentWeek`)   |
| `lastPlannableWeekStart` | `YYYY-MM-DD`                    | `currentWeekStart` + 4 weeks (`weekAfter`)                      |

`ApiProperty` with `enum` for `kind` and the date `pattern` as `week.response.dto.ts`. No Prisma
types, no IDs.

### Errors

| Status | Code                                 | When                                                                                               |
| ------ | ------------------------------------ | -------------------------------------------------------------------------------------------------- |
| 400    | `validation_failed`                  | AC-2; `fieldErrors.week` = `calendar_date` \| `monday`, or `whitelist_validation` for an extra key |
| 401    | `session_invalid`, `session_expired` | AC-6, `SessionGuard`                                                                               |
| 500    | `internal_error`                     | AC-6: the Workspace has no timezone entry (existing `WeekCalendar` behaviour, no row written)      |

No `403`/`404`: the read is by date, never by ID (R7). A later week is `200`, not an error (AC-3).

### Authorization

`SessionGuard` → `principal.userId` → `CallerWorkspace.of(userId, tx)` (ADR-011); every `weeks`
call receives that `workspaceId`. No Workspace ID is read from URL, query or body.

### Domain rules and module ownership

- **`weeks`** (ADR-014; calendar only, `Temporal` stays in `weeks/domain`, ADR-017):
  - `domain/week.ts`: `isMonday(date): boolean` (true only for a valid `YYYY-MM-DD` Monday, never
    throws), `weekAfter(weekStart, count): string` (Monday + `count` calendar weeks, DST-safe,
    reuses `plainDateOf`), `weekKindOf(weekStart, currentWeekStart): 'past'|'current'|'future'`.
  - `application/week-calendar.ts`: `WeekCalendar.positionOf(workspaceId, weekStart, tx)` →
    `{ weekStart, weekEnd, timeZone, kind, currentWeekStart }` from one history read (zone by
    `timeZoneOfWeek`, current Monday by `todayOf` + `mondayOf`); and the synchronous
    `WeekCalendar.weekAfter(weekStart, count)` delegating to the domain function.
  - `contracts/index.ts` additionally exports `isMonday` and the `WeekKind` / position types.
  - Existing `currentWeek`, `weekOf`, `WeekStatus.finalizedOf` are reused unchanged.
- **`focus`** (D-06-08; depends on `weeks/contracts`, `workspaces/contracts`, `identity/contracts`
  only):
  - `domain/planning-range.ts`: `PLAN_HORIZON_WEEKS = 4` and
    `isPlannable(weekStart, range): boolean` over `{ currentWeekStart, lastPlannableWeekStart }`
    (BR-020 D40; inclusive; string compare of Mondays).
  - `application/planning-range.ts`: `PlanningRange.from(currentWeekStart)` (synchronous) → the
    two Mondays (`currentWeekStart` + `WeekCalendar.weekAfter(current, PLAN_HORIZON_WEEKS)`).
    Reused by later plan writes; not yet exported through `focus/contracts` (nothing else uses it).
  - `application/get-week-planning-state.ts`: `GetWeekPlanningState.execute({ userId, week })`
    runs one read-only `UnitOfWork.run` (pattern 01): resolve Workspace → `positionOf` →
    `PlanningRange.from(position.currentWeekStart)` → `finalizedOf` only when `kind === 'past'` →
    assemble `plannable` with `isPlannable`.
    Never calls `WeekLock`/`WeekRepository`, so no row is created (AC-1, AC-2, AC-6, R5).
  - `presentation/focus.controller.ts` (`@Controller('focus')`), `focus.module.ts` (imports
    `DatabaseModule`, `IdentityModule`, `WorkspacesModule`, `WeeksModule`; provides
    `PlanningRange` (class with `WeekCalendar` dependency) and `GetWeekPlanningState` via `provide(...)`), registered in `AppModule`.
    The `.gitkeep` of a directory that gains a file is removed. `focus` has no `Clock` of its own:
    time comes through `weeks` (ADR-006).

### Persistence

None: no Prisma model, migration, index or trigger change; reads `app.weeks` and
`app.workspace_time_zones` through `weeks` only.

### Side effects

None (read-only; no outbox, no email).

### Shared vectors

None: `monday` is an api-only rule, the web does not mirror it (C2; D-06-06 sends the web to
`GET /weeks/of`). Only `deadlineVectors.reject` (non-dates, incl. empty and Unicode digits) is
reused in the DTO spec, as `WeekOfQueryDto`'s spec does; its `accept` list is not (non-Mondays,
`9999-12-31` above the bound).

## Tests (for plan and test stages)

Test helpers: `weekCaller`, `getWith` (`test/support/week-e2e.ts`), `weekRowsOf`, `insertWeek`
(`test/support/week-fixtures.ts`), `FakeClock`.

| Level | File (new unless stated) — cases                                                                                                                                                                                                            | Covers           |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| unit  | `weeks/domain/week.spec.ts` (extended): `isMonday`, `weekAfter` across DST/year/leap, `weekKindOf`                                                                                                                                          | AC-1, AC-3       |
| unit  | `weeks/application/week-calendar.spec.ts` (extended): `positionOf`, moved clock                                                                                                                                                             | AC-1, AC-3, AC-5 |
| unit  | `focus/domain/planning-range.spec.ts`: boundaries `C`, `C+4w` in, `C-1w`, `C+5w` out                                                                                                                                                        | AC-3             |
| unit  | `focus/application/get-week-planning-state.spec.ts`: fakes; no `finalizedOf` call for non-past                                                                                                                                              | AC-1, AC-3, AC-4 |
| unit  | `focus/presentation/week-planning-state.query.dto.spec.ts`, each with its exact `fieldErrors`: accepted `0001-01-01`, `9999-12-20`                                                                                                          | AC-2             |
|       | → `{ week: ['calendar_date'] }`: missing `{}`, `undefined`, array (repeated), number, every `deadlineVectors.reject` (empty, full-width and Arabic-Indic digits …), `9999-12-27`, `9999-12-21`, `9999-12-31`, `0000-01-01`                  | AC-2             |
|       | → `{ week: ['monday'] }`: `2026-03-17`, `2026-03-22`, `9999-12-19`; → `{ workspaceId: ['whitelist_validation'] }` with `week` a valid Monday                                                                                                | AC-2             |
| int   | `focus/application/get-week-planning-state.int-spec.ts`: `finalized_at` seeded, second `workspace_time_zones` row, another Workspace's finalized week not seen; `weekRowsOf` stays `[]` after reading a past, the current and a future week | AC-1, AC-4, AC-5 |
| e2e   | `test/focus-planning-state.e2e-spec.ts`: shape and exact keys, range edges, clock move, `401`, `no-store`; `weekRowsOf` `[]` after a `200`                                                                                                  | AC-1, AC-3..AC-6 |
| e2e   | same file: `400` bodies for `?week=` missing, empty, `2026-3-16`, `9999-12-27`, `9999-12-21`, repeated (`calendar_date`), `2026-03-17` (`monday`), `&workspaceId=…` (`whitelist_validation`); each asserts `weekRowsOf` `[]`                | AC-2             |
| e2e   | same file: `weekCaller(app, [])` (no timezone entry) → `500`, body `{ code: 'internal_error' }`, `weekRowsOf` `[]`                                                                                                                          | AC-6             |
| e2e   | `test/openapi.e2e-spec.ts` (existing): the operation appears                                                                                                                                                                                | contract         |

## Open points

- `module-map.md` (`focus` row: planned → read delivered; `weeks` row: new operations) and the
  `weeks` line of `api-patterns.md` §4 are updated at acceptance, by the implementation stage's
  promote note, not by this spec.
- Route name `focus/planning-state` is this spec's choice (epic §12 left it to SPECIFICATION);
  the web story pins `getWeekPlanningState` from the regenerated client.
- Review F4 (`weekAfter` under ADR-014 Ownership "identity and boundaries of a week", D-06-08)
  and F5 (`IsMonday` stays in `focus` until a second user) are left to the human at acceptance.

## Feedback addressed

| Finding | Change                                                                                                                                                                                                    |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1      | AC-1 now states that a `200` read writes no `app.weeks` row (R5); the int row's `weekRowsOf` check is mapped to AC-1 over past, current and future reads; every e2e `400` case asserts `weekRowsOf` `[]`. |
| F2      | Tested, as the sibling reads: AC-6 states the `500 internal_error` body and that no row is written; an e2e row uses `weekCaller(app, [])`; the Errors row cites AC-6; the Open point is removed.          |
| F3      | AC-2 names every input and states the exact `fieldErrors`, incl. the unknown-key body; the DTO and e2e rows list each input with its code (missing, empty, repeated, Unicode digits, `9999-12-21`).       |
| F7      | Out of scope names BR-020 versions and `expectedCurrentVersion` (later plan-write stories).                                                                                                               |
| F6, F8  | No change: F6 accepted by the review; F8 optional, names kept (one is `domain/`, one `application/`).                                                                                                     |
