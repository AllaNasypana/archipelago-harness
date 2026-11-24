---
artifact_type: test_report
story: US-00-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-12T17:42:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-02-api/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-02-api/plan.md, version: 2 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e9c4b124a4ff }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: AGENTS.md, commit: ae6b8e9275f2 }
  - { path: apps/api/AGENTS.md, commit: e417318873ab }
  - { path: apps/api/docs/api-patterns.md, commit: e417318873ab }
---

# US-00-02-api — Tests (TEST_FIRST)

All paths are under `apps/api/`. "int" = `pnpm --filter @archipelago/api test:int` (needs `pnpm db:up`).

## Tests

| AC   | Test file                                                   | Test name (abridged)                                                                                      | Level |
| ---- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ----- |
| AC-1 | `src/infrastructure/outbox/outbox-processor.int-spec.ts`    | commit: stored PENDING, handler once, DELIVERED; rollback: no row, handler never called                   | int   |
| AC-2 | `src/infrastructure/outbox/outbox-event-rules.spec.ts`      | accepted / rejected id values, keys, types, non-plain `ids`; message never has the value                  | unit  |
| AC-2 | `src/infrastructure/outbox/prisma-outbox.int-spec.ts`       | email id rejected, nothing stored; valid enqueue stores type/ids/locale, no other payload column          | int   |
| AC-3 | `src/infrastructure/outbox/outbox-settings.spec.ts`         | delays 1..4, one delay per retry, claim expiry above SMTP timeouts                                        | unit  |
| AC-3 | `src/infrastructure/outbox/outbox-handler-registry.spec.ts` | duplicate type rejected (pure and at `init()`); `find` known / unknown                                    | unit  |
| AC-3 | `src/infrastructure/outbox/outbox-processor.int-spec.ts`    | retry schedule to `FAILED`, handler called 3 times; no handler -> `OutboxNoHandlerError:OUTBOX_NO_HANDLER` | int   |
| AC-4 | `src/infrastructure/outbox/outbox-processor.int-spec.ts`    | (a) DELIVERED not rerun; (b) 20 events, 2 pools, once each; (c) unexpired claim; (d) reclaim; (e) at limit; (f) late outcome discarded | int   |
| AC-5 | `src/infrastructure/email/email-config.spec.ts`             | accepted values; 11 rejected cases with exact messages, no value echoed                                   | unit  |
| AC-5 | `src/infrastructure/email/email.module.spec.ts`             | invalid `SMTP_URL` aborts compile with `EmailConfigError`, no secret                                      | unit  |
| AC-5 | `src/infrastructure/email/smtp-email-sender.int-spec.ts`    | Mailpit receives one message: recipient, `EMAIL_FROM`, subject, body                                      | int   |
| AC-6 | `src/infrastructure/outbox/outbox-event-rules.spec.ts`      | `normalizeLocale`: `en`/`uk` kept; `de`, `EN-us`, `UK`, ` uk`, `uk `, empty, undefined -> `en`            | unit  |
| AC-6 | `src/infrastructure/outbox/outbox-delivery.int-spec.ts`     | `uk` -> stored and mailed `uk`; `de` and no locale -> `en`                                                | int   |
| AC-7 | `src/infrastructure/outbox/error-description.spec.ts`       | class/code sanitizing, `NonError`, message never present, `Error:EAUTH`                                   | unit  |
| AC-7 | `src/infrastructure/logging/json-logger.spec.ts`            | one JSON line, fields at root, ISO UTC timestamp, no `pid`                                                | unit  |
| AC-7 | `src/infrastructure/outbox/outbox-poller.spec.ts`           | one sanitized `warn`, next tick runs, no overlap, destroy stops and awaits the in-flight tick (fake timers) | unit  |
| AC-7 | `src/infrastructure/outbox/outbox-processor.int-spec.ts`    | one `warn` per retry, one `error` at `FAILED`, expired-claim `warn` / `error`, outcome-write failure `warn` + recovery; no leak in logs or `last_error` | int   |
| —    | `test/support/test-database-url.spec.ts`                    | `testDatabaseUrl` / `assertTestDatabase` guard (plan matrix last row)                                     | unit  |

Test support written here (test code, plan rows 24-27, plus `log-capture.ts`): `test/support/fake-clock.ts`,
`test-email-handler.ts` (`TestEmailHandler`, `RecordingHandler`, `gate`), `mailpit.ts`,
`outbox-test-module.ts`, `log-capture.ts`. IMPLEMENTATION must not recreate or edit them.

## Seams the tests assume (plan gaps, none blocking)

- `OutboxPoller` is built by Nest from `OutboxProcessor` and `OUTBOX_SETTINGS` only (the spec provides exactly these two) and logs through `new Logger(...)` with the second argument an object `{ errorClass, errorCode }`.
- `OutboxProcessor`, `OutboxModule`, `EmailModule` are injected / imported by class; `OutboxModule` must provide `Outbox`, `OutboxProcessor` and consume `Clock`, `OUTBOX_SETTINGS`, `OutboxPoller` as overridable providers (plan row 15); `UnitOfWork` is overridable by token.
- Handlers are discovered from providers of the test module itself (class providers and `useValue` instances) via `DiscoveryService`.
- Test-support code expects `.env` to carry `SMTP_URL` and `EMAIL_FROM`; int tests use `process.env.DATABASE_URL`. Until plan rows 28-32 (`archipelago_test`, `globalSetup`, guard setup) are implemented the int run points at the dev database `archipelago`. Nothing was written there: every int test failed before touching it, and cleanup only deletes `type LIKE 'test.%'`.
- `test-database-url.spec.ts` asserts the thrown message matches `/DATABASE_URL/` (the plan fixes no text); this keeps the stub's `not implemented` from passing a "throws" test.
- A discarded (taken-over) outcome is silent (plan row 13 step 4); not asserted separately.
- The outcome-write failure test makes `UnitOfWork.run` reject only after the handler ran (claim passes), so the claim must be its own `unitOfWork.run`, as planned.

## Stubs

Created so tests compile (IMPLEMENTATION fills them; they throw `not implemented` unless noted):

- `src/common/clock.ts`, `src/common/outbox.ts`, `src/common/email-sender.ts` — complete contracts (no behavior to stub); keep as is.
- `src/infrastructure/outbox/outbox-event-rules.ts`, `error-description.ts`, `outbox-settings.ts` (zeroed `DEFAULT_OUTBOX_SETTINGS`, `OUTBOX_SETTINGS` token, throwing `retryDelayMs`), `outbox-handler-registry.ts` (also holds the trivial `DuplicateOutboxHandlerError` and `OutboxNoHandlerError` classes), `prisma-outbox.ts`, `outbox-processor.ts`, `outbox-poller.ts`, `outbox.module.ts` (constructor throws).
- `src/infrastructure/email/email-config.ts` (`EmailConfigError` complete, `parseEmailConfig` throws), `email.module.ts` (constructor throws).
- `src/infrastructure/logging/json-logger.ts` (constructor throws).
- `test/support/test-database-url.ts` (plan row 28; throws).
- Deleted `src/infrastructure/outbox/.gitkeep` and `src/infrastructure/email/.gitkeep` (plan row 18), because the folders now hold files.

Not touched (IMPLEMENTATION): `prisma/schema.prisma`, migration, `smtp-email-sender.ts`, `main.ts`, `app.module.ts`, `.env.example`, `package.json` (nodemailer), vitest configs, `test/support/test-database.global-setup.ts`, `test/support/test-database.setup.ts`.

## Red run

Environment: PostgreSQL and Mailpit up (`docker ps`), nodemailer not installed, no outbox table or migration.

- `pnpm --filter @archipelago/api test` — exit 1. Test Files 9 failed | 4 passed (13); Tests 75 failed | 18 passed (93). The 18 passing are the existing specs (`database-config`, `prisma-unit-of-work`, `database.module`, `app.controller`); none of the new tests passes.
  - Failure reasons: `Error: not implemented` from a stub (rules, registry, error description, settings, poller `onApplicationBootstrap`, `JsonLogger`, `testDatabaseUrl`, `assertTestDatabase`); `expected Error: not implemented to be an instance of InvalidOutboxEventError | EmailConfigError | DuplicateOutboxHandlerError` (the rejection tests); `expected 0 to be greater than 0 / 50000` (zeroed default settings).
- `pnpm --filter @archipelago/api test:int` — exit 1. Test Files 4 failed | 2 passed (6); Tests 19 failed | 4 passed | 1 skipped (24). The 4 passing are the existing `prisma-unit-of-work` and `prisma.service` int tests. All 19 new int tests (processor 15, prisma-outbox 2, delivery 3 incl. `it.each`) fail with `Error: not implemented` from `OutboxModule` / `EmailModule` while compiling the test module; `smtp-email-sender.int-spec.ts` fails in `beforeAll` for the same reason and its one test is skipped.
- `pnpm --filter @archipelago/api typecheck` and `lint` — pass (stubs and tests type-check).
- Not run: `test:e2e` (no new e2e test; `app.e2e-spec.ts` unchanged), `pnpm build`.
- Limit: the int tests have only been proven red, not green. Their expected sequences follow plan rows 11-13 and the spec and are not exercised against a working processor yet.

## Green on entry

None (first run of this stage).

## Test file hashes

| Test file                                                   | SHA-256                                                          |
| ----------------------------------------------------------- | ---------------------------------------------------------------- |
| `src/infrastructure/email/email-config.spec.ts`             | 6a775ef92a4a898b9c9c087c3ac281d5d5b7dc74ad063e13a1438870d8644e57 |
| `src/infrastructure/email/email.module.spec.ts`             | ba1b73db167513d356395b5b24c115e1db2c5a54b24e0d7cf65fc47d5b2b66ba |
| `src/infrastructure/email/smtp-email-sender.int-spec.ts`    | 38e4d19486d64588186027ee9f65cdf60640bcc6d98e08fc0033ed3a7ebe162c |
| `src/infrastructure/logging/json-logger.spec.ts`            | ba5ce9350be9fde40b2ef313c761bf6516b4d737496328d40521c16138f1deb7 |
| `src/infrastructure/outbox/error-description.spec.ts`       | 2a65bd19c36bd8cc7c8425b13c9ce7ee55f005ea8fb3e151ceec3e0ccb899e8d |
| `src/infrastructure/outbox/outbox-delivery.int-spec.ts`     | 13aa87dedd6842131cca57fe4221f38d3eb1fa4e21e703816cd1108658e87d1f |
| `src/infrastructure/outbox/outbox-event-rules.spec.ts`      | fbc430d012a46adefd2655f8f2a9beddc885e30bfcc4ae50ffccdb1ad851d224 |
| `src/infrastructure/outbox/outbox-handler-registry.spec.ts` | 899463963cb5628eab0fd9279845dec45d220112f5aacf7649f69285da0d7771 |
| `src/infrastructure/outbox/outbox-poller.spec.ts`           | dab15995bdef8d583b50523fc23bf12b43f6cb50ad4d592d6c869674b950a048 |
| `src/infrastructure/outbox/outbox-processor.int-spec.ts`    | 923d5892ab769ffde45faa60ab47e6761e178de95ac20f2f663ce7f0084d9dc2 |
| `src/infrastructure/outbox/outbox-settings.spec.ts`         | efcf0082cae3c916721052286eb3fca6ac4eef56ba98ead4928b7d5cd36d3242 |
| `src/infrastructure/outbox/prisma-outbox.int-spec.ts`       | 1b688f0bec6445a52583ec1eb87594f339090c0e43b2520cb77ba732359717b3 |
| `test/support/test-database-url.spec.ts`                    | 9fa11c62e3fe3bd6fbc3150a1cbb3e6183b98450d1e0697a5c8307c815f3a9b0 |
| `test/support/fake-clock.ts`                                | 10772a3ffa8dc10a7ae29865c93147292bef3b7a685abb6073d7b7d375148149 |
| `test/support/log-capture.ts`                               | a4d29b88d48bd4f0ff93a1b039a213aac9b26d8a2b420bffbe9d024793ec7120 |
| `test/support/mailpit.ts`                                   | a0cf805592d7cae884e929e2e7ddcf938db490a6e772ea9ed1aa31f224fe2d4f |
| `test/support/outbox-test-module.ts`                        | a48b5683f72b6a37dc3a25e40345bdf793b5e7da786c768b52b8f1a4f0fb24ce |
| `test/support/test-email-handler.ts`                        | fbe0f925e1046b9dd6315246302298d85fbc6cdc977c27b6461e31c3cb8537e8 |
