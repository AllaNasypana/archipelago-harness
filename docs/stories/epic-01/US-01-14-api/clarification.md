---
artifact_type: clarification
story: US-01-14-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-23T09:15:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-01/US-01-14-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 27 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 19e0f53341ac }
---

# US-01-14-api — Clarification

## Hypothesis

An authenticated `POST` that enqueues one more `identity` verification-email event for the
caller's own Unverified account, guarded by a fixed 60-second cooldown from the last email and by
an extra rate limit, reusing the US-01-06-api handler (which issues the new token at dispatch and
supersedes older unused ones).

## Questions

### Q1 [rules] — What the 60-second cooldown is measured from

- **Status:** answered
- **Question:** Tokens are created when the outbox handler dispatches (D-01-12), not when resend is
  requested. What does the 60 s count from, and does the registration email start it?
- **Why it matters:** Anchoring on the token's `created_at` leaves a gap while the outbox is behind
  (two quick requests → two emails); anchoring on the request needs a stored timestamp (a
  migration).
- **Recommended:** From the last accepted request: a new `users.verification_email_requested_at`
  set in the same transaction as the outbox event, by registration and by every accepted resend,
  read under the `users` row lock. So a resend within 60 s of registration is refused too (EV-04).
- **Answer:** "Від запиту (Recommended)"
- **Decision:** D-01-32: the cooldown counts from the last accepted request for a verification
  email (registration or resend), stored on the user in the same transaction as the outbox event
  (migration in `app`); a resend is accepted only at or after that time + 60 s.

### Q2 [nfr] — Rate-limit numbers beyond the cooldown

- **Status:** answered
- **Question:** Which limits apply on top of the cooldown (EV-04, NFR-008), per account and per
  client IP?
- **Why it matters:** AC-3 needs numbers; they become a `ThrottlePolicy` with `RESEND_*` config
  (api-patterns §9).
- **Recommended:** A `verification_resend` policy where every accepted resend counts: account 5
  free, client 20 free, then a wait of 15 min doubling to 1 h; counters expire after 1 h. Values
  are env-configurable with these defaults.
- **Answer:** "5 / 20, потім 15 хв→1 год (Recommended)"
- **Decision:** Policy `verification_resend` (api-patterns §9), every accepted resend counts and is
  never cleared: account 5 free, client (`X-Client-Ip`, D-01-16) 20 free, then 900 s doubling to
  3600 s; counters expire after 3600 s; env `RESEND_*` with these defaults.

### Q3 [response] — Answer for a Verified caller

- **Status:** answered
- **Question:** AC-5 says nothing is sent for a Verified user. What does the endpoint answer?
- **Why it matters:** The Account page (US-01-08-web) can show a stale "Unverified" state (verified
  in another tab); the answer decides whether it can correct itself.
- **Recommended:** `409 email_already_verified` (ADR-008 format), nothing enqueued, no cooldown or
  counter touched; the web refreshes the status. It reveals only the caller's own state.
- **Answer:** "409 email_already_verified (Recommended)"
- **Decision:** A Verified caller gets `409 email_already_verified` (ADR-008); nothing is enqueued,
  the cooldown time and throttle counters are untouched. Checked before the cooldown and the limit.

### Q4 [errors] — Answer for a refused resend (cooldown or rate limit)

- **Status:** answered-from-repo
- **Answer:** api-patterns §9: a throttle refusal is `429 rate_limited` with `Retry-After` and one
  `warn` line; ADR-008 error format.
- **Decision:** Cooldown and rate limit both answer `429 rate_limited` with `Retry-After` = the
  remaining seconds (AC-2 "remaining wait"); the larger wait wins when both apply.

### Q5 [authz] — Endpoint and who may call it

- **Status:** answered-from-repo
- **Answer:** api-patterns §8: protected routes use `SessionGuard` and the current principal; the
  account read lives at `GET /api/v1/account` (US-01-13-api). EV-07/EV-AC-12: possession of a link
  never authorizes a resend.
- **Decision:** `POST /api/v1/account/verification-email` behind `SessionGuard`; it acts only on
  the principal's own user; no token or email in the request. `401` per §8 without a valid access
  token (AC-4).

### Q6 [data] — Email language

- **Status:** answered-from-repo
- **Answer:** D-01-04 (UI locale of the triggering request, `en` fallback); registration takes an
  optional body `locale` (`workflows/registration/register.request.dto.ts`); outbox locale rules in
  api-patterns §5.
- **Decision:** Optional body `{ locale }`; anything other than `en` | `uk` → `en`; carried in the
  outbox event.

### Q7 [concurrency] — Double submit

- **Status:** answered-from-repo
- **Answer:** Follows from Q1 and api-patterns §1/§9: the check and update run in one Unit of Work
  that locks the `users` row.
- **Decision:** Two simultaneous requests: one is accepted, the other gets `429` (cooldown).

### Q8 [rules] — When earlier links stop working

- **Status:** answered-from-repo
- **Answer:** D-01-12 and `IssueVerificationEmail`: the handler issues the new token at dispatch and
  invalidates earlier unused ones in the same transaction (US-01-06-api).
- **Decision:** Earlier unused links stop working when the new email is dispatched, not at request
  time; the handler is reused unchanged (a new event type or the same handler, settled in the spec).

## Decisions

- D-01-32 (Q1): Cooldown counts from the last accepted request (registration or resend), stored on
  the user in the outbox transaction; migration in `app`.
- C2 (Q2): Throttle policy `verification_resend`: account 5 / client 20 free, then 900 s doubling
  to 3600 s, expiry 3600 s; every accepted resend counts; env `RESEND_*`.
- C3 (Q3): Verified caller → `409 email_already_verified`, nothing changed.
- C4 (Q4): Cooldown or limit → `429 rate_limited` + `Retry-After` (larger wait wins).
- C5 (Q5): `POST /api/v1/account/verification-email`, `SessionGuard`, own account only.
- C6 (Q6): Optional body `locale` (`en` | `uk`, else `en`) carried in the outbox event.
- C7 (Q7): Check and update under the `users` row lock; concurrent duplicates get `429`.
- C8 (Q8): The US-01-06-api handler issues the new token at dispatch and supersedes older ones.

## Assumptions

- A1: Order of checks: Verified (409) → cooldown (429) → throttle reserve (429) → enqueue; a
  refused request changes nothing (no counter reserved by a cooldown refusal).
- A2: Existing users get the new column `NULL`, which means "no cooldown running".
- A3: `Retry-After` is in whole seconds, rounded up.

## Out of scope

- The Account page and its resend UI (US-01-08-web); resend from Check Your Inbox (US-01-09-web is
  password reset only).

## Needs an ADR

- None.

## Spec checklist

- Endpoint `POST /api/v1/account/verification-email`: `SessionGuard`, request DTO (optional
  `locale`), responses `204`, `401` (§8), `409 email_already_verified`, `429 rate_limited` +
  `Retry-After`; OpenAPI and regenerated `packages/api-client`.
- Use case in `identity` (or `workflows/` if registration's write moves there): one Unit of Work
  locking `users`, check order (A1), set the requested-at time, reserve the throttle, enqueue the
  event with locale; registration also sets the time (D-01-32).
- Prisma migration: nullable `timestamptz` column on `app.users` (name in spec); backfill none (A2).
- Outbox event: a new type or the existing `USER_REGISTERED_EVENT` handler path; reuse of
  `IssueVerificationEmail` unchanged (supersede at dispatch, C8).
- `ThrottlePolicy` `verification_resend` + `RESEND_*` config with startup checks (§9).
- Clock port for all time decisions (ADR-006); logging by user ID only, no token or email (§6, §7).
- Tests: unit (cooldown boundary at exactly 60 s, check order, policy waits), integration (row lock
  and concurrent requests, migration, throttle counters, outbox row content), e2e (HTTP codes,
  `Retry-After`, no session → 401, Verified → 409).

## Story changes

Applied to story.md v2 after the human's "yes" (2026-11-23):

- AC-1 → Given a signed-in Unverified user, when resend is requested at least 60 seconds after the
  last accepted request for a verification email (registration or resend), then `204` is answered,
  one verification-email event is enqueued in the outbox, and when it is sent every earlier unused
  link stops working. _(EV-AC-07, EV-04, D-01-32)_
- AC-2 → Given a resend within 60 seconds of the last accepted request, then it is refused with
  `429 rate_limited` and `Retry-After` = the remaining seconds, and nothing changes. _(EV-AC-06)_
- AC-3 → Given more than 5 accepted resends per account or 20 per client IP within the counter
  window, then further resends are refused with `429` and a growing wait (15 min up to 1 h), even
  after the cooldown. _(EV-AC-06, NFR-008)_
- AC-4 unchanged.
- AC-5 → Given a Verified user, then the answer is `409 email_already_verified` and nothing is
  enqueued or counted. _(EV-AC-09 "eligible")_
- Notes: replace "Rate-limit numbers are settled in CLARIFICATION." with "Cooldown anchor D-01-32
  (migration in `app`); limits CLARIFICATION C2."
