---
artifact_type: context
story: US-00-41-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-25T18:16:07Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-41-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/api/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/api/docs/api-patterns.md, commit: fa221db7ad01 }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 327695232163 }
  - { path: apps/api/docs/patterns/02-configuration.md, commit: 876a4643c716 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: f50d890b4edd }
  - { path: apps/api/docs/patterns/06-persistence-logging.md, commit: f50d890b4edd }
  - { path: docs/architecture/module-map.md, commit: 93270a2edd5d }
---

# US-00-41-api — Context

## Story in one line

A command for the local databases only that moves everything one account did back by whole weeks, so
that its first week of use, plans, Contributions and Progress Events become a real past week and its
current week is free again. It is a tool, not a product feature: no endpoint, no screen, nothing in
the production build.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-013

> - **Rule:** Not in the future; defaults to Today in the timezone of the current week (the profile timezone, except after a timezone change, which applies from the next week — BR-018); "not in the future" is judged by the same Today; week membership uses that week's fixed timezone.

#### BR-014 — the historical check

> - **Rule:** Current Goal Active (not Completed, not Archived) and current Project Active; target week unfinalized; for dates on/after Goal creation the Goal must have been Active and not archived during part of that date; for dates before Goal creation the historical check is waived (approved exception).

> - **Rule (cont., D23):** The historical check reads only the Goal's own state. The Project must be Active now; periods in which the Project was archived in the past are not checked and no Project archive history is kept for this rule. A Goal archived together with its Project (D43) is itself archived for that period, so after Restore a date that lies wholly inside the period is refused.

#### BR-017

> - **Rule:** Exactly one immutable event per successful change with previous %, new %, server timestamp, optional note ≤500. Events cannot be edited, deleted or backdated (no Effective Date); Contributions never create events; corrections append a new event. Event week = week containing its server timestamp.

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

> - **Rule (cont., D22):** A week's timezone is fixed when the week starts (its Monday 00:00). Until then a future week follows the profile timezone, also when a plan for it is already confirmed; the plan stays attached to the same Monday date. A week without any record has the timezone that was in effect when it started.

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.

> - **Rule (cont., D40):** A plan can be created or changed for the current week and for at most the 4 weeks after it; a later week cannot be planned until it comes within that range. The range moves with the current week (BR-018). Past weeks can be opened without a limit.

#### BR-028

> - **Rule:** Only weeks whose calendar end has passed; all past weeks from the user's first week of use; any order; never automatic; pending weeks never block current work.

> - **Rule (cont., D61):** Contributions dated before the first week of use (BR-014 accepts such dates) stay outside Reflection: they exist and are listed, and their weeks are never reviewed or finalized.

#### BR-029

> - **Rule:** Manual, confirmed, atomic, idempotent, irreversible. Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers. The only exception to immutability is self-service account deletion (FR-046), which removes all of the user's data. Allowed without a plan and/or without Contributions. A change of the data under review — the week's Contributions, its historical Progress or plan state, the Reflection draft revision or the week status — made after the user confirmed and before the finalization is committed invalidates that confirmation and requires re-review (EPIC-08 D32, §7.2, WR-AC-44).

#### Assumption A2

> - `A2 (S8 D03):` "User's first week of app use" = the calendar week (in the registration timezone) containing account creation.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

#### NFR-004

> - **Requirement:** Passwords, tokens (including Google codes and ID tokens), session IDs and reflection text never appear in logs or analytics.

#### NFR-005 — how it is verified

>   - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

### docs/epics/EPIC-08_Weekly_Reflection.md

#### WR-AC-02

> | WR-AC-02 | All past weeks from the user's first week of use can be selected. |

#### §4 — the week and the weeks before the first week of use

> - A week runs from **Monday 00:00 inclusive to the next Monday 00:00 exclusive**, evaluated using the timezone fixed for that week.

> - **Weeks before the first week of use** (BRD D61; D03 is unchanged). Contributions may be dated before the first week of use — Create keeps accepting such dates — and they exist and are listed, but their weeks are outside Reflection: never offered in the overview, never reviewed, never finalized.

### docs/stories/epic-08/decisions.md

#### D-08-04

> - **Decision:** Proposed placement. The browser checks and the manual pass need an account with past
>   weeks that hold a plan, Contributions and progress. The application cannot make one: a new account
>   starts in the current week (A2, D61), a plan is never made for a past week (BR-020) and a progress
>   update is never backdated (BR-017). US-00-41-api adds a command that moves an account's data back
>   by whole weeks, on a local database only, never as an endpoint and never in the production build.
>   `apps/web` calls it and does not write the `app` tables itself (AGENTS.md §3 rule 4). The runbook
>   uses it for past weeks, where earlier passes made their data through the application only
>   (US-07-01-ops AC-4) or by the owner's own SQL; the data are still made through the application
>   first and only then moved. The owner approves that departure with this decision.

#### D-08-01 item 3

>   3. `risk: high` for every api story that spans more than one backend module or writes under the week
>      lock (the D-07-01 precedent), and for US-00-41-api, which writes the data of several modules
>      outside their use cases. `normal` for US-08-11-api (tests only), US-08-12-api (one fact in
>      `focus`) and every web story: none touches sessions, authorization or the BFF token boundary.

### docs/stories/epic-05/decisions.md

#### D-05-08 — one timezone entry before EPIC-09

> nothing writes a second entry before EPIC-09, and `weeks` only reads the history.
>   The story that writes the entry must never write one whose start has already passed.

#### D-05-09

> - **Decision:** Besides the port without an update or delete method (US-05-02-api), the database
>   refuses every `UPDATE` and `DELETE` of a row of `app.goal_progress_events` with an error: a
>   `BEFORE UPDATE OR DELETE` trigger added by US-05-08-api. Test cleanup gets past it only in test
>   support, never in `apps/api/src`; the mechanism is chosen at that story's SPECIFICATION. This
>   supersedes the US-05-02-api `spec.md` Out of scope line "A database rule against UPDATE/DELETE
>   of Events"; that DONE story is not edited.

#### D-05-10

> - **Decision:** The trigger of US-05-08-api is absolute: it refuses every `UPDATE` and `DELETE` of
>   a Progress Event and has no bypass for `apps/api/src`. Self-service account deletion (FR-046,
>   BR-029, epic §2.3 rule 2) is the one product exception to immutability; the EPIC-09
>   account-deletion story chooses how it removes Events and amends D-05-09 ("never in
>   `apps/api/src`") then. EPIC-05 builds no bypass for it.

#### D-05-11

> - **Decision:** The database also refuses `TRUNCATE app.goal_progress_events` with an error: a
>   statement-level `BEFORE TRUNCATE` trigger added by US-05-08-api next to the row trigger of
>   D-05-09. No test cleanup truncates the table; it removes only its own Workspaces' Events.

### docs/adr/ADR-006-date-time-handling.md

#### Decision

> - **Instants** (a moment: created, expires, next attempt): PostgreSQL `timestamptz`
>   (`@db.Timestamptz(3)` in Prisma), JavaScript `Date` in code, ISO 8601 UTC with milliseconds and
>   `Z` on the wire (`2026-11-12T16:19:01.000Z`). All arithmetic and comparisons are in UTC.

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
>   name (e.g. `Europe/Kyiv`) is stored next to it.

> - **"Now"** comes from an injectable `Clock` port (`now(): Date`) in `src/common/`; domain and
>   application code never call `new Date()` / `Date.now()` directly, so tests control time. The
>   first story that needs it adds it.

### docs/adr/ADR-007-logging-format.md

#### Decision — never logged

> - **Never logged** (AGENTS.md §7, NFR-004): passwords, access / refresh tokens, session
>   identifiers, verification / reset tokens, links containing them, OAuth codes and ID tokens,
>   email addresses, names, email bodies, Reflection text, request bodies. Errors from external
>   systems (SMTP, Prisma) are logged by class and code, not by their raw message, because messages
>   can echo input.

### docs/adr/ADR-011-workspace-scoping.md

#### Amendment — one Workspace per transaction; an ALTER after a write

> - **One Workspace per transaction.** The triggers are deferred, so the Workspace row is locked
>   at `COMMIT`, after every lock of ADR-014's order; a transaction that writes rows of two
>   Workspaces is not supported.

> - **EPIC-09.** Account deletion keeps to one Workspace per transaction and runs
>   `SET CONSTRAINTS ALL IMMEDIATE` before any `ALTER` that follows a write (D-05-10, D-05-20).

### docs/adr/ADR-014-weeks-module.md

#### Decision — Ownership

> `apps/api/src/modules/weeks/` owns three things and nothing else: the timezone that applies to
> each week, the identity and boundaries of a week, and whether a week is finalized.

#### Decision — Timezone per week

> - The module stores the Workspace's timezone history: `(workspace_id, time_zone,
>   effective_from_week)` where `effective_from_week` is a local Monday (`date`, ADR-006).

> - The timezone of week `W` is the entry with the greatest `effective_from_week` ≤ `W`. This is
>   D22 without a scheduled job: a week that has started can no longer be affected by a change, a
>   future week follows the latest change made before it starts, and a week with no record of any
>   kind still has a defined timezone.

#### Decision — Finalized state and the lock

> - A week has a row `(workspace_id, week_start)` with `finalized_at` (null while open). The row is
>   created on first use.

> - A mutation of week-owned data calls "assert open" for every week it touches (both weeks of a
>   cross-week Contribution edit) before changing anything. The call ensures the row exists and
>   takes a shared row lock on it; a finalized week raises the module's error, which the caller
>   maps to its own `409` code (EPIC-04 "Week finalized").

> - Lock order, to avoid deadlocks: week rows first, in ascending `week_start`, then the module's
>   own rows. This extends api-patterns §1.

#### Amendment — a week before the first entry

> - **A week before the first entry (D-04-17)** takes the timezone of the Workspace's earliest
>   entry.

### docs/adr/ADR-017-date-library.md

#### Decision — boundary, other modules, daylight saving

> - **Boundary.** Only `modules/weeks/domain/` imports it. It is plain TypeScript with no
>   framework, so the domain rule of AGENTS.md §3.8 holds. No `Temporal` type appears in the
>   module's `contracts/`, in a DTO, in Prisma code or in another module: across the boundary a
>   calendar date is a `YYYY-MM-DD` string, an instant is a `Date`, a timezone is an IANA name
>   (ADR-006).

> - **Other modules** do no timezone arithmetic. They ask the `weeks` contract (ADR-014). Adding
>   or subtracting a fixed duration from an instant in UTC (a token expiry, a cooldown) is not
>   timezone arithmetic and stays plain `Date` code.

> - **Daylight saving.** _(detail)_ A week starts at the first instant of its Monday in the week's
>   timezone — `PlainDate.toZonedDateTime(timeZone)`, which is the start of the day even where
>   00:00 does not exist on that date. A week is therefore not always 168 hours long; nothing may
>   assume it is. Where a wall-clock time must be resolved, the default `compatible` rule is used.

### docs/adr/ADR-021-browser-checks-for-web-stories.md

#### Decision 4

> 4. Delivered by one foundation story (`US-00-<nn>-ops`: the dependency, the config, the seeded
>    sign-in helper _(noted: delivered as `signUp(page)`, a fresh user per test through the register
>    page, no seed — US-00-38-ops, web-patterns §12)_, the `REVIEW` check line in `stage-map.yaml`, the topic in
>    `apps/web/docs/patterns/12-tests.md`), proposed by the next `BACKLOG_SYNC`. Until it is `DONE`
>    the manual checks stay as they are.

## Existing code

Paths under `apps/api/`.

| What | Where | Use |
| --- | --- | --- |
| `deleteProgressEventsOf` | `test/support/identity-fixtures.ts` | the one existing way past the Event trigger: one client, one transaction, `SET CONSTRAINTS ALL IMMEDIATE`, `lock_timeout`, only the named row trigger off, and on again before `COMMIT`. A model for the move |
| `testDatabaseUrl`, `assertTestDatabase`, `TEST_DATABASE_NAME` | `test/support/test-database-url.ts` | the check of the database name that fails closed; `archipelago_test` |
| `parseDatabaseConfig` | `src/infrastructure/database/database-config.ts` | checks user `app_user` and schema `app` only, neither host nor database; its errors never carry the URL |
| `firstWeekOf`, `weekOfInstant`, `timeZoneOfWeek`, `weekContaining` | `src/modules/weeks/domain/week.ts` | how the application reads the moved data; the expectation of the tests |
| `wasEligibleDuring`; `GoalReferences` (`lock`) | `src/modules/goals/domain/goal-activity.ts`, `application/goal-references.ts` | BR-014: reads `goals.created_at` and the transitions |
| `planFullRowsOf`, `contributionFullRowsOf`, `weekRowsOf`, `createUserWithWorkspace`, `weekCaller`, `createE2eApp` | `test/support/` | whole rows before and after (AC-1, AC-3); reads and writes through HTTP after the move (AC-1, AC-2) |
| `workspace-revision-triggers.int-spec.ts` | `src/modules/workspaces/infrastructure/` | model of a test that reads the catalog and fails for a table nobody thought of |
| `signUp(page)`, `dashboardData` | `apps/web/e2e/` | the later caller, not changed here. `signUp` makes a `browser-check-<uuid>@example.test` account and returns nothing |

**What holds the week of an account** (all with `workspace_id`):

| Column | Type | Note |
| --- | --- | --- |
| `workspace_time_zones.effective_from_week` | date, Monday `CHECK` | the earliest entry **is** the first week of use; unique per Workspace |
| `weeks.week_start`, `weekly_plans.week_start` | date, Monday `CHECK` | unique per Workspace |
| `contributions.date` | date | no unique key on it |
| `goal_progress_events.occurred_at` | instant | `UPDATE` refused by trigger |
| `weekly_plan_versions.confirmed_at` | instant | shown in Version History |
| `goals.created_at`, `goals.archived_at`, `goal_transitions.occurred_at`, `projects.created_at`, `projects.archived_at` | instant | not named by AC-1: Q3 |

`weekly_plan_version_goals` and `weekly_plan_goal_positions` hang on their plan and carry no date.

## Answered by the repository

R4, R7 and R8 were tried out on 2026-12-25 (a temporary table, rolled back; scratch files); the rest
is read from the code.

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | What makes a week the first week of use? | Only the earliest timezone entry. `users.created_at` is not read for it | `firstWeekOf`, A2 |
| R2 | How many timezone entries does an account have? | One: only registration writes one until EPIC-09. A Workspace made by test support can have several | D-05-08 |
| R3 | Can the Events simply be updated? | No. The row trigger refuses it for every role, and the ports have no such method. `app_user` owns the tables, so it can switch the trigger off without the superuser. `ALTER TABLE` also makes the progress writes of **every** account wait until the transaction ends, and it is refused while deferred revision events of that table are pending | migration `20261212134755`, patterns/03 |
| R4 | Can one `UPDATE` move adjacent weeks? | Not safely. The unique keys are checked row by row: with weeks N and N+1 the result depended on the row order (one order passed, the other failed with `23505`) | tried; `schema.prisma` |
| R5 | Does another open tab notice the move? | Yes. The revision triggers raise the Workspace revision at commit | D-05-20, patterns/06 |
| R6 | What does the production build carry? | `nest build` compiles `src` only, without `*spec.ts`. A file under `src` ships in `dist`; one under `test/` or a new folder does not. `dotenv` is a dev dependency | `tsconfig.build.json`, `package.json` |
| R7 | Can Node 24 run a `.ts` file directly? | Yes for a file that imports packages only. A `.ts` file that imports `./x.js`, as all code here does, fails with `ERR_MODULE_NOT_FOUND` | tried on v24.22.1 |
| R8 | Is the host in the URL the host used? | Not always: `pg` lets `?host=` override it, so the guard has to judge the host the connection really uses | tried with `pg` 8.23.1 |
| R9 | What checks code outside `src/` and `test/`? | `typecheck` and `format:check` do; `lint` (`oxlint src/ test/`) does not. `apps/api/scripts/` does not exist yet | `package.json`, `tsconfig.json` |
| R10 | Does `apps/api` read `NODE_ENV`? | No, nowhere today. AC-4 brings the first check | search of `src`, `test` |
| R11 | May sessions or account rows move? | No. A moved `auth_sessions` row would end the session of the signed-in browser that called the command. Identity, outbox and throttle data hold no week | `session-lifetime.ts` |
| R12 | Where are the tests? | Against `archipelago_test` in `*.int-spec.ts` or `test/*.e2e-spec.ts`, which is why AC-4 allows the test database | patterns/03 |

## Questions for the human

### Q1 [scope] — blocking

- **Question:** Where does the command live and how is it started?
- **Why it matters:** AC-4 excludes `src` (R6); R7 and R9 decide how it runs and what checks it.
- **Recommended:** its own folder in `apps/api` outside `src`, started by a script of
  `apps/api/package.json` through `pnpm --filter @archipelago/api …`, and added to `lint`. No new
  dependency: `pg` and `dotenv` are there. PLANNING settles the file layout within R7.

### Q2 [rules] — blocking

- **Question:** May this command change `occurred_at` of stored Progress Events past the append-only
  trigger?
- **Why it matters:** D-05-09 allows a way past it for test cleanup in test support only, and this is
  an `UPDATE` of the development database. D-08-04 approves the move but does not name the trigger.
- **Recommended:** yes, as an extension of D-05-09 for this command only: never in `src`, only the row
  trigger, off and on inside the one transaction of the move, only Events of the named account, with a
  `lock_timeout`. A failure leaves the trigger on and nothing moved.

### Q3 [data] — blocking

- **Question:** AC-1 names the first week, plans with versions, Contributions and Progress Events. Do
  the creation, archiving and completion times of the account's Goals and Projects move too?
- **Why it matters:** if they stay, a Goal is created weeks after its own Events and plan. The
  application would still accept the data (BR-014 waives the check before creation), but Goal Details
  and the lifecycle history would contradict the past week. If only some move, BR-014 gives wrong
  answers.
- **Recommended:** yes, all of them by the same number of weeks: Goal and Project creation and archive
  times, Goal transitions, plan confirmation times. Unchanged: `deadline` (a plan for the future),
  `version`, progress values, IDs, notes, and all identity data (R11).

### Q4 [authz] — blocking

- **Question:** What counts as "the local development or test database"?
- **Why it matters:** it is the only protection, since the database itself would accept the command
  (R3).
- **Recommended:** all three, checked before the first write: the effective host is loopback (R8), the
  database is `archipelago` or `archipelago_test`, and `NODE_ENV` is not `production`. A refusal names
  the failed check, never the URL. Remaining risk, to accept knowingly: an SSH tunnel to production on
  a local port, with a database of the same name, looks local. If that is not acceptable, also require
  an account whose email ends in `@example.test`; the owner's manual pass then needs such an account.

### Q5 [rules] — blocking

- **Question:** Does "keep their place in the week" mean the same weekday and local time, also across a
  clock change, and may the command compute that itself?
- **Why it matters:** a fixed 168 hours per week shifts the local time by an hour across a clock
  change, so an Event near Monday 00:00 can fall into the neighbouring week. A move of 9 weeks or more
  made today crosses 25 October. ADR-017 keeps timezone arithmetic in `weeks/domain` and rejected SQL
  `AT TIME ZONE` for the product.
- **Recommended:** yes, same weekday and local time in the account's timezone. Allow the command to do
  it in SQL, as an exception recorded in the story: it is not product code, and a new `weeks`
  operation would put code in the production build that nothing there calls. Its tests check the result
  with the `weeks` functions, across a clock change.

### Q6 [concurrency] — non-blocking

- **Question:** What do a second run and an account with a finalized week do?
- **Why it matters:** a second run moves everything again, so a caller must not repeat it blindly. The
  move would also rewrite finalized data (BR-029).
- **Recommended:** a second run moves again; that is how an account gets several different past weeks
  (fill, move, fill, move). An account with a finalized week is refused with nothing changed: move
  first, finalize last. Each run is one transaction, all or nothing.

### Q7 [acceptance] — non-blocking

- **Question:** The account may hold a plan for a later week. Moved by the same number of weeks, it can
  land on the current week, and AC-2 (a new plan is accepted) then fails. What then?
- **Why it matters:** AC-1 and AC-2 contradict each other for such an account.
- **Recommended:** refuse an account that would still have a plan in the current or a later week after
  the move, with nothing changed. The checks do not need such accounts.

### Q8 [validation] — non-blocking

- **Question:** How does the caller name the account and the number of weeks, and what is printed?
- **Why it matters:** the web helpers and US-08-01-ops depend on it; emails are never logged (ADR-007).
- **Recommended:** the email, the one identifier both the owner and a browser check know, and a whole
  number of weeks from 1 to 52. An unknown account or a wrong number is refused with a non-zero exit
  code. The output names the new first week and counts, never the email.

### Q9 [dependencies] — non-blocking

- **Question:** Later stories add tables with a week (Reflection drafts, US-08-06-api; the kept review,
  US-08-10-api). How does the command stay complete?
- **Why it matters:** a forgotten table leaves an account half moved, and the browser checks mislead.
- **Recommended:** a test reads the catalog and fails for an `app` table with `workspace_id` that the
  command neither moves nor lists as having no week. The story that adds the table then decides.

## Needs an ADR

None. Q2 and Q5 are exceptions for one local tool, for the owner to decide.

## Drift

- ADR-021 Decision 4 and `apps/web/docs/patterns/12-tests.md` ("never … a seed or a table write") read
  against this command. D-08-04 is the later, approved departure; the wording of the web pattern
  belongs to the first web story that calls the command.
- The story cites NFR-005 and NFR-006 only as the reason for the browser checks; they set nothing for
  the command.
- The epic packet lacks ADR-017 and D-05-08 to D-05-11; they are quoted here from their sources.
