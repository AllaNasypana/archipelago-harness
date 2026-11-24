---
artifact_type: clarification
story: US-01-15-web
layer: web
version: 2
status: APPROVED
interview: done
updated_at: 2026-11-15T09:50:12Z
produced_by: story-clarifier
feedback:
  - {
      at: 2026-11-15T09:37:56Z,
      from: SPEC_REVIEW,
      key: clarification_gap,
      path: docs/stories/epic-01/US-01-15-web/spec-review.md,
      version: 1,
    }
inputs:
  - { path: docs/stories/epic-01/US-01-15-web/story.md, version: 3 }
  - { path: docs/stories/epic-01/decisions.md, version: 19 }
  - { path: docs/stories/epic-01/US-01-04-api/spec.md, version: 1 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md }
---

# US-01-15-web — Clarification

## Hypothesis

The BFF must keep a 15-minute access token alive through `POST /api/v1/auth/refresh` without ever
racing itself (two tabs, one refresh token, no grace window), and must end its session and send the
user to Session Expired only on `session_invalid` / `session_expired`, never on an outage.

## Questions

### Q1 [bff] — When the BFF renews the access token

- **Status:** answered
- **Question:** Renew proactively (before `accessTokenExpiresAt`) or reactively (after NestJS
  answers `401`)?
- **Why it matters:** An access JWT past its `exp` gets `401 session_invalid`, the same code as a
  revoked session (US-01-04-api A1), so a reactive BFF must try a refresh before ending anything;
  a proactive one needs the expiry stored in `bff.session` (additive migration).
- **Recommended:** Proactive: store `accessTokenExpiresAt` in `bff.session` (additive nullable
  column; a missing value counts as expired) and renew when less than 30 s remain, before the
  NestJS call. A `401` from NestJS after that is final (ends the session), with no retry.
- **Answer:** "Proactive (Recommended)"
- **Decision:** C1 — `bff.session` stores `accessTokenExpiresAt` (additive nullable column, null =
  expired); renew when < 30 s remain, before the NestJS call; a later `401` is final, no retry.

### Q2 [concurrency] — Two requests renew at once (AC-4)

- **Status:** answered
- **Question:** How does the BFF make sure only one request uses a refresh token?
- **Why it matters:** NestJS lets exactly one refresh win and answers the loser
  `401 session_invalid` with no grace window (US-01-04-api C3); the loser must not end the session.
- **Recommended:** A row lock on the `bff.session` row (`SELECT … FOR UPDATE` in one transaction):
  the first request renews and stores the new pair; the second waits, re-reads the row, sees fresh
  credentials and skips its own refresh. Works across processes; holds the lock for at most one
  NestJS call (bounded by the timeout, Q3).
- **Answer:** "Row lock in bff.session (Recommended)"
- **Decision:** C2 — `SELECT … FOR UPDATE` on the `bff.session` row around the refresh; the waiter
  re-reads and skips its own refresh when the credentials are already fresh.

### Q3 [bff] — Timeout on NestJS calls (US-00-04-web F10)

- **Status:** answered
- **Answer:** human at US-00-04-web HUMAN_ACCEPTANCE (2026-11-14): "F10: timeout — варіант A, 5
  s, у US-01-15-web".
- **Decision:** Every `lib/api` call to NestJS gets a 5 s timeout (`AbortSignal.timeout(5000)`); a
  timeout is an ordinary unexpected failure (`errors.unexpected`), never "session ended".

### Q4 [navigation] — Reason passed to Session Expired (AC-3)

- **Status:** answered
- **Question:** Which reasons does Session Expired get, and from which NestJS code?
- **Why it matters:** US-01-04-web shows "signed in on another device" for a replaced session;
  `session_invalid` also covers a password reset, an unknown token or a tampered cookie, and a
  logout elsewhere in the same browser clears the cookie (no Session Expired at all).
- **Recommended:** `session_expired` → `reason=expired`; `session_invalid` → `reason=replaced`
  (by far the common cause with a valid BFF row: a sign-in elsewhere or a password reset). The page
  is `/<locale>/session-expired?reason=…&returnTo=<internal path>` (D-01-13); no cookie → normal
  login as today.
- **Answer:** "expired / replaced (Recommended)"
- **Decision:** C4 — `session_expired` → `reason=expired`, `session_invalid` → `reason=replaced`;
  `/<locale>/session-expired?reason=…&returnTo=<internal path>`; D-01-25.

### Q5 [bff] — Failures that are not "session ended"

- **Status:** answered-from-repo
- **Answer:** web-patterns §11 (`/api/session/clear` never ends a session NestJS accepts; 5xx and
  network failures delete nothing); US-01-04-api review P5 (refresh `500` must not end the session;
  serialize refreshes; both codes end the session).
- **Decision:** A refresh or protected call failing with 5xx, network error or timeout leaves the
  BFF row and cookie untouched; pages render their neutral state (`requireAccount` → `null`),
  route handlers answer `503 { code: 'unexpected' }`-style per §7. Only `401 session_invalid` or
  `401 session_expired` end the session.

### Q6 [bff] — Session deadline kept by the BFF

- **Status:** answered-from-repo
- **Answer:** US-01-04-api review P5: `sessionExpiresAt` is only the 30-day cap; the real end is
  `min(absoluteExpiresAt, lastActivityAt + 7 days)`, decided by NestJS.
- **Decision:** `bff.session.expires_at` stays the 30-day cap (unchanged by a refresh); the idle
  limit is learned only from NestJS (`session_expired`). The cookie `Max-Age` part is replaced by
  C6 (Q8).

### Q7 [bff] — Browser calls to BFF route handlers

- **Status:** answered-from-repo
- **Answer:** web-patterns §7: only `session_invalid` / `session_expired` mean "session ended"; the
  client clears state and redirects.
- **Decision:** A route handler whose NestJS call ends the session deletes the BFF row and cookie
  and answers `401 { code }` with the NestJS code; the client redirects to Session Expired with
  reason and the current path.

### Q8 [navigation] — 30-day absolute expiry (spec-review F1)

- **Status:** answered
- **Question:** The cookie `Max-Age` and the row's `expires_at` both equal the 30-day cap, so an
  absolute expiry reaches the BFF as "no cookie" and lands on Login. FR-003 and UF-03 want Session
  Expired with a return URL. Which applies?
- **Why it matters:** C5 / Q6 kept `Max-Age` = cap from the repo, not from a human; the spec would
  otherwise decide a BRD conflict (AGENTS.md §5.1).
- **Recommended:** (b) Session Expired. The cookie outlives the row by 7 days (`Max-Age` = cap +
  7 d; the row's `expires_at` stays the cap). A request with a cookie but no valid row (missing or
  past `expires_at`) ends locally and goes to Session Expired `reason=expired` with `returnTo`; no
  cookie at all → Login (D-01-25). Stays in this story; the page remains US-01-04-web.
  Alternative (a): keep Login for the absolute limit and record it as a deviation from FR-003 /
  UF-03.
- **Answer:** "Session Expired (Recommended)"
- **Decision:** C6 — cookie `Max-Age` = cap + 7 days; a cookie with no valid local row → end
  locally, Session Expired `reason=expired` with `returnTo`; no cookie → Login.

## Decisions

- C1 (Q1): proactive renewal. `bff.session` gains `access_token_expires_at` (additive, nullable;
  null counts as expired; written at sign-in and at every refresh). Before a NestJS call the BFF
  renews when fewer than 30 s remain; a `401` from NestJS after that is final (ends the session),
  with no refresh-and-retry. The `bff` migration is reviewed per AGENTS.md §7.
- C2 (Q2): renewal runs in one `bff` transaction holding `SELECT … FOR UPDATE` on the session row;
  inside it the BFF re-reads the row, and only if fewer than 30 s remain calls NestJS refresh and
  stores the new pair. A concurrent request waits, re-reads and uses the fresh credentials. The
  lock spans at most one NestJS call (5 s timeout, C3).
- C3 (Q3, human at US-00-04-web acceptance): 5 s timeout on every `lib/api` NestJS call
  (`AbortSignal.timeout(5000)`); a timeout is `errors.unexpected`, never "session ended".
- C4 (Q4): on a page, an ended session redirects to
  `/<locale>/session-expired?reason=<expired|replaced>&returnTo=<internal path>` (D-01-13);
  `session_expired` → `expired`, `session_invalid` → `replaced`. `returnTo` is the current internal
  path (path + query, no origin), validated as internal per web-patterns §10. A request with no
  session cookie keeps today's login redirect.
- C5 (Q5–Q7, from the repo): 5xx, network errors and timeouts end nothing (row and cookie kept,
  neutral state, route handlers per §7); `bff.session.expires_at` stays the 30-day cap (the
  cookie `Max-Age` per C6); a route handler whose NestJS call ends the session deletes the row and cookie and
  answers `401 { code }` with the NestJS code, and the client redirects as in C4.
- C6 (Q8, re-entry from spec-review F1): the session cookie's `Max-Age` is the row's 30-day cap
  plus 7 days, set at sign-in and never extended; the row's `expires_at` stays the cap. A request
  that carries the cookie but has no valid local row (no row, or `expires_at <= now`) is an ended
  session: the BFF deletes any row, clears the cookie and, on a page, redirects to Session Expired
  `reason=expired` with `returnTo` (C4); a route handler answers `401 { code: 'session_expired' }`.
  Only a request without the cookie goes to Login (D-01-25). This meets FR-003 / UF-03 for the
  absolute limit.
- D-01-25 (Q3, Q4, Q8): the 5 s `lib/api` timeout and the reason mapping recorded in the epic's
  decisions.md (binds US-01-04-web and every web story that calls NestJS).

## Assumptions

- A1 (Q4): `session_invalid` with a valid BFF row is shown as `replaced` even when the cause was a
  password reset or a tampered token; the wording for `replaced` is US-01-04-web's to settle (it
  should stay true for a password reset).

## Out of scope

- The Session Expired page and re-authentication (US-01-04-web); logout (US-01-05-web);
  cross-tab notification (US-01-05-web, UF-04).

## Needs an ADR

- None expected.

## Spec checklist

- `bff` schema: additive nullable `access_token_expires_at` on `bff.session` (Prisma schema +
  migration in `apps/web/prisma`), written by `createSession` and every refresh; null = expired
  (C1). Migration reviewed per AGENTS.md §7.
- `lib/api`: `refreshSession(refreshToken)` client call for `POST /api/v1/auth/refresh` via the
  generated client; 5 s `AbortSignal.timeout` on every NestJS call (C3); error mapping keeps
  `session_invalid` / `session_expired` distinct from 5xx, network and timeout.
- `lib/auth`: one entry point that returns live credentials — inside one `bff` transaction with
  `SELECT … FOR UPDATE` on the row: re-read, renew only when < 30 s remain, store the new pair and
  expiry (C1, C2); `expires_at` unchanged (C5). Names settled in the spec.
- Cookie lifetime per C6: `Max-Age` = cap + 7 days at sign-in; "cookie present, no valid row" is
  an ended session with `reason=expired`, distinct from "no cookie" (Login); a malformed cookie
  value is treated like a missing row. The proxy stays cookie-presence based.
- Session-ended handling: delete the row and the cookie; pages redirect per C4 (route, reason,
  `returnTo` internal-only); route handlers answer `401 { code }`; the client helper redirects
  (web-patterns §7, §11). `requireAccount` and the `/api/session/clear` path updated accordingly.
- No new UI and no new strings unless the spec finds one (the page is US-01-04-web).
- Tests: unit (expiry threshold at 30 s ± 1 ms, reason mapping, `returnTo` building), BFF route
  handlers (401 codes, 5xx/timeout keep the session), integration `*.int-spec.ts` against the `bff`
  schema for the row lock with two concurrent renewals (AC-4) and the migration.
- Promote at acceptance: web-patterns §7/§11 gain the renewal entry point, the 5 s timeout and
  the C4 redirect (D-01-25).

## Story changes

- AC-1 changed to: Given fewer than 30 s remain on the access credential (or its expiry is
  unknown) and the session is valid, when a page loads or the browser calls the BFF, then the BFF
  renews the credentials server-side before calling NestJS and the request succeeds. _(SES-05,
  SES-AC-03, C1)_
- AC-2 changed to: Given NestJS answers a renewal or a protected call with `401 session_expired` or
  `401 session_invalid`, then the BFF deletes its session, clears the cookie and returns no
  protected content; a 5xx, network failure or 5 s timeout ends nothing. _(SES-AC-08, §6.3, C3,
  C5, D-01-24)_
- AC-3 changed to: Given that refusal on a page, then the user is sent to
  `/<locale>/session-expired` with `reason=expired` (`session_expired`) or `reason=replaced`
  (`session_invalid`) and the current internal path as `returnTo`; a BFF route handler answers
  `401 { code }` and the client redirects the same way. _(SES-04, UF-03, web-patterns §10, C4,
  D-01-25)_
- AC-4 changed to: Given two requests of one session need renewal at the same time, then only one
  renews, the other uses the renewed credentials, and the user stays signed in. _(epic §10
  multiple tabs, C2)_
- Notes: add "Decisions: D-01-24, D-01-25, `clarification.md` C1–C5." (applied in story v2)
- Re-entry (story v2 → v3), AC-3 changed to: Given NestJS refuses the session on a page, or the
  request carries the session cookie but its local session is missing or past its 30-day cap, then
  the user is sent to `/<locale>/session-expired` with `reason=expired` (`session_expired`, local
  cap) or `reason=replaced` (`session_invalid`) and the current internal path as `returnTo`; a BFF
  route handler answers `401 { code }` and the client redirects the same way; a request without the
  cookie goes to Login. _(SES-04, FR-003, UF-03, web-patterns §10, C4, C6, D-01-25)_
- Re-entry, Notes: "`clarification.md` C1–C5" becomes "C1–C6".
