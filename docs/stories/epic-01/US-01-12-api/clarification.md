---
artifact_type: clarification
story: US-01-12-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-13T17:19:20Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-01/US-01-12-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 10 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: d62ca60c074a }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 5843500a6b06 }
---

# US-01-12-api — Clarification

## Hypothesis

The story adds a server-side brake in front of the existing `POST /api/v1/auth/sign-in`
(US-01-01-api): failures are counted per account and per client, and past a threshold the API
answers `429 rate_limited` with a growing retry-after before it even checks the password, with no
permanent lockout and no difference between known and unknown emails.

## Questions

### Q1 [dependencies] — How NestJS identifies "one client"

- **Status:** answered
- **Question:** The browser talks only to the BFF, so NestJS sees the BFF's address, not the
  user's. How should the per-client limit identify the client?
- **Why it matters:** AC-1 says "for one account or from one client". Without a client key only
  the per-account limit exists, and one attacker can try one password against many emails. A
  forwarded client IP is a cross-layer contract (US-01-01-web must send it) and NestJS must only
  trust it from the BFF.
- **Recommended:** The BFF forwards the client IP (taken from Caddy's `X-Forwarded-For`) in one
  header; NestJS reads it only on sign-in and trusts it because the API is private (AGENTS.md
  §3.5). Missing or malformed header → the per-client limit is keyed on a single "unknown" bucket.
- **Answer:** "BFF forwards client IP (Recommended)"
- **Decision:** C1 — the sign-in request carries the client IP in one BFF-set header; NestJS keys
  the per-client limit on it, trusting it because only the BFF reaches the API; missing or
  malformed → one shared "unknown" bucket. US-01-01-web must forward it (D-01-16).

### Q2 [rules] — Thresholds and the progressive curve

- **Status:** answered
- **Question:** What policy: how many free failures, how the wait grows, its cap, and when the
  count resets?
- **Why it matters:** These are the testable numbers of AC-1/AC-2 (epic §9.3). LOGIN-04 says the
  30-second example is illustrative.
- **Recommended:** Per account: 5 failures free within 15 minutes; from the 6th, refuse with a
  retry-after of 30 s, doubling each further failure (30, 60, 120 … ) capped at 15 minutes. Per
  client: the same curve after 20 failures. The count expires 15 minutes after the last failure.
  Numbers live in configuration (`…Seconds`, ADR-006).
- **Answer:** "5 free, then 30s doubling (Rec.)"
- **Decision:** C2 — account: 5 free failures, then retry-after 30 s doubling per further failure,
  cap 900 s; client: same curve after 20 failures; a counter expires 900 s after its last
  failure; all values configurable (seconds, ADR-006).

### Q3 [rules] — Refused attempts and a successful sign-in

- **Status:** answered
- **Question:** While refused, is the password checked at all, and does a successful sign-in reset
  the counters?
- **Why it matters:** Checking the password during the wait lets an attacker keep guessing; not
  checking it saves Argon2 CPU. Resetting on success decides whether the owner is slowed after
  they get in.
- **Recommended:** A refused attempt is answered `429` before any lookup or hashing and does not
  extend the wait. A successful sign-in clears the account counter; the client counter is left to
  expire (a botnet-free attacker who knows one password should not reset their budget).
- **Answer:** "429 before checking; success clears account (Rec.)"
- **Decision:** C3 — during a wait the attempt is refused with `429` before account lookup or
  hashing and does not extend the wait; a successful sign-in clears the account counter only; the
  client counter expires on its own.

### Q4 [data] — Where the counters live

- **Status:** answered
- **Question:** Should the counters survive an API restart (PostgreSQL in the `app` schema) or
  live in process memory?
- **Why it matters:** Memory loses all counters on every deploy or crash and is lost again if a
  second instance ever runs; PostgreSQL needs a migration and a write per failed attempt.
  Redis is excluded without an ADR (AGENTS.md §9).
- **Recommended:** PostgreSQL table in `app`, keyed by a keyed hash (HMAC) of the normalized email
  or client IP, never the raw values; expired rows cleaned up lazily. The library choice stays at
  PLANNING.
- **Answer:** "PostgreSQL, hashed keys (Rec.)"
- **Decision:** C4 — counters live in a table in the `app` schema, keyed by an HMAC (server-side
  secret) of the normalized email or client IP, never the raw value; expired rows are removed
  lazily; additive migration.

### Q5 [errors] — Response of a throttled attempt

- **Status:** answered-from-repo
- **Question:** What does a throttled attempt return?
- **Why it matters:** The web story (US-01-01-web AC-4) shows retry guidance from it.
- **Recommended:** `429` with `ApiError { code: "rate_limited" }` (ADR-008) and an HTTP
  `Retry-After` header in whole seconds; identical for known and unknown emails (BR-005).
- **Answer:** ADR-008 fixes `429 rate_limited` with the `ApiError` body (no extra fields) and
  identical responses where existence must not leak; BR-005 and epic §7.4 forbid revealing the
  email. The wait therefore travels in the standard HTTP `Retry-After` header (RFC 9110, seconds),
  which ADR-008 does not constrain. Source: ADR-008 "Status → typical code", "Enumeration";
  BR-005.
- **Decision:** C5 — a throttled attempt returns `429 { code: "rate_limited" }` with
  `Retry-After: <whole seconds>`; same for known and unknown emails.

### Q6 [nfr] — Throttling telemetry

- **Status:** answered
- **Question:** What is logged when throttling takes effect?
- **Why it matters:** AC-4 and epic §9.3 require it observable without leaking account existence
  or credentials (NFR-004, ADR-007).
- **Recommended:** One `warn` line per refused attempt: constant message `sign-in throttled`,
  fields `scope` (`account` | `client`), `failureCount`, `retryAfterSeconds`. No email, IP,
  hash or user ID.
- **Answer:** "Scope + counts only (Rec.)"
- **Decision:** C6 — one `warn` per refused attempt, message `sign-in throttled`, fields `scope`
  (`account` | `client`), `failureCount`, `retryAfterSeconds`; never email, IP, key hash, user ID
  or credential.

### Q7 [scope] — Reuse by later stories

- **Status:** answered
- **Question:** Does this story build a reusable throttle, or only the sign-in one?
- **Why it matters:** The story notes reuse by US-01-14-api, US-01-09-api and US-01-16-api.
- **Recommended:** Build one small policy-driven throttle in `identity` used by sign-in only; the
  later stories add their own policy. No speculative endpoints.
- **Answer:** "Policy-driven, sign-in only (Rec.)"
- **Decision:** C7 — one small throttle in `identity` parameterized by a named policy (free
  failures, base wait, cap, expiry); only the sign-in policy is defined and wired in this story.

## Decisions

- C1 (Q1): per-client key = client IP forwarded by the BFF in one header; missing/malformed →
  shared "unknown" bucket.
- C2 (Q2): account 5 free failures, then 30 s doubling capped at 900 s; client the same after 20;
  counter expires 900 s after the last failure; configurable.
- C3 (Q3): refused attempt → `429` before lookup or hashing, wait not extended; success clears
  the account counter only.
- C4 (Q4): counters in an `app` table keyed by HMAC of normalized email / client IP; lazy cleanup.
- C5 (Q5): `429 rate_limited` + `Retry-After` seconds header; identical for unknown emails.
- C6 (Q6): log `warn` "sign-in throttled" with `scope`, `failureCount`, `retryAfterSeconds` only.
- C7 (Q7): policy-driven throttle in `identity`; only the sign-in policy now.
- D-01-16 (Q1): rate-limited NestJS endpoints receive the client IP from the BFF in one header —
  recorded in the epic's decisions.md.

## Assumptions

- A1 (Q2): "progressive slowdown" (LOGIN-04, NFR-008) is met by a growing retry-after; the API
  does not hold requests open with artificial delays.
- A2 (Q2, Q3): a failure is a sign-in answered `401 invalid_credentials`. `400 validation_failed`
  and refused (`429`) attempts are not counted.
- A3 (Q1, Q2): both counters are checked on every attempt; if both are in a wait, the longer
  retry-after is returned and logged with its `scope`. The shared "unknown" client bucket uses the
  client curve.
- A4 (Q4): the HMAC secret is a new required configuration value, validated at startup like
  `JWT_ACCESS_SECRET` (api-patterns §2); its name is fixed in the spec.
- A5 (Q4): counter updates are atomic under concurrent failures (single upsert or conditional
  update in one statement, api-patterns §1), so parallel guesses cannot skip the threshold.

## Out of scope

- Resend, password-reset and Google callback policies (US-01-14-api, US-01-09-api,
  US-01-16-api) — they reuse the throttle with their own policy.
- The rate-limited UI and forwarding the client IP in the BFF (US-01-01-web, per D-01-16).
- CAPTCHA, admin unlock, notifying the owner about attacks, IP allow/deny lists.
- Rate limits on endpoints other than sign-in.

## Needs an ADR

- None. Storage stays in PostgreSQL (no Redis, AGENTS.md §9); error format, logging and
  durations are covered by ADR-006, ADR-007 and ADR-008.

## Spec checklist

- The sign-in endpoint's new behavior and its OpenAPI `429` response with `Retry-After`.
- The client-IP header: name, format, validation, the "unknown" bucket (D-01-16).
- Policy values and their configuration names (seconds, ADR-006); the retry-after formula and cap.
- Order of checks: throttle before lookup and hashing (C3); what counts as a failure (A2); which
  counters a success clears (C3); both scopes and the longer wait (A3).
- Prisma model and additive migration for the counters in `app`: HMAC key, scope, count, last
  failure, wait-until; lazy expiry (C4); the HMAC secret and its startup validation (A4).
- Atomic counting under concurrent failed attempts (A5) with an integration test.
- Identical responses for known and unknown emails (BR-005) with a test.
- The `warn` log line and its allowlisted fields (C6, ADR-007); no email, IP, hash or credential.
- `Clock` for all time decisions (ADR-006) so tests can advance time past the wait (AC-2).

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given 5 failed sign-ins for one account (or 20 from one client, identified by
  the IP the BFF forwards, D-01-16) within the counting window, when the next attempt fails, then further attempts are refused with
  `429 rate_limited` and a `Retry-After` of 30 s that doubles with each further failure up to
  15 minutes, without checking the password. _(LOGIN-AC-05, LOGIN-04)_
- AC-2 changed to: Given the wait has passed, then the correct password signs in and clears the
  account's counter; no account is ever locked permanently, and a counter expires 15 minutes after
  its last failure. _(LOGIN-AC-06)_
- AC-3 unchanged.
- AC-4 changed to: Given an attempt is refused, then one `warn` log line records the scope,
  failure count and retry-after, without email, IP, key hash, user ID, password or any
  credential. _(§7.5, NFR-004)_
- Notes: thresholds and telemetry are settled (C2, C6); counters in PostgreSQL (C4); policy-driven
  throttle reused later (C7).
