---
artifact_type: clarification
story: US-01-10-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-23T15:12:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-01/US-01-10-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 29 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: f1671dd2dd8e }
---

# US-01-10-api — Clarification

## Hypothesis

A public `POST` takes the reset token, a new password and its confirmation; in one transaction it
consumes the token (US-01-09-api's `password_reset_tokens`), stores the new hash and bumps the
user's `sessionGeneration` so every session and refresh credential dies, and issues no session.
The open questions are side effects the documents leave unsaid: email verification, sign-in
throttle, and throttling this endpoint.

## Questions

### Q1 [rules] — Does a completed reset verify the email?

- **Status:** answered
- **Question:** When an Unverified account completes a reset, is its email marked Verified?
- **Why it matters:** Deferred here by US-01-09-api (Out of scope). Changes the transaction, the
  Unverified banner afterwards, and tests.
- **Recommended:** Yes: set `email_verified_at = now` if it is null, in the same transaction. The
  reset link reached that inbox, the same proof a verification link gives (BR-004). Unused
  verification links are left alone; US-01-06-api already handles a link for a Verified account.
- **Answer:** "Так, підтверджувати (Recommended)"
- **Decision:** A successful reset sets `email_verified_at = now` when it is null, in the reset
  transaction. → D-01-34.

### Q2 [rules] — Sign-in throttle after a reset

- **Status:** answered
- **Question:** Should a successful reset clear the `sign_in` throttle counter of that email, so
  the user is not still waiting up to 3600 s on Login?
- **Why it matters:** NFR-008 "no permanent lockout"; RESET-03 sends the user straight to Login.
- **Recommended:** Yes, clear only the `account` scope of `sign_in` for the normalized email
  (`clearAfterSuccess`-like, inside the transaction); keep the client scope.
- **Answer:** "Так, лише account (Recommended)"
- **Decision:** A successful reset deletes the `sign_in` `account` counter of the account's
  normalized email in the reset transaction (lock order `users` → account counter, api-patterns
  §9); the `client` counter is untouched. → D-01-34.

### Q3 [nfr] — Throttle on the reset endpoint itself

- **Status:** answered
- **Question:** Does completing a reset need its own rate limit?
- **Why it matters:** NFR-008 names "reset"; the request side already has `password_reset`.
- **Recommended:** No. The token is 256 random bits, so guessing is infeasible; a failed attempt
  changes nothing. Saves a policy and config.
- **Answer:** "Ні (Recommended)"
- **Decision:** No throttle policy on the completion endpoint (C1).

### Q4 [rules] — Answered from the repo

- **Status:** answered-from-repo
- **Answer:**
  - Revocation: bump `users.session_generation` and set `revokedAt` on the user's open sessions in
    the reset transaction, exactly as sign-in does; the guard and refresh then answer
    `session_invalid` (ADR-010 "Password reset (US-01-10-api) bumps the generation the same way",
    api-patterns §8). No session or token is issued (RESET-03, RESET-AC-09).
  - Consumption: `SELECT … WHERE token_hash = $1 FOR UPDATE`, pure decision
    `valid | expired | invalid` (expiry exclusive, `Clock`), conditional `UPDATE … WHERE
    consumed_at IS NULL AND invalidated_at IS NULL` (api-patterns §1). Two concurrent submits:
    exactly one wins (AC-5).
  - Outcomes mirror D-01-30: `password_reset_link_expired` (unused, at or after expiry) and
    `password_reset_link_invalid` (unknown, used or superseded); HTTP status as the verify
    endpoint uses (spec); neither reveals the account.
  - Password: BR-002 / D-01-11 rules with `passwordVectors`; confirmation must equal exactly
    (`passwordConfirmationPassword` vectors), validated in the DTO like `RegisterRequestDto`
    (ADR-004). Hashing: Argon2id per ADR-009, outside the transaction, decision re-checked by the
    conditional write (api-patterns §1).
  - Reusing the current password is allowed (RESET-04, RESET-AC-06): no comparison.
  - An account without a password (Google-only, later) simply gets its first hash (RESET-05);
    tested with US-01-17-api.
- **Decision:** Taken as given unless the human vetoes.

## Decisions

- D-01-34 (Q1, Q2): A successful password reset also verifies an Unverified email and clears the
  `sign_in` account throttle counter for that email, in the reset transaction — recorded in the
  epic's decisions.md.
- C1 (Q3): No rate limit on the completion endpoint.

## Assumptions

- A1 (Q4): Success is `204` with an empty body; the outcome codes are
  `password_reset_link_expired` and `password_reset_link_invalid`, by analogy with D-01-30.

## Out of scope

- The Reset Password page and its result states (US-01-10-web).
- A "your password was changed" notification email (no requirement names one).
- Throttling the completion endpoint (C1).
- Google-only specifics (US-01-17-api, GOOG-AC-12); here an account without a password simply
  gets its first hash.

## Needs an ADR

- None.

## Spec checklist

- Endpoint: public `POST /api/v1/auth/password-reset/…` (path and operationId in spec), OpenAPI +
  regenerated client.
- DTO: `token` (string, bounds), `password` (BR-002, D-01-11, `passwordVectors`),
  `passwordConfirmation` (exact match, confirmation vectors); extras → `400`.
- Outcomes: `204`; `password_reset_link_expired`; `password_reset_link_invalid` (unknown, used,
  superseded); `400 validation_failed`; status codes per ADR-008 and the verify precedent.
- One transaction: lock token row, pure decision, conditional consume, write new Argon2id hash
  (hashed before the transaction, ADR-009), bump `session_generation` and revoke open sessions
  (ADR-010), set `email_verified_at` if null, delete the `sign_in` account counter; lock order.
- Concurrency: two submits with one token → exactly one `204`, the other `invalid`.
- No session or token in the response; logs carry `userId` only, never token or password.
- Tests: unit (decision, DTO with vectors), int (atomicity, revocation, verification, counter,
  concurrency), e2e (HTTP contract, OpenAPI drift).

## Story changes

- AC-1 → Given a valid, unused, not superseded token before its expiry and a compliant password
  with a matching confirmation, then in one transaction the token is consumed and the new
  password hash stored; the current password may be reused; the answer is `204`.
  _(RESET-AC-05, RESET-AC-06, RESET-AC-07)_
- AC-2 → Given success, then every session and refresh credential of the account is refused
  afterwards, no new session is issued, an Unverified email becomes Verified, and the `sign_in`
  account throttle counter of that email is cleared. _(RESET-AC-08, RESET-AC-09, SES-AC-12,
  RESET-03, D-01-34)_
- AC-3 → Given a token at or after its 30-minute expiry, then the outcome is
  `password_reset_link_expired`; given an unknown, used or superseded token, then
  `password_reset_link_invalid`; in both cases nothing changes. _(RESET-AC-02, RESET-AC-10, A1)_
- AC-4, AC-5 unchanged.
- Notes: replace "session revocation reuses the mechanism of US-01-01-api" with "session
  revocation bumps `session_generation` as sign-in does (ADR-010); no throttle on this endpoint
  (C1)".
