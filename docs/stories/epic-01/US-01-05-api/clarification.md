---
artifact_type: clarification
story: US-01-05-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-15T21:06:34Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-01/US-01-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 20 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 67528c7c4569 }
---

# US-01-05-api — Clarification

## Hypothesis

A NestJS endpoint that the BFF calls on Log out to mark the caller's `auth_session` row revoked
(ADR-010 "US-01-05-api (logout revokes the current row)"), so its access and refresh credentials
are refused at once, and that succeeds quietly when the session is already gone.

## Questions

### Q1 [authz] — How the session to end is identified

- **Status:** answered
- **Question:** Does sign-out identify the session by the refresh token in the body (like
  `POST /auth/refresh`) or by the access token (`SessionGuard`)?
- **Why it matters:** AC-2 requires success for revoked or expired credentials; `SessionGuard`
  answers those with `401 session_invalid` / `session_expired` (api-patterns §8), so an
  access-token design contradicts AC-2 unless the guard is bypassed. Decides the DTO, the
  OpenAPI operation and the BFF call in US-01-05-web.
- **Recommended:** Refresh token in the body — fits AC-2 and mirrors `POST /auth/refresh`.
- **Answer:** "Refresh token in body (Recommended)"
- **Decision:** C1 — `POST /api/v1/auth/sign-out` with `{ refreshToken }` (same DTO rules as
  refresh), no guard; the SHA-256 of the token finds the `auth_session` row, which gets
  `revokedAt = now` unless already revoked. The BFF sends the refresh token it holds.

### Q2 [errors] — Response for unknown, revoked or expired sessions

- **Status:** answered
- **Question:** What does sign-out return when the token matches no session, or a revoked or
  expired one?
- **Why it matters:** AC-2 says "succeeds without error"; a different answer for unknown tokens
  would let a caller probe which tokens exist.
- **Recommended:** Always 204 — fits AC-2 and reveals nothing.
- **Answer:** "Always 204 (Recommended)"
- **Decision:** C2 — every well-formed request returns `204 No Content`: a live session is
  revoked; a revoked, expired or unknown one changes nothing. A missing or malformed body is
  `400 validation_failed` (api-patterns §7).

### Q3 [scope] — Which sessions are revoked

- **Status:** answered-from-repo
- **Question:** Only the current session, or every session of the user (bump `sessionGeneration`)?
- **Answer:** Only the current `auth_session` row: ADR-010 Consequences "US-01-05-api (logout
  revokes the current row)"; the generation bump is reserved for password reset (US-01-10-api).
  With one active session per user (SES-01) this ends every live credential.
- **Decision:** Set `revokedAt = now` on the matched row; `sessionGeneration` unchanged.

### Q4 [nfr] — Throttling and logging

- **Status:** answered
- **Question:** Is sign-out throttled, and what is logged?
- **Why it matters:** api-patterns §9 throttles only through a named `ThrottlePolicy`; a log line
  must use allowlisted identifiers only (§6, AGENTS.md §7) and never the token.
- **Recommended:** No throttle; one info line when a live session is revoked.
- **Answer:** "No throttle, one info line (Recommended)"
- **Decision:** C3 — no `ThrottlePolicy`. A revoke writes one `info` line "session signed out"
  with `userId` only. `sessionId` is left out: AGENTS.md §7 forbids logging session identifiers,
  and it is not on the ADR-007 allowlist. No-ops and 4xx write nothing.

## Decisions

- C1 (Q1): `POST /api/v1/auth/sign-out` with `{ refreshToken }`, no guard; the token hash finds
  the `auth_session` row.
- C2 (Q2): always `204` for a well-formed request; only a live session changes; malformed body
  `400 validation_failed`.
- C3 (Q4): no throttle; one `info` line with `userId` on a revoke, nothing else.
- Q3 (repo): revoke the current row only; `sessionGeneration` unchanged (ADR-010).

## Assumptions

- A1 (C1): the request DTO reuses the refresh DTO's validation of `refreshToken` (same field,
  same bounds), so the BFF sends it the same way.
- A2 (C2): revoking is one conditional `UPDATE … WHERE refresh_token_hash = $1 AND revoked_at IS
  NULL` in a Unit of Work, so a concurrent refresh or a double sign-out cannot un-revoke or fail
  (concurrency); a refresh that already rotated the token leaves the old hash unmatched → `204`
  with no change, and the BFF ends its own session anyway (US-01-05-web).

## Out of scope

- The BFF route, cookie deletion, cross-tab propagation and the "You have been signed out" page
  (US-01-05-web; SES-AC-06, SES-AC-07).
- Revoking all sessions (password reset, US-01-10-api).

## Needs an ADR

- None.

## Spec checklist

- Endpoint `POST /api/v1/auth/sign-out`, `operationId`, `@HttpCode(204)`, OpenAPI responses
  (`204`, `400 ApiErrorBody`); regenerated `packages/api-client` (api-patterns §7).
- Request DTO for `refreshToken` with explicit `class-validator` options (same rules as refresh).
- Use case in `identity/application` (`SignOut`), repository method for the conditional revoke;
  no change to `sessionGeneration`.
- Domain: none new beyond "a revoked session is refused" (existing guard and refresh).
- Tests: unit for the use case (live, revoked, expired, unknown); int for the conditional UPDATE
  and concurrency with refresh; e2e that after sign-out the access token gets `401
  session_invalid` from a protected route and the refresh token gets `401 session_invalid` from
  refresh (AC-1); `204` for revoked/expired/unknown and `400` for a bad body (AC-2).
- Logging per C3; no new allowlisted field.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given a live session, when `POST /api/v1/auth/sign-out` is called with its
  refresh token, then it returns `204` and afterwards its access token and refresh token are
  refused with `401 session_invalid`. _(SES-AC-05, SES-03, C1)_
- AC-2 changed to: Given a refresh token that matches a revoked, expired or no session, when
  sign-out is called, then it returns `204` and nothing changes; a missing or malformed body is
  `400 validation_failed`. _(SES-03, C2)_
- Notes: add "No throttle; one info log with `userId` on revoke (C3). Revokes only the current
  row, `sessionGeneration` unchanged (ADR-010)."
