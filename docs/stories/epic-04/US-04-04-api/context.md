---
artifact_type: context
story: US-04-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T21:08:43Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-04-api/story.md, version: 5 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 3d8739774d61 }
  - { path: docs/architecture/module-map.md, commit: 1f3f21fa4547 }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 3d8739774d61 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 55684421d422 }
  - { path: apps/api/docs/patterns/06-persistence-logging.md, commit: b6de1b9b17ff }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 029257e94af5 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 1f3f21fa4547 }
---

# US-04-04-api — Context

## Story in one line

The first use case of the new `contributions` module: a signed-in user records integer minutes on
one of their Goals for a local date. In one transaction it reads "today", locks the date's week
(`weeks`, ADR-014) and checks the Goal through the `goals` eligibility contract
(`GoalReferences.lockForNew`, US-04-03-api), then inserts the row with its `requestId` and
`version` 1. The lock-check-write function it adds is reused by Edit and Delete (D-04-12). The
repeat of a create is US-04-16-api.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-010 — Completed blocks new Contributions

> Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### BR-012

> - **Rule:** Integer minutes 1–1440 per entry (UI: Hours 0–24 + Minutes 0–59); Note optional ≤500; multiple entries per Goal per day allowed; daily total >24 h shows a non-blocking warning.

#### BR-013

> - **Rule:** Not in the future; defaults to Today in the timezone of the current week (the profile timezone, except after a timezone change, which applies from the next week — BR-018); "not in the future" is judged by the same Today; week membership uses that week's fixed timezone.

#### BR-014

> - **Rule:** Current Goal Active (not Completed, not Archived) and current Project Active; target week unfinalized; for dates on/after Goal creation the Goal must have been Active and not archived during part of that date; for dates before Goal creation the historical check is waived (approved exception).
> - **Rule (cont., D23):** The historical check reads only the Goal's own state. The Project must be Active now; periods in which the Project was archived in the past are not checked and no Project archive history is kept for this rule.
> - **Rule (cont., D24):** "Current Goal Active" applies to creating a Contribution. An existing Contribution of a Completed, non-archived Goal in an unfinalized week can still be edited and deleted; an Archived Goal or Project blocks both (BR-011).

#### BR-015

> - **Rule:** No create/edit/delete in a finalized week; cross-week date change requires both weeks unfinalized, else the whole update is rejected atomically. Restoring an entity never unlocks a finalized Contribution.

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### BR-018 (D22)

> - **Rule (cont., D22):** A week's timezone is fixed when the week starts (its Monday 00:00). Until then a future week follows the profile timezone, also when a plan for it is already confirmed; the plan stays attached to the same Monday date. A week without any record has the timezone that was in effect when it started.

#### FR-022

> - Given an eligible Goal, when Goal/Date/Duration are entered in the dialog (from `/contributions` or Goal Details), then it is saved, the dialog closes, and aggregates refresh; no success notification (FR-049).
> - Given the day total would exceed 24 h, then a warning is shown and saving is still allowed.
> - Given a finalized week, a future date, or a historically inactive Goal, then specific errors appear ("Week finalized", "Future dates are not allowed", "Goal was not active on this date").

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.
> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

### docs/epics/EPIC-04_Contributions_Management.md

#### §1 Out of scope

> - Future-dated Contributions, bulk entry, timers, and automated time tracking.
> - Moving an existing Contribution to a different Goal.

#### §2 Approved Contribution Model

> | `goalId` | Required Goal reference; immutable after creation. |
> | `date` | Required calendar date, interpreted under the relevant weekly timezone rules; cannot be in the future. |
> | `durationMinutes` | Required integer, 1–1440 inclusive. |
> | `note` | Optional, maximum 500 characters. |
> | Audit metadata | Creation/update timestamps and actor/Workspace linkage as needed by architecture; implementation details TBD. |

#### §2 Project derived, multiple entries

> Project is derived through the Goal; the UI displays it but a Contribution does not change Project independently. An individual Contribution is limited to 24 hours. Multiple Contributions for the same Goal on the same date are permitted. The total across Contributions on one calendar day may exceed 24 hours; display a warning, **do not block saving**.

#### §3 Eligibility — server side

> All mutations are authorized and validated server-side; disabled UI actions are not sufficient enforcement.

#### §3 Create

> - The current parent Project must be **Active** (not Archived).
> - The current Goal must be **Active** (not Completed or Archived).
> - A currently Completed Goal must first be **Reopened**, even when it was Active on the selected historical date.
> - For a Contribution date **on or after Goal creation**, the Goal must have been **Active and not Archived** during at least part of the selected date.
> - **Approved pre-creation backfill exception:** A Contribution date **before Goal creation** is permitted without requiring the Goal to have existed or been Active on that historical date. The current Goal and Project must both be Active, the target week must be unfinalized, the date must not be in the future, and all normal field/duration validation applies. Never reject solely because `date < goal.createdAt`.
> - The target week must be unfinalized.

#### §4 Historical dates, finalization, timezones

> 1. The default Create date is **Today** in the timezone of the current week (the profile timezone, except after a timezone change, which applies from the next week — BR-018); ADR-014.
> 2. Future dates are prohibited and show an inline validation error.
> 3. Historical entries may be added to earlier weeks only when those weeks are not finalized.

#### §4 Historical dates, finalization, timezones (2)

> 7. Week boundaries are determined using the timezone fixed for each respective week; changing profile timezone affects future weeks only and never migrates historical Contributions between weeks.
> 8. For dates on/after Goal creation, historical Goal lifecycle eligibility applies alongside current-state restrictions. For dates before Goal creation, waive only the historical Active-on-date requirement; current Goal/Project Active status and all other checks remain mandatory.
> 9. The backend must handle concurrent finalization and mutations atomically so a finalized week cannot be modified by a race condition.

#### §4 Approved messages

> - `Week finalized`
> - `Goal was not active on this date`
> - `Future dates are not allowed`
>
> Other failures should give actionable messages without exposing internal details.

#### CON-AC-01, 02, 04, 05, 07, 08

> - **CON-AC-01:** Authorized user can create a Contribution for an eligible Goal.
> - **CON-AC-02:** Goal, Date, and Duration are required.

#### CON-AC-01, 02, 04, 05, 07, 08 (2)

> - **CON-AC-04:** Total Duration must be 1–1440 minutes; `24h 00m` valid, `24h 01m` and `0h 00m` invalid.
> - **CON-AC-05:** Note is optional, maximum 500 characters.

#### CON-AC-01, 02, 04, 05, 07, 08 (3)

> - **CON-AC-07:** Future dates are rejected with inline validation.
> - **CON-AC-08:** Multiple Contributions for one Goal on one day are allowed.

#### CON-AC-12…17

> - **CON-AC-12:** Historical Contributions are allowed only in unfinalized weeks.
> - **CON-AC-13:** A Contribution dated before Goal creation is allowed when the current Goal and Project are Active, the target week is unfinalized, the date is not future, and normal validation passes; historical Active-on-date is explicitly waived for this case.
> - **CON-AC-14:** For dates on/after Goal creation, Goal must have been Active and not Archived during some part of the selected date; for pre-creation dates, CON-AC-13 takes precedence.
> - **CON-AC-15:** Currently Completed Goal must be Reopened before new historical or current Contributions.
> - **CON-AC-16:** Currently Archived Goal or Project blocks creation.
> - **CON-AC-17:** Creation in a finalized week is rejected.

#### CON-AC-40, 41

> - **CON-AC-40:** Backend validates Workspace access, lifecycle restrictions, dates, duration, and week finalization independently of UI.
> - **CON-AC-41:** Concurrent finalization and Contribution mutations cannot alter finalized history.

#### §11 Architecture and data integrity

> - Persist duration in integer minutes, not floating-point hours.
> - A Contribution has a `version` (ADR-012, amended 2026-12-07): Edit sends the version it read and a stale edit is refused with `409 stale_write`; the dialog reloads the saved values and shows the conflict. Delete sends no version.
> - Scope Contribution access to the authorized Workspace and Goal/Project hierarchy.

#### §11 Architecture and data integrity (2)

> - Ensure finalization checks and mutations are serialized or otherwise protected from races.

#### §11 Architecture and data integrity (3)

> - Expose typed contracts for Contribution mutations, filter parameters, and validation errors.
> - **Week contract (prerequisite).** This is the first epic that needs a week's identity, its fixed timezone and its finalized state (§4), and it is delivered before EPIC-08. ADR-014 gives them to a new `weeks` module, introduced no later than the first api story of this epic (earlier if EPIC-03's Overdue indicator takes its first slice): the timezone of a week is fixed when the week starts (BR-018, D22) and every mutation asserts "week open" through the module's contract inside its own transaction. Until EPIC-08 adds the Finalize action no week is finalized, but every Contribution mutation is written against that contract from the start, so EPIC-08 adds no check to this module.
> - **Repeated save.** Create Contribution carries a client-generated `requestId`; a repeat after an unclear failure returns the Contribution already created and never adds a second one (BRD NFR-003, D30; ADR-016 §3). Two deliberate identical entries stay possible: each opened dialog has its own `requestId`. A repeated delete of an entry that is already gone is shown as done.
> - **Goal lifecycle history** comes from the Goals module contract (EPIC-03 §7); this module does not read Goal tables. Only the Goal's own state is checked historically; the Project must be Active now and no Project archive history is needed (BR-014, D23).

### docs/adr/ADR-004-shared-validation-vectors.md

#### Decision

> - Location: `packages/shared/src/validation-vectors/<rule-set>.ts`, re-exported only from the subpath `@archipelago/shared/validation-vectors` (not from the main entry).
> - Shape: `export const passwordVectors = { accept: [{ value, note }], reject: [{ value, note }] }` — values and a one-line reason only; no error messages or codes (those differ per side). An accept entry of a normalizing rule may also carry `stored`, the expected stored string; the api and the web tests both assert it (D-02-09: `storedNameVectors`, `descriptionVectors`).
> - Ownership: the **api** story that owns the rule writes the set (at `TEST_FIRST`, as a test fixture with its hash in `tests.md`); the **web** story only imports it. A missing set is an api contract gap (`stage-map.yaml` → `web_depends_on_api`).
> - Each set names its rule ID (e.g. BR-002) in a comment.

### docs/adr/ADR-005-id-strategy.md

#### Decision — primary key

> - Every `app` table's primary key is `id uuid` with default `uuidv7()`; in Prisma: `id String @id @default(dbgenerated("uuidv7()")) @db.Uuid`.

#### Consequences — request IDs

> - Request DTOs that take an ID validate it as a UUID (`class-validator` `IsUUID`).

### docs/adr/ADR-006-date-time-handling.md

#### Decision — calendar dates and Clock

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone name (e.g. `Europe/Kyiv`) is stored next to it.

#### Decision — calendar dates and Clock (2)

> - **"Now"** comes from an injectable `Clock` port (`now(): Date`) in `src/common/`; domain and application code never call `new Date()` / `Date.now()` directly, so tests control time. The first story that needs it adds it.
> - **Database "now"**: a column default `now()` is allowed for audit timestamps (`created_at`, `updated_at`); rule decisions (expiry, eligibility) use the `Clock`.

### docs/adr/ADR-007-logging-format.md

#### Decision — never logged

> - **Never logged** (AGENTS.md §7, NFR-004): passwords, access / refresh tokens, session identifiers, verification / reset tokens, links containing them, OAuth codes and ID tokens, email addresses, names, email bodies, Reflection text, request bodies.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status and validation

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`, `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.
> - **Validation:** one global `ValidationPipe` with explicitly configured options (`whitelist`, `forbidNonWhitelisted`, `transform`) and an `exceptionFactory` that turns `class-validator` results into `400 validation_failed` with `fieldErrors` = property → constraint codes in snake_case (`is_email`, `max_length`); nested properties use dot paths.
> - **Mapping:** one global exception filter in `src/common/` renders `ApiError`. Domain errors are plain classes carrying a `code`; the presentation layer maps them to a status. Unknown errors become `500 internal_error` and are logged per ADR-007 with the error, never the request body.

#### Decision — status and validation (2)

> - **OpenAPI:** one `ApiError` schema, referenced by every endpoint's error responses with the codes it can return.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — ownership column

> - **Ownership column.** Every table that holds Workspace data carries `workspace_id uuid NOT NULL` with a foreign key to `app.workspaces` — child tables too (a Goal, a Contribution, a Progress Event, a plan version, a Reflection), not only the root of an aggregate. A child's `workspace_id` equals its parent's; where both tables belong to one module this is enforced by a composite foreign key `(parent_id, workspace_id)`. Indexes and unique constraints that scope by Workspace start with `workspace_id`.

#### Decision — single resource and references

> - **A single resource by ID** is loaded by ID, then checked:
>   1. no row → `404 <resource>_not_found`;
>   2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
>   3. otherwise the use case continues.

#### Decision — single resource and references (2)

> - **References in a request** (a `projectId` when creating a Goal, a `goalId` when adding a Contribution) are resolved through the owning module's contract with the caller's `workspaceId` and follow the same `404` / `403` rule.

#### Decision — tests

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its resources as a user of another Workspace and expects `403`, and lists them and expects an empty result.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — column and read

> - **Column.** A resource the user edits and that an epic protects against stale writes has `version integer NOT NULL DEFAULT 1`. In MVP: Project, Goal, Contribution (added by the owner on 2026-12-07: Edit Contribution carries `version`; Delete does not), the Weekly Plan of a week, the Reflection draft of a week.

#### Decision — column and read (2)

> - **Read.** Every response DTO of such a resource includes `version`.

### docs/adr/ADR-014-weeks-module.md

#### Decision — today

> - "Today" for a Workspace is the current instant (`Clock`) in the timezone of the week that contains it.

#### Decision — finalized state and the lock

> - A mutation of week-owned data calls "assert open" for every week it touches (both weeks of a cross-week Contribution edit) before changing anything. The call ensures the row exists and takes a shared row lock on it; a finalized week raises the module's error, which the caller maps to its own `409` code (EPIC-04 "Week finalized").
> - Finalization takes an exclusive lock on the same row, so it waits for running mutations and later mutations see the finalized state. Neither side can slip between check and write.
> - Lock order, to avoid deadlocks: week rows first, in ascending `week_start`, then the module's own rows. This extends api-patterns §1.

#### Decision — web

> The browser and the BFF never compute week boundaries or "today". They send local dates (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-016-idempotent-mutations.md

#### §3 Creates without a natural key — `requestId`

> - A create whose duplicates are legitimate takes a client-generated `requestId` (UUID, required) in the request body. In the MVP this is **Create Contribution**; any later create of this kind follows the same rule.
> - The row stores it (`request_id uuid NOT NULL`) under a unique index `(workspace_id, request_id)`. The use case writes; on a unique violation of that index it loads the existing row and returns it.
> - The first request answers `201`; a repeat answers `200` with the same resource. Both are success for the client. _(detail)_

#### §3 Creates without a natural key — `requestId` (2)

> - `requestId` is not a secret and not an ID of the resource; it is never returned and never used in a URL. It is scoped to the Workspace, so a key of another Workspace can never match.

### docs/adr/ADR-017-date-library.md

#### Decision — other modules

> - **Other modules** do no timezone arithmetic. They ask the `weeks` contract (ADR-014). Adding or subtracting a fixed duration from an instant in UTC (a token expiry, a cooldown) is not timezone arithmetic and stays plain `Date` code.

### docs/stories/epic-04/decisions.md

#### D-04-03

> - **Decision:** Every Contribution response carries `version`. Edit sends the version it read; a stale edit is `409 stale_write`, after which the dialog stays open, reloads the saved values and shows the "changed somewhere else" banner of Edit Goal; nothing is retried. Delete sends no version.

#### D-04-08 — the eligibility contract

> The `goals` contract method that answers "can this Goal take a Contribution on this date" (current state, Project Active, Active and not archived during part of the date, the pre-creation exception) is its own story (US-04-03-api, D-03-05), so Create stays one module plus contract calls.

#### D-04-10 — seeded finalized weeks

> - **Decision:** Nothing can finalize a week before EPIC-08 (ADR-014). The finalized-week rules (CON-AC-12, 17–20, 28, 41) are proven with a week whose `finalized_at` is set by the test or a seed, and the race with a running mutation with a concurrent lock in an integration test.

#### D-04-12 — items 1, 2, 3, 7

> 1. **Create** (US-04-04-api) stays `risk: high`, without the repeat behaviour (item 7).
> 2. **Repeated create** (the repeat of ADR-016 §3; the old AC-4 of Create) is its own api story, US-04-16-api, `risk: normal`, right after Create. The web stories that send `requestId` (US-04-04-web, US-04-12-web) depend on it. Create has no repeat behaviour until US-04-16-api is DONE; no consumer calls Create before then and the epic merges into `dev` only after it, so ADR-016 §3 holds when the epic merges.
> 3. **One internal function** of `contributions`, added by Create: lock the weeks (one or more, ascending, ADR-014), check the Goal through the eligibility contract (US-04-03-api), run the caller's write, in one transaction. Edit and Delete reuse it.

#### D-04-12 — items 1, 2, 3, 7 (2)

> 7. **`requestId`:** Create (US-04-04-api) takes the required `requestId` and stores it; the column is `request_id uuid NOT NULL` with the unique index `(workspace_id, request_id)`, exactly as ADR-016 §3, created in the migration that creates the table. Create has no repeat behaviour. US-04-16-api adds only the repeat: on a violation of that index it returns the Contribution already created with `200`; it has no migration.

#### D-04-14

> - **Decision:** BR-013 vs ADR-014 is settled by wording only: "Today" (the default Create date and the limit of "not in the future") and the current week are the date and the week in the timezone of the current week, as ADR-014 and the delivered US-03-11-api already do.

#### D-04-17

> - **Decision:** When no timezone-history entry has `effective_from_week` ≤ the week's Monday (a date before the registration or backfilled first week), the week takes the timezone of the Workspace's earliest entry. "The week of a local date" therefore always answers for a Workspace with at least one entry; a Workspace with no entry remains an invariant breach (`500`, as `today`). Whether Create accepts a date before registration is not decided here (US-04-04-api).

#### D-04-20

> - **Decision:** The `goals` eligibility contract (US-04-03-api) checks, in order: Project archived → Goal archived → Goal Completed (creating only, BR-014 D24) → Goal not active on the date (historical, on/after creation). It throws domain errors with codes that every caller (Create, Edit, Delete) maps the same way: `409 project_archived`, `409 goal_archived`, `409 goal_completed`, `422 goal_not_active_on_date`. Web stories show the matching messages.

## Existing code

What — where: use.

- **`contributions/` with five empty layer folders (`.gitkeep` only)** — `apps/api/src/modules/contributions/`: the module's home; no code, no Prisma model yet
- **`WeekCalendar.today(workspaceId, tx)`, `weekOf(workspaceId, date, tx)` → `{ weekStart, timeZone }`** — `weeks/contracts` (`application/week-calendar.ts`): "today" for the future-date check; the date's week for the lock. No tz entry → plain `Error` → `500` (D-04-17)
- **`WeekLock.assertOpen(workspaceId, weekStarts, tx)`; `WeekFinalizedError` (`code = 'week_finalized'`, `weekStart`)** — `weeks/contracts`: ensures and locks week rows `FOR SHARE`, ascending; call once before own rows (pattern 01)
- **`GoalReferences.lockForNew({ goalId, date, caller: { userId, workspaceId } }, tx)` → `{ goalId, projectId }`** — `goals/contracts` (`application/goal-references.ts`): loads the Goal, `assertWorkspaceResource('goal')` (404/403), locks Project then Goal `FOR SHARE`, throws in D-04-20 order; pre-creation waiver built in (`day.end > goal.createdAt`)
- **`GoalProjectArchivedError`, `GoalArchivedError`, `GoalCompletedError`, `GoalNotActiveOnDateError`** — `goals/contracts`: plain `Error` subclasses **without** `code`; Create's `presentation/` maps them to the D-04-20 codes (no mapper exists yet)
- **`WorkspaceResourceNotFoundError`, `WorkspaceAccessDeniedError`, `CallerWorkspace.of`** — `workspaces/contracts`: 404 `goal_not_found` / 403 `forbidden` mapping as in `goals.controller.ts`; Workspace from the principal
- **`SessionGuard`, `@CurrentPrincipal()`** — `identity/contracts`: protected route (pattern 08)
- **`IsCalendarDate({ max? })` (code `calendar_date`)** — `src/common/calendar-date.validator.ts`: `date` field; `max` is static, so "not after today" cannot be a DTO bound (today is per Workspace)
- **`MaxUtf16Length`, `trimToNull`, `NoControlCharactersExceptTabAndLineBreaks`** — `src/common/utf16-length.ts`, `src/common/text-fields.ts`: note bound and (if Q2 = Description rules) normalization
- **`Clock`, `UnitOfWork`, `ApiErrorException`** — `src/common/`: time, transaction, error mapping
- **`descriptionVectors` (`NormalizedVectorSet` with `stored`), index re-exports** — `packages/shared/src/validation-vectors/`: precedent for `contributionVectors` (duration, note); add it to `index.ts`
- **`Goal` model with `@@unique([id, workspaceId])` (`goals_id_workspace_id_key`); `WeekRecord`** — `apps/api/prisma/schema.prisma`: a `(goal_id, workspace_id)` FK to goals is possible; last migration `20261208105928_add_weeks`
- **`createUserWithWorkspace` (UTC entry from 2000-01-03), `insertProject`, `insertGoal`, `insertGoalTransition`, `insertWeek`, `finalizeWeek`, `FakeClock`, `log-capture`, `goal-references-fakes`** — `apps/api/test/support/`: e2e/int fixtures; seeded finalized week (D-04-10)

## Answered by the repository

- **R1** Which Workspace? — From the principal via `CallerWorkspace` inside the UoW; never from the body (ADR-011, pattern 08)
- **R2** Unknown / foreign Goal? — `404 goal_not_found` / `403 forbidden` (+ one `warn`), raised by `lockForNew` (ADR-011, `GoalReferences`)
- **R3** Lifecycle refusals and their codes? — `409 project_archived`, `409 goal_archived`, `409 goal_completed`, `422 goal_not_active_on_date`, in that order (D-04-20)
- **R4** Finalized week code? — `409 week_finalized` (the `WeekFinalizedError` code) (ADR-014, `weeks/domain/errors.ts`)
- **R5** Is the historical check on the Project? — No: Goal only; Project must be Active now (BR-014 D23)
- **R6** Pre-creation dates? — Allowed; the waiver is inside `lockForNew` (CON-AC-13, US-04-03-api)
- **R7** Lock order? — Week row(s) first (`assertOpen`), then Project, then Goal (`lockForNew`), then insert, one UoW (ADR-014, pattern 01, pattern 08)
- **R8** `durationMinutes` a string `"60"` or `60.5`? — `400 validation_failed` (`is_int`); no implicit conversion (pattern 07)
- **R9** Unknown body field (`projectId`, `version`, `workspaceId`)? — `400 validation_failed`, `whitelist_validation` (pattern 07, ADR-008)
- **R10** `goalId` / `requestId` not a UUID? — `400` (`IsUUID`) (ADR-005, ADR-016 §3)
- **R11** Note length unit? — UTF-16 units (`MaxUtf16Length`), mirrored in Zod (pattern 07)
- **R12** `requestId` in the response? — Never returned (ADR-016 §3)
- **R13** `version` on create? — `1`, in the response (ADR-012, D-04-03)
- **R14** Date column storage? — PostgreSQL `date`, raw SQL in/out (`::date`, `to_char`); unique violation from raw SQL is `P2010` (ADR-006, pattern 06)
- **R15** Stored aggregates to update? — None: the day's total is a read (US-04-06-api) (D-04-13)
- **R16** Logging? — Never the note or the body; IDs only (ADR-007)
- **R17** Workspace without a timezone entry? — `500` (invariant breach) (D-04-17)
- **R18** Timezone arithmetic in `contributions`? — None; only `weeks` contract calls (ADR-017)

## Questions for the human

### Q1 [scope] — A date before the Workspace's first week — blocking

- **Question:** D-04-17 leaves to this story whether Create accepts a date before registration
  (before the Workspace's first timezone entry). Is there any lower bound on `date` at all?
  `IsCalendarDate` accepts years 0001–9999, and `assertOpen` creates a `weeks` row for any Monday.
- **Why it matters:** an extra refusal (code, status, vector) or none; what an e2e test proves.
- **Recommended:** accept any valid calendar date not after today, no lower bound. CON-AC-13
  waives history before Goal creation (and a Goal is younger than its Workspace); BR-028's "first
  week of use" governs Reflection, not Contributions; D-04-17 already gives such a week a timezone.

### Q2 [validation] — How the Note is normalized — blocking

- **Question:** BR-012 / §2 say only "optional, maximum 500". Does the Note follow the Description
  rules (PRJ-BR-010, D-02-07, D-02-12): ends trimmed, empty or blank after trim stored as `null`,
  `\p{Cc}` other than tab/LF/CR refused (`control_characters`), length counted after trim, no NFC;
  `null` or absent = no note?
- **Why it matters:** the DTO transform, the stored value, and the shape of
  `contributionVectors.note` (a `NormalizedVectorSet` with `stored` entries, ADR-004), which the
  web story mirrors in Zod.
- **Recommended:** yes, the Description rules with the bound 500 (reuse `trimToNull`,
  `NoControlCharactersExceptTabAndLineBreaks`, `MaxUtf16Length(500)`). One convention for every
  free-text field; nothing in the epic asks for a different one.

### Q3 [errors] — Future date: status, code and precedence

- **Question:** AC-3 leaves the exact status/code to SPECIFICATION. Which code for a date after
  today, and in which order do refusals apply?
- **Why it matters:** "today" is per Workspace (`WeekCalendar.today`), so the check is in the use
  case, not the DTO (`400`). It must run before `assertOpen`, or a week row is created for a future
  week. ADR-014's lock order puts the week lock before `lockForNew`, which loads, authorizes and
  locks in one call, so a finalized week answers before an unknown or foreign Goal.
- **Recommended:** `422 date_in_future` (no `fieldErrors`, a business rule on a valid request,
  ADR-008); order: `400` → `422 date_in_future` → `409 week_finalized` → `404`/`403` → D-04-20
  order. The week is the caller's own, so `409` before `403` reveals nothing about another
  Workspace.

### Q4 [response] — Fields of the `201` body

- **Question:** AC-1 names Goal, date, duration, note, `version`. Which exact fields?
- **Why it matters:** the OpenAPI response DTO that List (US-04-05-api), Edit and the web reuse.
- **Recommended:** `{ id, goalId, projectId, date, durationMinutes, note, version }`
  (`projectId` comes free from `lockForNew`; epic §2 says Project is derived through the Goal).
  No Goal/Project names (List adds them), no timestamps (§2: audit "TBD"; `created_at` and
  `updated_at` are stored, not returned), no `requestId` (ADR-016 §3).

### Q5 [data] — Foreign key from `contributions` to `goals`

- **Question:** Plain `goal_id` FK, or composite `(goal_id, workspace_id)` →
  `goals(id, workspace_id)` (the unique index exists)?
- **Why it matters:** ADR-011 requires the composite FK only inside one module; this one crosses
  modules (pattern 06 allows a cross-module FK, `ON DELETE RESTRICT`).
- **Recommended:** composite FK: it enforces "a child's `workspace_id` equals its parent's"
  (ADR-011) at no cost, and no code of either module reads the other's relation.

### Q6 [errors] — A duplicate `requestId` before US-04-16-api

- **Question:** Until US-04-16-api ships, a second create with the same `requestId` hits the
  unique index and becomes `500 internal_error`. Accepted?
- **Why it matters:** an e2e test would otherwise have to pin a temporary answer.
- **Recommended:** accepted and untested here: D-04-12 item 2 — no consumer calls Create before
  US-04-16-api, which replaces it with `200` and the stored Contribution.

## Needs an ADR

None.

## Drift

`PRD §7 CT-02` ("today or earlier in the profile timezone") vs `BR-013` (v1.7) and D-04-14: BRD
wins — "today" is the date in the timezone of the current week.
