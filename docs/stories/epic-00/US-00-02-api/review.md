---
artifact_type: review
story: US-00-02-api
layer: api
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-12T17:47:41Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-02-api/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-02-api/plan.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-02-api/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-02-api/implementation.md, version: 1 }
  - { path: AGENTS.md, commit: ae6b8e9275f2 }
  - { path: apps/api/AGENTS.md, commit: e417318873ab }
  - { path: apps/api/docs/api-patterns.md, commit: e417318873ab }
---

# US-00-02-api — Review

Diff reviewed: `git diff 74a4162 -- apps packages` plus untracked files under `apps/` (outbox,
email, logging, `src/common/` ports, `test/support/`, the migration). Commit 7098030 (ADR-005..007)
is docs only and not story code.

## Verdict

PASS — every check run passes, all 7 spec ACs have passing tests, test hashes match `tests.md`,
and no blocking correctness, boundary or security finding.

## Checks

| #   | Command                                                                                                                       | Exit | Result                                                                                                                                                                                  |
| --- | ----------------------------------------------------------------------------------------------------------------------------- | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `pnpm db:up`                                                                                                                  | 0    | postgres + mailpit healthy                                                                                                                                                              |
| 2   | `pnpm --filter @archipelago/api prisma:generate`                                                                              | 0    | Prisma Client 7.10.1 generated                                                                                                                                                          |
| 3   | `pnpm turbo run lint typecheck test build`                                                                                    | 0    | 12/12 tasks; api unit 13 files / 93 tests passed; web 8 files / 76 tests passed; both builds ok                                                                                         |
| 4   | `pnpm --filter @archipelago/api exec prisma migrate deploy` (dev DB, plan check 2)                                            | —    | **not run**: denied by the session's permission classifier (writes to the shared dev DB). The implementer reports it applied; check 5 confirms                                         |
| 5   | `pnpm --filter @archipelago/api exec prisma migrate status` (dev `archipelago`)                                               | 0    | 1 migration, "Database schema is up to date"                                                                                                                                            |
| 6   | `pnpm --filter @archipelago/api test:int`                                                                                     | 0    | globalSetup: `migrate deploy` on `archipelago_test`, schema `app`, no pending; 6 files / 24 tests passed                                                                                |
| 7   | `prisma migrate status` with `DATABASE_URL` → `archipelago_test`                                                              | 0    | up to date                                                                                                                                                                              |
| 8   | `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code` (on `archipelago_test`)           | 0    | "No difference detected" — read-only substitute for plan check 2's `--from-migrations` diff, which needs a shadow DB in Prisma 7 (not run)                                              |
| 9   | `psql` read-only: `app.outbox_events` in `archipelago`                                                                        | 0    | 0 `test.%` rows, 0 rows total; `app.outbox_events` and `app._prisma_migrations` owned by `app_user`                                                                                     |
| 10  | `pnpm --filter @archipelago/api test:e2e` (after test:int, not parallel)                                                      | 0    | runs on `archipelago_test`; 1 file / 1 test passed                                                                                                                                      |
| 11  | `pnpm-lock.yaml` / `package.json`                                                                                             | —    | `nodemailer@10.3.1` exact; no `@types/nodemailer`                                                                                                                                       |
| 12  | `shasum -a 256` of the 18 files listed in `tests.md`                                                                          | 0    | all match                                                                                                                                                                               |
| 13  | Review step (plan check 9)                                                                                                    | —    | `describeError` reads only `name`, `code`, `responseCode`; every logger call in `src/infrastructure/outbox/` passes a constant message and a field object, never an `Error`            |
| 13b | Review step: spec vectors and shutdown order                                                                                  | —    | Every AC-2/AC-5/AC-6 spec vector is present in the specs (grep); no `.skip`/`.only`/`.todo`/`skipIf`; `callDestroyHook` reverses distance order (`@nestjs/core` `nest-application-context.js`), so the poller stops before `PrismaService` disconnects (plan Impact) |
| 14  | CI (plan check 10)                                                                                                            | —    | `.github/workflows/` has no workflow: all checks ran locally only                                                                                                                       |

## AC coverage

| AC   | Test                                                                                                                                                                    | Passing |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | `outbox-processor.int-spec.ts` "stores a committed event PENDING…", "leaves no row… after a rollback"                                                                    | yes     |
| AC-2 | `outbox-event-rules.spec.ts` (accept/reject ids, keys, types, non-object `ids`, message has no value); `prisma-outbox.int-spec.ts` (rejected enqueue stores nothing)     | yes     |
| AC-3 | `outbox-processor.int-spec.ts` retry → `FAILED`, handler called 3×; no handler → `OutboxNoHandlerError:OUTBOX_NO_HANDLER`; `outbox-settings.spec.ts`; `outbox-handler-registry.spec.ts` | yes     |
| AC-4 | `outbox-processor.int-spec.ts` "claims (AC-4)": DELIVERED not rerun; 20 events × 2 pools once each; unexpired claim; reclaim; at limit → FAILED; late outcome discarded | yes     |
| AC-5 | `smtp-email-sender.int-spec.ts` (Mailpit); `email-config.spec.ts` (each check, no value echoed); `email.module.spec.ts` (startup aborts, no secret)                      | yes     |
| AC-6 | `outbox-event-rules.spec.ts` `normalizeLocale`; `outbox-delivery.int-spec.ts` `uk`/`de`/none → stored and mailed                                                         | yes     |
| AC-7 | `error-description.spec.ts`; `json-logger.spec.ts`; `outbox-poller.spec.ts` (sanitized warn, next tick, no overlap, destroy); `outbox-processor.int-spec.ts` "logging (AC-7)" incl. outcome-write failure | yes     |

## Findings

| #   | Severity     | Part        | File:line                                                                     | Finding                                                                                                                                                                                                                                                   | Fix                                                                                                         |
| --- | ------------ | ----------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| 1   | non-blocking | Correctness | `apps/api/src/infrastructure/outbox/outbox-processor.ts:60`                   | The `outbox claim expired` warn logs `attempt` = the expired claim's attempt (`attempts - 1`), while the at-limit `error` logs the claimed `attempts`. Both are "the expired claim's attempt", so consistent; the spec does not fix it (implementer noted). | None needed; state it when promoting the log fields.                                                        |
| 2   | non-blocking | Security    | `apps/api/prisma/migrations/20261112174302_add_outbox_events/migration.sql` | Migration DDL is unqualified (`"outbox_events"`) and lands in `app` only through `?schema=app` / role `search_path`; runtime raw SQL qualifies `app.`. Verified: both databases have `app.outbox_events` and `app._prisma_migrations`, owned by `app_user`. | None; a URL without `?schema=app` is already rejected by `parseDatabaseConfig` for the app (not for the CLI). |
| 3   | non-blocking | Readability | `apps/api/src/infrastructure/outbox/error-description.ts:9`                   | `stringProperty` returns `unknown`; the name suggests a string.                                                                                                                                                                                           | Rename to `propertyOf`.                                                                                     |
| 4   | non-blocking | Readability | `apps/api/src/infrastructure/outbox/outbox-settings.ts:26`                    | `retryDelayMs` falls back to the last delay or `0` for attempts past the list; unreachable with valid settings (the unit test pins `length === maxAttempts - 1`).                                                                                         | Optional: drop the fallback or keep as a guard.                                                             |
| 5   | non-blocking | Correctness | `apps/api/test/support/outbox-test-module.ts:161`                             | `test.%` rows are cleaned only before tests, so `archipelago_test` keeps leftovers (1 after this run) that the e2e poller may claim. Harmless (no handler → retry), no effect on dev DB.                                                                   | Optional `afterAll(cleanTestEvents)` in a later story.                                                      |

No blocking findings. Boundaries: ports in `src/common/` with no NestJS/Prisma import; outbox SQL
only via `UnitOfWork.run` + `prismaClientOf`; `DatabaseModule` unchanged; `OutboxModule` exports
only `Outbox`, `EmailModule` only `EmailSender`; `app` schema only; no Prisma type crosses a
contract (`OutboxEvent` is mapped). Security: `$queryRaw` tagged templates only; stored payload is
type + UUID ids + locale (D-01-12); `last_error` and logs carry class/code only; SMTP and test-DB
config errors never echo values; `.env.example` holds placeholders only; no HTTP surface, so no
authorization or OpenAPI change.

## Migration review (AGENTS.md §7, first Prisma migration)

`20261112174302_add_outbox_events/migration.sql`: creates enums `outbox_status`, `outbox_locale`,
table `outbox_events` (uuid PK default `uuidv7()`, all spec columns, `updated_at NOT NULL` without
default — set by Prisma `@updatedAt` and by the raw SQL), two indexes. Purely additive, no data
change, no `DROP`/`ALTER` of existing objects. Matches `schema.prisma` (check 8). Applied to local
`archipelago` and `archipelago_test` only. Needs PostgreSQL 18 for `uuidv7()`.

## Promote

- `P1` — `apps/api/docs/api-patterns.md` §4 "Not decided yet" — replace the paragraph with:
  "Decided: ID strategy ([ADR-005](../../../docs/adr/ADR-005-id-strategy.md)), date/time handling
  ([ADR-006](../../../docs/adr/ADR-006-date-time-handling.md)), logging format
  ([ADR-007](../../../docs/adr/ADR-007-logging-format.md)). Still without an ADR (AGENTS.md §5):
  API error format, pagination. The first story that needs one is `BLOCKED` until its ADR is
  accepted; the epic backlog's Open questions name that story."
- `P2` — `apps/api/docs/api-patterns.md` new §5 "Outbox and email" (after §4) — insert:
  "## 5. Outbox and email

  Settled in US-00-02-api. Code: `src/common/{outbox,email-sender,clock}.ts` (ports),
  `src/infrastructure/outbox/`, `src/infrastructure/email/` (adapters).

  - Ports live in `src/common/` (no NestJS or Prisma import); adapters in `src/infrastructure/`.
    A module's composition file imports `OutboxModule` / `EmailModule` to get `Outbox` /
    `EmailSender` injected; application code imports only the ports.
  - A side effect is enqueued with `Outbox.enqueue(event, tx)` inside the use case's
    `UnitOfWork.run`; never sent inline. The event holds a `type` constant, `ids` (lowercase
    UUIDs only) and a locale (`en` | `uk`, anything else → `en`); never a token, link, address or
    body (D-01-12). The handler loads what it needs.
  - A handler is a provider extending `OutboxHandler` listed in the owning module's `providers`;
    it is discovered at startup, one per type. Resolving = delivered, throwing = failed attempt;
    delivery is at-least-once, so handlers must tolerate a repeat.
  - Rule decisions read time from the `Clock` port, never `new Date()` (ADR-006); tests inject
    `FakeClock`."
- `P3` — `apps/api/docs/api-patterns.md` §3 "Test levels and files" — append bullets:
  "- `test:int` and `test:e2e` run against `archipelago_test`, derived from `DATABASE_URL` (path
  only) in the vitest configs; `globalSetup` creates and migrates it and a per-worker setup file
  fails closed unless the URL names it. Never point tests at the dev database `archipelago`.
  Run `test:int` and `test:e2e` one after the other.
  - Integration tests that need logs build the module with `.setLogger(new JsonLogger())` before
  `compile()` (the testing logger drops `log` and `warn`), and override `OutboxPoller` with an
  inert value."
- `P4` — `apps/api/docs/api-patterns.md` new §6 "Persistence naming and logging" — insert:
  "## 6. Persistence naming and logging

  - Prisma models use `@@map` / `@map` to snake_case tables and columns in `app`; a model whose
  name would clash with a contract type is suffixed `Record` (`OutboxRecord`).
  - `main.ts` logs through `JsonLogger` (ADR-007). Log calls pass a constant message and a field
  object of allowlisted identifiers; never an `Error`, its `message` or `stack`. Failures are
  described with `describeError` (`errorClass`, `errorCode`)."
- `P5` — `apps/api/AGENTS.md` "Structure" tree — replace
  `│   │   └── email/              # Email port + SMTP adapter (Mailpit locally)` with
  `│   │   └── email/              # SMTP adapter of the EmailSender port (Mailpit locally)`.

## For the human

- **Look at:** `migration.sql` (above), the claim SQL in
  `apps/api/src/infrastructure/outbox/outbox-records.ts:42-71` (`FOR UPDATE SKIP LOCKED`, fenced
  outcomes `:77-117`), and `apps/api/src/infrastructure/outbox/outbox-processor.ts`.
- **ADR to propose/amend:** ADR-007's allowlist should name `errorClass` and `errorCode` (spec
  Open points); this is an ADR change, not a pattern.
- **Accepted residual risks (C4):** at-least-once: a crash or failed `DELIVERED` write after SMTP
  accepted the mail resends below the limit; at the limit it becomes a false
  `FAILED`/`OUTBOX_CLAIM_EXPIRED` although the mail was sent. No alerting, requeue or cleanup (C5).
- **Environment:** checks ran locally only (no CI). The dev-DB `migrate deploy` (plan check 2) was
  not run by this review (permission denied); `migrate status` shows the dev DB up to date.
  Production needs PostgreSQL 18 (`uuidv7()`), `SMTP_URL` and `EMAIL_FROM`, and the migration
  review before any non-local apply.
- **Follow-ups:** US-01-03/06/09/14-api add the business events, handlers and `en`/`uk` templates;
  the first second user of `Clock` moves `SystemClock` out of `OutboxModule` (plan Decisions).
  Optional nits: findings 3–5.
