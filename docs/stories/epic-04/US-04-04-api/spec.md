---
artifact_type: specification
story: US-04-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T21:16:41Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-04/US-04-04-api/story.md, version: 5 }
  - { path: docs/stories/epic-04/US-04-04-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-04-api/clarification.md, version: 1 }
risk: high
---

# US-04-04-api — Create a Contribution

## Summary

A signed-in user records integer minutes spent on one of their Goals on a local date not after
today. The new `contributions` module checks "today", locks the date's week (`weeks`) and the
Goal's Project and Goal (`goals` eligibility contract) and inserts the row in one transaction, so
a concurrent finalization or archive cannot slip between check and write. The lock-check-write
function it adds is reused by Edit and Delete (D-04-12 item 3).

## Acceptance criteria

- **AC-1** Given my Active Goal under an Active Project, a date not after today, `durationMinutes`
  in 1–1440, a note and a `requestId`, when I `POST /api/v1/contributions`, then the answer is
  `201` with exactly `{ id, goalId, projectId, date, durationMinutes, note, version: 1 }` (no
  `requestId`), the row is stored in my Workspace with its `requestId`, and the note is stored
  normalized per D-04-22 (ends trimmed; empty, blank, `null` or absent → `null`). _(FR-022,
  BR-012, CON-AC-01, CON-AC-05, D-04-22, C1, ADR-012, ADR-016 §3)_
- **AC-2** Given a Contribution already exists for the same Goal and date, a second one with
  another `requestId` is also `201` (two rows). Today itself is accepted, judged in the timezone of
  the current week (a Workspace whose current-week timezone is ahead of UTC accepts its local
  today). A date before the Goal's creation (CON-AC-13) and a date before the Workspace's first
  timezone entry are accepted: there is no lower bound. _(CON-AC-08, CON-AC-13, BR-013, BR-018, BR-018 D22,
  D-04-14, D-04-17, D-04-21, epic §4.1–4.3, §4.7–4.8)_
- **AC-3** Given a body with `goalId`, `date`, `durationMinutes` or `requestId` missing,
  `durationMinutes` 0, 1441, `1.5` or `"60"`, a note over 500 UTF-16 units after trim, a note with
  a `\p{Cc}` other than tab/LF/CR, a date not `YYYY-MM-DD` or not a real date, a `goalId` or
  `requestId` that is not a UUID, or an unknown field, then the answer is `400 validation_failed`
  with `fieldErrors` naming the field, and nothing is stored. The `contributionVectors` sets hold
  for the DTO. _(CON-AC-02, CON-AC-04, CON-AC-05, CON-AC-40, D-04-22, ADR-004, ADR-008)_
- **AC-4** Given a date after today, the answer is `422 date_in_future` without `fieldErrors`;
  nothing is stored and no `app.weeks` row is created for that week. It wins over an unknown or
  foreign Goal. _(BR-013, CON-AC-07, D-04-23)_
- **AC-5** Given the date's week is finalized (seeded, D-04-10), the answer is
  `409 week_finalized` and nothing is stored; it wins over an unknown, foreign or archived Goal.
  _(BR-015, CON-AC-12, CON-AC-17, D-04-23)_
- **AC-6** Given an open week, the Goal refusals of the eligibility contract answer, in D-04-20
  order: Project archived → `409 project_archived`; Goal archived → `409 goal_archived`; Goal
  Completed (even if it was Active on that date) → `409 goal_completed`; a date on/after Goal
  creation on which the Goal was never Active and not archived → `422 goal_not_active_on_date`.
  An unknown Goal is `404 goal_not_found`, a Goal of another Workspace `403 forbidden`, no valid
  session `401`; nothing is stored in each case. _(BR-010, BR-011, BR-014 incl. D23 and D24,
  epic §3, CON-AC-14…16, CON-AC-40, NFR-002, ADR-011, D-04-08, D-04-20)_
- **AC-7** Given another transaction holds the week row (`FOR UPDATE`) and finalizes it, or holds
  the Goal or Project row and archives it, while Create runs, then Create waits and answers
  `409 week_finalized`, `409 goal_archived` or `409 project_archived`, and nothing is stored. A
  finalization that starts while Create's transaction is open waits until Create commits (the
  test pauses Create inside its `write`). _(NFR-003, CON-AC-41, epic §4.9, §11,
  ADR-014, D-04-10)_

## Out of scope

| Item                                                        | Why / where                                           |
| ----------------------------------------------------------- | ----------------------------------------------------- |
| Repeat with the same `requestId` (`200` + stored row)       | US-04-16-api (NFR-003 D30, epic §11, D-04-12 item 2)  |
| Duplicate `requestId` answering `500 internal_error`        | Accepted until US-04-16-api; not tested (C3)          |
| Day total and the >24 h warning; messages; no success toast | US-04-06-api read and web stories (BR-012, FR-022)    |
| Edit (`stale_write`, D-04-03), Delete, cross-week change    | US-04-07-api, US-04-08-api; they reuse the gate below |
| Returning timestamps; Goal/Project names                    | C1 (epic §2 audit leaves it undecided: stored, not returned)        |
| A lower bound on the date                                   | D-04-21                                               |
| Future-dated entries, bulk, timers, moving to another Goal  | Epic §1                                               |
| Workspace without a timezone entry → `500`                  | Existing invariant of `weeks` (D-04-17); not retested |
| Web computing today or weeks; it sends `YYYY-MM-DD` only    | Web stories (ADR-014 Decision — web)                  |
| Marking a week finalized                                    | EPIC-08 (ADR-014)                                     |

## Design — api

### Endpoints

| Method | Path                    | Auth                        | Success | operationId          |
| ------ | ----------------------- | --------------------------- | ------- | -------------------- |
| POST   | `/api/v1/contributions` | `SessionGuard` (pattern 08) | `201`   | `createContribution` |

Tag `contributions`. Workspace from `CallerWorkspace.of(principal.userId, tx)`, never from the
body (ADR-011).

### Request DTO — `CreateContributionRequestDto`

- `goalId`: string uuid, `@IsUUID()` (`is_uuid`), required (ADR-005)
- `date`: string `date`, `@IsCalendarDate()` without `max` (`calendar_date`), required; "not
  after today" is the use case's (D-04-23)
- `durationMinutes`: integer, `@IsInt()`, `@Min(1)`, `@Max(1440)` (`is_int`, `min`, `max`); no
  conversion (pattern 07)
- `note`: string | null, `@Transform(trimToNull)`, `@IsOptional()`, `@IsString()`,
  `@NoControlCharactersExceptTabAndLineBreaks()`, `@MaxUtf16Length(500)` (D-04-22)
- `requestId`: string uuid, `@IsUUID()` (`is_uuid`), required (ADR-016 §3)

Unknown fields (`projectId`, `version`, `workspaceId`) → `whitelist_validation` (ADR-008). Swagger:
`note` `nullable`, `maxLength: 500`; `durationMinutes` `minimum 1`, `maximum 1440`.

### Response DTO — `ContributionResponseDto` (shared by List and Edit later, C1)

| Field             | Type                                     |
| ----------------- | ---------------------------------------- |
| `id`              | string uuid                              |
| `goalId`          | string uuid                              |
| `projectId`       | string uuid (from `GoalRef`, not stored) |
| `date`            | string `date` `YYYY-MM-DD`               |
| `durationMinutes` | integer 1–1440                           |
| `note`            | string \| null                           |
| `version`         | integer (1 on create)                    |

### Errors (ADR-008 `ApiError`; mapped in `presentation/`)

| Status | Code                                  | When                                               |
| ------ | ------------------------------------- | -------------------------------------------------- |
| 400    | `validation_failed`                   | DTO rules above, with `fieldErrors`                |
| 401    | `session_expired` / `session_invalid` | guard (pattern 08)                                 |
| 422    | `date_in_future`                      | `ContributionDateInFutureError` (no `fieldErrors`) |
| 409    | `week_finalized`                      | `WeekFinalizedError` (`weeks` contract)            |
| 404    | `goal_not_found`                      | `WorkspaceResourceNotFoundError`                   |
| 403    | `forbidden`                           | `WorkspaceAccessDeniedError`                       |
| 409    | `project_archived`                    | `GoalProjectArchivedError`                         |
| 409    | `goal_archived`                       | `GoalArchivedError`                                |
| 409    | `goal_completed`                      | `GoalCompletedError`                               |
| 422    | `goal_not_active_on_date`             | `GoalNotActiveOnDateError`                         |

Order (D-04-23): `400` → `date_in_future` → `week_finalized` → `404`/`403` → D-04-20 order.
One private mapping in `ContributionsController`, reused by Edit and Delete endpoints (D-04-20
"every caller maps the same way"). OpenAPI lists every code per status on the endpoint; the C3
`500` is not documented.

### Authorization

Caller must have a valid session; the Goal must belong to the caller's Workspace. Unknown →
`404`, foreign → `403` with the existing helper `warn` (resource type `goal`), both raised inside
`GoalReferences.lockForNew` (ADR-011, R2). No new `WorkspaceResourceType` member: no Contribution
is loaded by ID yet.

### Domain rules and module layout (`apps/api/src/modules/contributions/`)

- `domain/errors.ts`: `ContributionDateInFutureError extends Error`
- `domain/contribution-date.ts`: `isAfterToday(date: string, today: string): boolean` (string
  comparison of `YYYY-MM-DD`; no tz arithmetic, ADR-017)
- `application/contribution-gate.ts`: the D-04-12 internal function (below), not in `contracts/`
- `application/contribution-repository.ts`: port `create(input, tx): Promise<ContributionView>`
- `application/create-contribution.ts`: `CreateContribution.execute(command)`, one
  `UnitOfWork.run`
- `infrastructure/prisma-contribution-repository.ts`: raw-SQL insert (pattern 06)
- `presentation/`: controller, request and response DTOs
- `contributions.module.ts`: imports `DatabaseModule`, `IdentityModule`, `WorkspacesModule`,
  `WeeksModule`, `GoalsModule`; registered in `AppModule`

`contracts/` stays empty: no other module consumes `contributions` yet. Dependencies one way:
`contributions` → `identity`, `workspaces`, `weeks`, `goals` contracts (module map).

**Gate** (D-04-12 item 3), the caller opens the Unit of Work and resolves the Workspace:

```ts
class ContributionGate {
  run<T>(
    input: {
      caller: { userId: string; workspaceId: string };
      goalId: string;
      date: string | null;
      weekDates: readonly string[];
      goalState: 'new' | 'existing';
    },
    write: (goal: GoalRef) => Promise<T>,
    tx: TransactionContext,
  ): Promise<T>;
}
```

Steps, in order, in `tx`:

1. `date !== null` and `isAfterToday(date, await WeekCalendar.today(workspaceId, tx))` →
   `ContributionDateInFutureError` (before any lock, D-04-23). `date` is the target date (Edit's
   new date; `null` for Delete).
2. `WeekCalendar.weekOf` for each of `weekDates` → `WeekLock.assertOpen(workspaceId, weekStarts, tx)`
   once (ascending and de-duplicated by `weeks`, ADR-014, pattern 01).
3. `goalState === 'new'` → `GoalReferences.lockForNew({ goalId, date, caller })` (needs a non-null
   `date`); `'existing'` → `lockForExisting({ goalId, date, caller })`. Locks Project then Goal
   `FOR SHARE` (pattern 08).
4. `return write(goalRef)` — the caller's own rows come last (lock order ADR-014).

`contributions` reads no Goal table: Goal history and state come only from `GoalReferences`
(epic §11, D-04-08); "now" only through `WeekCalendar.today` (ADR-006 `Clock`). Errors propagate
unchanged (pattern 01). Create calls it with `date = weekDates[0] = command.date`,
`goalState: 'new'`, and a `write` that inserts with `goalRef.goalId` and returns the view with
`goalRef.projectId`. Create logs nothing (ADR-007); the note is never logged.

### Persistence

Prisma model `Contribution` → `app.contributions` (`@@map`/`@map`, pattern 06), owned by
`contributions`; one migration `<timestamp>_add_contributions`:

- `id`: `uuid` PK, default `uuidv7()` (ADR-005)
- `workspace_id`: `uuid NOT NULL`, FK → `workspaces(id)` `ON DELETE RESTRICT` (ADR-011)
- `goal_id`: `uuid NOT NULL`; composite FK `(goal_id, workspace_id)` → `goals(id, workspace_id)`
  `ON DELETE RESTRICT` (C2; precedent `goal_transitions`)
- `date`: `date NOT NULL`, raw SQL only: `::date` in, `to_char(date, 'YYYY-MM-DD')` out (ADR-006,
  pattern 06)
- `duration_minutes`: `integer NOT NULL`, `CHECK (duration_minutes BETWEEN 1 AND 1440)` in the
  migration (epic §11; precedent: the weeks Monday CHECK)
- `note`: `text NULL`
- `version`: `integer NOT NULL DEFAULT 1` (ADR-012)
- `request_id`: `uuid NOT NULL`, unique index `contributions_workspace_id_request_id_key` on
  `(workspace_id, request_id)` (ADR-016 §3, D-04-12 item 7)
- `created_at`, `updated_at`: `timestamptz(3) NOT NULL DEFAULT now()` (`@updatedAt`)

Back-relations `Workspace.contributions` and `Goal.contributions` are schema-only (pattern 06).
No project column: the Project is derived through the Goal (epic §2). No grant statement:
`app_user` owns schema `app` and runs the migrations (`infra/docker/initdb`). The adapter inserts
with one `$queryRaw … RETURNING`; any error (including `P2010` on the `request_id` index) is
rethrown unchanged (C3). Regenerate the Prisma client.

### Side effects

None: no outbox event, no email, no stored aggregate (the day total is a read, R15).

### Shared vectors (ADR-004) — `packages/shared/src/validation-vectors/contribution.ts`

Exported as `contributionVectors = { durationMinutes, note }`, added to `index.ts`; each set
carries its rule-ID comment. Written at `TEST_FIRST`; api DTO tests iterate both.

- `durationMinutes` (BR-012, CON-AC-04), numbers only — accept `1`, `59`, `60`, `1439`, `1440`;
  reject `0`, `1441`, `-1`, `1.5`.
- `note` (D-04-22, CON-AC-05), `NormalizedVectorSet` — accept (→ `stored`): `''`, `'   '`,
  `' \n '` → `null`; `' Note '` → `'Note'`; inner spaces, LF, tab, CRLF kept; `'Café'` no NFC;
  Cyrillic kept; `a×500`; `' a×500\n'` → `a×500`; `😀×250` (500 units). Reject: `a×501`,
  `😀×250 + 'a'`, `'a\u0000b'`, `'a\u007f'`, `'a\u0085b'`, `'\u0085'`, `' \u0085 '` (NEL
  survives trim).

The duration set needs a numeric vector type (`{ value: number; note }`), declared in the same
file. `"60"` (a JSON string), `null` and absent values are transport cases tested beside the DTO,
not in the sets (precedent: `deadlineVectors`).

### Tests (for the plan's matrix)

- unit: `isAfterToday`; gate order with fakes (future before `assertOpen`, `assertOpen` before
  `lockForNew`, write last, nothing written on a refusal); DTO with both vector sets.
- int: adapter (raw date round trip, `version` 1, `request_id` stored, CHECK and composite FK
  hold); AC-7 races (week held `FOR UPDATE` then `finalizeWeek`; Goal/Project archived in a
  concurrent transaction), reusing the `test/support` race and week fixtures.
- e2e: AC-1…AC-6 with `FakeClock` and `createUserWithWorkspace`; foreign-Workspace `403`
  (ADR-011 tests); `openapi.e2e-spec.ts` drift after `openapi:generate`.

## Open points

- `pnpm --filter @archipelago/shared build` before filtered api tests that import the vectors
  (pattern 03).
- No index beyond the unique `request_id` one; List (US-04-05-api) adds what its queries need.
- Whether the empty layer folders keep their `.gitkeep` once code lands is the plan's call.
- Promote at `HUMAN_ACCEPTANCE`: module map `contributions` delivered, its dependency line, and
  the gate as the lock-check-write entry for Edit and Delete.
