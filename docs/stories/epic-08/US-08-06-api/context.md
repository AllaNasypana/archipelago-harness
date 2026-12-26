---
artifact_type: context
story: US-08-06-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T09:54:17Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-08/US-08-06-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/api/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/api/docs/api-patterns.md, commit: ae7bcf7b86ce }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 327695232163 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: f50d890b4edd }
  - { path: apps/api/docs/patterns/06-persistence-logging.md, commit: 7edde32158c0 }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: fa221db7ad01 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: docs/architecture/module-map.md, commit: ae7bcf7b86ce }
---

# US-08-06-api — Context

## Story in one line

The three optional answers of a pending past week are kept on the server as one draft per Workspace
and week, with one `version`: a save against another `version`, of a finalized week or of a week
Reflection does not review stores nothing, and a read gives the latest answers with their `version`.
It is the first table and the first write of `reflections`.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary

> | Pending Reflection | A past, not-yet-finalized week | Current week | S8 D04 |

> | Finalized Week | Past week explicitly and irreversibly finalized; its historical data are immutable | Calendar-ended week | S8 |

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### BR-028

> - **Rule:** Only weeks whose calendar end has passed; all past weeks from the user's first week of use; any order; never automatic; pending weeks never block current work.

> - **Rule (cont., D61):** Contributions dated before the first week of use (BR-014 accepts such dates) stay outside Reflection: they exist and are listed, and their weeks are never reviewed or finalized.

#### BR-029

> - **Rule:** Manual, confirmed, atomic, idempotent, irreversible. Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers. The only exception to immutability is self-service account deletion (FR-046), which removes all of the user's data. Allowed without a plan and/or without Contributions. A change of the data under review — the week's Contributions, its historical Progress or plan state, the Reflection draft revision or the week status — made after the user confirmed and before the finalization is committed invalidates that confirmation and requires re-review (EPIC-08 D32, §7.2, WR-AC-44).

#### BR-031

> - **Rule:** Three optional prompts ("What went well?", "What didn't go as planned?", "What will I change next week?"), ≤2,000 characters each incl. newlines; server autosave with revision check; Finalize disabled while unsaved.

#### FR-042

> - **Acceptance criteria:** Saving…/Saved/Save Failed + Retry; stale revision rejected with reload option; no Discard Changes action.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### NFR-004

> - **Requirement:** Passwords, tokens (including Google codes and ID tokens), session IDs and reflection text never appear in logs or analytics.

#### D60

> - **Decision:** D60 — An invalid `/reflection?week=` value: the api answers 400 `validation_failed` as the lists do (D-03-20, D-04-25); the web normalizes the URL, drops the parameter and shows the overview. A non-Monday date is invalid; it is not rounded to its Monday. Affects FR-040, EPIC-08.

#### A2

> - `A2 (S8 D03):` "User's first week of app use" = the calendar week (in the registration timezone) containing account creation.

### docs/epics/EPIC-08_Weekly_Reflection.md

#### §3 — D07, D08, D10

> | D07 | The three prompts are: **What went well?**, **What didn't go as planned?**, **What will I change next week?** |

> | D08 | All three reflection answers are optional; finalization is allowed with blank answers. |

> | D10 | After finalization, reflection answers and historical weekly data are read-only. The only exception is self-service account deletion (BRD FR-046, BR-029), which removes all of the user's data. |

#### §3 — D17, D18, D31, D32

> | D17 | Reflection Draft answers are automatically saved server-side and can be resumed later. |

> | D18 | Each answer allows up to 2,000 characters, including line breaks. |

> | D31 | Reflection Draft autosaves use optimistic concurrency with revision/version. Reject stale writes and offer to reload the latest Draft. |

> | D32 | Any relevant change to Contributions, historical Progress/Plan state, Draft revision, or week status invalidates Finalize Confirmation and requires renewed review and confirmation. |

#### §4 — weeks outside Reflection, invalid `week`

> - **Weeks before the first week of use** (BRD D61; D03 is unchanged). Contributions may be dated before the first week of use — Create keeps accepting such dates — and they exist and are listed, but their weeks are outside Reflection: never offered in the overview, never reviewed, never finalized.

> - **Invalid `week` value** (BRD D60): the current week, a future week, a week before the first week of use, a date that is not a Monday, or anything unparsable. The api answers `400 validation_failed`, as the lists do (D-03-20, D-04-25); the web normalizes the URL — drops the parameter — and shows the overview. A non-Monday date is invalid; it is not rounded to its Monday.

#### §6 — limit, persistence, revision, read-only

> The following fields are optional, with a maximum of **2,000 characters each**, including newline characters:

> - Autosave persists Draft changes on the server, allowing a user to leave and return.

> - Use an optimistic `revision` or equivalent version precondition on each Draft write. A stale write is rejected; show a conflict and offer to reload the current server Draft. Never silently overwrite newer content.

> - Once finalized, all three answers are read-only.

#### §7.2 — writes and the finalization

> - The check and state transition must be atomic relative to competing writes. All endpoints that mutate week-owned historical data must enforce the finalized state and coordinate with the finalization transaction; a UI-only lock is insufficient.

#### §8 — WR-05, WR-06, WR-08, WR-15

> | WR-05 | Write Reflection Answers | Edit any of three optional prompts within character limits. |

> | WR-06 | Autosave Reflection Draft | Observe Saving… → Saved after successful server persistence. |

> | WR-08 | Resume Pending Reflection | Reopen a week and retrieve its latest saved Draft. |

> | WR-15 | Handle Draft Version Conflict | Reject stale autosave; present conflict and reload-current-draft option. |

#### §9 — WR-AC-19…23, 34, 43, 47, 48

> | WR-AC-19 | Three reflection answer fields are provided with the approved prompts. |

> | WR-AC-20 | All three answers are optional. |

> | WR-AC-21 | Each answer is limited to 2,000 characters including newlines. |

> | WR-AC-22 | Draft changes are automatically persisted on the server. |

> | WR-AC-23 | The latest saved Draft is restored on reopening the week. |

> | WR-AC-34 | Finalized Reflection is read-only. |

> | WR-AC-43 | Draft writes require the expected revision; stale writes are rejected with an explicit conflict and an option to reload the latest server Draft. |

> | WR-AC-47 | A `week` value that is the current week, a future week, a week before the first week of use, not a Monday, or unparsable is answered by the api with `400 validation_failed`; the web drops the parameter from the URL and shows the overview. A non-Monday date is not rounded to its Monday (BRD D60). |

> | WR-AC-48 | A week before the first week of use is never listed, reviewed or finalized, also when it holds Contributions; those Contributions stay listed on `/contributions` (BRD D61). |

#### §12 — `revision` is `version`

> - Draft revisions use the project-wide `version` (ADR-012). Finalization follows ADR-016 §4: a repeat on an already finalized week returns the finalized status with no further effect (D23, WR-AC-30); the web never retries it automatically and re-reads the week status after an unclear failure before offering **Retry Finalization** (§7.2, §7.3).

### docs/adr/ADR-004-shared-validation-vectors.md

#### Decision — vectors

> - Location: `packages/shared/src/validation-vectors/<rule-set>.ts`, re-exported only from the
>   subpath `@archipelago/shared/validation-vectors` (not from the main entry).

> - Shape: `export const passwordVectors = { accept: [{ value, note }], reject: [{ value, note }] }`
>   — values and a one-line reason only; no error messages or codes (those differ per side).
>   An accept entry of a normalizing rule may also carry `stored`, the expected stored string; the
>   api and the web tests both assert it (D-02-09: `storedNameVectors`, `descriptionVectors`).

> - Ownership: the **api** story that owns the rule writes the set (at `TEST_FIRST`, as a test
>   fixture with its hash in `tests.md`); the **web** story only imports it. A missing set is an api
>   contract gap (`stage-map.yaml` → `web_depends_on_api`).

> - Each set names its rule ID (e.g. BR-002) in a comment.

### docs/adr/ADR-005-id-strategy.md

#### Decision — primary key

> - Every `app` table's primary key is `id uuid` with default `uuidv7()`; in Prisma:
>   `id String @id @default(dbgenerated("uuidv7()")) @db.Uuid`.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — instants, dates, database now

> - **Instants** (a moment: created, expires, next attempt): PostgreSQL `timestamptz`
>   (`@db.Timestamptz(3)` in Prisma), JavaScript `Date` in code, ISO 8601 UTC with milliseconds and
>   `Z` on the wire (`2026-11-12T16:19:01.000Z`). All arithmetic and comparisons are in UTC.

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
>   name (e.g. `Europe/Kyiv`) is stored next to it.

> - **Database "now"**: a column default `now()` is allowed for audit timestamps (`created_at`,
>   `updated_at`); rule decisions (expiry, eligibility) use the `Clock`.

### docs/adr/ADR-007-logging-format.md

#### Decision — never logged, the test

> - **Never logged** (AGENTS.md §7, NFR-004): passwords, access / refresh tokens, session
>   identifiers, verification / reset tokens, links containing them, OAuth codes and ID tokens,
>   email addresses, names, email bodies, Reflection text, request bodies. Errors from external
>   systems (SMTP, Prisma) are logged by class and code, not by their raw message, because messages
>   can echo input.

> - Each story that logs sensitive-adjacent data has a test that captures the output and asserts the
>   forbidden values do not appear.

### docs/adr/ADR-008-api-error-format.md

#### Decision — codes, validation, mapping

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

> - **Validation:** one global `ValidationPipe` with explicitly configured options (`whitelist`,
>   `forbidNonWhitelisted`, `transform`) and an `exceptionFactory` that turns `class-validator`
>   results into `400 validation_failed` with `fieldErrors` = property → constraint codes in
>   snake_case (`is_email`, `max_length`); nested properties use dot paths.

> - **Mapping:** one global exception filter in `src/common/` renders `ApiError`. Domain errors are
>   plain classes carrying a `code`; the presentation layer maps them to a status. Unknown errors
>   become `500 internal_error` and are logged per ADR-007 with the error, never the request body.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — resolution, column, lists

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction. A use case takes
>   `principal.userId` (`@CurrentPrincipal()`, api-patterns §8), resolves the Workspace through that
>   contract, and passes `workspaceId` on. No endpoint accepts a Workspace ID from the URL, query or
>   body.

> - **Ownership column.** Every table that holds Workspace data carries `workspace_id uuid NOT NULL`
>   with a foreign key to `app.workspaces` — child tables too (a Goal, a Contribution, a Progress
>   Event, a plan version, a Reflection), not only the root of an aggregate. A child's
>   `workspace_id` equals its parent's; where both tables belong to one module this is enforced by a
>   composite foreign key `(parent_id, workspace_id)`. Indexes and unique constraints that scope by
>   Workspace start with `workspace_id`.

> - **Lists and searches** always filter by `workspace_id`. They never return a row of another
>   Workspace and never answer `403`.

#### Amendment — revision trigger

> - **Every new table with `workspace_id` carries the trigger.** An integration test reads the
>   catalog and fails when such a table has none.

> - **One Workspace per transaction.** The triggers are deferred, so the Workspace row is locked
>   at `COMMIT`, after every lock of ADR-014's order; a transaction that writes rows of two
>   Workspaces is not supported.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — column, read, write, refusal, name

> - **Column.** A resource the user edits and that an epic protects against stale writes has
>   `version integer NOT NULL DEFAULT 1`. In MVP: Project, Goal, Contribution (added by the owner
>   on 2026-12-07: Edit Contribution carries `version`; Delete does not), the Weekly Plan of a
>   week, the Reflection draft of a week. A Goal has one `version` for its metadata, status, archive flag and
>   progress.

> - **Read.** Every response DTO of such a resource includes `version`.

> - **Write.** A request that changes field values (edit a Project or Goal, update progress, save a
>   plan, autosave a draft) carries the `version` the client read (required integer ≥ 1; _noted 2026-12-21:_ `0` on the
>   first create of a resource keyed by a natural key, the Weekly Plan — One name below,
>   api-patterns §1). The
>   adapter writes with a conditional statement in the use case's transaction —
>   `UPDATE … SET …, version = version + 1 WHERE id = $1 AND version = $2` — and zero rows means the
>   write is stale (api-patterns §1, conditional write). A Weekly Plan save that only reorders its
>   Goals, or changes nothing, compares `version` under a `FOR UPDATE` lock of the plan row but does
>   not increment it; only a change of Goals or Planned Attention stores a new version (D-06-16;
>   noted 2026-12-15, project owner).

> - **Refusal.** A stale write is `409 stale_write` in the ADR-008 format, with no `fieldErrors`
>   and no copy of the current state. The client reads the resource again and shows the conflict.
>   Where an epic requires the conflict to show the current value (EPIC-05 PRG-AC-37) the web
>   layer satisfies it by that re-read; the save stays blocked until it completes.

> - **One name.** The field is `version` on the wire for every resource. Epic terms map to it:
>   EPIC-06 `expectedCurrentVersion` is the plan's version number (the latest confirmed version, `0`
>   when none exists), EPIC-08 `revision` is the draft's `version`.

### docs/adr/ADR-014-weeks-module.md

#### Decision — assert open

> | assert that the given weeks are open        | Every mutation of week-owned data; takes the lock described below                    |

#### Decision — finalized state and the lock

> - A week has a row `(workspace_id, week_start)` with `finalized_at` (null while open). The row is
>   created on first use.

> - A mutation of week-owned data calls "assert open" for every week it touches (both weeks of a
>   cross-week Contribution edit) before changing anything. The call ensures the row exists and
>   takes a shared row lock on it; a finalized week raises the module's error, which the caller
>   maps to its own `409` code (EPIC-04 "Week finalized").

> - Finalization takes an exclusive lock on the same row, so it waits for running mutations and
>   later mutations see the finalized state. Neither side can slip between check and write.

> - Lock order, to avoid deadlocks: week rows first, in ascending `week_start`, then the module's
>   own rows. This extends api-patterns §1.

#### Decision — finalization

> EPIC-08 adds `src/workflows/week-finalization/`: one Unit of Work that validates the review,
> stores the finalized Reflection through the `reflections` contract and marks the week finalized
> through the `weeks` contract (AGENTS.md §3.9). `reflections` does not write week state itself.

### docs/adr/ADR-016-idempotent-mutations.md

#### 1. Edits — `version`

> A repeated edit is handled by ADR-012. If the first attempt was applied, the repeat is
> `409 stale_write`; the client re-reads the resource and sees the change. Nothing is applied twice.

### docs/stories/epic-05/decisions.md

#### D-05-20

> - **Decision:** The Workspace revision is a column on `app.workspaces`, bumped by a PostgreSQL
>   trigger on every table of schema `app` that has `workspace_id` (ADR-011), in the writer's
>   transaction. An integration test reads the catalog and fails when a table with `workspace_id`
>   has no revision trigger. The revision is read through the `workspaces` module contract. The
>   trigger writes into the `workspaces` module's table from other modules' tables; this decision
>   allows exactly that. The migration touches existing tables: risk high.

### docs/stories/epic-08/decisions.md

#### D-08-05

> - **Decision:** The user confirms the week as the page shows it. The version the finalization is
>   checked against covers all of it, whichever read brought it: the attention of both plan versions,
>   the Goals' progress, the time by Goal and day, the answers and the status of the week. Whether a
>   new name or state of a Goal or Project counts too is left to the CLARIFICATION of US-08-09-api:
>   epic D32 does not name it, and D-08-02 keeps it for good. US-08-09-api settles which response
>   carries it and in what form; US-08-02-api to US-08-04-api and US-08-06-api leave room for it.

#### D-08-09

> - **Decision:** US-00-41-api adds a test that reads the catalog and fails for an `app` table with
>   `workspace_id` that the command of D-08-04 neither moves nor lists as having no week. A later
>   story that adds such a table (Reflection drafts, US-08-06-api; the kept review, US-08-10-api)
>   makes that test pass in its own scope: it adds the table to the move or to the list.

#### D-08-11

> - **Decision:** The review of a past week is one read, `GET /reflections/weeks/{week}`. US-08-02-api
>   gives it with the attention; US-08-03-api (the Goals' progress) and US-08-04-api (the time by day)
>   extend that read and add no read of their own. The week is checked once, and a confirmation
>   (D-08-05) covers one response. The answers of US-08-06-api may stay a separate read.

#### D-08-12

> - **Decision:** A `week` that is a Monday but is the current week, a future week or a week before
>   the first week of use is answered `400 validation_failed` with `fieldErrors.week` =
>   `week_not_reviewable`, one code for the three cases. `calendar_date` and `monday` stay for a
>   value that is not a date or not a Monday. Every Reflection endpoint that takes a week refuses
>   these weeks the same way.

## Existing code

Paths are under `apps/api/` unless they start at the root.

| What | Where | Use |
| --- | --- | --- |
| `ReviewableWeek.of({ workspaceId, week }, tx)`, `WeekNotReviewableError` | `src/modules/reflections/{application/reviewable-week,domain/errors}.ts` (US-08-02-api) | the one check of a reviewable Monday (D-08-12); takes no lock, creates no week row |
| `WeekReviewParamsDto` | `src/modules/reflections/presentation/week-review.params.dto.ts` | the `week` path parameter: `calendar_date`, `monday` |
| `ReflectionsController`, `ReflectionsModule` | `src/modules/reflections/` | extend; `getWeekReview` maps `WeekNotReviewableError` inline, a second endpoint needs the same mapping |
| `GetWeekReview` | `src/modules/reflections/application/get-week-review.ts` | reads the status before the data, so `finalized` always comes with final data; a read of the answers with a status keeps that order |
| `WeekLock.assertOpen`, `WeekFinalizedError`, `WeekStatus.finalizedAtOf` | `src/modules/weeks/contracts/index.ts` | the lock of the save (pattern 01); the unlocked status of a read |
| `CallerWorkspace.of`, `SessionGuard`, `@CurrentPrincipal()` | `workspaces` and `identity` contracts | pattern 08 |
| `MaxUtf16Length`, `NoControlCharactersExceptTabAndLineBreaks` | `src/common/{utf16-length,text-fields}.ts` | field rules; `trimToNull` beside them only if Q1 chooses trimming |
| `createFirst` (`ON CONFLICT … DO NOTHING RETURNING`), `StalePlanWriteError` | `src/modules/focus/infrastructure/prisma-weekly-plan-repository.ts`, `src/modules/focus/domain/errors.ts` | precedent of the first save with `version: 0`; not imported |
| `20261215150647_add_weekly_plans` | `prisma/migrations/` | precedent: unique `(workspace_id, week_start)`, Monday and `version` CHECKs, revision trigger |
| `confirm-first-plan.race.int-spec.ts`, `save-plan-changes.race.int-spec.ts` | `src/modules/focus/application/` | precedent of the race tests |
| `weekCaller`, `getWith`, `insertWeek`, `finalizeWeek`, `captureLogs` | `test/support/{week-e2e,week-fixtures,log-capture}.ts` | test accounts, a seeded finalized week, captured log output |
| Validation vectors | `packages/shared/src/validation-vectors/` | a new set with the bound 2,000; the description (1,000) and note (500) sets have other bounds and trim |

**Places a new table changes as well**

| Where | What |
| --- | --- |
| `scripts/move-test-account-back.ts` | R7: `MOVED_COLUMNS` and a `shift` call |
| `scripts/move-test-account-back.int-spec.ts` ("all columns"), `addWeekData` in `test/support/account-rows.ts` | a row of the new table |
| `cleanIdentity()` in `test/support/identity-fixtures.ts` | delete the new rows before `workspaces` (`ON DELETE RESTRICT`) |
| `src/modules/workspaces/infrastructure/workspace-revision-triggers.int-spec.ts` | reads the catalog; fails without the trigger, needs no edit |
| `packages/api-client/openapi.json` and generated types | regenerated and committed (pattern 07) |

From the dependency US-08-01-api: `GET /reflections/weeks`, `pending` / `finalized` with
`finalizedAt`, and `WeekStatus.finalizedAtOf`. It has no vector set.

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | What is a character of the 2,000? | A UTF-16 unit (`string.length`), so an emoji is two; code `max_length`. How a line break counts is Q2 | pattern 07 |
| R2 | Which refusal wins? | `400` of the DTO, `400` `week_not_reviewable`, `409 week_finalized`, `409 stale_write`. `ReviewableWeek` runs before `assertOpen`, which would create a week row (AC-4: nothing is stored) | pattern 01, ADR-014, D-08-12 |
| R3 | Does the week lock order two saves of one draft? | No, it is `FOR SHARE`. Two first saves are decided by the unique key, later ones by the conditional `UPDATE … WHERE version` | `prisma-week-repository.ts`, ADR-012 |
| R4 | A save that was applied but whose answer was lost is sent again | `409 stale_write`; the client reads the draft again. It is not turned into a success | ADR-016 §1, pattern 01 |
| R5 | Is there a `403` or `404`? | No. The week is a date, not a resource ID, and every Workspace has the same Mondays. Isolation: two Workspaces with a draft of the same week never see or change each other's | ADR-011, US-08-01-api spec → Authorization |
| R6 | Can the answers reach a log? | Not by the pipeline: the validation error carries no value, `describeError` gives class and code only, 4xx are not logged. AC-5 still needs the captured-output test | patterns 06, 07; ADR-007 |
| R7 | Does the local command move the draft? | Yes. The row has a `week_start`; left behind, it would belong to another week after a move. One row at a time, oldest first, as `weeks` and `weekly_plans` (unique week) | D-08-09, pattern 06 |
| R8 | Can the answers of a finalized week be read? | Yes, unchanged: finalized answers are read-only, not hidden | WR-AC-34, epic §6 |
| R9 | Does the response give the time of the save? | No source asks for one; the statuses are Saving…, Saved, Save Failed | FR-042 |

## Questions for the human

### Q1 [validation] — blocking

- **Question:** Are the answers stored exactly as sent, or trimmed with a blank one stored as
  `null`, as a Description and a Note are (D-02-07, D-02-12, D-04-22)? Are control characters other
  than tab and line breaks refused, as there?
- **Why it matters:** it fixes the vectors, the columns, the response type and what the web shows
  after a reload. No decision covers these fields. Without the control-character rule a NUL is a
  `500` at the insert.
- **Recommended:** stored exactly as sent, never trimmed: autosave runs while the user types, and a
  trim would drop a space or a new line they have just entered. A blank answer is the empty string,
  never `null`; an answer of spaces only is kept as it is. Control characters other than tab, LF and
  CR are refused with `control_characters`.

### Q2 [validation] — blocking

- **Question:** Does a Windows line break (CR + LF) count as one character or two?
- **Why it matters:** AC-3 wants one rule for the api and the web, fixed by the vectors; BR-031 says
  only "incl. newlines".
- **Recommended:** two: the length is that of the string as sent and nothing is converted. The value
  of a browser text field holds LF only, so the user's counter and the api agree, and one line break
  there is one character.

### Q3 [response] — blocking

- **Question:** Are the answers a part of the review read `GET /reflections/weeks/{week}` or a read
  of their own (D-08-11 leaves it open)? What does the read give before the first save?
- **Why it matters:** AC-1 says "a read of the week". The choice decides what a reload after a
  conflict reads, and where US-08-09-api finds what a confirmation covers (D-08-05).
- **Recommended:** a read of its own, `GET /reflections/weeks/{week}/answers`, with the three answers
  and `version`: a reload of the latest answers does not calculate the review again, and a refreshed
  review does not touch the text being written. Before the first save it answers `200` with three
  empty answers and `version: 0`, the value the first save sends. The other way: the answers inside
  the review, one response for the whole page.

### Q4 [response] — blocking

- **Question:** Is there one save endpoint for the first and the later saves, and does a save always
  carry all three answers?
- **Why it matters:** Weekly Plans have two: `POST` with `version: 0` and `PUT` with `version` ≥ 1.
  Pattern 01 words the first create as `version` exactly 0, so one endpoint departs from its letter.
- **Recommended:** one `PUT /reflections/weeks/{week}/answers` with `version` ≥ 0 and all three
  answers required, `200` with the stored answers and the new `version`. `0` inserts, any other value
  updates; both keep the `409 stale_write` of pattern 01. Autosave then has one call, and a draft
  with one `version` is always written whole.

### Q5 [concurrency] — non-blocking

- **Question:** Does a save that changes nothing raise `version`?
- **Why it matters:** each new `version` makes other tabs stale and a confirmation outdated (D32),
  and each write raises the Workspace revision, so open pages read their data again (D-05-20).
- **Recommended:** yes, every accepted save does, as AC-1 says; a first save of three blank answers
  also creates the draft. The plan's "unchanged save writes nothing" is a rule of `focus` (D-06-16).

### Q6 [data] — non-blocking

- **Question:** Does the stored row stay the week's answers after the finalization, or does
  US-08-08-api copy it into a separate finalized Reflection?
- **Why it matters:** the name and the columns of the table, and what US-08-08-api adds to it.
- **Recommended:** it stays: one row per Workspace and week, made read-only by the finalized week
  through `assertOpen`, with no copy. The state of the week is held by `weeks` only. ADR-014's
  "stores the finalized Reflection" is then met by keeping this row through the `reflections`
  contract; US-08-08-api settles how.

## Needs an ADR

None.

## Drift

None. The epic's `revision` is `version` on the wire (ADR-012).
