---
artifact_type: context
story: US-04-21-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T19:34:18Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-21-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 3d8739774d61 }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 3d8739774d61 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 55684421d422 }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 029257e94af5 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 8ec7c99ebc6d }
  - { path: docs/architecture/module-map.md, commit: b9bd3cfd90e2 }
---

# US-04-21-api — Context

## Story in one line

The `goals` module refuses, in the Create Goal and Update Goal use cases, a Deadline that is set
or changed to a day before the Workspace's today (read from the `weeks` contract, the same today
Overdue uses); an unchanged past Deadline and a cleared Deadline stay accepted, and the format rule
of D-03-16 is untouched (BR-008, GOAL-AC-06, D-04-18).

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-008

> - **Rule:** Project required and immutable; Name 2–100 trimmed, unique per Project (case-insensitive); Description ≤1,000; Priority required, no default; Deadline optional, not before today (profile timezone) when it is set or changed; an unchanged past Deadline stays on edit; initial state Active, not archived, 0%. Names of archived Goals stay reserved within their Project. The stored form and the comparison of names follow BR-007 (D29).

#### BR-013 — "Today" wording

> - **Rule:** Not in the future; defaults to Today in the timezone of the current week (the profile timezone, except after a timezone change, which applies from the next week — BR-018); "not in the future" is judged by the same Today; week membership uses that week's fixed timezone.

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### BR-018 — D22

> - **Rule (cont., D22):** A week's timezone is fixed when the week starts (its Monday 00:00). Until then a future week follows the profile timezone, also when a plan for it is already confirmed; the plan stays attached to the same Monday date. A week without any record has the timezone that was in effect when it started.

#### FR-016

> - **Acceptance criteria:** From `/goals/create` the Project is chosen manually; from Project Details `/goals/create?projectId=` preselects it; archived/foreign `projectId` never bypasses eligibility.

#### FR-018

> - **Acceptance criteria:** Active or Completed Goal; Name/Description/Priority/Deadline only; Project read-only; no progress control on this page.

#### FR-021

> - **Acceptance criteria:** Given an Active, non-archived Goal with Deadline before today, then "Overdue" is shown without changing status; Completed or Archived Goals never show it.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

### docs/epics/EPIC-03_Goals_Management.md

#### §2.1 Goal Fields — Deadline

> | Deadline | Optional calendar date; today or later (profile timezone) when set or changed. |

#### §2.5 — Deadline

> - Deadline is optional; a new or changed Deadline is not before today (profile timezone). An unchanged Deadline that has since passed stays on edit.

#### §2.5 — Overdue

> - The Overdue indicator is shown only for Active, non-archived Goals whose Deadline is before today in the profile timezone; Completed and Archived Goals never show it (D13).

#### GOAL-AC-06

> - **GOAL-AC-06:** Deadline is optional and accepts today and future dates; a date before today is rejected when the Deadline is set or changed, and an unchanged past Deadline is kept on edit.

#### GOAL-AC-11

> - **GOAL-AC-11:** Frontend validation and backend validation enforce the same field constraints; server remains authoritative.

#### GOAL-AC-20

> - **GOAL-AC-20:** Eligible Active and Completed Goals allow metadata edits to Name, Description, Priority and Deadline.

#### GOAL-AC-39

> - **GOAL-AC-39:** Every read and mutation is authorized for the correct Workspace; cross-Workspace access is rejected.

#### §7 NestJS authority

> - **NestJS:** sole authority for business rules, lifecycle transitions, validation and authorization.

#### §7 Overdue and "today"

> **Overdue and "today":** the Overdue indicator (§2.5) compares the Deadline with today in the profile timezone. "Today" comes from the `weeks` module contract (ADR-014), which owns timezone arithmetic

### docs/stories/epic-04/decisions.md

#### D-04-18

> - **Decision:** A Goal Deadline that is set (Create Goal) or changed (Update Goal) is today or later; a date before today is refused. An unchanged Deadline that has since passed stays on edit, and clearing it is always allowed. Overdue (FR-021) is unchanged. The server refuses it in US-04-21-api; the Deadline DatePicker of Create and Edit Goal starts at today and the form shows the api's error in US-04-21-web (`depends_on: US-04-21-api`). The owner scoped the web side to the picker's first day and the api's error, so there is no Zod mirror and no vector set (ADR-004); a Zod mirror later takes a backlog amend. "Today" is read as the api's today (US-04-02-api), the same today Overdue uses (D-04-14 reading; placement by backlog-sync, to be confirmed at HUMAN_BACKLOG_APPROVAL). Supersedes "past, today and future are all valid" of D-03-16 (its format rule and `deadlineVectors` stay) and "no limits for Deadline" of US-00-25-web AC-3.

#### D-04-14

> - **Decision:** BR-013 vs ADR-014 is settled by wording only: "Today" (the default Create date and the limit of "not in the future") and the current week are the date and the week in the timezone of the current week, as ADR-014 and the delivered US-03-11-api already do. It differs from the profile timezone only between a timezone change and the end of that week (BR-018).

#### D-04-17 — Workspace with no timezone entry

> a Workspace with no entry remains an invariant breach (`500`, as `today`).

### docs/stories/epic-03/decisions.md

#### D-03-16 — format (kept)

> - **Decision:** The Deadline is absent or `null` (no deadline), or a `YYYY-MM-DD` string that is a real Gregorian date with year `0001`–`9999`

#### D-03-16 — invalid

> Anything else (`2026-02-30`, `2026-1-1`, a time part, `""`, `0000-01-01`) is `400 validation_failed` on `deadline`.

#### D-03-25 — refusal order on a Goal mutation

> - **Decision:** A Goal mutation that BR-011 forbids under an archived Project (Edit, Complete, Reopen, Restore Goal) and that several refusals apply to answers, in this order: `409 project_archived` → the Goal's own state code (`409 goal_archived` for Edit) → `409 stale_write`. Both archived codes are answered whatever the `version` (D-02-17 precedent).

### docs/adr/ADR-006-date-time-handling.md

#### Decision — calendar dates

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string in code and on the wire, never a `Date`.

#### Decision — "now"

> - **"Now"** comes from an injectable `Clock` port (`now(): Date`) in `src/common/`; domain and application code never call `new Date()` / `Date.now()` directly, so tests control time.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status and code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`, `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

#### Decision — mapping

> - **Mapping:** one global exception filter in `src/common/` renders `ApiError`. Domain errors are plain classes carrying a `code`; the presentation layer maps them to a status. Unknown errors become `500 internal_error` and are logged per ADR-007 with the error, never the request body.

#### Decision — OpenAPI

> - **OpenAPI:** one `ApiError` schema, referenced by every endpoint's error responses with the codes it can return.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — write by ID

> A write uses the same load-then-check inside its transaction before it changes anything.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — write

> - **Write.** A request that changes field values (edit a Project or Goal, update progress, save a plan, autosave a draft) carries the `version` the client read (required integer ≥ 1). The adapter writes with a conditional statement in the use case's transaction — `UPDATE … SET …, version = version + 1 WHERE id = $1 AND version = $2` — and zero rows means the write is stale (api-patterns §1, conditional write).

#### Decision — refusal

> - **Refusal.** A stale write is `409 stale_write` in the ADR-008 format, with no `fieldErrors` and no copy of the current state.

### docs/adr/ADR-014-weeks-module.md

#### Decision — "today"

> - "Today" for a Workspace is the current instant (`Clock`) in the timezone of the week that contains it.

#### Decision — web

> The browser and the BFF never compute week boundaries or "today".

### docs/adr/ADR-017-date-library.md

#### Decision — other modules

> - **Other modules** do no timezone arithmetic. They ask the `weeks` contract (ADR-014).

### docs/adr/ADR-004-shared-validation-vectors.md

#### Decision — ownership

> - Ownership: the **api** story that owns the rule writes the set (at `TEST_FIRST`, as a test fixture with its hash in `tests.md`); the **web** story only imports it.

## Existing code

| What                                                                                                                                                                                                            | Where                                                                                                                     | Use                                                                                               |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `CreateGoal` use case: `callerWorkspace.of` → `projectReferences.lockForNewChild` → `GoalProjectArchivedError` → `goals.create` in one `unitOfWork.run`                                                         | `apps/api/src/modules/goals/application/create-goal.ts`                                                                   | add the Deadline check; not yet wired with `WeekCalendar`                                         |
| `UpdateGoal` use case: `findById` + `assertWorkspaceResource` → `lockOfChild` → project/goal archived → conditional `goals.update` (version) → re-read → `GoalArchivedError` / `GoalStaleWriteError`            | `apps/api/src/modules/goals/application/update-goal.ts`                                                                   | add the Deadline check; stored Deadline is `found.goal.deadline` (string or `null`)               |
| `GetGoal` reads `weekCalendar.today(workspaceId, tx)` inside its Unit of Work                                                                                                                                   | `apps/api/src/modules/goals/application/get-goal.ts`                                                                      | the precedent for reading today in `goals`                                                        |
| `isOverdue(goal, today)` compares `YYYY-MM-DD` strings (`deadline < today`)                                                                                                                                     | `apps/api/src/modules/goals/domain/overdue.ts`                                                                            | same comparison; a pure domain rule beside it fits                                                |
| `WeekCalendar.today(workspaceId, tx): Promise<string>` (throws without a timezone entry → `500`)                                                                                                                | `apps/api/src/modules/weeks/contracts/index.ts`, `application/week-calendar.ts`                                           | the only source of today (ADR-014, ADR-017)                                                       |
| `GoalsModule` provides `WeekCalendar` to `GetGoal` only; `WeeksModule` already imported                                                                                                                         | `apps/api/src/modules/goals/goals.module.ts`                                                                              | add `WeekCalendar` to the `provide(CreateGoal, …)` and `provide(UpdateGoal, …)` lists             |
| Goal domain errors (`GoalNameTakenError`, `GoalProjectArchivedError`, `GoalArchivedError`, `GoalStaleWriteError`, …)                                                                                            | `apps/api/src/modules/goals/domain/errors.ts`                                                                             | a new error class goes here                                                                       |
| `create` / `update` map domain errors to `ApiErrorException(status, code[, fieldErrors])` and declare codes in `@Api…Response` descriptions; `goal_name_taken` carries `fieldErrors.name`                       | `apps/api/src/modules/goals/presentation/goals.controller.ts`                                                             | map the new error; document it for both operations (AC-5)                                         |
| Update passes `deadline: body.deadline ?? null` and replaces all four fields                                                                                                                                    | `goals.controller.ts` (update)                                                                                            | an absent `deadline` on Update means "clear", not "unchanged"                                     |
| `IsCalendarDate({ max? })` (code `calendar_date`) on `deadline`; no lower bound                                                                                                                                 | `apps/api/src/common/calendar-date.validator.ts`, `create-goal.request.dto.ts`, `update-goal.request.dto.ts` (`PickType`) | DTO stays format-only (D-03-16)                                                                   |
| `deadlineVectors`: header comment "past, today and future are all valid", accept note "a past date is allowed"                                                                                                  | `packages/shared/src/validation-vectors/deadline.ts`                                                                      | reword to format only (story Notes); values unchanged                                             |
| e2e: `it.each(['1999-12-31', '0001-01-01', '9999-12-31', '2028-02-29'])` "accepts and echoes the deadline" with `START = 2026-01-01`                                                                            | `apps/api/test/goals-create.e2e-spec.ts` (~line 161)                                                                      | the two past dates now encode the superseded rule (D-04-18); changing them is not hiding a defect |
| Unit specs build `CreateGoal` / `UpdateGoal` with today's constructor                                                                                                                                           | `create-goal.spec.ts`, `update-goal.spec.ts`                                                                              | gain a `WeekCalendar` fake; their deadlines (`2026-06-15`, `2026-07-01`) need a clock before them |
| Boundary-test template: `FakeClock` + fake history `{ timeZone, effectiveFromWeek }` around a non-UTC day change                                                                                                | `apps/api/src/modules/goals/application/get-goal.overdue.spec.ts`                                                         | reuse for AC-4                                                                                    |
| e2e fixtures: `createUserWithWorkspace({ withTimeZone? })` gives one `UTC` entry from `2000-01-03`; `createE2eApp({ clock })` overrides `Clock`                                                                 | `apps/api/test/support/project-fixtures.ts`, `test/support/e2e-app.ts`                                                    | every goals e2e uses `START = 2026-01-01T00:00Z`, so today is `2026-01-01`                        |
| Int-specs of the Goal use cases pass `deadline: null`                                                                                                                                                           | `create-goal.int-spec.ts`, `*.archive-race.int-spec.ts`                                                                   | unaffected by the rule                                                                            |
| `openapi:generate` writes `packages/api-client/openapi.json` + `src/generated`; `test/openapi.e2e-spec.ts` fails on drift                                                                                       | pattern 07                                                                                                                | AC-5                                                                                              |
| BFF `apiFailure` passes `{ status, code }` for a listed `expected` pair; only `400 validation_failed` keeps `fieldErrors`; per-call adapters add `fieldErrors` from a code (`create-goal.ts`, `update-goal.ts`) | `apps/web/src/lib/api/errors.ts`                                                                                          | either status reaches the web form (US-04-21-web)                                                 |

## Answered by the repository

| #   | Question                                                                                 | Answer                                                                                                                                                                                                   | Source                                                           |
| --- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| R1  | Where does "today" come from?                                                            | `WeekCalendar.today(workspaceId, tx)` of the caller's Workspace, in the use case's transaction, as `GetGoal` does; `goals` does no timezone arithmetic                                                   | ADR-014, ADR-017, D-04-14, D-04-18, `get-goal.ts`                |
| R2  | How are Deadline and today compared?                                                     | As `YYYY-MM-DD` strings: refused when `deadline < today`; today itself accepted                                                                                                                          | ADR-006, `overdue.ts`, GOAL-AC-06                                |
| R3  | Does an absent `deadline` on Update mean unchanged?                                      | No: the delivered contract turns absent into `null`, which clears it and is always accepted                                                                                                              | `goals.controller.ts` update, D-04-18                            |
| R4  | What is "unchanged"?                                                                     | The request's Deadline equals the stored `YYYY-MM-DD` of the Goal read in the transaction; a stored `null` → a past date is a change (refused); a past A → past B is a change (refused)                  | BR-008, D-04-18, story AC-2/AC-3                                 |
| R5  | Is the rule a DTO (`class-validator`) rule?                                              | No: today depends on the Workspace and the stored value; `IsCalendarDate` stays format-only and format errors stay `400 validation_failed` on `deadline`                                                 | D-03-16, D-04-18, pattern 07                                     |
| R6  | New vector set?                                                                          | No; `deadlineVectors` keeps its values, only its wording changes                                                                                                                                         | D-04-18, ADR-004                                                 |
| R7  | Workspace without a timezone entry?                                                      | `today()` throws → `500 internal_error`, as for `GET /goals/:id`                                                                                                                                         | D-04-17, `week-calendar.ts`                                      |
| R8  | Status and code of the refusal?                                                          | SPECIFICATION's (story Notes). ADR-008: `422` is "a business rule refusing a valid request"; a non-400 field-level precedent exists (`409 goal_name_taken` + `fieldErrors.name`); the BFF can map either | ADR-008, `goals.controller.ts`, `apps/web/src/lib/api/errors.ts` |
| R9  | Does the refusal change anything?                                                        | No: nothing saved, `version` unchanged (story AC-2); the check runs before the write in the same Unit of Work                                                                                            | ADR-012, pattern 01                                              |
| R10 | Migration, new endpoint, other module write?                                             | None; `goals` already imports `WeeksModule`                                                                                                                                                              | story Notes, `goals.module.ts`, module map                       |
| R11 | Is D-04-18's "today" placement ("to be confirmed at HUMAN_BACKLOG_APPROVAL") still open? | No: the backlog carrying D-04-18 and this story is `APPROVED` (v10)                                                                                                                                      | `docs/stories/epic-04/backlog.md` v10                            |

## Questions for the human

### Q1 [errors] — blocking

- **Question:** On Update, where does the Deadline refusal sit in the D-03-25 order, and what does
  "unchanged" compare with when the request's `version` is stale?
- **Why it matters:** The client may send `version` 1 with the past Deadline it read while the
  stored row is now version 2 with another Deadline. Comparing with the row read in the
  transaction would call the request a "change" and refuse it for the Deadline, when the honest
  answer is `stale_write`. The order also decides which code wins over `goal_name_taken`
  (the unique index fires only at the write).
- **Recommended:** `409 project_archived` → `409 goal_archived` → `409 stale_write` (when the
  stored `version` ≠ the request's) → Deadline refusal → write (`goal_name_taken` at the write).
  The Deadline is compared only against a stored row at the request's `version`, so "unchanged"
  is "as read under the write's `version`" (story Notes, ADR-012); the conditional write still
  guards a concurrent change.

### Q2 [errors] — non-blocking

- **Question:** On Create, where does the Deadline refusal sit relative to `404 project_not_found`,
  `403 forbidden` and `409 project_archived`?
- **Recommended:** After them (the Project is resolved and locked first, as today) and before the
  insert, where `goal_name_taken` is decided; so a past Deadline under an archived Project answers
  `project_archived`, and a past Deadline with a taken name answers the Deadline refusal.

## Needs an ADR

None. Error format (ADR-008), today (ADR-014), dates (ADR-006, ADR-017), `version` (ADR-012) and
Workspace scoping (ADR-011) are decided.

## Drift

- `BR-008`, `EPIC-03 §2.1`, `§2.5` say "today (profile timezone)"; the story's AC-4 uses the
  `weeks` today (timezone of the current week). Settled by D-04-14 (wording) and D-04-18 (the same
  today as Overdue); they differ only between a timezone change and the end of that week (BR-018).
- `D-03-16` "past, today and future are all valid" is superseded by D-04-18 (BR-008 v1.7, commit
  20d137a); the existing `deadlineVectors` wording and two `goals-create.e2e-spec.ts` cases still
  encode it (see Existing code).
- PRD §6.2 names the Deadline optional with no lower bound; BRD wins.
