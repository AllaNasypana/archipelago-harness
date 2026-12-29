---
artifact_type: specification
story: US-00-41-api
layer: api
version: 3
status: APPROVED
risk: high
updated_at: 2026-12-25T18:42:23Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-00/US-00-41-api/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-41-api/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-41-api/clarification.md, version: 1 }
feedback:
  - { at: 2026-12-25T18:31:56Z, from: SPEC_REVIEW, key: changes_required }
  - at: 2026-12-25T18:41:30Z
    from: HUMAN_SPEC_APPROVAL
    comment: "F4: варіант (a) — прийняти обернений порядок блокувань лише для цієї команди і назвати в Out of scope; там само назвати D-05-08; memberships описати як таблицю з часом, що не переміщується"
---

# US-00-41-api — Give a local test account past weeks with data

## Summary

A command of `apps/api`, for the local databases only, moves everything one account did back by whole
weeks. Its first week of use, plan, Contributions and progress become a real past week, and its current
week is free again. It is a tool for browser checks and the manual pass: no endpoint, nothing in the
production build.

## Acceptance criteria

- **AC-1** Given an account made through the application, with a confirmed plan, Contributions and
  progress updates in its current week, when the command moves it back by N weeks, then every column
  under Design → Moved data lies N weeks earlier at the same weekday and local time in the timezone of
  the account, also across a clock change; every other column of the account is unchanged; and the
  application reads the result as a past week inside Reflection's range (not before the first week of
  use). _(BR-018, BR-028, WR-AC-02, A2, D-08-04, D-08-08, C2, C4)_
- **AC-2** Given the moved account, when it is used through the API, then its current week has no plan
  and accepts a new plan, a Contribution and a progress update. _(BR-013, BR-020)_
- **AC-3** Given another account in the same database, when the command runs, then no row of that
  account changes. _(NFR-002)_
- **AC-4** Given `NODE_ENV=production`, a connection whose effective host is not loopback, or a database
  other than `archipelago` or `archipelago_test`, when the command starts, then it exits non-zero before
  it connects and names the failed check, never the URL. No HTTP endpoint offers the move and the
  production build does not carry it. _(D-08-04, C1, C3, AGENTS.md §7)_
- **AC-5** Given an unknown email, a wrong number of weeks, an account with a finalized week, or an
  account that would keep a plan in the current or a later week, when the command runs, then it exits
  non-zero and nothing changes. A run is one transaction, all or nothing, and a second run moves the
  account again. _(BR-029, BR-020, C5, C6, C7)_
- **AC-6** Given a successful run, then the output names the new first week and the counts, and no
  output of the command contains the email. _(C7, ADR-007)_
- **AC-7** Given an `app` table with `workspace_id` that the command neither moves nor lists as having no
  week, when the integration tests run, then one fails and names the table. _(D-08-09)_

AC-6 and AC-7 are the story's two last Notes, made testable.

## Out of scope

- The user row, sessions, outbox and throttle data, and the `workspaces` row itself: not moved (R11).
- Finalizing a week; deleting data; moving an account forward or in part.
- Any change under `apps/api/src`, to `schema.prisma`, a migration, a grant, or `apps/web`. The Playwright
  helper and the wording of `apps/web/docs/patterns/12-tests.md` belong to the first web story that calls
  the command.
- BR-017 (no backdating through the product) and D-05-10 (no bypass in `src`) stay as they are; the
  exception is D-08-08, which extends D-05-09.
- ADR-006's `Clock` port and ADR-017's boundary bind product code; C4 is the exception for this command.
- ADR-014's lock order (week rows before the module's own rows) stays the rule for product code. The owner
  accepts the reverse order for this command only (HUMAN_SPEC_APPROVAL, F4): a week row that step 2 of
  Transaction could not see is first locked in step 3, or waited for in step 4, after the Projects and
  Goals. A deadlock this can cause ends one side
  whole (Concurrency and repetition).
- D-05-08 (never write a timezone entry whose start has already passed) stays the rule for the EPIC-09
  timezone change, which adds a second entry. This command adds none: it moves the account's only entry
  into the past together with all its Events, so each Event stays in the week it had, N weeks earlier.
- ADR-021, NFR-005 and NFR-006 are why the command exists; they set nothing here.
- D-05-11: the `TRUNCATE` trigger is never touched. ADR-011's EPIC-09 part concerns account deletion.

## Design — api

Risk stays `high` (D-08-01 item 3): the command writes the data of several modules outside their use cases.

### Endpoints, DTOs, Shared vectors, Side effects

None. No OpenAPI change, no outbox event, no email. The revision triggers raise the `revision` of the
moved Workspace, so an open tab notices the move (D-05-20, R5).

### Command

| Item | Value |
| --- | --- |
| Place | its own folder `apps/api/scripts/` (new, outside `src`), added to the `lint` script of `apps/api/package.json`; `typecheck` and `format:check` already cover it (R9) |
| Script | `test-account:move-back` in `apps/api/package.json`; no new dependency (`pg`, `dotenv`) |
| Call | `pnpm --silent --filter @archipelago/api test-account:move-back <email> <weeks>` |
| Why `--silent` | without it `pnpm` itself prints the command line, email included, before the run and again on a failure (tried); the command cannot prevent that |
| Environment | `apps/api/.env` through `dotenv`, quiet; a variable already set wins (`dotenv` default), so a caller can name the test database |
| Runtime | run by Node directly; a `.ts` file that imports `./x.js` does not start (R7) |
| Email | trimmed and lower-cased, then matched with `users.email_normalized`: the rule of `normalizeEmail` (`src/modules/identity/domain/email.ts`), repeated here because of R7 |
| Weeks | decimal digits without sign, leading zero, point or exponent; 1 to 52 |
| Documentation | the call, the refusals and "a second run moves again" in `apps/api/README.md` |

The move itself is a function that takes the connection, the email, the weeks and `now`. The command
passes the real time; `now` is not an argument of the command line. Tests pass their own.

**Success:** exit code 0 and one line of JSON on stdout:
`{ "firstWeekStart": "YYYY-MM-DD", "moved": { "projects", "goals", "goalTransitions", "progressEvents",
"contributions", "plans", "planVersions" } }`, each count the number of rows moved, 0 included.

**Failure:** exit code 1, nothing on stdout, one line on stderr (Errors).

### Errors

Checked in this order; the first that fails is reported. No text contains the URL, a host, a database
name found, the email or a driver message (NFR-004, ADR-007).

| # | When | Before | stderr says |
| --- | --- | --- | --- |
| E1 | `NODE_ENV` is `production` (read after `.env` is loaded) | connecting | `NODE_ENV must not be production` |
| E2 | `DATABASE_URL` missing, empty or not a URL | connecting | `DATABASE_URL is missing or not a valid URL` |
| E3 | the effective host is not `localhost`, `127.0.0.1` or `::1` | connecting | `the database host must be loopback` |
| E4 | the effective database is not `archipelago` or `archipelago_test` | connecting | `the database must be archipelago or archipelago_test` |
| E5 | not exactly two arguments, an empty email, or wrong weeks | connecting | `usage: <email> <weeks>, weeks a whole number from 1 to 52` |
| E6 | no account has the email | the first write | `no account has this email` |
| E7 | a week of the account is finalized | the first write | `the account has a finalized week` |
| E8 | a plan would lie in the current or a later week after the move | the first write | `the account would keep a plan in the current or a later week` |
| E9 | anything else (no connection, lock timeout, deadlock, database error) | — | `the move failed` with the error's class and code only (ADR-007) |

- **Effective** host and database are what the constructed `pg` client resolved, read before it connects.
  `pg` lets `?host=` override the host of the URL, and `PGHOST` / `PGDATABASE` fill a part the URL leaves out
  (`pg-connection-string` `parse`, `pg` `ConnectionParameters`). A Unix socket path is not in the list: E3.
- E8 compares `week_start` minus N weeks with the Monday of `now` in the timezone of the account; equal is
  refused.
- After E6 to E9 the transaction is rolled back.

### Authorization

The operator is whoever can run a script with the local database credentials. The account is the only
scope: every statement is limited to its one Workspace (NFR-002, ADR-011 "One Workspace per
transaction"). The guard E1 to E4 is the only protection against a wrong database; the SSH-tunnel risk is
accepted (A1).

### Moved data

The command reaches the tables of several modules outside their use cases (D-08-04). All names are
qualified with `app.`.

| Owner | Table | Moved columns | Kind |
| --- | --- | --- | --- |
| `weeks` | `workspace_time_zones` | `effective_from_week` (this is the first week of use, R1) | date |
| `weeks` | `weeks` | `week_start` | date |
| `focus` | `weekly_plans` | `week_start`; `created_at` | date; instant |
| `focus` | `weekly_plan_versions` | `confirmed_at` | instant |
| `contributions` | `contributions` | `date`; `created_at`, `updated_at` | date; instant |
| `projects` | `projects` | `created_at`, `archived_at`, `updated_at` | instant |
| `goals` | `goals` | `created_at`, `archived_at`, `updated_at` | instant |
| `goals` | `goal_transitions` | `occurred_at`, `created_at` | instant |
| `goals` | `goal_progress_events` | `occurred_at` | instant |

- The record times (`created_at`, `updated_at`) move by C2, "everything of the account that holds a time".
  `goal_transitions.created_at` also breaks ties in the order of transitions
  (`prisma-goal-repository.ts`).
- Goal creation and transitions move together, so the historical check of BR-014 gives the same answer for
  a moved date as before for the original one.
- An empty `archived_at` stays empty. `weeks.finalized_at` is always empty here (E7).
- **Stays:** `goals.deadline`, every `version` and `number`, progress values, IDs, `request_id`, notes, names,
  `archived_with_project`, all identity data.
- **Listed as having no week, not moved:** `memberships`, `weekly_plan_version_goals`,
  `weekly_plan_goal_positions`. The last two hold no time. `memberships` holds one, `created_at`, the time
  of registration; it stays as the user and `workspaces` rows do (account rows, R11), and no week is read
  from it (R1).
- The moved tables and this list together are all `app` tables with `workspace_id` today; AC-7 compares
  them with the catalog. The two lists are exported by the command's code so that the test reads them.

### Place in the week

The timezone is that of the account's timezone entry, not `users.time_zone`. It applies to dates before the
first week of use as well (D-04-17), so they move by the same rule.

| Kind | Rule |
| --- | --- |
| date | minus 7 × N days; a Monday stays a Monday, so the `CHECK`s hold |
| instant | local date and time in the timezone, minus N calendar weeks, back to an instant; computed in SQL with `AT TIME ZONE` (C4) |
| target time does not exist (clock forward) | one hour later on the same day, where the change is one hour (tried on `Europe/Kyiv`) |
| target time exists twice (clock back) | the second of the two (tried); Temporal's `compatible` takes the first |

A fixed 168 hours per week is never used (ADR-017, Daylight saving).

### Transaction

One transaction on one connection, `READ COMMITTED`, no retry. `lock_timeout` is 2 s, set for the
transaction only; reaching it is E9.

1. Find the account and its Workspace (E6).
2. Lock, in this order: its week rows by ascending `week_start`, its timezone entry, its Projects and then
   its Goals by ascending ID. Week rows come first (ADR-014; exception in steps 3 and 4). The
   timezone entry always exists, so two runs for one account follow each other.
3. With all locks of step 2 held, read `weeks` (again `FOR UPDATE`) and `weekly_plans` in new statements.
   Step 2 cannot see the week row of a write in flight; when that write held its Project or Goal
   first, it has committed by now and this reading has its rows. A week row first locked here comes after
   the Projects and Goals: the accepted exception to ADR-014 (Out of scope). Check
   E7, then E8, on this reading. A plan with a Goal locked in step 2 cannot be confirmed between the
   check and the move (`GoalReferences.lockForPlan` needs that lock).
4. Move all tables except `goal_progress_events`. `weeks` and `weekly_plans` move one row at a time, the
   rows of step 3 in ascending `week_start`: no row of that reading is then in the way of another, where
   a single `UPDATE` can fail with `23505` (R4). Only a week row that is not committed yet can hold
   the target; waiting for it is the same exception to ADR-014. See "A write still in flight" below.
5. If the account has Events: `SET CONSTRAINTS ALL IMMEDIATE`, switch off only
   `goal_progress_events_refuse_row_change`, update the Events, switch it on. Without Events no `ALTER` runs.
6. Commit, then print.

- Step 5 comes last because the `ALTER` makes the progress writes of every account wait until the commit
  (R3), and because constraints made immediate earlier would lock the Workspace row before the module
  rows, against the order D-05-20 relies on. `deleteProgressEventsOf` (`test/support/identity-fixtures.ts`)
  is a model for the trigger, not for this order.
- A failure at any step rolls back rows and trigger state together (D-08-08).

### Concurrency and repetition

NFR-003 holds through the locks and the single transaction; no product write path changes.

| Case | Outcome |
| --- | --- |
| Two runs for one account | one after the other; both move |
| Two runs for different accounts | independent, apart from a short wait at step 5 |
| A write of the account that already holds its Project or Goal, a plan confirm included | the run waits for it (at most `lock_timeout`), then judges and moves what it committed |
| A write still in flight that holds a week row the run needs: inserted at a target of step 4, or locked after step 2 | the run waits for it: E9 with nothing moved at `lock_timeout`. If that write in turn waits for a lock of the run, PostgreSQL ends one of the two after `deadlock_timeout` (1 s): the run (E9), or the write, which stores nothing, and the run goes on |
| Repeated run | moves again; the caller does not repeat blindly (C5) |
| Killed halfway | the database rolls back: nothing moved, trigger on (same guarantee as the E9 rows of Tests) |

The caller does not use the account during a run: a request that waits for the run can fail, storing
nothing, because its week row has moved.

### Persistence

No model, constraint, index or migration changes. Reads and writes are bounded by one test account, so
no index is needed.

## Tests

Database tests run against `archipelago_test`.

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1: read as a past week | e2e | an account whose timezone entry is the current Monday, with a plan, a Contribution and a progress update made over HTTP, is moved by 1: `GET /analytics/dashboard?period=previous` answers `not_finalized` with the same minutes and planned values; `GET /focus/plans/{week}` of the past week gives the plan; the Contribution and the Event are read at their moved date and time |
| AC-1: all columns | integration | whole rows before and after: each column of Moved data is N weeks earlier, every other column is deep-equal, `deadline`, an archived Goal and Project, and a second plan version included; user, session and `memberships` rows are unchanged, `memberships.created_at` included |
| AC-1: clock change | integration | `Europe/Kyiv`, a move across 25 October 2026: Events at Monday 00:10 and Sunday 23:50 keep weekday and local time, and `weekOfInstant` over the moved timezone entry puts each exactly N weeks earlier (`weekAfter`) |
| Place in the week: missing and repeated target time | integration | each gives the instant of its row in Place in the week |
| AC-2 | e2e | after the move of the AC-1 account: `GET /focus/plans/{current week}` has `plan: null`; a plan `201`, a Contribution `201`, a progress update `200` |
| AC-3 | integration | every row of a second account with the same kinds of data, its Workspace `revision` included, is deep-equal |
| E1 to E5, each bound and form | unit | the message of its row and no connection attempt; host from `?host=`, from `PGHOST`, a socket path, a remote name; each accepted host and database passes; weeks 1 and 52 pass; 0, 53, `-1`, `1.5`, `1e1`, `02`, text, empty, a missing and a third argument are refused |
| Errors: order of E1 to E5 | unit | with several checks failing, the first row is reported |
| Errors: E7 before E8 | integration | an account with a finalized past week and a plan for a later week that E8 would refuse: the message of E7, all rows deep-equal |
| AC-4: production build | unit | the files selected by `tsconfig.build.json`, imports followed, include `src/main.ts` and nothing from `scripts/`; with no import from `src`, no endpoint can reach the move |
| E6, E7 | integration | the message of its row; all rows of the account deep-equal |
| E8: moved plan in the current week, in a later week, in the week before the current one | integration | the first two are refused with all rows deep-equal; the third moves |
| E9 after the trigger is off | integration | with another session holding one Event of the account `FOR UPDATE`, which lets the `ALTER` through and stops the `UPDATE` of the Events, the run ends at `lock_timeout`: all rows deep-equal, and a direct `UPDATE` of an Event is refused with `23001` |
| E9: no connection | integration | the script against a closed loopback port: exit code 1, empty stdout, `the move failed` with class and code, no driver message |
| Two runs at once for one account | integration | both succeed and the data lie 2 × N weeks earlier |
| Two runs at once for different accounts, both with Events | integration | both succeed; each account lies earlier by its own N, the two N being different |
| Plan confirmed at the same moment (E8) | integration | a confirm for the week after the current one, whose week had no row, holds its Goals when a run by 1 starts; it commits once the run waits: the message of E8, and the rows equal those after the confirm |
| Contribution in flight, committed while the run waits | integration | another session holds the Project and Goal `FOR SHARE` with an uncommitted week row and Contribution in the week before the current one, which has a row too; it commits once the run waits: a run by 1 succeeds, and both week rows and the Contribution lie one week earlier |
| Write still in flight at the target | integration | another session keeps an uncommitted week row at the target and waits for nothing: the run ends at `lock_timeout` with the text of E9, all rows deep-equal |
| AC-5: second run, adjacent weeks | integration | fill, move 1, fill, move 1: plans, week rows and Events of both weeks lie in adjacent past weeks; after success a direct `UPDATE` of an Event is refused with `23001` |
| No Events | integration | an account without Events moves while another session has an uncommitted Event of another account, a lock that would stop the `ALTER` |
| Email normalization | integration | the email in capitals with spaces around it finds the account |
| AC-6 and wiring: success, E3, E6 | integration | the documented call (`pnpm --silent --filter …`), started as a child process with the test `DATABASE_URL`: exit code and stdout as in Command; exit code 1, empty stdout and the row's text; neither stream contains the email or the URL |
| AC-7 | integration | the `app` base tables with `workspace_id` in the catalog equal the moved tables plus the list; for a table made in a rolled-back transaction the check names it |

- The child process is needed besides the direct calls: Vitest resolves imports that Node does not (R7).
  It must get the test `DATABASE_URL` in its environment, otherwise `.env` names the development database.
- Which side loses the deadlock has no row: PostgreSQL chooses by timing (both tried). The run's side
  is an E9 rollback, tested above; the other side is the single transaction of the product write.
- A request that waits for the run has no row: the command promises it nothing, and no product code
  changes.
- The instants of a repeated local time are not recomputed with Temporal, which chooses the other one.

## Feedback addressed

Round of 2026-12-25T18:41:30Z (HUMAN_SPEC_APPROVAL).

- **F4, option (a)** The reverse lock order is accepted for this command only: named in Out of scope and in
  Transaction, steps 2 to 4. No behaviour and no expected test result changes.
- **D-05-08** Named in Out of scope, with the reason why the command does not break it.
- **`memberships`** Moved data describes it as a table with a time that is not moved; the AC-1 row "all
  columns" asserts it.

## Open points

- An account has one timezone entry until EPIC-09 (D-05-08, R2), and the command relies on it. The
  EPIC-09 story that writes a second entry decides what the command does then.
- Two instants close to a clock change can swap their order when moved (out of the repeated hour, or one
  of them into the missing hour). It follows from C4, which keeps the local time; the command does not
  correct it.
- IDs hold their creation time (ADR-005) and stay, so an ID is newer than its row. Nothing reads the time
  from an ID; it only breaks ties.
- PLANNING settles file names, how the two lists are exported and how the entry file avoids running when a
  test imports the move, within R7.
