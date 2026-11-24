---
artifact_type: clarification
story: US-00-02-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-12T16:30:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 6 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e9c4b124a4ff }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: AGENTS.md, commit: ae6b8e9275f2 }
  - { path: apps/api/AGENTS.md, commit: e417318873ab }
  - { path: apps/api/docs/api-patterns.md, commit: e417318873ab }
---

# US-00-02-api — Clarification

## Hypothesis

The story builds the reusable post-commit side-effect pipeline (an `app`-schema outbox table
written inside the Unit of Work, an in-process processor with retries, and an email port with an
SMTP adapter) and proves it with a test event; the open points are what the outbox may store
(secrets, recipients), what "not delivered again" can honestly promise over SMTP, and what happens
when retries run out.

## Questions

### Q1 [data] — What an outbox event may store

- **Status:** answered
- **Question:** May an outbox event's payload hold the raw one-time token (or the full link) and
  the recipient's email address, or only IDs + locale, with the email built at dispatch time?
- **Why it matters:** Epic §7.3 says only token hashes are stored; a raw token in the outbox
  table breaks that. Building at dispatch time changes the port shape for US-01-03/06/09/14-api
  (epic-wide).
- **Recommended:** IDs + locale only; the owning module issues the token (hash stored, older ones
  invalidated) and resolves the recipient at dispatch.
- **Answer:** "IDs + locale only (Recommended)"
- **Decision:** The outbox payload holds event type, IDs and locale only — never a token, link,
  recipient address or email body. The handler builds the email at dispatch time. Epic-wide:
  D-01-12.

### Q2 [rules] — "Not delivered again" over SMTP

- **Status:** open
- **Question:** AC-2 says a delivered event is never delivered again. SMTP has no idempotency key:
  a crash after the SMTP server accepts the mail but before the event is marked delivered sends it
  twice. Accept at-least-once (rare duplicate) and reword AC-2?
- **Why it matters:** Exactly-once is not testable or achievable with SMTP; AC-2 must be honest.
- **Recommended:** At-least-once; an event recorded as delivered is never processed again, and
  two processors never claim the same event at once.
- **Answer:** "At-least-once, reword AC-2 (Recommended)"
- **Decision:** Delivery is at-least-once. A delivered event is never reprocessed; concurrent
  processors never claim the same event; a rare duplicate after a crash between send and record is
  accepted.

### Q3 [rules] — When retries run out

- **Status:** open
- **Question:** After the last retry, is the event kept in a terminal `FAILED` state with the last
  error, with no automatic alert in MVP?
- **Why it matters:** Defines the event state model and what an operator sees.
- **Recommended:** Terminal `FAILED` with attempt count and sanitized last error, logged once,
  never retried automatically; no alerting in MVP.
- **Answer:** "Terminal FAILED, logged, no alert (Recommended)"
- **Decision:** After the last attempt the event is `FAILED` (attempt count, sanitized last
  error), logged once per AC-5, never retried automatically; no alerting or requeue in MVP.

### Q4 [scope] — How processing is triggered

- **Status:** answered-from-repo
- **Question:** Separate worker, queue, or in-process?
- **Why it matters:** New infrastructure needs an ADR.
- **Answer:** AGENTS.md §2 (single VPS, Docker Compose) and §9 (no Redis, Kafka or other major
  component without approval): processing runs inside the API process, polling the `app` outbox
  table. Library choice (`@nestjs/schedule`, `@nestjs/outbox` or hand-written) is a PLANNING
  decision (apps/api/AGENTS.md "candidates only").
- **Decision:** In-process polling of the outbox table; no new infrastructure.

### Q5 [rules] — Email language

- **Status:** answered-from-repo
- **Answer:** D-01-04: the UI locale of the triggering request, `en` fallback. AC-4 already says it.
- **Decision:** AC-4 stands.

### Q6 [scope] — Business events and templates

- **Status:** answered-from-repo
- **Answer:** story.md Notes: proven with a test event only; business events and templates belong
  to US-01-03/06/09/14-api. Retry schedule and limit are decided at PLANNING.
- **Decision:** Only the pipeline and a test event; no business templates.

### Q7 [dependencies] — Project-wide conventions without an ADR

- **Status:** answered-from-repo
- **Answer:** api-patterns §4 and backlog Open questions: the outbox table needs an ID strategy and
  timestamps (date/time handling), AC-5 needs the logging format. None has an ADR.
- **Decision:** Needs three ADRs (below); the story is `BLOCKED` until they are accepted.

## Decisions

- C1 (Q4): In-process polling of the `app` outbox table; no new infrastructure.
- C2 (Q5): Email locale per D-01-04.
- C3 (Q6): Test event only; retry schedule and limit at PLANNING.
- D-01-12 (Q1): Outbox payload = event type + IDs + locale; the email (token, link, recipient)
  is built by the owning module's handler at dispatch — recorded in the epic's decisions.md.
- C4 (Q2): At-least-once delivery; no reprocessing once delivered; no concurrent claim of one
  event; a rare duplicate after a crash between send and record is accepted.
- C5 (Q3): After the last attempt the event is terminally `FAILED` (attempts, sanitized last
  error), logged once, not retried; no alerting or requeue in MVP.

## Assumptions

- A1: Delivered and `FAILED` events are kept; no cleanup job in this story.
- A2: The test event and its handler live in test code only; no production event type is added.

## Out of scope

- Business events and their email templates (US-01-03/06/09/14-api).
- Monitoring or alerting infrastructure; manual requeue of `FAILED` events (C5).
- Cleanup / retention of delivered events.

## Needs an ADR

- ID strategy — outbox event IDs; blocks this story (api-patterns §4).
- Date/time handling — `created_at`, next-attempt time, retry timing; blocks this story.
- Logging format — AC-5 failure logs; blocks this story.

## Spec checklist

- `app`-schema outbox table: columns (event type, payload of IDs + locale, status
  `PENDING`/`PROCESSING`/`DELIVERED`/`FAILED` or equivalent, attempts, next-attempt time,
  sanitized last error, timestamps), indexes, migration — IDs and timestamps per the accepted ADRs.
- Enqueue port taking `TransactionContext` (api-patterns §1); payload type rejects secrets by shape
  (D-01-12).
- Processor: in-process polling, claim without double processing under concurrency (C4),
  per-event-type handler registry, retry schedule and attempt limit (PLANNING), terminal `FAILED`
  (C5).
- Email port + SMTP adapter configured from env (fail fast like api-patterns §2), Mailpit locally;
  locale selection and `en` fallback (D-01-04).
- Logging per the accepted logging ADR: event ID, type, attempt, failure class — never body, link,
  token or recipient (AC-5, NFR-004).
- Tests: integration for commit/rollback, claim, retry, `FAILED`; integration against Mailpit for
  SMTP; unit for locale fallback and log redaction.

## Story changes

Edits to story.md, applied after confirmation (human: "yes", 2026-11-12; story.md v2):

- AC-1 changed to: Given a use case enqueues an event inside the Unit of Work, when the
  transaction commits, then the event is processed after the commit; when it rolls back, the event
  does not exist and nothing is sent. The event stores its type, IDs and locale only — never a
  token, link, recipient address or email body. _(REG-03, EV-01, AGENTS.md §3.10, D-01-12)_
- AC-2 changed to: Given an event whose delivery fails, then it is retried later and each failure
  is recorded; after the last attempt it is `FAILED` and not retried again. Given an event recorded
  as delivered, then it is not processed again, and no event is claimed by two processors at once
  (delivery is at-least-once). _(§7.10, AGENTS.md §3.10, C4, C5)_
- Notes: add: Payload per D-01-12; at-least-once delivery (C4); no alerting, requeue or cleanup
  in this story.

