---
artifact_type: clarification
story: US-01-06-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-19T14:23:47Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-01/US-01-06-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 24 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
---

# US-01-06-api — Clarification

## Hypothesis

The story adds the `identity.user_registered` outbox handler, which issues a hashed 24-hour
one-time token and sends the localized verification email, plus a public POST that consumes a
token exactly once and marks the account Verified, with outcomes that reveal nothing about the
account.

## Questions

### Q1 [dependencies] — Verification link format and the web origin

- **Status:** answered
- **Question:** What URL does the email link to, and where does the api get the web origin from?
- **Why it matters:** The api builds the link but the page belongs to US-01-06-web, so the format
  is a contract between the two stories. The api has no web-origin setting today (only `SMTP_URL`
  and `EMAIL_FROM`). The token's position decides how it can leak (§7.8).
- **Recommended:** `<WEB_BASE_URL>/<locale>/verify-email?token=<token>`; a new required
  `WEB_BASE_URL` (absolute `https`, `http` allowed only for localhost), validated at startup like
  the email config. The query parameter lets the server-rendered page read the token, and
  US-01-06-web stops referrer leaks with `Referrer-Policy: no-referrer` (its AC-5). The path
  follows D-01-13.
- **Answer:** "Query + WEB_BASE_URL (Recommended)"
- **Decision:** D-01-29: the link is `<WEB_BASE_URL>/<locale>/verify-email?token=<token>`, with
  `WEB_BASE_URL` a new required api setting validated at startup; the verify page keeps the
  token out of referrers (US-01-06-web AC-5).

### Q2 [errors] — Which outcomes the verify POST tells apart

- **Status:** answered
- **Question:** Which results does `POST` verify return, and does the api ever answer "already
  verified"?
- **Why it matters:** UI-11 lists Verified, already verified, expired, invalid/used and server
  error; EV-06 and §7.4 allow "already verified" only without leaking account state. A token
  carries no identity, so whatever the api says about a token is all the caller learns.
- **Recommended:** Three outcomes: success (204); `verification_link_expired` (an unused token at
  or after expiry); `verification_link_invalid` (unknown or already used, one neutral code). The
  api never answers "already verified" for a token; US-01-06-web shows Email Already Verified only
  to a signed-in user whose own account is Verified (it already knows that from `GET
/api/v1/account`), otherwise the neutral invalid/used state.
- **Answer:** "Success / expired / invalid (Recommended)"
- **Decision:** D-01-30: success, `verification_link_expired`, `verification_link_invalid`
  (unknown or used); the api never answers "already verified" for a token.

### Q3 [nfr] — Rate limit on the verify POST

- **Status:** answered
- **Question:** Is the verify POST rate-limited?
- **Why it matters:** Epic §7.5 asks for server-side rate limiting; US-01-12-api's mechanism
  exists. A limit adds a policy, a `Retry-After` outcome and a forwarded `X-Client-Ip`
  (D-01-16) to this story and US-01-06-web.
- **Recommended:** No limit in this story: the token is 256-bit random, a wrong guess sends no
  email and reveals nothing, so there is nothing to brute-force or amplify. §7.5's controls are
  covered by login (US-01-12-api) and resend (US-01-14-api).
- **Answer:** "No limit (Recommended)"
- **Decision:** C1: the verify POST has no rate limit and needs no `X-Client-Ip`.

### Q4 [rules] — Handler when the account is already Verified or gone at dispatch

- **Status:** answered
- **Question:** What does the handler do if, at dispatch, the user is already Verified or no
  longer exists?
- **Why it matters:** Delivery is at-least-once and a retry may run after the user verified with
  an earlier link (D-01-12). Throwing would retry up to `maxAttempts` (5) for nothing.
- **Recommended:** It resolves without issuing a token or sending, and logs the outcome with the
  user ID only. Mirrors US-01-14-api AC-5 ("Given a Verified user, then nothing is sent").
- **Answer:** "Skip quietly (Recommended)"
- **Decision:** C2: a handler run for a Verified or missing user resolves with no token and no
  email, logging the user ID only.

### Q5 [data] — Token storage

- **Status:** answered-from-repo
- **Question:** How is the token stored and checked?
- **Answer:** Only a hash is stored, the token is cryptographically random, one-time, consumed
  atomically, valid strictly before `expiresAt` (BR-004, EV-02, epic §7.3). A new token
  invalidates prior unused ones (BR-004, D-01-12). The repo precedent is `auth_sessions`: a
  random token stored as a SHA-256 hex digest under a unique index (`schema.prisma`,
  `AuthSession.refreshTokenHash`). `users.email_verified_at` already exists. Table shape, entropy
  and the atomic conditional update are for the spec.
- **Decision:** Hash-only, unique digest, one-time atomic consume, expiry exclusive; shape in the
  spec.

### Q6 [copy] — Email content (UI-14)

- **Status:** answered
- **Question:** Who settles the email's wording?
- **Why it matters:** UI-14 asks for a CTA, the 24-hour expiry, a fallback URL and a security note
  in `en` and `uk` (D-01-04).
- **Recommended:** The spec drafts subject, plain-text and HTML bodies in both locales; you
  approve the wording at the spec gate. No product name or logo assets beyond text.
- **Answer:** "Spec drafts, you approve (Recommended)"
- **Decision:** C3: spec.md drafts the `en`/`uk` subject, plain-text and simple HTML bodies (text
  only); the wording is approved at the spec gate.

## Decisions

- D-01-29 (Q1): verification link `<WEB_BASE_URL>/<locale>/verify-email?token=<token>`; new
  required api setting `WEB_BASE_URL`, validated at startup — recorded in the epic's decisions.md.
- D-01-30 (Q2): verify POST outcomes are success, `verification_link_expired` (unused, at or after
  expiry) and `verification_link_invalid` (unknown or used); "Email Already Verified" is shown by
  the web only to a signed-in user whose account is Verified — recorded in the epic's decisions.md.
- C1 (Q3): no rate limit on the verify POST (256-bit token, nothing sent or revealed on a miss).
- C2 (Q4): the handler skips a Verified or missing user: no token, no email, resolves, logs the
  user ID only.
- C3 (Q6): spec.md drafts the email wording in `en` and `uk`; approved at the spec gate.

## Assumptions

- A1: the verify POST is public (no session required): EV-06 lets a signed-out user verify, and
  the token alone is the proof. Verifying changes no session.
- A2: the email has no images or tracking (no pixel, no click redirect), so the link and token
  reach no third party (§7.8, NFR-004).

## Out of scope

- Resend, cooldown and invalidation on resend (US-01-14-api); the verify pages (US-01-06-web);
  Google accounts, which are Verified and get no email (US-01-16-api).
- A rate limit on the verify POST (C1).
- Cleaning up expired or used token rows.

## Needs an ADR

- None.

## Spec checklist

- `WEB_BASE_URL` setting: parsing rules, startup validation, error messages without the value,
  `.env.example` (D-01-29).
- Prisma: verification-token table in `app` (user FK, SHA-256 hex digest unique, `expires_at`,
  `consumed_at`/invalidation, `created_at`), migration; token entropy and encoding (Q5).
- `identity.user_registered` handler: load user; skip when Verified or missing (C2); invalidate
  prior unused tokens and issue a new 24-hour token in one transaction; build the link (D-01-29);
  send through `EmailSender` in the event locale (D-01-04); retry behaviour (D-01-12: a retry
  may send a new link).
- Email content: `en`/`uk` subject, text and HTML with CTA, fallback URL, 24-hour note and
  security note (UI-14, C3, A2).
- `POST /api/v1/...` verify endpoint: path, request DTO (`token`, class-validator bounds), public
  (A1), responses 204 / `verification_link_expired` / `verification_link_invalid` in the ADR-008
  format, status codes, OpenAPI (D-01-30).
- Atomic one-time consume under concurrency: one conditional update so exactly one of concurrent
  requests wins (AC-5, NFR-003); expiry strictly before `expiresAt` using `Clock` (ADR-006).
- Logging: no token, link, email address or body in logs (NFR-004, ADR-007).
- Tests: handler unit tests, Prisma int tests for issue/consume/race, e2e for the endpoint.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given a committed registration of an Unverified account, then the
  `identity.user_registered` handler issues a new token and sends one verification email through
  the outbox in the event's locale (`en` fallback), linking `<WEB_BASE_URL>/<locale>/verify-email?token=<token>`
  valid 24 hours, with a fallback URL and a security note; for an account that is already Verified
  or missing it sends nothing. _(EV-AC-01, EV-01, UI-14, D-01-04, D-01-12, D-01-29, C2)_
- AC-4 changed to: Given a token at or after its expiry, then nothing changes and the outcome is
  `verification_link_expired`; given an unknown or already used token, then nothing changes and
  the outcome is `verification_link_invalid`; neither reveals anything about the account.
  _(EV-AC-11, EV-06, §7.4, D-01-30)_
- Notes: replace "Whether "Email Already Verified" … settled in CLARIFICATION (EV-06)." with "The
  api never answers "already verified" for a token (D-01-30). The verify POST is public and not
  rate-limited (A1, C1)."
- Out of scope added: resend and its cooldown (US-01-14-api); a rate limit on the verify POST;
  cleanup of old token rows.
