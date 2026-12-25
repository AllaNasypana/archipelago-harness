---
artifact_type: implementation_plan
story: US-00-41-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-25T18:51:52Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-41-api/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-41-api/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-41-api/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-41-api/spec-review.md, version: 3 }
---

# US-00-41-api — Implementation plan

## Approach

One file, `apps/api/scripts/move-test-account-back.ts`, holds the guard, the move and the entry. It imports
packages only, so Node runs it directly (R7); a second file would need a `.ts` import, which `tsc` refuses
without a new compiler flag. The entry block runs only when Node was started with this file, so a test can
import it. The moved columns are data (one exported constant) from which one small statement builder makes every
`UPDATE`; the catalog test reads the same constant. No product code, schema or dependency changes.

## Changes

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 1 | `apps/api/scripts/move-test-account-back.ts` (create) | The command; exports and parts below | AC-1 to AC-7 |
| 2 | `apps/api/package.json` (modify) | script `"test-account:move-back": "node scripts/move-test-account-back.ts"`; `lint` becomes `oxlint --type-aware src/ test/ scripts/` | AC-4, AC-6 |
| 3 | `apps/api/README.md` (modify) | one row in Commands and a short section: the documented call with `--silent` and why, the refusals, "a second run moves again", do not use the account during a run, and how to name the test database | AC-5 |
| 4 | `apps/api/test/support/account-rows.ts` (create, TEST_FIRST) | fixture shared by #5's two database files, see Test support | AC-1, AC-3, AC-5 |
| 5 | test files of the matrix (create, TEST_FIRST) | next to the command in `scripts/`, the e2e file in `test/` | all |

### Exports of #1

| Export | Signature | Role |
| --- | --- | --- |
| `MOVED_COLUMNS` | `Record<table, { dates: string[]; instants: string[] }>`, `as const satisfies` that shape | the nine tables and columns of spec → Moved data |
| `TABLES_WITHOUT_WEEK` | `readonly string[]` | the three listed tables |
| `moveAccountBack` | `(client: ClientBase, email: string, weeks: number, now: Date) => Promise<MoveResult>` | spec → Transaction, steps 1 to 6, on a connected client; owns `BEGIN` / `COMMIT` / `ROLLBACK`; throws `MoveRefusal` for E6 to E8, rethrows anything else unchanged |
| `MoveResult` | `{ firstWeekStart: string; moved: { projects, goals, goalTransitions, progressEvents, contributions, plans, planVersions: number } }` | the success line |
| `MoveRefusal` | `class extends Error`; its message is the text of one row E1 to E8 | separates a refusal from E9 |
| `runCommand` | `(args: readonly string[]) => Promise<{ exitCode: 0 \| 1; line: string }>` | guard E1 to E5, connect, move with the real time, always end the client; never rejects |

Not exported: the guard, the parse of the arguments, the statement builder, the E9 text.

### Points the implementor must keep

- **Entry block:** guarded by `process.argv[1] === import.meta.filename` (Decisions); loads `.env` (`config({ quiet: true })`; `pnpm --filter` sets the working directory to
  `apps/api`), then calls `runCommand(process.argv.slice(2))`, writes `line` to stdout for 0 or stderr for 1
  and sets `process.exitCode`. `.env` is loaded only here, so a unit test controls the environment.
- **Guard:** E2 is `URL.canParse` plus any throw of the `pg.Client` constructor (tried: a malformed
  percent-escape throws `URIError`; the text `foo` does not throw and gives host `base`). E3 and E4 compare
  `client.host` and `client.database` with the lists exactly (tried: `?host=`, `PGHOST`, `[::1]` → `::1`, a
  socket path). `pg` reads `PGHOST` from `process.env`, so the guard takes no `env` parameter.
- **E9 text:** `the move failed (<class>, <code>)`, class = `constructor.name`, code = `error.code` when it is
  a string of capitals, digits and `_`, otherwise `UNKNOWN`. `describeError` (`src/common/error-description.ts`)
  is not reused: R7, and it turns a SQLSTATE that starts with a digit (`55P03`) into `UNKNOWN`.
- **Client:** an `error` listener on the client, otherwise a connection lost between queries crashes the
  process with the driver's message. A failed `ROLLBACK` does not replace the first error.
- **Type stripping:** types are imported with `type`; no enum, no parameter property (Node refuses both).
- **SQL:** identifiers come only from the two constants; the email, IDs, weeks, timezone and `now` are
  parameters. Every statement after step 1 has `workspace_id = $n`.
- **Dates:** calendar dates leave SQL as `to_char(…, 'YYYY-MM-DD')`; the current Monday is computed in SQL from
  `now` in the timezone of the account (C4). Nothing reads a `date` as a JS `Date`.
- **Order:** as in spec → Transaction; `SET CONSTRAINTS` and `ALTER TABLE` only in step 5, only with Events.

### Test support (#4)

- `accountRowsOf(workspaceId): Promise<Record<string, Record<string, unknown>[]>>`: every row of every `app`
  base table with `workspace_id` (from the catalog, ordered by `id`), plus the `workspaces` row, the user and
  its sessions; each row through `to_jsonb`, so a date is a `YYYY-MM-DD` string. New because the existing
  `…FullRowsOf` helpers cover only four of the nine moved tables.
- `seedFullAccount(options: { timeZone: string; firstWeek: string }): Promise<{ email, workspaceId, projectId,
  goalId }>`: one row at least of every moved table, an archived Project and Goal, a deadline, a transition, a
  second plan version, two Events, a session. Built from `createUserWithWorkspace({ withTimeZone: false })`,
  `insertProject`, `insertGoal`, `insertGoalTransition`, `insertProgressEvent`, `insertContribution`,
  `insertWeek`, `insertPlanVersion`, `insertSession`. No helper inserts a plan: the fixture writes the
  `weekly_plans` row itself, before `insertPlanVersion` (which looks it up), and a
  `weekly_plan_goal_positions` row. Users are tracked, so `cleanIdentity()` removes all.

## Impact

- **Must not change:** everything under `apps/api/src`, `prisma/`, OpenAPI, the generated client, `apps/web`. No
  existing test changes its expectation or setup.
- **CI:** `pnpm test` and `pnpm lint` now also read `scripts/`; the unit config's `**/*.spec.ts` already matches
  it. The unit tests need no database and no `.env`.
- **Queries:** a fixed number, plus one per week row and per plan of one test account (R4 forbids a single
  `UPDATE`). No index (spec → Persistence).
- **Locks:** the rows of one account; from step 5 to the commit the progress writes of every account wait
  (accepted, R3). `lock_timeout` 2 s bounds each wait of the run.
- **Second request, retry, changed row, half-way failure:** spec → Concurrency and repetition; each row of it
  that can be tested is in the matrix.
- **Accepted departures, this command only:** ADR-014 lock order (F4), ADR-017 (C4), D-05-09 (D-08-08).
- **Could regress:** a later table with `workspace_id` left out of the lists; AC-7's test fails and names it.
- **Repeated on purpose (R7):** the one-line rule of `normalizeEmail`. The test "Email normalization" holds it.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | Unit of Work | One `READ COMMITTED` transaction, no retry, the first error rethrown unchanged. `UnitOfWork` is not used: it is product code behind `.js` imports (R7). Lock order: week rows first, with the owner's exception (#1) |
| 2 | Configuration | The checks fail before any connection; a message names the check, never the URL (#1) |
| 3 | Tests | No database in `*.spec.ts`; `*.int-spec.ts` and `test/*.e2e-spec.ts` on `archipelago_test`; only the named row trigger is switched off, `SET CONSTRAINTS ALL IMMEDIATE` before the `ALTER` (#1, #4, #5) |
| 4 | Conventions | ADR-006: dates as strings; `now` is a parameter of `moveAccountBack`, and only `runCommand` reads the time (#1) |
| 6 | Persistence, logging | Raw SQL for dates; class and code only in a failure; one Workspace per transaction (#1) |

## Migration

None.

## Decisions

| Decision | Choice and reason |
| --- | --- |
| File layout (spec, Open points) | One file. Rejected: two files with a `.ts` import (needs `allowImportingTsExtensions` in the shared `tsconfig.json`); a build step (a second build for one tool) |
| Not running on import | `process.argv[1] === import.meta.filename`. Tried on v24.22.1: true when started directly and through a `pnpm` script, false when Node or Vitest 4.1.12 imports the file. Rejected: `import.meta.main`, experimental and missing in Node 24.0 and 24.1, which `engines` allows: there the command would do nothing and exit 0 |
| Libraries | None new. `dotenv` stays a dev dependency: the command never runs from a production install |
| Lists for AC-7 | Two exported constants; the comparison with the catalog lives in the test, since the command does not need it |

## AC → test matrix

Files: **U** `apps/api/scripts/move-test-account-back.spec.ts`; **B** `apps/api/scripts/production-build.spec.ts`;
**M** `apps/api/scripts/move-test-account-back.int-spec.ts`; **C**
`apps/api/scripts/move-test-account-back.concurrency.int-spec.ts`; **P**
`apps/api/scripts/move-test-account-back.command.int-spec.ts`; **E**
`apps/api/test/move-test-account-back.e2e-spec.ts`. The assertions are in spec → Tests, under the same case names.

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1 | e2e | E | read as a past week: dashboard `previous` `not_finalized` with the same minutes and planned values; the plan of the past week; the Contribution and Event at the moved date and time |
| AC-1 | integration | M | all columns: each moved column N weeks earlier, every other deep-equal (`deadline`, archived Goal and Project, second plan version; user, session, `memberships`); of the `workspaces` row only `revision` differs, and it rises (D-05-20); returned counts and `firstWeekStart` |
| AC-1 | integration | M | clock change, `Europe/Kyiv` across 25 October 2026: Monday 00:10, Sunday 23:50, checked with `weekOfInstant` and `weekAfter` |
| AC-1 | integration | M | target time missing → one hour later; target time repeated → the second |
| AC-2 | e2e | E | same account after the move: current week `plan: null`; plan 201; Contribution 201; progress 200 |
| AC-3 | integration | M | a second full account deep-equal, Workspace `revision` included |
| AC-4 | unit | U | E1; E2 missing, empty, not a URL, malformed escape; E3 remote name, `?host=`, `PGHOST`, socket path; E4 other database, `PGDATABASE`; each accepted host and database reaches `connect`; no refused case does |
| AC-4 | unit | B | files of `tsconfig.build.json` with imports followed: `src/main.ts` in, nothing from `scripts/` |
| AC-4, AC-5 | unit | U | order E1 to E5: several fail, the first is reported |
| AC-5 | unit | U | E5: 1 and 52 pass; 0, 53, `-1`, `1.5`, `1e1`, `02`, text, empty weeks; empty and blank email; missing and third argument |
| AC-5 | integration | M | E6 unknown email; E7 finalized week; E7 before E8; each with all rows deep-equal |
| AC-5 | integration | M | E8: plan would land in the current week, in a later week → refused, rows deep-equal; in the week before → moves |
| AC-5 | integration | M | second run with adjacent weeks (fill, move 1, fill, move 1); a direct `UPDATE` of an Event refused with `23001` after success |
| AC-5 | integration | M | email in capitals with spaces finds the account |
| AC-5 | integration | C | E9 after the trigger is off: rows deep-equal, a direct `UPDATE` refused with `23001` |
| AC-5 | integration | C | two runs for one account → 2 × N; two runs for different accounts with different N |
| AC-5 | integration | C | plan confirmed at the same moment → E8; Contribution in flight, committed while the run waits → moved; week row still in flight at the target → `lock_timeout`, rows deep-equal |
| AC-5 | integration | C | no Events: moves while another session holds an uncommitted Event of another account |
| AC-4, AC-6 | integration | P | the documented call as a child process: success (exit 0, one JSON line, empty stderr), E3, E6, closed loopback port → E9 with class and code; no stream contains the email, the URL or a driver message |
| AC-7 | integration | P | catalog tables with `workspace_id` equal `MOVED_COLUMNS` plus `TABLES_WITHOUT_WEEK`; a table made in a rolled-back transaction is named |

Notes for TEST_FIRST:

- **U** calls `runCommand` with `vi.stubEnv` (`NODE_ENV`, `DATABASE_URL`, `PGHOST`, `PGDATABASE`) and a spy on
  `pg.Client.prototype.connect` that rejects with a coded error. "Accepted" means the spy was called and the
  line is the E9 text; "refused" means the row's text and no call. No real connection is made.
- **B** is green before the code exists: a guard against a later change, so no red run is expected. It builds a `typescript` program from `tsconfig.build.json` (tried: 322 files, 0.4 s); give it a longer
  timeout for a cold CI machine.
- **M**, "all columns": timezone `UTC`, so the expected shift is exactly 7 × N days although some fixtures take
  `now()` of the database. The clock-change cases use literal instants in `Europe/Kyiv`. Lint bans
  `temporal-polyfill` here: expected values are literals or come from `src/modules/weeks/domain/week.ts`.
- For a refused or failed run and for AC-3, `revision` is part of the deep-equal.
- **M**, **C** call `moveAccountBack` with a client of `db().connect()` and a fixed `now`. For E9 they assert the
  rejected error's `code` (`55P03`); its text is proved in **U** and **P**.
- **C** gives each run its own client and waits with `waitsForLock` (`test/support/goal-status-race.ts`), never
  with a fixed sleep. The confirm that holds its Goals is raw SQL in an open transaction, in the order of the
  product write. A case that reaches `lock_timeout` needs a test timeout above the 5 s default.
- **P** passes the worker's `DATABASE_URL` to the child, runs from the repository root, and seeds the week that
  is current in real time, since `now` is not an argument. Give it a longer timeout.
- **E** makes the Project, Goal, plan, Contribution and progress over HTTP with `FakeClock` and passes the
  clock's time as `now`. `weekCaller` takes the timezone entry of the current Monday.

## Checks

Beyond the baseline (`lint`, `typecheck`, `test`, `format:check`), one after the other, with `pnpm db:up`:

1. `pnpm --filter @archipelago/shared build`
2. `pnpm --filter @archipelago/api test:int`
3. `pnpm --filter @archipelago/api test:e2e`
4. `pnpm --filter @archipelago/api build`, then `find apps/api/dist -name '*move-test-account*'` prints nothing
5. `git diff --stat 397ad77 -- apps/api/src apps/api/prisma apps/web packages` and `git status --porcelain --` on the same
   paths print nothing
