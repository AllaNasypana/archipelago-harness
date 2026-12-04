---
artifact_type: context
story: US-03-11-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-04T10:19:05Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-11-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 441aca804ab4 }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: a9dd6f552ed6 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: 876a4643c716 }
  - { path: apps/api/docs/patterns/06-persistence-logging.md, commit: b3a60a5069d8 }
  - { path: docs/architecture/module-map.md, commit: ca319d638b02 }
---

# US-03-11-api — Context

## Story in one line

Create the `weeks` module (ADR-014, first slice per D-03-03): a per-Workspace timezone history
`(workspace_id, time_zone, effective_from_week)`, its first entry written by both registration
paths in their Unit of Work, a backfill of one entry per existing Workspace, and one contract
operation — "today" for a Workspace as a `YYYY-MM-DD` string — computed with `temporal-polyfill`
inside `modules/weeks/domain/` only. Consumer: US-03-12-api (Overdue, FR-021).

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.
> - **Rule (cont.):** The profile timezone is auto-detected from the browser at registration (fallback UTC) and editable in Settings.
> - **Rule (cont., D22):** A week's timezone is fixed when the week starts (its Monday 00:00). Until then a future week follows the profile timezone, also when a plan for it is already confirmed; the plan stays attached to the same Monday date. A week without any record has the timezone that was in effect when it started.

#### BR-001

> - **Rule:** Registration (email or Google) creates User, personal Workspace, OWNER Membership (plus the Google identity on the Google path) and an outbox event in one transaction; email is sent only after commit. A post-commit session failure must not re-create the account.

#### A2

> - `A2 (S8 D03):` "User's first week of app use" = the calendar week (in the registration timezone) containing account creation.

#### FR-008 — description and timezone ACs

> - **Description:** View/edit Full Name and Timezone; timezone drives week boundaries and "today".

> - Given a new registration, then the timezone is pre-set from the browser (UTC if unavailable).
> - Given a timezone change, when saved, then it applies from the next calendar week; past and current weeks keep their timezone.

#### FR-021

> - **Acceptance criteria:** Given an Active, non-archived Goal with Deadline before today, then "Overdue" is shown without changing status; Completed or Archived Goals never show it.

#### FR-046 — first AC

> - Given the user re-enters their password and explicitly confirms, when Delete Account is submitted, then the User, Workspace and all Projects, Goals, Contributions, Progress Events, plans and Reflections are permanently deleted and all sessions are revoked.

#### D22

> - **Decision:** D22 — A week's timezone is fixed at its Monday 00:00; a future week follows the profile timezone until then, a confirmed plan stays keyed by its Monday date. Affects BR-018, FR-008, EPIC-04, EPIC-06.

### docs/epics/EPIC-03_Goals_Management.md

#### §2.5 Overdue

> - The Overdue indicator is shown only for Active, non-archived Goals whose Deadline is before today in the profile timezone; Completed and Archived Goals never show it (D13).

#### §7 Overdue and "today"

> - **Overdue and "today":** the Overdue indicator (§2.5) compares the Deadline with today in the profile timezone. "Today" comes from the `weeks` module contract (ADR-014), which owns timezone arithmetic; the story that shows Overdue depends on the first slice of that module, so the backlog orders it accordingly.

### docs/adr/ADR-014-weeks-module.md

#### Ownership

> `apps/api/src/modules/weeks/` owns three things and nothing else: the timezone that applies to
> each week, the identity and boundaries of a week, and whether a week is finalized. It depends on
> no other domain module. `contributions`, `goals` (progress), `focus`, `analytics` and
> `reflections` depend on its `contracts/`; it never imports them.

#### Timezone per week

> - The module stores the Workspace's timezone history: `(workspace_id, time_zone,
effective_from_week)` where `effective_from_week` is a local Monday (`date`, ADR-006).
> - Registration writes the first entry, effective from the registration week (REG-05, A2). The
>   registration workflow calls the `weeks` contract in its Unit of Work. The EPIC-04 story that
>   introduces the module backfills one entry per existing Workspace from `users.time_zone`.
> - A profile timezone change (FR-008, EPIC-09) writes an entry effective from the **next** week's
>   Monday, replacing an entry already scheduled for that week. Past and current weeks are not
>   touched.
> - The timezone of week `W` is the entry with the greatest `effective_from_week` ≤ `W`. This is
>   D22 without a scheduled job: a week that has started can no longer be affected by a change, a
>   future week follows the latest change made before it starts, and a week with no record of any
>   kind still has a defined timezone.
> - "Today" for a Workspace is the current instant (`Clock`) in the timezone of the week that
>   contains it.

#### Contract — use inside the caller's transaction

> Other modules use only these operations, inside their own transaction:

> | the week containing an instant | Progress Event timestamp → week; "current week"; "today" |

#### Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

#### Consequences — registration, Workspace key, deletion

> - The registration workflow gains one contract call; EPIC-01 behaviour does not change.

> - The timezone history is keyed by Workspace because all week data is Workspace-scoped
>   (ADR-011) and a Workspace has one member in MVP. Shared workspaces need a decision on whose
>   timezone defines a shared week; the table does not prevent either answer.
> - Account deletion (FR-046) removes the module's rows by `workspace_id`.

### docs/adr/ADR-017-date-library.md

#### Decision

> **Option A, used only inside the `weeks` module of `apps/api`.**

> - **Dependency.** `temporal-polyfill` is added to `apps/api` by the story that creates `weeks`,
>   not before (AGENTS.md §5). It is imported explicitly (`import { Temporal } from
'temporal-polyfill'`); the global object is not patched. _(detail)_
> - **Boundary.** Only `modules/weeks/domain/` imports it. It is plain TypeScript with no
>   framework, so the domain rule of AGENTS.md §3.8 holds. No `Temporal` type appears in the
>   module's `contracts/`, in a DTO, in Prisma code or in another module: across the boundary a
>   calendar date is a `YYYY-MM-DD` string, an instant is a `Date`, a timezone is an IANA name
>   (ADR-006).
> - **Other modules** do no timezone arithmetic. They ask the `weeks` contract (ADR-014). Adding
>   or subtracting a fixed duration from an instant in UTC (a token expiry, a cooldown) is not
>   timezone arithmetic and stays plain `Date` code.

> - **"Now"** still comes from the `Clock` port; the module converts `clock.now()` and never calls
>   `Temporal.Now`.
> - **Daylight saving.** _(detail)_ A week starts at the first instant of its Monday in the week's
>   timezone — `PlainDate.toZonedDateTime(timeZone)`, which is the start of the day even where
>   00:00 does not exist on that date. A week is therefore not always 168 hours long; nothing may
>   assume it is. Where a wall-clock time must be resolved, the default `compatible` rule is used.
> - **Timezone data** comes from the runtime's ICU through `Intl`, the same source that validates
>   a timezone name at registration (`resolveTimeZone`), so a name accepted there is always usable
>   here. It is updated with Node. _(detail)_
> - **Tests.** The module's unit tests cover, with a fake `Clock`: a week across the spring and the
>   autumn clock change in `Europe/Kyiv`, a timezone west and east of UTC around Monday midnight,
>   `UTC`, and a zone with a non-hour offset.

#### Consequences — lint rule

> - A lint rule that forbids the import outside `modules/weeks/` is added with the dependency.

### docs/adr/ADR-006-date-time-handling.md

#### Calendar dates

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
>   name (e.g. `Europe/Kyiv`) is stored next to it.

#### "Now"

> - **"Now"** comes from an injectable `Clock` port (`now(): Date`) in `src/common/`; domain and
>   application code never call `new Date()` / `Date.now()` directly, so tests control time. The
>   first story that needs it adds it.

### docs/adr/ADR-005-id-strategy.md

#### Primary key

> - Every `app` table's primary key is `id uuid` with default `uuidv7()`; in Prisma:
>   `id String @id @default(dbgenerated("uuidv7()")) @db.Uuid`.

### docs/adr/ADR-011-workspace-scoping.md

#### Ownership column

> - **Ownership column.** Every table that holds Workspace data carries `workspace_id uuid NOT NULL`
>   with a foreign key to `app.workspaces` — child tables too (a Goal, a Contribution, a Progress
>   Event, a plan version, a Reflection), not only the root of an aggregate. A child's
>   `workspace_id` equals its parent's; where both tables belong to one module this is enforced by a
>   composite foreign key `(parent_id, workspace_id)`. Indexes and unique constraints that scope by
>   Workspace start with `workspace_id`.

### docs/stories/epic-03/decisions.md

#### D-03-03

> - **Decision:** FR-021 (Phase EPIC-03) needs "today" in the profile timezone, which only the
>   `weeks` contract may compute (ADR-014, ADR-017, epic §7). ADR-014 leaves the choice to the
>   backlog. This epic slices the first part of `weeks` (US-03-11-api): the timezone history per
>   Workspace, its first entry at registration, the backfill for existing Workspaces from the
>   account timezone, and the "today" contract; then Overdue (US-03-12-api, US-03-12-web). Week rows,
>   the finalized state, the lock and the other contract operations stay with EPIC-04's first
>   story. The core Goal stories do not wait for it. The alternative was to order Overdue after
>   EPIC-04's `weeks` story and leave FR-021 (a Could) to EPIC-04's backlog.

> - **Hands off to:** EPIC-04 (the `weeks` module, its timezone history and "today" exist; the
>   backfill is done; EPIC-04 adds week rows, the finalized state, the lock and the other
>   operations of ADR-014)

No other `decisions.md` entry names this story or the `weeks` module.

## Existing code

| What                                                                                                                                                                    | Where                                                                                                  | Use                                                                                                                                                                                                                |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Email registration use case; `unitOfWork.run` creates account, `createPersonal`, outbox event; `now = clock.now()` before the UoW                                       | `apps/api/src/workflows/registration/register-account.ts`                                              | add the `weeks` call inside the same `run` (AC-1)                                                                                                                                                                  |
| Google path; only the **create** branch (not `signInKnown`/`link`) provisions a Workspace, `now` from `Clock`                                                           | `apps/api/src/workflows/registration/continue-with-google.ts`                                          | add the same call in the create branch only                                                                                                                                                                        |
| Workflow module wiring (`provide(...)`, `Clock` → `SystemClock`)                                                                                                        | `apps/api/src/workflows/registration/registration.module.ts`                                           | import the new `WeeksModule`, inject its contract                                                                                                                                                                  |
| `PersonalWorkspaces.createPersonal(userId, tx)` → `{ workspaceId }`                                                                                                     | `apps/api/src/modules/workspaces/application/personal-workspaces.ts`                                   | source of `workspaceId` for the first entry                                                                                                                                                                        |
| `resolveTimeZone(value: unknown): string` — IANA name if `Intl` accepts it, else `UTC`                                                                                  | `apps/api/src/modules/identity/domain/time-zone.ts`                                                    | called inside `identity` (`account-registration.ts:97`, `google-sign-in.ts:159`); **not exported** through `identity/contracts`, and `RegisteredAccount` / the Google `create` result carry no `timeZone` (see Q4) |
| `users.time_zone` NOT NULL; migration `20261118211533_add_registration_workspaces` set every pre-existing row to `'UTC'`                                                | `apps/api/prisma/schema.prisma`, that migration                                                        | backfill source (AC-2); FR-008 change not delivered, so it is still the registration timezone                                                                                                                      |
| `users.created_at`, `workspaces.created_at`, `memberships.created_at` are DB `now()` defaults; `users.terms_accepted_at` = workflow `now` (null for rows older than A1) | `apps/api/prisma/schema.prisma`                                                                        | candidate instants for "registration week" in the backfill (Q1)                                                                                                                                                    |
| `Workspace` model with schema-only back-relations (`projects`, `goals`, `goalTransitions`)                                                                              | `apps/api/prisma/schema.prisma`                                                                        | precedent for the new table's FK to `workspaces` (pattern 06)                                                                                                                                                      |
| `Clock` / `SystemClock`                                                                                                                                                 | `apps/api/src/common/clock.ts`                                                                         | "now" for "today" (ADR-006, ADR-017)                                                                                                                                                                               |
| `UnitOfWork`, `TransactionContext`                                                                                                                                      | `apps/api/src/common/unit-of-work.ts`                                                                  | contract methods take the caller's `tx` (ADR-014 Contract)                                                                                                                                                         |
| `date` column read/write in raw SQL only (`::date`, `to_char`)                                                                                                          | pattern 06, e.g. `modules/goals` deadline adapter                                                      | `effective_from_week`                                                                                                                                                                                              |
| Backfill migration precedent (`ADD`, `UPDATE`, `SET NOT NULL`) with an int test running the committed `migration.sql` on a `TEMP` table                                 | `prisma/migrations/20261114200000_add_identity_users_full_name/`, pattern 06                           | AC-2 test approach                                                                                                                                                                                                 |
| Registration atomicity int tests                                                                                                                                        | `apps/api/src/workflows/registration/register-account.int-spec.ts`, `continue-with-google.int-spec.ts` | extend for AC-1 (entry written / rolled back with the account)                                                                                                                                                     |
| Registration e2e                                                                                                                                                        | `apps/api/test/auth-register.e2e-spec.ts`, `auth-google-sign-in.e2e-spec.ts`                           | may assert the row exists after `201`                                                                                                                                                                              |
| `cleanIdentity()` deletes memberships, then workspaces of tracked users; sibling tables guarded by `tableExists(...)`                                                   | `apps/api/test/support/identity-fixtures.ts:348`                                                       | must delete the new rows before `workspaces`, else an `ON DELETE RESTRICT` FK breaks every e2e cleanup                                                                                                             |
| oxlint config, no `overrides` yet; installed schema supports `overrides` and `no-restricted-imports`                                                                    | `apps/api/.oxlintrc.json`, `apps/api/node_modules/oxlint/configuration_schema.json`                    | the AC-4 lint rule                                                                                                                                                                                                 |
| Empty placeholder modules (`analytics`, `contributions`, `focus`, `reflections`); no `weeks/` directory yet                                                             | `apps/api/src/modules/`                                                                                | `weeks` is created with `contracts/`, `application/`, `domain/`, `infrastructure/` (no `presentation/`: no endpoint)                                                                                               |
| `temporal-polyfill` not in `pnpm-lock.yaml`; Node pinned `24` (`.nvmrc`, `engines >=24`)                                                                                | repo root                                                                                              | plan pins the exact version (root AGENTS.md §2)                                                                                                                                                                    |

## Answered by the repository

| #   | Question                                                              | Answer                                                                                                                                                                                                                                                            | Source                                     |
| --- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| R1  | Does the story add an HTTP endpoint or OpenAPI change?                | No. Only a module contract; Overdue (US-03-12-api) consumes it. No generated-client change.                                                                                                                                                                       | story AC-3, AC-5; ADR-014 Web              |
| R2  | Does "today" take a Workspace ID from a request?                      | No. The caller resolves its Workspace (`CallerWorkspace`, ADR-011) and passes `workspaceId` and `tx`; `weeks` has no by-ID resource, so ADR-011's cross-Workspace `403` test has no subject here.                                                                 | ADR-011, ADR-014 Contract                  |
| R3  | Contract types across the boundary?                                   | `workspaceId: string`, `tx: TransactionContext`, result `YYYY-MM-DD` string; timezone an IANA string; instant a `Date`. No `Temporal` type.                                                                                                                       | ADR-017 Boundary, ADR-006                  |
| R4  | Table shape?                                                          | `id uuid` PK `uuidv7()`; `workspace_id uuid NOT NULL` FK → `app.workspaces` `ON DELETE RESTRICT`; `time_zone`; `effective_from_week date`; unique starting with `workspace_id` (`(workspace_id, effective_from_week)`); snake_case `@@map`. Names are the spec's. | ADR-005, ADR-011, ADR-014, pattern 06      |
| R5  | Which registration paths write the entry?                             | Email registration and the Google **create** branch; a Google sign-in or link of an existing account writes nothing.                                                                                                                                              | BR-001, ADR-014, `continue-with-google.ts` |
| R6  | Does a failure after the entry roll it back?                          | Yes: same `unitOfWork.run`, original error rethrown.                                                                                                                                                                                                              | pattern 01, BR-001                         |
| R7  | Which instant gives the registration week for a new account?          | The workflow's `clock.now()` (already shared by account, session, terms) in the resolved timezone.                                                                                                                                                                | ADR-006, ADR-014, A2                       |
| R8  | May `weeks` read `users` or `memberships` at runtime?                 | No: it depends on no domain module. (Backfill: Q1.)                                                                                                                                                                                                               | ADR-014 Ownership                          |
| R9  | Where do `temporal-polyfill` imports live, and is the global patched? | Only `modules/weeks/domain/`; explicit `import { Temporal } from 'temporal-polyfill'`; no global patch; no `Temporal.Now`.                                                                                                                                        | ADR-017                                    |
| R10 | Week start where Monday 00:00 does not exist?                         | `PlainDate.toZonedDateTime(timeZone)` (start of day); no 168-hour assumption; `compatible` disambiguation.                                                                                                                                                        | ADR-017 Daylight saving                    |
| R11 | Required unit-test cases for AC-3?                                    | Fake `Clock`; Kyiv spring and autumn change; west and east of UTC around Monday midnight; `UTC`; a non-hour-offset zone.                                                                                                                                          | ADR-017 Tests, story AC-3                  |
| R12 | Profile timezone change?                                              | Not in this story (FR-008 change is EPIC-09).                                                                                                                                                                                                                     | story Notes, ADR-014                       |
| R13 | Account deletion of the new rows?                                     | Not in this story; EPIC-09 deletes by `workspace_id`. FK `RESTRICT` makes it explicit.                                                                                                                                                                            | ADR-014 Consequences, FR-046               |
| R14 | Logging?                                                              | No new log call is needed; if one is added, pattern 06 / ADR-007 apply (IDs only, never the timezone with a user).                                                                                                                                                | ADR-007                                    |
| R15 | Test levels?                                                          | Domain arithmetic: unit (`*.spec.ts`, no DB). Adapter, registration UoW, backfill migration: `*.int-spec.ts`.                                                                                                                                                     | pattern 03                                 |

## Questions for the human

### Q1 [data] — How the backfill is done — blocking

- **Question:** ADR-014 and D-03-03 require one entry per existing Workspace from
  `users.time_zone`, effective from its registration week (story AC-2). Pattern 06's only backfill
  mechanism is SQL in `migration.sql`, where the local Monday means
  `date_trunc('week', <instant> AT TIME ZONE u.time_zone)::date`. That is the SQL timezone
  arithmetic ADR-017 Option D rejected for the rule, uses PostgreSQL's tzdata instead of Node's ICU
  (ADR-017 Timezone data), and reads `users` ⋈ `memberships` (OWNER) of other modules. Which way?
  - (a) A one-off SQL data migration with the `date_trunc … AT TIME ZONE` expression, treated as an
    accepted one-time exception to ADR-017; an int test runs the committed SQL and compares it with
    the domain function on DST-edge instants; a name PostgreSQL does not know fails the migration
    loudly.
  - (b) An application-side one-off (a script / startup task in `weeks` using the domain function),
    which needs a way to read `users` without depending on `identity`.
  - (c) A SQL migration that stores a conservative early Monday (e.g. the UTC week of the instant
    minus one week) so no ICU/tzdata difference can leave "today" without an entry.
  - **Also:** which instant is "registration" for existing rows — `users.created_at` (A2 "account
    creation") or `workspaces.created_at`?
- **Why it matters:** decides the migration, its test, and whether ADR-017 needs a note.
- **Recommended:** (a) with `users.created_at`: the precedent of pattern 06, runs once on the same
  database as the schema change, and every existing name is `'UTC'` or an ICU-accepted IANA name
  that PostgreSQL also ships; the int test proves equality with the domain function.

### Q2 [errors] — No entry for the week that contains "now" — blocking

- **Question:** ADR-014 picks the entry with the greatest `effective_from_week` ≤ `W`. When a
  Workspace has no entry, or "now" falls before its first entry (clock skew, a bad backfill), what
  does "today" do?
  - (a) Throw an invariant-breach error → `500` at the caller, like the `projects` contract's missing
    Project (module map).
  - (b) Fall back to the earliest entry.
  - (c) Fall back to `UTC`.
- **Why it matters:** the domain function's signature, its tests and US-03-12-api's error path.
- **Recommended:** (a): after AC-1 and AC-2 every Workspace has an entry from its registration week,
  so a miss is a defect, not a user state; silently choosing a timezone would hide it.

### Q3 [rules] — Which entry owns the instant at a timezone switch (non-blocking)

- **Question:** With two entries (only EPIC-09 writes a second one), the switch Monday starts at
  different instants in the old and new zones: moving east the two weeks overlap, moving west there
  is a gap. AC-3 says "the timezone of the week that contains it". Settle now or defer?
  - (a) Settle now: the entry whose `effective_from_week` Monday 00:00 **in its own timezone** is
    the latest instant ≤ now wins; unit-tested with two entries both ways.
  - (b) Defer to EPIC-09; this story supports and tests one entry, and the lookup is written so a
    second entry needs no contract change.
- **Why it matters:** the domain function's lookup and its tests.
- **Recommended:** (a): it is the literal reading of BR-018 / D22 (a week's timezone applies from
  its own Monday 00:00), costs one test pair, and EPIC-04 inherits a complete rule.

### Q4 [dependencies] — How the resolved timezone reaches `weeks` at registration (non-blocking)

- **Question:** The workflow has only the raw `command.timeZone: unknown`; `resolveTimeZone` lives
  in `identity/domain/` and its result is not returned.
  - (a) `identity` returns the resolved `timeZone` in `RegisteredAccount` and in the Google
    `create` result; the workflow passes it to `weeks`.
  - (b) The workflow passes the raw value and `weeks` resolves it again (a second copy of REG-05).
- **Why it matters:** which contracts change, and whether the two stored names can differ.
- **Recommended:** (a): one resolution, the same name in `users.time_zone` and the history.

### Q5 [acceptance] — How "`weeks` depends on no domain module" is enforced (non-blocking)

- **Question:** AC-4 names a lint rule for the `temporal-polyfill` import. Is the "no domain
  module" half enforced the same way?
- **Recommended:** yes: the same oxlint `overrides` block with `no-restricted-imports` forbids
  `temporal-polyfill` outside `src/modules/weeks/domain/**` and any import of another
  `src/modules/*` from `src/modules/weeks/**`; a deliberately bad import is shown to fail once
  (recorded in `tests.md`), so no extra test file is needed.

## Needs an ADR

None. ADR-014 and ADR-017 cover the module, the dependency and the boundary; Q1 (a) would be a
one-time exception the owner records in `decisions.md`, not a new convention.

## Drift

- `EPIC-03 §2.5, §7 ("today in the profile timezone")` vs `BR-018, FR-008 ("past and current weeks
keep their timezone")`: BRD wins. "Today" uses the timezone of the week containing now
  (ADR-014), which equals the profile timezone in this slice (one entry per Workspace).
- `ADR-014 ("The EPIC-04 story that introduces the module backfills")` vs `D-03-03`: ADR-014
  Consequences leave the order to the backlog; D-03-03 moves the module start and the backfill to
  this story.
- `docs/architecture/module-map.md` (`weeks` — introduced by EPIC-04) and
  `apps/api/docs/api-patterns.md` §4 ("First needed by EPIC-04, first api story") do not reflect
  D-03-03; both are updated at this story's HUMAN_ACCEPTANCE (module map row → delivered, EPIC-03,
  04; §4 row stays "not implemented" for the lock and finalized state).
- `ADR-017 Consequences ("forbids the import outside modules/weeks/")` vs `ADR-017 Boundary`
  and story AC-4 (`modules/weeks/domain/` only): the stricter Decision bullet wins.
