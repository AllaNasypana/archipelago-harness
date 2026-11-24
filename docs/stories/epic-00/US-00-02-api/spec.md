---
artifact_type: specification
story: US-00-02-api
layer: api
version: 2
status: APPROVED
risk: high
updated_at: 2026-11-12T16:45:00Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-00/US-00-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-02-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 6 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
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
feedback:
  - {
      at: 2026-11-12T16:31:00Z,
      from: SPEC_REVIEW,
      key: changes_required,
      path: docs/stories/epic-00/US-00-02-api/spec-review.md,
      version: 1,
    }
---

# US-00-02-api — Transactional outbox and email delivery

## Summary

Adds the post-commit side-effect pipeline to `apps/api`: an outbox table in the `app` schema that
use cases write inside their Unit of Work, an in-process processor that claims due events and runs
the handler of each event type with retries, and an email port with an SMTP adapter (Mailpit
locally). Nothing user-visible changes; later stories (US-01-03/06/09/14-api) add business events,
handlers and templates on top. Proven with a test-only event (A2).

The story's blocker (ADR-005/006/007) is cleared: all three are Accepted.

## Acceptance criteria

- **AC-1** Given a use case enqueues an event with a `TransactionContext` inside
  `UnitOfWork.run`, when the transaction commits, then the event is stored `PENDING` and the next
  processing run hands it to its handler; when the transaction rolls back, no event row exists and
  the handler is never called. _(story AC-1, REG-03, BR-001, EV-01, EV-AC-01, AGENTS.md §3.10)_
- **AC-2** Given an event to enqueue, then it carries only its type, a map of named IDs and a
  locale; it is rejected at enqueue with an error and nothing is stored when an ID value is not a
  canonical lowercase UUID (e.g. an email address, a token, a URL), an ID key does not match
  `^[a-z][a-zA-Z0-9]{0,39}$`, or the type does not match `^[a-z][a-z0-9_.]{0,99}$`.
  _(story AC-1, D-01-12, ADR-005, epic §7.3)_
- **AC-3** Given a handler fails (throws, or no handler is registered for the type), then the
  sanitized last error (error class and code, never the raw message) is recorded and the event is
  `PENDING` again, due after the retry delay; when the failed attempt was the last allowed
  (`attempts` = max attempts, counted at claim), the event is `FAILED` and no later run picks it
  up. The handler is therefore called at most max-attempts times. _(story AC-2, epic §7.10, C3,
  C5, ADR-007)_
- **AC-4** Given an event recorded `DELIVERED`, then no later run hands it to a handler again.
  Given two processing runs execute concurrently over the same due events, then each event's
  handler is called exactly once, and no run claims an event whose claim has not expired. Given a
  claimed event whose processor stopped before recording an outcome, then after the claim expires:
  below the attempt limit, the next run claims it again (a new counted attempt) and calls the
  handler (at-least-once); at the attempt limit, the next run marks it `FAILED` with last error
  `OUTBOX_CLAIM_EXPIRED` without calling the handler. An outcome reported for a claim that has
  expired and been taken over is discarded. _(story AC-2, C4, C5)_
- **AC-5** Given a handler sends an email through the `EmailSender` port, then the SMTP adapter
  delivers it, and locally Mailpit receives it with the given recipient, subject and body. Startup
  aborts, with a message that names the failed check only (never the value), when `SMTP_URL` is
  missing, is not a URL, has a scheme other than `smtp` / `smtps` or has no host, or when
  `EMAIL_FROM` is missing or not a single email address. _(story AC-3, AGENTS.md §2, BRD D8,
  api-patterns §2)_
- **AC-6** Given an event enqueued with locale `en` or `uk`, then the stored event and the handler
  receive that locale and the test email is rendered in it; given a missing or unsupported locale
  (e.g. `de`, `EN-us`, `UK`, ` uk`, empty), then `en` is stored and used — only the exact codes
  `en` and `uk` are supported. _(story AC-4, D-01-04)_
- **AC-7** Given processing or delivery fails, then exactly one JSON log entry per failure is
  written with `errorClass` and `errorCode` (plus `eventId`, `eventType`, `attempt` when the event
  is known), and neither the logs nor the stored last error contain the raw error message, the
  email body, a link, a token or the recipient's email address:

  | Failure                                                                 | Level   | Then                                                                                                                |
  | ----------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------- |
  | handler fails, attempts remain                                          | `warn`  | event retried (AC-3)                                                                                                |
  | handler fails at the last attempt; expired claim at the limit           | `error` | event `FAILED`, logged once (AC-3, AC-4)                                                                            |
  | expired claim reclaimed below the limit                                 | `warn`  | `errorCode` `OUTBOX_CLAIM_EXPIRED`; handler called again (AC-4)                                                     |
  | processor failure: claim query, outcome write, or any error in the tick | `warn`  | the poller keeps running and the next tick runs; the event stays as stored: due again, or a claim that expires (C4) |

  _(story AC-5, NFR-004, AGENTS.md §7, ADR-007, epic §7.10, C4, C5)_

## Out of scope

- Business events, their handlers and templates (US-01-03/06/09/14-api) (C3).
- Alerting, manual requeue of `FAILED` events, cleanup / retention of delivered events (C5, A1).
- Any HTTP endpoint or OpenAPI change.
- A separate worker process, queue or broker (C1, AGENTS.md §9).
- Exactly-once delivery: a duplicate after a crash between SMTP acceptance and recording
  `DELIVERED` is accepted (C4).

## Design — api

### Endpoints

None. The story adds no route; the OpenAPI document is unchanged. The API error format (still
without an ADR, api-patterns §4) is therefore not needed here.

### Request DTO / Response DTO

None (no HTTP surface). The application contracts below replace them.

### Application contracts

Ports follow the `UnitOfWork` precedent (api-patterns §1): abstract classes in `src/common/` with
no NestJS or Prisma import, so module `application/` code and `workflows/` depend on them without
reaching into `src/infrastructure/`. Each has at least the 2+ concrete users AGENTS.md "Backend
rules" requires for `common/` (US-01-03/06/09/14-api).

| Contract        | Location      | Shape (illustrative names; PLANNING fixes the exact ones)                                                                                                                 |
| --------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Outbox`        | `src/common/` | `enqueue(event: { type: string; ids: Record<string, string>; locale?: string }, tx: TransactionContext): Promise<void>` — writes in `tx`; never opens its own transaction |
| `OutboxEvent`   | `src/common/` | what a handler receives: `{ id, type, ids, locale: 'en' \| 'uk', attempt }` (not the Prisma model, which is named `OutboxRecord`)                                         |
| `OutboxHandler` | `src/common/` | `{ type: string; handle(event: OutboxEvent): Promise<void> }`; resolving with no error = delivered, throwing = failed attempt                                             |
| `EmailSender`   | `src/common/` | `send(message: { to: string; subject: string; text: string; html?: string }): Promise<void>`                                                                              |
| `Clock`         | `src/common/` | `now(): Date` (ADR-006; added by this story as its first user)                                                                                                            |

- **Handler registry:** one handler per event type, contributed by the owning module through the
  outbox module's registration API (mechanism: PLANNING). A second handler for the same type fails
  at startup. An event whose type has no handler is a failed attempt with error code
  `OUTBOX_NO_HANDLER` (same retry path, AC-3).
- **Processor:** exposes one callable step, "process due events" (claim → handle → record), which
  the in-process poller calls on an interval (C1) and tests call directly with a fake `Clock`
  (ADR-006). The poller catches every error of a tick (AC-7) and stops on application shutdown
  (`enableShutdownHooks`, api-patterns §2).
- **Adapters:** `src/infrastructure/outbox/` (Prisma `Outbox` adapter via `prismaClientOf(tx)`,
  processor, poller, module); `src/infrastructure/email/` (SMTP `EmailSender`, config parsing,
  module).

### Errors

No HTTP errors. Internal failures the caller must tell apart:

| Failure                                           | Where            | Behavior                                                                       |
| ------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------ |
| Invalid event (ID, key or type fails its pattern) | `Outbox.enqueue` | throws a dedicated error class; caller's Unit of Work rolls back (AC-2)        |
| Handler throws / no handler                       | processor        | failed attempt: retry or `FAILED` (AC-3), logged (AC-7)                        |
| Claim expired (processor stopped)                 | processor        | reclaimed, or `FAILED` at the limit (AC-4), logged (AC-7)                      |
| Processor step fails (DB error in claim / record) | poller           | logged, tick ends, next tick runs; event recovers by claim expiry (AC-7)       |
| SMTP config missing or invalid                    | startup          | bootstrap aborts; message names the check, never the URL or credentials (AC-5) |

### Authorization

Not applicable: no caller-facing surface. Only code inside `apps/api` enqueues events.

### Domain rules

Owned by the technical outbox (`src/infrastructure/outbox`), not a business module.

| Rule                 | Detail                                                                                                                                                                                                                                                                                                                                                     | Source              |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| Same transaction     | enqueue writes through the caller's `TransactionContext`; a rollback removes the event                                                                                                                                                                                                                                                                     | AC-1, §3.9–3.10     |
| Payload by shape     | `ids` values: canonical lowercase UUIDs (ADR-005); keys: `^[a-z][a-zA-Z0-9]{0,39}$` (`userId`); `type`: `^[a-z][a-z0-9_.]{0,99}$` (`test.email`). The patterns block `@`, `/`, `:` and whitespace, so no address or URL fits; an alphanumeric token in a key or type cannot be told apart by shape — keys and types are code constants, never request data | AC-2, D-01-12       |
| Locale normalization | at enqueue: exactly `en` / `uk` kept, anything else (missing, unsupported, other case, padded) → `en`; one pure function, unit-tested. Exact codes because the locale is the app's own UI locale value, never free text; D-01-04 treats any other value as unsupported                                                                                     | AC-6, D-01-04       |
| State model          | `PENDING` → `PROCESSING` (claimed) → `DELIVERED` \| `PENDING` (retry, with next-attempt time) \| `FAILED` (last attempt or expired claim at the limit); `DELIVERED` and `FAILED` are terminal                                                                                                                                                              | AC-3, AC-4, C5      |
| Due to handle        | `PENDING` with `next_attempt_at` ≤ `Clock.now()`, or `PROCESSING` with `locked_until` ≤ `Clock.now()` and `attempts` < max attempts                                                                                                                                                                                                                        | AC-1, AC-4          |
| Due to fail          | `PROCESSING` with `locked_until` ≤ `Clock.now()` and `attempts` = max attempts → `FAILED`, last error `OUTBOX_CLAIM_EXPIRED`, inside the claim transaction                                                                                                                                                                                                 | AC-4, C5            |
| Claim (lease)        | one short committed transaction: select due rows `FOR UPDATE SKIP LOCKED` (batch size: PLANNING), set `PROCESSING`, `attempts + 1`, `locked_until = now + claim expiry`. The handler runs after that commit, outside any transaction. No run claims an event whose `locked_until` is in the future                                                         | AC-4, C4            |
| Fenced outcome       | `DELIVERED` / retry / `FAILED` is written only `WHERE id = … AND status = PROCESSING AND attempts = <claimed attempt>`; zero rows updated = claim was taken over, the outcome is discarded                                                                                                                                                                 | AC-4, C4            |
| Claim expiry         | configuration (PLANNING sets the value) that must exceed the SMTP adapter's connection + socket timeouts, so a live send cannot outlast its claim                                                                                                                                                                                                          | AC-4, C4            |
| Retry                | schedule (delays) and maximum attempts are configuration decided at PLANNING (C3); `attempts` is incremented at claim and is the only counter; durations in ms or s with the unit in the name (ADR-006)                                                                                                                                                    | AC-3, AC-4          |
| Sanitized error      | the stored last error (`<errorClass>:<errorCode>`) and the log fields `errorClass` / `errorCode` hold the error class and its `code` / SMTP response code only — never `message`, which can echo the recipient                                                                                                                                             | AC-3, AC-7, ADR-007 |

### Persistence

First `app`-schema model and first migration (`apps/api/prisma/migrations/`, Prisma 7, owned by
`app_user`).

Model `OutboxRecord` → table `app.outbox_events` (`@@map`; snake_case columns via `@map`). The
model name differs from the `OutboxEvent` contract so the Prisma type is never mistaken for it
(AGENTS.md §3.6).

| Column            | Type                                                                | Notes                                                                     |
| ----------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `id`              | `uuid` default `uuidv7()`                                           | ADR-005                                                                   |
| `type`            | `varchar(100)`                                                      |                                                                           |
| `ids`             | `jsonb`                                                             | `{ name: uuid }` only (AC-2)                                              |
| `locale`          | enum `en` \| `uk`                                                   | normalized (AC-6)                                                         |
| `status`          | enum `PENDING` `PROCESSING` `DELIVERED` `FAILED`, default `PENDING` |                                                                           |
| `attempts`        | `integer` default 0                                                 |                                                                           |
| `next_attempt_at` | `timestamptz(3)`                                                    | set from `Clock.now()` at enqueue (ADR-006: rule decisions use the Clock) |
| `locked_until`    | `timestamptz(3)` null                                               | claim expiry; set whenever `status = PROCESSING` (lease)                  |
| `last_error`      | `varchar(200)` null                                                 | class + code only (AC-3, AC-7)                                            |
| `created_at`      | `timestamptz(3)` default `now()`                                    | audit (ADR-006)                                                           |
| `updated_at`      | `timestamptz(3)` `@updatedAt`                                       | audit                                                                     |

- Indexes on `(status, next_attempt_at)` and `(status, locked_until)` for the due-events query.
- `uuidv7()` needs PostgreSQL 18 (pinned 18.6).
- Migration is additive (new table, new enums); no data change.

### Side effects

- Email is sent only by handlers, only after the enqueuing transaction committed (the processor
  reads committed rows only), through `EmailSender` (AGENTS.md §3.10).
- SMTP adapter: configured from env and validated at startup like `parseDatabaseConfig`
  (api-patterns §2) — `SMTP_URL` (e.g. `smtp://localhost:1025` for Mailpit) and `EMAIL_FROM`, both
  required; added to `apps/api/.env.example` with placeholders. SMTP library: PLANNING
  (nodemailer or `@nestjs/mail`, apps/api/AGENTS.md "candidates only").
- Logging (ADR-007): `ConsoleLogger` with `json: true` wired in `main.ts` (this story is the
  first to log); constant messages (`outbox event delivery failed`, `outbox event failed
permanently`, `outbox claim expired`, `outbox processing failed`); fields `eventId`, `eventType`,
  `attempt`, `errorClass`, `errorCode` — the first three on the ADR-007 allowlist, the last two
  the exact names of its "error class / code".

### Shared vectors

None: no rule here is mirrored by a web form (ADR-004).

### Tests (levels per api-patterns §3)

| AC   | Level              | What                                                                                                                                                                                                                                                                                                                                                                                                         |
| ---- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC-1 | integration        | enqueue inside `UnitOfWork.run` → commit: row `PENDING`, processing run calls the test handler; reject: no row, handler not called                                                                                                                                                                                                                                                                           |
| AC-2 | unit + int         | unit: ID values (email, token-like string, URL, uppercase UUID rejected; lowercase UUID accepted); keys (`user@x`, `a/b`, `UserId`, 41 chars rejected; `userId` accepted); type (`a@b.c`, `https://x`, `Test`, 101 chars rejected; `test.email` accepted); int: rejected enqueue stores nothing                                                                                                              |
| AC-3 | integration        | failing test handler + fake `Clock`: attempts and last error recorded, due again after delay, `FAILED` after the last attempt, not picked up afterwards                                                                                                                                                                                                                                                      |
| AC-4 | integration        | `DELIVERED` not reprocessed; two concurrent runs → handler called once per event; unexpired claim not reclaimed; expired claim below the limit reclaimed with `attempts + 1`; expired claim at the limit → `FAILED`, `OUTBOX_CLAIM_EXPIRED`, handler not called; late outcome from a taken-over claim discarded                                                                                              |
| AC-5 | integration + unit | send through the SMTP adapter, assert via Mailpit HTTP API (`pnpm db:up`); unit: each listed `SMTP_URL` / `EMAIL_FROM` check fails fast without echoing the value                                                                                                                                                                                                                                            |
| AC-6 | unit + int         | unit: locale normalization (`en`, `uk` kept; `de`, `EN-us`, `UK`, ` uk`, empty, missing → `en`); int: `uk` event → Mailpit receives the `uk` test email; `de` → `en`                                                                                                                                                                                                                                         |
| AC-7 | unit + int         | captured logger output and stored last error for a failing handler whose error message contains a recipient address, a token and a link: none appear; one `warn` per retry, one `error` at `FAILED`; expired-claim `warn` / `error`; processor step made to fail (e.g. the outcome write throws) → one `warn` with `errorClass` / `errorCode` and no raw message, and the next tick still runs (fake timers) |

The test event type, its handler and its `en`/`uk` test template live in test code only (A2).

## Open points

- **Promotion at HUMAN_ACCEPTANCE:** api-patterns §4 still lists ID strategy, date/time and
  logging as undecided; ADR-005/006/007 say it should point to them. Also candidates for
  api-patterns: the outbox/`EmailSender`/`Clock` ports and handler registry; ports live in
  `src/common/` and adapters in `src/infrastructure/` (the apps/api/AGENTS.md structure comment
  "infrastructure/email/ — Email port + SMTP adapter" should then say adapter only); the Prisma
  `@@map`/`@map` snake_case naming and `…Record` model naming used here; `ConsoleLogger` JSON
  wiring; log fields `errorClass` and `errorCode` added to the ADR-007 allowlist.
- **Migration review:** first Prisma migration in the repo — needs the task-appropriate review of
  AGENTS.md §7.
- **PLANNING decisions:** retry delays and max attempts (C3); poll interval, batch size and claim
  expiry value (above the SMTP timeouts); SMTP library and its timeouts; handler registration
  mechanism; whether status/locale are Prisma enums or checked text.
- **Tests vs poller:** the background poller must not run during integration tests (or tests must
  not race it); how it is switched off is a PLANNING detail.
- **D-01-12 consequence:** a retry re-runs the handler, so a business handler may issue a new token
  and send a new link (already accepted in D-01-12); this story's test handler has no token.

## Feedback addressed

SPEC_REVIEW v1 (2026-11-12T16:31:00Z, `changes_required`):

| #   | Finding                                       | Change                                                                                                                                                                                                                                                           |
| --- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | Claim / crash-recovery model contradictory    | Lease model fixed; the row-lock option is removed. Domain rules "Claim (lease)", "Due to handle", "Fenced outcome", "Claim expiry"; `locked_until` set whenever `PROCESSING`; AC-4 restated; PLANNING keeps only the expiry value, batch size and poll interval. |
| F2  | Abandoned claim at the last attempt undefined | AC-4 extended: at the limit, the expired claim is `FAILED` with `OUTBOX_CLAIM_EXPIRED`, handler not called; rule "Due to fail"; one `attempts` counter incremented at claim (AC-3, "Retry"); `error` log in the AC-7 table; test row AC-4.                       |
| F3  | "Processing fails" uncovered                  | AC-7 now covers processing and delivery failures, with a level and outcome per case; processor failures are `warn` (recovered by claim expiry, ADR-007 levels), the poller keeps running; Errors table and test row AC-7 extended. Still 7 ACs.                  |
| F4  | Keys and `type` unchecked                     | Patterns for keys and `type` in AC-2 and "Payload by shape", with their limit stated honestly; reject vectors in the AC-2 test row.                                                                                                                              |
| F5  | SMTP checks not listed                        | Checks for `SMTP_URL` and `EMAIL_FROM` listed in AC-5. Kept in AC-5, not a separate AC: one more would exceed the spec-writer limit of about 7 ACs; the checks are tested separately (AC-5 unit row).                                                            |
| F6  | Log field names                               | `errorClass`, `errorCode` named (AC-7, Side effects); listed for promotion under Open points.                                                                                                                                                                    |
| F7  | Port location vs structure comment            | Choice kept; added to the promotion list in Open points.                                                                                                                                                                                                         |
| F8  | 7 ACs; name clash                             | Prisma model renamed `OutboxRecord` (table `app.outbox_events`). AC count stays 7, each traced to a story AC (story AC-1 → AC-1/2, AC-2 → AC-3/4, AC-3 → AC-5, AC-4 → AC-6, AC-5 → AC-7); none merges without losing a separate test.                            |
| F9  | Case variants of the locale                   | Kept exact codes, with the reason in "Locale normalization"; `UK` and ` uk` → `en` added to AC-6 and its test row.                                                                                                                                               |
