---
artifact_type: clarification
story: US-01-04-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-15T08:33:05Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-01/US-01-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 17 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-010-session-generation.md }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md }
  - { path: apps/api/docs/api-patterns.md }
---

# US-01-04-api — Clarification

## Hypothesis

Add the refresh endpoint (rotate the opaque refresh token, never extend the 30-day deadline) and
make both refresh and the session guard enforce the absolute and idle limits; the open parts are
how the caller tells "expired" from "replaced", what counts as activity, and what happens when
the same refresh token is used twice at once.

## Questions

### Q1 [errors] — Expired vs replaced (AC-4, UI-03)

- **Status:** answered
- **Question:** AC-4 and UI-03 want the caller to tell "session expired" from "replaced by another
  sign-in", but ADR-008 / api-patterns §8 make every session failure `401 session_invalid`, and
  web-patterns §7 keys "session ended" on that one code. How is the difference carried?
- **Why it matters:** The contract three web stories read (US-01-15-web Session Expired screen,
  every BFF refresh); changing what "session ended" means touches ADR-008's 401 rule.
- **Recommended:** ADR-008's body has only `code` (+ `fieldErrors`), so the reason is the code:
  two codes on `401` — `session_expired` (absolute or idle limit reached) and `session_invalid` (revoked, replaced by a
  newer sign-in, unknown or tampered token). The BFF treats both as "session ended"; web-patterns
  §7's rule becomes "`session_invalid` or `session_expired`" (Promote at acceptance). Alternative:
  one code only, and UI-03 shows a single "Session expired" message for both causes (AC-4 dropped).
- **Answer:** "Two 401 codes (Recommended)"
- **Decision:** C1 — `401 session_expired` when the absolute or idle limit is reached;
  `401 session_invalid` for everything else; both from refresh and from the guard; D-01-24.

### Q2 [rules] — Qualifying activity and idle-clock updates (SES-02, epic §9.2 item 2)

- **Status:** answered
- **Question:** What moves `lastActivityAt`, and how often is it written?
- **Why it matters:** Decides AC-3 and the write load on every request (ADR-010 accepts one
  indexed read per request, not a write).
- **Recommended:** Only a successful sign-in and a successful refresh set `lastActivityAt = now`;
  the guard reads it but never writes. With a 15-minute access token, an active user refreshes at
  least every 15 minutes, so the idle clock is at most 15 minutes stale — far below the 7-day
  limit — and no request pays a write.
- **Answer:** "так"
- **Decision:** C2 — only a successful sign-in or refresh sets `lastActivityAt = now`; the guard
  never writes.

### Q3 [concurrency] — The same refresh token used twice at once

- **Status:** answered
- **Question:** Two parallel requests (two tabs, one BFF session) may refresh with the same token.
  What happens to the second?
- **Why it matters:** AC-1 says the used token is refused; refusing a near-simultaneous retry
  would sign the user out for no reason.
- **Recommended:** Rotation is one atomic conditional update (`WHERE refresh_token_hash = old AND
revoked_at IS NULL …`), so exactly one wins; the loser gets `401 session_invalid` and the
  session itself stays valid (no reuse-detection revocation in MVP). The BFF (US-01-15-web)
  serializes refreshes per session so this does not happen in normal use.
- **Answer:** "так"
- **Decision:** C3 — atomic conditional rotation, one winner; the loser gets
  `401 session_invalid`, the session stays valid; no grace window, no reuse-detection revocation.

### Q4 [rules] — Clock tolerance and the exact boundary

- **Status:** answered
- **Question:** Is a session still valid at exactly 30 days / 7 days, and is any leeway applied
  to the JWT `exp`?
- **Why it matters:** Boundary tests for AC-2 / AC-3; epic §9.2 item 2 lists clock tolerance.
- **Recommended:** Refused when `now >= absoluteExpiresAt` or `now >= lastActivityAt + 7 days`;
  no leeway on `exp` (one API process, one clock, `Clock` per ADR-006).
- **Answer:** "так"
- **Decision:** C4 — refused at `now >= absoluteExpiresAt` or `now >= lastActivityAt + 7 days`;
  no JWT leeway; boundary tests at −1 ms and exactly the limit.

### Q5 [response] — Refresh endpoint contract

- **Status:** answered-from-repo
- **Answer:** ADR-010 Refresh; sign-in response `SignInResponseDto` (`accessToken`,
  `accessTokenExpiresAt`, `refreshToken`, absolute deadline); D-01-03 (technical details settled
  in this story's clarification and spec).
- **Decision:** `POST /api/v1/auth/refresh`, body `{ refreshToken }`, `200` with the same shape as
  sign-in (the deadline unchanged), `Cache-Control: no-store`; failures `401` per Q1, `400
validation_failed` for a malformed body. The spec finalizes names and OpenAPI.

### Q6 [scope] — The guard enforces the limits too (AC-2, AC-3 "protected operations")

- **Status:** answered-from-repo
- **Answer:** ADR-010: "The absolute and idle limits are added to this check by US-01-04-api."
- **Decision:** `SessionGuard`'s one query also requires `absoluteExpiresAt > now` and
  `lastActivityAt + 7 days > now`; refresh applies the same check plus the generation check.

### Q7 [data] — Schema

- **Status:** answered-from-repo
- **Answer:** `app.auth_sessions` already has `absolute_expires_at` and `last_activity_at`
  (US-01-01-api); `newSessionTimes` sets them at sign-in.
- **Decision:** No migration; the idle limit (7 days) joins the 30-day constant in
  `domain/session-lifetime.ts`.

### Q8 [nfr] — Throttling and logging

- **Status:** answered-from-repo
- **Answer:** AGENTS.md §7 (never log tokens); a refresh token is 32 random bytes (ADR-010), so
  guessing is infeasible; throttles exist only for credential checks (api-patterns §9).
- **Decision:** No throttle on refresh; no token, hash or session id in logs; 4xx not logged.

## Decisions

- C1 (Q1): `401 session_expired` = the 30-day absolute or 7-day idle limit is reached (from refresh
  and from `SessionGuard`); `401 session_invalid` = revoked, replaced by a newer sign-in (older
  generation), unknown or tampered credential, used refresh token. Both mean "session ended" for
  the BFF. When both hold (expired and replaced), `session_invalid` wins: the session was ended by
  another sign-in.
- D-01-24 (Q1): C1 recorded in the epic's decisions.md; web-patterns §7 and api-patterns §8 gain
  `session_expired` at this story's acceptance (Promote).

- C2 (Q2): qualifying activity = a successful sign-in or a successful refresh; each sets
  `lastActivityAt = now` in its own transaction. `SessionGuard` only reads it. The idle clock is at
  most one access-token lifetime (15 min) stale.

- C3 (Q3): rotation is one conditional update on the current hash of a live session, so of two
  concurrent refreshes with one token exactly one succeeds; the other gets `401 session_invalid`
  and the session stays valid. No grace window for the previous token and no reuse-detection
  revocation in MVP. The BFF serializes refreshes per session (US-01-15-web).

- C4 (Q4): a session is refused when `now >= absoluteExpiresAt` or
  `now >= lastActivityAt + 7 days`; the JWT `exp` has no leeway; `now` comes from `Clock`
  (ADR-006). Tests cover 1 ms before and exactly at each limit.
- C5 (Q5–Q8, from the repo): `POST /api/v1/auth/refresh` `{ refreshToken }` → `200` with the
  sign-in response shape (deadline unchanged), `Cache-Control: no-store`; `SessionGuard` and refresh
  both enforce the limits; no migration; no throttle; nothing token-related in logs.

## Assumptions

- A1 (Q1): an access JWT past its `exp` stays `401 session_invalid` (the token, not the session,
  expired); the BFF refreshes before `accessTokenExpiresAt` (US-01-15-web), so it does not read
  this as "session ended".

## Out of scope

- The BFF side of refresh and the Session Expired screen (US-01-15-web); logout (US-01-05-api);
  revocation on password reset (US-01-10-api); cleanup of old session rows (ADR-010).

## Needs an ADR

- None expected (Q1 recommended option adds a code within ADR-008).

## Spec checklist

- Endpoint `POST /api/v1/auth/refresh`: request DTO (`refreshToken`, explicit `class-validator`
  options), response DTO reusing the sign-in shape, `Cache-Control: no-store`, OpenAPI with
  `ApiError` codes `validation_failed`, `session_expired`, `session_invalid`; regenerated client and
  drift test (api-patterns §7).
- Use case `RefreshSession` in `identity/application`: look up by SHA-256 of the token, check
  revoked, generation (session and user), absolute and idle limits (C4), then rotate atomically
  (C3), set `lastActivityAt = now` (C2), issue a new access JWT; `absoluteExpiresAt` unchanged
  (AC-2); one Unit of Work.
- `SessionGuard` / `AuthenticateAccessToken`: the same limits in its one query; `session_expired`
  vs `session_invalid` per C1 (invalid wins when both hold); no write.
- Domain: idle limit (7 days) beside the 30-day constant in `domain/session-lifetime.ts`; pure
  functions with `now`, unit-tested at the boundaries.
- Tests: unit (lifetime rules, use case with fakes), integration (atomic rotation with two
  concurrent refreshes, repository query), e2e (contract, codes, headers, used token refused,
  replaced session after a new sign-in, expiry via a test clock).
- Promote at acceptance: api-patterns §8 and web-patterns §7 gain `session_expired` (D-01-24).

## Story changes

- AC-1 changed to: Given a valid refresh credential, when it is used, then a new access and refresh
  credential are issued and the used refresh credential is refused afterwards; of two concurrent
  uses of one credential exactly one succeeds and the session stays valid. _(SES-05, SES-AC-03,
  C3)_
- AC-2 changed to: Given a session at or past 30 days after its creation, then refresh and
  protected operations answer `401 session_expired`; rotation never moves this deadline.
  _(SES-AC-01, SES-AC-03, C4)_
- AC-3 changed to: Given 7 days since the last sign-in or refresh, then refresh and protected
  operations answer `401 session_expired`. _(SES-AC-02, C2, C4)_
- AC-4 changed to: Given a refused refresh or protected operation, then `session_expired` means a
  lifetime limit was reached and `session_invalid` means the session was revoked or replaced by
  another sign-in (or the credential is unknown or used); when both hold, `session_invalid`.
  _(SES-AC-08, UI-03, D-01-24)_
- Notes: replace the last sentence with "Decisions: D-01-24, `clarification.md` C1–C5."
