---
artifact_type: clarification
story: US-01-09-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-23T12:13:55Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-01/US-01-09-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 28 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 6abfbddc1d0d }
---

# US-01-09-api — Clarification

## Hypothesis

An unauthenticated `POST` takes an email and always answers the same way. Only for an existing
account does it enqueue an outbox event, whose handler issues a 30-minute one-time reset token at
dispatch (D-01-12) and emails the link. The cooldown and throttle must refuse identically for known
and unknown emails, so they cannot key on the user row.

## Questions

### Q1 [rules] — Cooldown and rate-limit refusal: visible or silent

- **Status:** answered
- **Question:** When a request hits the 60 s cooldown or the throttle, does the caller get
  `429 rate_limited` + `Retry-After` (for known and unknown emails alike, keyed on the normalized
  email), or always the same neutral success while the email is silently not sent?
- **Why it matters:** Decides the response contract, the storage key of the cooldown (a user row
  cannot carry it for unknown emails without leaking existence, BR-005), and whether US-01-09-web
  shows a countdown.
- **Recommended:** Visible `429` keyed on the HMAC of the normalized email, like sign-in's account
  scope (api-patterns §9). RESET-AC-04 asks for a server-enforced cooldown the user can see, and
  keying on the email keeps known and unknown identical.
- **Answer:** "Visible 429 (Recommended)"
- **Decision:** Cooldown (60 s) and throttle refusals answer `429 rate_limited` + `Retry-After`,
  both keyed on the HMAC of the normalized email (plus the client key for the throttle), never on
  the user row, so known and unknown emails are refused identically. → D-01-33.

### Q2 [rules] — Which accounts are eligible

- **Status:** answered
- **Question:** Does an Unverified account get a reset link?
- **Why it matters:** UF-06 says "if eligible" without defining it; the handler's skip rule and the
  tests depend on it.
- **Recommended:** Yes, every existing account. The link goes to the same inbox, so it proves
  control of the address as well as verification does.
- **Answer:** "Yes, every account (Recommended)"
- **Decision:** Every existing account, Verified or Unverified, gets the reset email. Whether
  completing a reset also verifies the email is US-01-10-api's question. → D-01-33.

### Q3 [nfr] — `password_reset` throttle numbers

- **Status:** answered
- **Question:** Per-email and per-client limits, waits and expiry for the new policy.
- **Why it matters:** Config defaults, tests of AC-4.
- **Recommended:** Same as `verification_resend`: 5 per email / 20 per client, wait 900 s doubling
  to 3600 s, counter expiry 3600 s; every accepted request counts (api-patterns §9).
- **Answer:** "Same as resend (Recommended)"
- **Decision:** `password_reset` policy, `RESET_*` config: `account` (keyed on the normalized
  email) 5 free / `client` 20 free, base 900 s, max 3600 s, expiry 3600 s; every accepted request
  reserves once per scope, never cleared.

### Q4 [nfr] — Response-time difference between known and unknown emails

- **Status:** answered
- **Question:** Accept that a known email does one more write (outbox insert) than an unknown one,
  or equalize timing?
- **Why it matters:** Timing enumeration (epic §7.4); equalizing would need dummy work.
- **Recommended:** Accept it. The email itself is sent asynchronously by the outbox, so the
  difference is one indexed insert, well inside network noise at this scale (NFR-009).
- **Answer:** "Accept it (Recommended)"
- **Decision:** No timing equalization or dummy work; the email is never sent inline.

### Q5 [response] — Success response

- **Status:** assumed
- **Question:** `204` with no body for the neutral success?
- **Why it matters:** Contract for US-01-09-web.
- **Recommended:** `204`, as `POST /account/verification-email` (US-01-14-api).
- **Decision:** `204`, empty body (A1).

### Q6 [rules] — Answered from the repo

- **Status:** answered-from-repo
- **Answer:**
  - Email language: request locale, `en` fallback (D-01-04).
  - The event holds `type`, `ids.userId` and `locale` only. The handler issues the token at
    dispatch, stores only its SHA-256 hash and invalidates the user's earlier unused reset tokens
    in the same transaction; a retry may send a new link (D-01-12, api-patterns §1, §5). So AC-3's
    invalidation and the 30 minutes both count from dispatch, as for verification (US-01-14-api
    AC-6).
  - Email = `trim()` + WHATWG regex, ≤ 254 UTF-16 units; lookup by `normalizeEmail` (D-01-11,
    D-01-15, `identity/domain/email.ts`); tests iterate the US-01-03-api `email` vectors (ADR-004).
  - Link `<WEB_BASE_URL>/<locale>/reset-password?token=…` (D-01-29, D-01-13; US-01-10-web confirms
    the page path).
  - Client key from `X-Client-Ip` via `clientKeyFrom` (D-01-16, api-patterns §9).
  - Errors per ADR-008; `429` carries `Retry-After` (api-patterns §7).
  - Google-only accounts do not exist until US-01-16/17-api; this story treats every existing
    account alike, and GOOG-AC-12 stays with US-01-17-api.
- **Decision:** Taken as given unless the human vetoes.

## Decisions

- D-01-33 (Q1, Q2): Forgot Password cooldown and throttle refuse visibly (`429 rate_limited` +
  `Retry-After`), keyed on the normalized email, never on the user row, so known and unknown
  emails are refused alike; every existing account, Verified or Unverified, is eligible — recorded
  in the epic's decisions.md.
- C1 (Q3): `password_reset` policy = `verification_resend` numbers (5 / 20, 900 → 3600 s, expiry
  3600 s), success-counting.
- C2 (Q4): No timing equalization.
- C3 (Q6): Token issued at dispatch; AC-3 invalidation and the 30 minutes count from dispatch.

## Assumptions

- A1 (Q5): Success is `204` with an empty body, as US-01-14-api.

## Out of scope

- Completing the reset: token consumption, password update, session revocation, and whether it
  verifies the email (US-01-10-api).
- The Forgot Password page and its BFF route, incl. forwarding `X-Client-Ip` (US-01-09-web).
- Google-only accounts' first password (US-01-17-api, GOOG-AC-12).
- Timing equalization (C2).

## Needs an ADR

- None.

## Spec checklist

- Endpoint: unauthenticated `POST /api/v1/auth/password-reset` (path/operationId final in spec),
  `X-Client-Ip` header, OpenAPI + regenerated client.
- DTO: `email` (trim, WHATWG regex, ≤ 254 UTF-16 units, vectors of US-01-03-api), optional
  `locale` (`en`|`uk`, else `en`); extra properties → `400 validation_failed`.
- Responses: `204`; `400 validation_failed`; `429 rate_limited` + `Retry-After` (larger of cooldown
  and throttle wait). No response reveals account existence.
- Cooldown storage keyed on the HMAC of the normalized email (exists for unknown emails too),
  exact 60 000 ms from the last accepted request; read and written under a row lock in one
  transaction; migration in `app`.
- Throttle: new `password_reset` policy via `reserveInTransaction`, lock order, config `RESET_*`.
- Use case in one Unit of Work: lock cooldown row → throttle → cooldown → set timestamp → lookup
  by normalized email → enqueue `identity.password_reset_requested { ids.userId, locale }` only
  if the account exists.
- Handler: issue reset token (32 bytes base64url, SHA-256 hash, unique index), invalidate earlier
  unused reset tokens in the same transaction, 30 min expiry exclusive from `Clock`, email link
  `<WEB_BASE_URL>/<locale>/reset-password?token=…` in `en`/`uk`, `sent`/`skipped` outcome logged
  by `userId` only; new reset-token table/migration.
- Concurrency: two simultaneous requests for one email → one `204` + one event, the other `429`.
- Logs: no email, token or link; tests for NFR-004.

## Story changes

- AC-1 → Given any well-formed email, whether an account exists or not and whether it is Verified
  or not, then the answer is the same `204` with no body. _(RESET-AC-01, RESET-01, BR-005, D-01-33)_
- AC-2 → Given an existing account, then exactly one outbox event (type, user ID, locale) is
  enqueued in the request's transaction; at dispatch a new one-time token is issued (only its hash
  stored) and the link `<WEB_BASE_URL>/<locale>/reset-password?token=…`, valid strictly less than
  30 minutes from issue, is emailed in the request's locale (`en` fallback). No token, link or
  email appears in logs. _(RESET-AC-02, RESET-02, D-01-04, D-01-12, D-01-29, NFR-004)_
- AC-3 → Given a new accepted request, then when its email is dispatched every earlier unused
  reset link of the account stops working. _(RESET-AC-03, D-01-12)_
- AC-4 → Given a request for the same normalized email within 60 s of the last accepted one, or
  while the `password_reset` throttle wait runs (5 per email / 20 per client, 900 → 3600 s), then
  the answer is `429 rate_limited` + `Retry-After` and nothing is enqueued — identically for known
  and unknown emails; of two simultaneous requests exactly one is accepted. _(RESET-AC-04, BR-004,
  BR-005, NFR-008, D-01-33)_
- AC-5 unchanged.
- Notes: replace "Google-only accounts: US-01-17-api (GOOG-AC-12)" with "Google-only accounts:
  treated like any account here; first password is US-01-17-api (GOOG-AC-12). Completing the reset:
  US-01-10-api."
