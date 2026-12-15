---
artifact_type: context
story: US-05-02-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-12T11:42:12Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-05/US-05-02-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: af8c74a8eb06 }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: fac46a91d257 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 55684421d422 }
  - { path: apps/api/docs/patterns/06-persistence-logging.md, commit: b6de1b9b17ff }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: 029257e94af5 }
  - { path: apps/api/docs/patterns/08-authentication.md, commit: 5cbca0676551 }
  - { path: docs/architecture/module-map.md, commit: af8c74a8eb06 }
---

# US-05-02-api — Context

## Story in one line

The `goals` module gets its first progress write: a protected endpoint takes a new absolute
percentage, an optional Note and the Goal's `version`, and in one transaction (server timestamp →
`weeks` lock on that instant's week → `projects` `lockOfChild` → conditional Goal write on
`version` → Event insert) changes the Goal's progress and appends one immutable Progress Event in
a new Workspace-scoped table; it also writes the shared vector set for the percentage and the
Note. Lifecycle and finalized-week refusals are US-05-03-api.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-016

> - **Rule:** Absolute integer 0–100; may increase or decrease without confirmation; unchanged value cannot be saved; independent of Contributions in both directions.

#### BR-017

> - **Rule:** Exactly one immutable event per successful change with previous %, new %, server timestamp, optional note ≤500. Events cannot be edited, deleted or backdated (no Effective Date); Contributions never create events; corrections append a new event. Event week = week containing its server timestamp.

#### BR-010

> - **Rule:** Status (Active/Completed) and Archived are independent. **Mark as Completed** only for an Active, non-archived Goal at 100% with confirmation; reaching 100% never completes automatically. Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event. Completed Goals may still have metadata edited.

#### FR-026

> - **Acceptance criteria:** Dialog with synced slider + integer input (0–100) and optional note; unchanged value cannot be saved; save atomically updates progress and appends one event; stale save rejected with "Reload Current Progress".

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

#### NFR-003 (cont., D30)

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### NFR-004

> - **Requirement:** Passwords, tokens (including Google codes and ID tokens), session IDs and reflection text never appear in logs or analytics.

#### C14

> - **Resolution:** S8 wins; rule 4 is unreachable and should be reworded as a defensive server check.

### docs/epics/EPIC-05_Progress_Tracking.md

#### §2.1 Current Goal Progress (rules 2–5)

> 2. Progress is an **absolute integer percentage**, inclusive range **0–100**.
> 3. A user may increase or decrease progress; decreases do not require confirmation.
> 4. Active Goals may remain at 100%, and may subsequently decrease from 100%.
> 5. Saving the same percentage is disabled and does not create an Event.

#### §2.2 Progress Event — fields

> | Goal reference | Goal whose progress was changed |
> | Previous percentage | Value before the successful change |
> | New percentage | Absolute value after the successful change |
> | Timestamp | Actual server-side save time |
> | Note | Optional user comment, maximum 500 characters |

#### §2.2 Progress Event — rules

> - Events cannot be backdated, edited, or deleted.
> - Corrections are recorded by appending another Event with a new absolute progress value.
> - No Event is created for unchanged values, failed saves, or Reopen Goal.

#### §2.3 rule 1

> 1. Each Progress Event belongs to the week containing its actual server timestamp, interpreted using the timezone fixed for that week.

#### §2.3 rule 4

> 4. The current week can never be finalized (EPIC-08 D01); as a defensive measure the backend still rejects any Event whose server-timestamp week is finalized (C14).

#### §3.3 stale Save

> - If another tab/session changed the Goal after the dialog opened, reject the stale Save; do not silently overwrite.

#### §3.3 backend authority

> - The backend is authoritative for concurrency and Goal lifecycle eligibility.

#### PF-10 step 4

> 4. User may retry; no partial progress update or orphan Event remains.

#### PRG-AC-02

> - **PRG-AC-02:** Progress accepts only integer values from 0 to 100.

#### PRG-AC-05

> - **PRG-AC-05:** Optional Note accepts up to 500 characters.

#### PRG-AC-06

> - **PRG-AC-06:** Progress can increase or decrease.

#### PRG-AC-08

> - **PRG-AC-08:** Saving an unchanged value is disabled and creates no Event.

#### PRG-AC-12

> - **PRG-AC-12:** Every successful Progress change creates exactly one Progress Event.

#### PRG-AC-13

> - **PRG-AC-13:** Event stores Previous %, New %, timestamp and optional Note.

#### PRG-AC-14

> - **PRG-AC-14:** Event timestamp is assigned by Backend at save time.

#### PRG-AC-15

> - **PRG-AC-15:** Backdating Progress Events is not supported.

#### PRG-AC-17

> - **PRG-AC-17:** Corrections create new Events rather than modifying historical Events.

#### PRG-AC-21

> - **PRG-AC-21:** Progress = 100% does not automatically complete a Goal.

#### PRG-AC-22

> - **PRG-AC-22:** Active Goal at 100% can decrease Progress.

#### PRG-AC-35

> - **PRG-AC-35:** Goal Progress update and Event creation are atomic.

#### PRG-AC-36

> - **PRG-AC-36:** A stale concurrent Save is rejected without overwriting newer Progress.

#### PRG-AC-39

> - **PRG-AC-39:** Backend enforces Workspace authorization and Goal lifecycle restrictions.

#### PRG-AC-40

> - **PRG-AC-40:** Failed transactions do not leave orphan Events or inconsistent Goal Progress.

#### §8 Approved constraints

> - NestJS is authoritative for progress validation, authorization, lifecycle restrictions, event timestamps, weekly-finalization checks and concurrency.
> - Goal progress and its new Progress Event are persisted in **one database transaction**.
> - The event's `previousProgress` must match the actual prior persisted Goal progress in that transaction.
> - Reject stale writes rather than silently overwriting a concurrent update.
> - All Events are append-only and independent of Contribution mutations.

#### §8 Implementation recommendations

> - Take the Event timestamp from the server inside the transaction that also checks that its week is open.
> - Define database-level constraints for progress bounds and appropriate indexes for `(goalId, timestamp, id)`.

#### §10 item 1

> 1. Exact REST endpoint naming and OpenAPI request/response contracts.

#### §10 item 4

> 4. Server error codes and user-facing wording for lifecycle/finalization/conflict cases (format: ADR-008).

#### §10 item 6

> 6. Indexing and transaction/isolation strategy for high-concurrency writes and weekly finalization.

### docs/adr/ADR-004-shared-validation-vectors.md

#### Decision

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

#### Decision — instants

> - **Instants** (a moment: created, expires, next attempt): PostgreSQL `timestamptz`
>   (`@db.Timestamptz(3)` in Prisma), JavaScript `Date` in code, ISO 8601 UTC with milliseconds and
>   `Z` on the wire (`2026-11-12T16:19:01.000Z`). All arithmetic and comparisons are in UTC.

#### Decision — "now"

> - **"Now"** comes from an injectable `Clock` port (`now(): Date`) in `src/common/`; domain and
>   application code never call `new Date()` / `Date.now()` directly, so tests control time. The
>   first story that needs it adds it.

### docs/adr/ADR-008-api-error-format.md

#### Decision — status to code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

#### Decision — mapping

> - **Mapping:** one global exception filter in `src/common/` renders `ApiError`. Domain errors are
>   plain classes carrying a `code`; the presentation layer maps them to a status. Unknown errors
>   become `500 internal_error` and are logged per ADR-007 with the error, never the request body.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — ownership column

> - **Ownership column.** Every table that holds Workspace data carries `workspace_id uuid NOT NULL`
>   with a foreign key to `app.workspaces` — child tables too (a Goal, a Contribution, a Progress
>   Event, a plan version, a Reflection), not only the root of an aggregate. A child's
>   `workspace_id` equals its parent's; where both tables belong to one module this is enforced by a
>   composite foreign key `(parent_id, workspace_id)`. Indexes and unique constraints that scope by
>   Workspace start with `workspace_id`.

#### Decision — a single resource by ID

> - **A single resource by ID** is loaded by ID, then checked:
>   1. no row → `404 <resource>_not_found`;
>   2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
>   3. otherwise the use case continues.
>   The check is one shared application helper used by every module's use cases, so the order and
>   the codes cannot differ between modules. A write uses the same load-then-check inside its
>   transaction before it changes anything.

#### Decision — tests

> - **Tests.** Every module has an integration or e2e test that reads and mutates each of its
>   resources as a user of another Workspace and expects `403`, and lists them and expects an empty
>   result.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — column

> - **Column.** A resource the user edits and that an epic protects against stale writes has
>   `version integer NOT NULL DEFAULT 1`. In MVP: Project, Goal, Contribution (added by the owner
>   on 2026-12-07: Edit Contribution carries `version`; Delete does not), the Weekly Plan of a
>   week, the Reflection draft of a week. A Goal has one `version` for its metadata, status, archive flag and
>   progress.

#### Decision — write

> - **Write.** A request that changes field values (edit a Project or Goal, update progress, save a
>   plan, autosave a draft) carries the `version` the client read (required integer ≥ 1). The
>   adapter writes with a conditional statement in the use case's transaction —
>   `UPDATE … SET …, version = version + 1 WHERE id = $1 AND version = $2` — and zero rows means the
>   write is stale (api-patterns §1, conditional write).

#### Decision — refusal

> - **Refusal.** A stale write is `409 stale_write` in the ADR-008 format, with no `fieldErrors`
>   and no copy of the current state. The client reads the resource again and shows the conflict.
>   Where an epic requires the conflict to show the current value (EPIC-05 PRG-AC-37) the web
>   layer satisfies it by that re-read; the save stays blocked until it completes.

### docs/adr/ADR-014-weeks-module.md

#### Contract — the week containing an instant

> | the week containing an instant              | Progress Event timestamp → week; "current week"; "today"                             |

#### Contract — assert open

> | assert that the given weeks are open        | Every mutation of week-owned data; takes the lock described below                    |

#### Finalized state and the lock

> - A mutation of week-owned data calls "assert open" for every week it touches (both weeks of a
>   cross-week Contribution edit) before changing anything. The call ensures the row exists and
>   takes a shared row lock on it; a finalized week raises the module's error, which the caller
>   maps to its own `409` code (EPIC-04 "Week finalized").

#### Lock order

> - Lock order, to avoid deadlocks: week rows first, in ascending `week_start`, then the module's
>   own rows. This extends api-patterns §1.

### docs/adr/ADR-016-idempotent-mutations.md

#### Decision §1 — edits

> A repeated edit is handled by ADR-012. If the first attempt was applied, the repeat is
> `409 stale_write`; the client re-reads the resource and sees the change. Nothing is applied twice.

#### Consequences — progress

> - A Progress update needs no key: it carries the Goal's `version`, and an unchanged value cannot
>   be saved (BR-016).

### docs/adr/ADR-017-date-library.md

#### Decision — other modules

> - **Other modules** do no timezone arithmetic. They ask the `weeks` contract (ADR-014). Adding
>   or subtracting a fixed duration from an instant in UTC (a token expiry, a cooldown) is not
>   timezone arithmetic and stays plain `Date` code.

### docs/stories/epic-05/decisions.md

#### D-05-01 (item 2)

> 2. **Update a Goal's progress** (US-05-02-api, `risk: high`) adds the Progress Event table and
>    the one transaction: the `weeks` lock on the week of the Event's server timestamp, the
>    `projects` `lockOfChild`, the Goal's conditional write on `version` and the Event insert
>    (epic §8, PRG-AC-35, ADR-012, ADR-014). It writes the shared vectors (ADR-004).

#### D-05-01 (item 3)

> 3. The refusals — Completed, Archived Goal, Archived Project, a finalized week (C14), their
>    order and the archive race of EPIC-02 §13.7 (D-02-02) — are their own story, risk
>    `normal` (US-05-03-api), on the locks the write already takes.

#### D-05-02

> EPIC-05 keeps what makes it computable: every
> Event stores its previous and new value and a server timestamp, and Events are never changed
> (US-05-02-api, US-05-05-api).

#### D-05-05

> - **Decision:** The Progress Note follows the Contribution Note rules as coded (D-04-22): trimmed
>   at the ends only, inner text and line breaks kept, no NFC, empty after trim = no Note, at most
>   500 UTF-16 units counted after trim, any `\p{Cc}` except tab, LF and CR refused
>   (`control_characters`). Its vectors are a new progress set (percentage + `note`, naming
>   BR-016/BR-017) whose `note` entries equal `contributionVectors.note`.

#### D-05-07

> - **Decision:** "The week containing an instant" returns the local Monday of the instant in the
>   timezone of the entry that owns it (D-03-33), and that owning timezone. For a history of Kyiv
>   from 2026-10-26 and New York from 2026-11-02, `2026-11-02T02:00Z` is week 2026-11-02 with
>   `Europe/Kyiv`: the same week as `currentWeek` at that instant. The returned timezone differs
>   from the week's fixed timezone (ADR-014 "greatest ≤ W") only inside that gap; everywhere else
>   they are equal. US-05-02-api locks the returned week; US-05-04-api shows the Event in the
>   returned timezone.

#### D-05-08

> It is not fixed in this epic (SPEC_REVIEW F4 of
> US-05-01-api): nothing writes a second entry before EPIC-09, and `weeks` only reads the history.
> The story that writes the entry must never write one whose start has already passed.

## Existing code

| What | Where | Use |
| --- | --- | --- |
| `WeekCalendar.weeksOfInstants(workspaceId, instants, tx)` → `WeekRef[]` (dependency, US-05-01-api spec) | `weeks/contracts` | the week of the Event's timestamp; lock **its** `weekStart` (D-05-07), not `weekOf`; throws plain `Error` (500) with no owning entry |
| `WeekLock.assertOpen(workspaceId, weekStarts, tx)`, `WeekFinalizedError` | `weeks/contracts`, exported by `WeeksModule` | the week lock (creates the row, `FOR SHARE`); `GoalsModule` imports `WeeksModule` but does not yet provide `WeekLock` to a use case |
| `Clock` | `common/clock.ts`; already provided in `GoalsModule` | the Event timestamp (ADR-006) |
| `ProjectReferences.lockOfChild({ projectId, caller }, tx)` | `projects/contracts` | Project `FOR SHARE`; returns `{ archived }` (refusal is US-05-03-api) |
| `CallerWorkspace.of`, `assertWorkspaceResource` (`resourceType: 'goal'`) | `workspaces/contracts` | Workspace and load-then-check (pattern 08) |
| `UpdateGoal` | `goals/application/update-goal.ts` | template: load-then-check → `lockOfChild` → version compare → conditional write → re-read on `null` |
| `GoalRepository` / `PrismaGoalRepository.transition()` | `goals/application/goal-repository.ts`, `goals/infrastructure/prisma-goal-repository.ts` | template: guarded raw `UPDATE … RETURNING` + history `INSERT` in the same `tx` only when a row came back (pattern 01) |
| `GoalTransition` model | `prisma/schema.prisma` | child-table template: `workspace_id`, composite FK `(goal_id, workspace_id)` → `goals(id, workspace_id)` (`goals_id_workspace_id_key` exists), `Timestamptz(3)`, `@@index([goalId, occurredAt])` |
| `goals_progress_check` (`progress BETWEEN 0 AND 100`) | migration `20261202215027_add_goals` | exists; the Event table adds its own CHECKs |
| `GoalStaleWriteError` → `409 stale_write`; `GoalIdParamDto`; `GoalDetailsResponseDto` (has `progress`, `version`) | `goals/domain/errors.ts`, `goals/presentation/` | reuse |
| `UpdateGoalRequestDto.version`: `@IsInt @Min(1) @Max(2147483647)` | `goals/presentation/update-goal.request.dto.ts` | same bounds (pattern 01) |
| `trimToNull`, `NoControlCharactersExceptTabAndLineBreaks`, `MaxUtf16Length` | `common/text-fields.ts`, `common/utf16-length.ts` | the Contribution Note's decorators (D-04-22), if D-05-05 says "as the Contribution Note" |
| `NumberVectorSet`, `NormalizedVectorSet`, `contributionVectors.note` | `packages/shared/src/validation-vectors/contribution.ts`, `stored-name.ts` | shape for the new progress set |
| Controller route styles | `goals.controller.ts`: `PATCH /goals/:id` (edit with `version`), `POST /goals/:id/<verb>` `@HttpCode(200)` (transitions) | precedents for §10 item 1 |
| `ContributionGate` | `contributions/application/contribution-gate.ts` | precedent of week lock → Project → Goal in one `tx` (D-04-12) |
| e2e and fixtures | `test/goals-update.e2e-spec.ts`, `test/support/project-fixtures.ts` (`createUserWithWorkspace`, UTC entry) | test patterns |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Which module and where? | `goals` owns the progress value and Progress Events; no workflow (single module plus contracts) | module map; D-05-01 |
| R2 | Can `previousProgress` come from the unlocked load? | Yes: one `version` covers progress, so a conditional write that matches the loaded `version` proves the loaded progress is the persisted prior value | ADR-012 Column/Write; epic §8 |
| R3 | Does a repeat need a `requestId`? | No: `version` makes it safe | ADR-016 §1, Consequences |
| R4 | Extra fields or a client timestamp? | `forbidNonWhitelisted` answers `400 validation_failed` (`whitelist_validation`); the timestamp is only the `Clock`'s | pattern 07; PRG-AC-14/15 |
| R5 | A JSON string `"50"`, `null`, a missing field? | `enableImplicitConversion: false` + `@IsInt` refuses them; these are DTO transport cases, not vector entries (as the Contribution set's comment says) | pattern 07; `contribution.ts` |
| R6 | Where does the vector set live? | a new `packages/shared/src/validation-vectors/<set>.ts`, exported from the subpath, comment naming BR-016/BR-017, written at TEST_FIRST | ADR-004 |
| R7 | Store the week or timezone on the Event? | No: the week is computed on read with `weeksOfInstants` (US-05-04-api); the Event stores previous, new, Note, timestamp | D-05-02, D-05-07, US-05-01-api spec |
| R8 | Index shape? | `(goal_id, <timestamp> DESC, id DESC)` for the newest-first history; starting with `goal_id` follows `goal_transitions`; ADR-011's `workspace_id`-first rule is for Workspace-scoped lists | epic §8; schema |
| R9 | Is the Note logged? | Never: logs carry IDs only, never request bodies | ADR-007; NFR-004 |
| R10 | How is AC-5's rollback proven? | int test injecting the failure into the real adapter's Event insert after the Goal write; Goal row and Events deep-equal their snapshot | pattern 03 |
| R11 | 403 test? | int or e2e that mutates a Goal of another Workspace → `403`, nothing written | ADR-011 Tests |
| R12 | Lifecycle, archive and finalized-week refusals? | not in this story (US-05-03-api); here `WeekFinalizedError` and `lockOfChild`'s `archived` are not mapped yet | D-05-01 items 2–3; story Notes |

## Questions for the human

### Q1 [validation] — blocking: how the Progress Note is stored (D-05-05)

- **Question:** BR-017 and PRG-AC-05 say only "optional, ≤500". Store as typed, or as the
  Contribution Note (D-04-22, as coded: trimmed at the ends, inner text and line breaks kept, no
  NFC, empty after trim = no Note, 500 UTF-16 units after trim, any `\p{Cc}` except tab/LF/CR
  refused with `control_characters`)? And are its vectors a new set or a reuse of
  `contributionVectors.note`?
- **Why it matters:** the DTO decorators, the stored value, the vector set the web imports
  (US-05-06-web), and the 400 cases of AC-2.
- **Recommended:** the D-04-22 rules including the `\p{Cc}` refusal, so both 500-character Notes
  behave alike; a new progress set (`progress` numbers + `note`) whose `note` entries equal the
  Contribution ones, so each rule names its own BR.

### Q2 [authz] — blocking: does 404/403 come before the week lock?

- **Question:** `assertOpen` creates the `app.weeks` row. If the week lock runs first (as in
  `ContributionGate`), a request for a missing or foreign Goal still writes a week row, while AC-5
  says "nothing is written" and ADR-011 checks "before it changes anything". Order: Workspace →
  unlocked Goal load + `assertWorkspaceResource` → `Clock` → `weeksOfInstants` → `assertOpen` →
  `lockOfChild` → conditional Goal write → Event insert?
- **Why it matters:** the use case order, the AC-5 test (no week row for 404/403), and the lock
  order (weeks → Project → Goal) shared with Contributions.
- **Recommended:** yes, this order; the unlocked load takes no lock, so ADR-014's lock order
  holds (same as `GoalReferences`, pattern 08).

### Q3 [errors] — unchanged value: status, and order against a stale `version`

- **Question:** BR-016 refuses an unchanged value; the code name is the spec's (§10 item 4).
  Is it `422` (ADR-008: a business rule refusing a valid request) or `409` (a conflict with the
  current state, as `goal_progress_below_100`)? When the `version` is stale too, which wins?
- **Why it matters:** the error contract the web maps, and the test of AC-3 vs AC-4.
- **Recommended:** `422`; stale wins (`409 stale_write`), since "unchanged" is relative to a value
  the client no longer has; a repeat after success is always stale, so `422` never answers a
  repeat (ADR-016 §1).

### Q4 [scope] — the Goal state until US-05-03-api

- **Question:** Does this story's conditional write guard only `id` + `version`, leaving every
  lifecycle refusal (and the `week_finalized` mapping, now a `500`) to US-05-03-api, or does it
  already guard `status = 'active' AND archived_at IS NULL`?
- **Why it matters:** what a Completed or archived Goal with a current `version` gets between the
  two stories (same epic branch, merged together).
- **Recommended:** `id` + `version` only, as D-05-01 splits it; US-05-03-api adds the guards and
  their order.

### Q5 [response] — what the success answer carries

- **Question:** AC-1: "the answer carries the Goal's new progress and `version`". Return
  `GoalDetailsResponseDto` with `200` (as Complete, Reopen, Edit), or also the new Event (`201`)?
- **Why it matters:** OpenAPI and the web update; History is a TanStack list invalidated after
  the mutation (ADR-019), so the Event need not be returned.
- **Recommended:** `200` with `GoalDetailsResponseDto`, no Event.

### Q6 [data] — a CHECK that the Event changes the value

- **Question:** Besides the 0–100 CHECKs on both values, add `CHECK (new <> previous)` to the
  Event table?
- **Why it matters:** a defensive guard of epic §2.2 "No Event is created for unchanged values".
- **Recommended:** yes; it costs one line of migration and one int test.

## Needs an ADR

None.

## Drift

None.
