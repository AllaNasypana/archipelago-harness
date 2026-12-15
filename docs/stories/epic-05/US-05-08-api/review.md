---
artifact_type: review
story: US-05-08-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-12T13:52:39Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-08-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-08-api/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-08-api/spec.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-08-api/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-08-api/tests.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-08-api/implementation.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-api/spec.md, version: 2 }
verdict: PASS
---

# US-05-08-api — Review

## Verdict

PASS. Every check passes, all five ACs have passing tests, and the diff matches spec and plan
exactly: one hand-written migration, one test-support helper, one new int spec. There are no
blocking findings.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (11 cached); api lint "0 warnings and 0 errors"; api 128 files, web 560 files passed; 3 web lint warnings, all outside the diff |
| `pnpm --filter @archipelago/api test:int` | 0 | 75 files, 745 tests passed (new int spec included) |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 43 files, 993 tests passed |
| Bypass check 1 (spec) | 0 | prints nothing |
| Bypass check 2 (spec) | 0 | prints only `goal-progress-events-immutability.int-spec.ts`; its one `TRUNCATE` is the AC-5 statement inside `SAVEPOINT s` |
| `node scripts/pattern-check.mjs f0ceb95` / `--width` | 0 | nothing found; 0 comment lines to rewrap |
| `git diff --quiet f0ceb95 --` the four AC-3 files | 0 | unedited |
| `git diff --stat f0ceb95 -- apps/api/prisma/schema.prisma packages/api-client` | 0 | empty |
| `prisma migrate status` (apps/api) | 0 | 18 migrations, "Database schema is up to date!" (R9) |
| SHA-256 of both test files vs `tests.md` | — | both match (`ad9a295a…`, `a84425a4…`); no test repairs |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | int spec `UPDATE (AC-1)`: same-value, `new_progress = 70`, `occurred_at`, `id`. Each asserts `23001`, the exact message and a deep-equal row | yes |
| AC-2 | int spec `DELETE (AC-2)`: by `id`, by `workspace_id`. Each asserts `23001`, the exact message and that the rows are unchanged | yes |
| AC-3 | four US-05-02-api files, unedited (diff check), plus the whole `test:int` and `test:e2e` | yes |
| AC-4 | int spec `deleteProgressEventsOf (AC-4)`: scope; stuck lock (`55P03`, both `'O'`); skip under a lock (`[C]`, `[]`); failure after the switch; `cleanIdentity()` leaves count 0. Bypass checks 1 and 2 | yes |
| AC-5 | int spec `whole-table clear (AC-5)`: `23001`, the exact message, the row count inside the savepoint, rows deep-equal after | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `apps/api/test/support/identity-fixtures.ts:482` | `guarded` means "the row trigger exists". The name is a little opaque next to the "Guarded only because…" comment | Optional rename to `triggerExists`. Owner's call |
| F2 | non-blocking | Readability | `goal-progress-events-immutability.int-spec.ts:257` | The `FOR UPDATE` lock string interpolates an Event id into SQL. The id comes from the test's own `RETURNING id` and lives in test code only, so there is no risk | Optional: give `holding` a params argument. Owner's call |
| F3 | non-blocking | Follow-up | `identity-fixtures.ts:474-482` | The `pg_trigger` existence guard is needed only at TEST_FIRST, and after the migration it is always true. This matches the spec (step 5) and the existing guard-comment form | No change now. It can be dropped together with the other TEST_FIRST guards of `cleanIdentity()` if they are ever retired |

Reviewed with no finding:

- **Boundaries:** no `src` change. The migration touches only the `app` table, and unqualified names resolve to `app`, as in `20261212121220_add_goal_progress_events`.
- **Security:**
  - The function only raises, with a closed `TG_OP` set. It has no `OLD`/`NEW`, no `RETURN NULL` and no log call (ADR-007, NFR-004).
  - Only the named row trigger is ever disabled, inside one transaction on one client, with `SET LOCAL lock_timeout`.
  - `ROLLBACK` runs on any error. `release(rollbackError)` destroys the client when the rollback itself fails.
  - There is no `TRUNCATE`, `session_replication_role` or bypass under `src`.
- **Patterns:**
  - §3: int level beside the adapter; `afterEach(cleanIdentity)`; extra clients roll back and are released.
  - §4: ADR-005 `uuidv7()`.
  - §6: snake_case names prefixed with the table; the hand-written SQL carries a header comment explaining why.

## Promote

- **P1** — `apps/api/docs/patterns/03-tests.md`, a bullet after the `cleanIdentity()` one:
  "A table the database keeps append-only by trigger (e.g. `app.goal_progress_events`) is cleaned only through one test-support helper beside `cleanIdentity()` (`deleteProgressEventsOf`). The helper uses one pooled client and `BEGIN; SET LOCAL lock_timeout`, returns early when nothing matches, and disables only the named row trigger around a `workspace_id`-scoped `DELETE`. It never uses `TRUNCATE`, `session_replication_role` or a bypass under `src`. An int test proves scope, the triggers back on after a failure, and no `ALTER` when nothing matches (US-05-08-api)."
- **P2** — `apps/api/docs/patterns/06-persistence-logging.md`, a new bullet:
  "A database rule Prisma cannot express (a CHECK, a trigger) is hand-written SQL in a `prisma migrate dev --create-only` migration, with a header comment naming why. A refusing trigger calls a named function `<table>_refuse_<what>()` that only raises with a fixed `SQLSTATE` (e.g. `restrict_violation`, 23001) and a constant message naming the table and `TG_OP`, never a row value. It is proven at int level on the raw `pg` error `code` and `message` (US-05-08-api)."
- The index rows of §3 and §6 stay as they are.
- `docs/architecture/module-map.md`: no change. The `goals` row already names Progress Events, and no contract or workflow changes.

## For the human

- **Migration review (root AGENTS.md §7, risk high):** read
  `apps/api/prisma/migrations/20261212134755_refuse_goal_progress_event_changes/migration.sql`. It
  has one function and two triggers, with no table, column or data change. It has been applied to
  `archipelago` (dev) by `migrate dev` and to `archipelago_test` by `globalSetup`.
- **Residual risks (accepted in the spec):**
  - The table owner `app_user` (also the runtime role) can still disable the trigger. It guards against faulty code, not a hostile role.
  - The bypass checks match text only (spec-review F7).
  - An `ON UPDATE CASCADE` of a Goal or Workspace id is now refused (R4). IDs never change (ADR-005).
- **Follow-ups:**
  - EPIC-09 account deletion (FR-046) must choose its own way past the triggers and amend D-05-09 (D-05-10).
  - US-05-03/04/05-api clean their Events through `cleanIdentity()` with no extra work.
- **Findings:** F1–F3 are optional. Accepting the story leaves the code as it is.
