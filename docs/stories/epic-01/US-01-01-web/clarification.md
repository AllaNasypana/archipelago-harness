---
artifact_type: clarification
story: US-01-01-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-14T10:32:52Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-01/US-01-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 10 }
  - { path: docs/stories/epic-01/US-01-12-api/spec.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-01-api/spec.md, version: 2 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e9c4b124a4ff }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: d62ca60c074a }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: ba721481b907 }
---

# US-01-01-web — Clarification

## Hypothesis

The first real BFF call: a localized `/login` form posts to a same-origin route handler that
calls `POST /api/v1/auth/sign-in` with the client IP in `X-Client-Ip`, turns a `200` into a BFF
session and opens Dashboard, and turns `401` / `429` into the generic credentials error or a
retry-guided wait — without the browser ever seeing a token.

## Questions

### Q1 [bff] — Where the BFF gets `userId` for the session row

- **Status:** answered
- **Question:** `createSession` needs `userId`, but the sign-in response has no user fields
  (US-01-01-api spec, Response DTO). Does the BFF read `sub` from the access token's payload?
- **Why it matters:** Decides whether this story is buildable on the current api contract or is
  `BLOCKED` on an api change.
- **Recommended:** Read `sub` from the JWT payload (base64url decode, no signature check: the
  BFF has no secret and got the token directly from the private API). The token is still never
  logged or sent to the browser.
- **Answer:** "так"
- **Decision:** The BFF takes `userId` from the access token's `sub` claim (payload decode, no
  signature check, ADR-010 claims); a token without a string `sub` is treated as an unexpected
  error (no session written). No api contract change.

### Q2 [bff] — How the wait reaches the browser on `429`

- **Status:** answered
- **Question:** `BffError` is `{ code, fieldErrors? }` (web-patterns §7). How does the browser
  learn the remaining seconds?
- **Why it matters:** Shapes the BFF contract and the web-patterns §7 Promote item.
- **Recommended:** The BFF answers `429 { code: 'rate_limited' }` and copies `Retry-After`
  as a response header; `BffError` stays unchanged.
- **Answer:** "так"
- **Decision:** BFF `429` = body `{ code: 'rate_limited' }` + `Retry-After` header copied from
  NestJS; `BffError` unchanged. Every later rate-limited BFF handler does the same (web-patterns
  §7 Promote item at acceptance).

### Q3 [states] — Rate-limited state: countdown or static message

- **Status:** answered
- **Question:** The mockup shows "Too many sign-in attempts. Please wait 30 seconds…" and a
  disabled "Sign In (30s)" button. Do we disable Sign In with a live countdown?
- **Why it matters:** States, hook logic and tests.
- **Recommended:** Yes: the seconds come from `Retry-After`; Sign In is disabled and counts down;
  at 0 it is enabled again and the message is removed.
- **Answer:** "так"
- **Decision:** On `429` the form shows the rate-limited message with the remaining seconds from
  `Retry-After` and disables Sign In, which shows the countdown ("Sign In (Ns)"); both update every
  second; at 0 Sign In is enabled and the message disappears. A missing or invalid `Retry-After`
  shows the message without a number and does not disable the button (assumption A1).

### Q4 [states] — Field values after a failed attempt

- **Status:** answered
- **Question:** LOGIN-AC-04 keeps "appropriate field values on failure". Keep the email and clear
  the password?
- **Why it matters:** Form reset behavior and focus management.
- **Recommended:** Keep the email; clear the password and focus it after `401`; after `429`
  also clear the password.
- **Answer:** "так"
- **Decision:** After any failed attempt (`401`, `429`, `400`, unexpected) the email is kept and
  the password is cleared; after `401` focus moves to the password field. The mockup's kept
  password dots are illustrative only.

### Q5 [navigation] — Dashboard does not exist yet

- **Status:** answered
- **Question:** US-00-04-web (placeholder Dashboard) is not done, because this story was started
  first. After success we still navigate to `/<locale>/dashboard`, which is a 404 until then?
- **Why it matters:** Scope of this story and how AC-2 is verified.
- **Recommended:** Yes: navigate to `/<locale>/dashboard`; AC-2 is tested by the target URL and the
  session row/cookie; no placeholder page here (D-01-02 gives it to US-00-04-web).
- **Answer:** "так"
- **Decision:** On success the browser navigates to `/<locale>/dashboard`; AC-2 is verified by the
  `bff` session row, the session cookie and the navigation target. No Dashboard page in this
  story; until US-00-04-web it renders the 404.

### Q6 [copy] — Page copy (`en`)

- **Status:** answered
- **Question:** Which texts for the heading, subtitle, buttons, links and messages?
- **Why it matters:** `en`/`uk` keys and tests.
- **Recommended:** From `sign-in-states.png` plus the registration line from `login-page.png`
  (without its "or" divider, which belongs to Google, US-01-11-web).
- **Answer:** "Тексти підходять." (asked about the Forgot Password page: it is planned as
  US-01-09-web "Forgot password and Check your inbox", depending on US-01-09-api; both `READY`.)
- **Decision:** Copy as proposed (en / uk):

  | Use                        | en                                                 | uk                                       |
  | -------------------------- | -------------------------------------------------- | ---------------------------------------- |
  | Heading                    | Sign In                                            | Вхід                                     |
  | Subtitle                   | Welcome back to Archipelago.                       | З поверненням до Archipelago.            |
  | Email label                | Email                                              | Електронна пошта                         |
  | Password label             | Password                                           | Пароль                                   |
  | Submit                     | Sign In                                            | Увійти                                   |
  | Submitting                 | Signing In…                                        | Вхід…                                    |
  | Submit while waiting       | Sign In ({seconds}s)                               | Увійти ({seconds} с)                     |
  | Forgot link                | Forgot Password?                                   | Забули пароль?                           |
  | Registration line          | Don't have an account? Create one                  | Немає облікового запису? Створити        |
  | `invalid_credentials`      | Invalid email or password.                         | Неправильна електронна пошта або пароль. |
  | Rate-limited title         | Too many sign-in attempts.                         | Забагато спроб входу.                    |
  | Rate-limited, with seconds | Please wait {seconds} seconds before trying again. | Зачекайте {seconds} с і спробуйте знову. |
  | Rate-limited, no seconds   | Please wait a moment before trying again.          | Зачекайте трохи і спробуйте знову.       |
  | Required                   | This field is required.                            | Це поле обов'язкове.                     |
  | Too long                   | This value is too long.                            | Значення задовге.                        |
  | Unexpected                 | Something went wrong. Please try again.            | Щось пішло не так. Спробуйте ще раз.     |
  | Tab title                  | Sign In · Archipelago                              | Вхід · Archipelago                       |

  The `uk` "{seconds} с" form avoids plurals (plural formatting is not decided, web-patterns
  §10). Error texts live under `errors.<code>`.

### Q7 [navigation] — Routes and links

- **Status:** answered-from-repo
- **Answer:** Sign-in is `/<locale>/login`, registration `/<locale>/register`, Forgot Password
  `/<locale>/forgot-password`, landing `/<locale>/dashboard` (D-01-13; web-patterns §10 keeps the
  locale prefix). `proxy.ts` already sends a visitor with a session cookie from `/login` to
  Dashboard (web-patterns §2). `/forgot-password` is not in `PUBLIC_PATHS` yet, so the link leads
  to `/login` until US-01-09-web adds it.
- **Decision:** Links use these paths with the current locale; this story does not touch
  `PUBLIC_PATHS`.

### Q8 [bff] — BFF route handler and session creation

- **Status:** answered-from-repo
- **Answer:** Session state changes only in an `app/api` route handler wrapped with
  `withSameOrigin` (web-patterns §11). `createSession({ userId, accessToken, refreshToken,
expiresAt })` replaces a cookie's existing row (fixation, US-00-02-web) and caps at 30 days;
  `expiresAt` is the response's `sessionExpiresAt` (US-01-01-api spec, Response DTO). NestJS
  errors map in one place in `lib/api` (web-patterns §7); `packages/api-client` is types only and
  server-only, the runtime client is this story's plan choice (api-client `openapi-ts.config.ts`).
- **Decision:** One POST BFF handler under `app/api` (path fixed in the spec), guarded by
  `withSameOrigin`; tokens stay server-side; the browser gets no token in any body or header.

### Q9 [bff] — `X-Client-Ip`

- **Status:** answered-from-repo
- **Answer:** The BFF forwards the client IP from Caddy's `X-Forwarded-For` in one header
  (D-01-16); the api reads `X-Client-Ip`, trusts it as sent, and puts a missing or malformed value
  in the shared `unknown` bucket (US-01-12-api spec, AC-2; its review: overwrite any
  browser-sent value, never pass one through).
- **Decision:** The BFF always builds `X-Client-Ip` itself and never forwards a browser-sent
  `X-Client-Ip`; without `X-Forwarded-For` (local dev) the header is omitted.

### Q10 [bff] — Which errors the form tells apart

- **Status:** answered-from-repo
- **Answer:** `401 invalid_credentials` for an unknown email, a wrong password and a Google-only
  account alike (LOGIN-01, US-01-01-api spec); `429 rate_limited` with `Retry-After`
  (US-01-12-api spec); `400 validation_failed` with `fieldErrors` (ADR-008). Only
  `session_invalid` means "session ended" (ADR-008 Consequences, narrowing web-patterns §7).
- **Decision:** `401 invalid_credentials` → form-level "Invalid email or password"; `429` → the
  rate-limited state (Q2, Q3); `400` → field errors; anything else (5xx, network) →
  `errors.unexpected`. A `401` here never triggers the "session ended" redirect.

### Q11 [validation] — Client-side checks

- **Status:** answered-from-repo
- **Answer:** No strength validation at Login (PWD-02); the api checks only presence, the email
  trim and a 1024 UTF-16 bound, with shared vectors `signInEmailVectors` /
  `signInPasswordVectors` (US-01-01-api spec, Shared vectors; ADR-004). No email syntax at
  sign-in (D-01-11 belongs to registration).
- **Decision:** The Zod schema mirrors exactly that and is tested against the shared vectors; the
  password is never trimmed.

### Q12 [scope] — What the Login page of UI-02 leaves to other stories

- **Status:** answered-from-repo
- **Answer:** No Remember Me (design README, UI-02); Continue with Google and the "or" divider
  (US-01-11-web, GOOG-01); "You have been signed out" (US-01-05-web, SES-AC-07); Session Recovery
  return URL (US-01-04-web, LOGIN-02, SES-AC-10).
- **Decision:** Out of scope here; normal Login always opens Dashboard.

### Q13 [a11y] — Form primitives and states

- **Status:** answered-from-repo
- **Answer:** `Field` + `Input` / `PasswordInput` (hidden by default, Show/Hide), `noValidate`,
  `Button isLoading`, a double-submit guard in the handler, errors as text under fields
  (web-patterns §10a); auth layout already 360 px-safe (US-00-03-web); errors use
  `destructive` plus text, never orange alone (web-patterns §9).
- **Decision:** Reuse them; the form-level error is one `role="alert"` region.

## Decisions

- C1 (Q1): `userId` for the BFF session comes from the access token's `sub` (payload decode, no
  signature check); no `sub` → unexpected error, no session.
- C2 (Q2): BFF `429` = `{ code: 'rate_limited' }` + copied `Retry-After` header; `BffError`
  unchanged. Promote to web-patterns §7 at acceptance (with ADR-008's narrowing: only
  `session_invalid` means "session ended").
- C3 (Q3): Rate-limited state: message with seconds, Sign In disabled with a per-second countdown,
  re-enabled at 0.
- C4 (Q4): After any failure keep the email, clear the password; after `401` focus the password.
- C5 (Q5): Success navigates to `/<locale>/dashboard`; no Dashboard page here (US-00-04-web).
- C6 (Q6): Copy as in Q6, `en` and `uk`.
- C7 (Q9): The BFF builds `X-Client-Ip` itself from `X-Forwarded-For` and never forwards a
  browser-sent `X-Client-Ip`; without `X-Forwarded-For` it omits the header. Promote this BFF rule
  to web-patterns at acceptance (US-01-12-api review, "For the human").
- C8 (Q10): `401 invalid_credentials` → form-level error; `400` → field errors; other failures →
  `errors.unexpected`; this `401` never triggers the session-ended redirect.
- C9 (Q11): Zod mirrors presence, email trim and the 1024 UTF-16 bound, tested with the shared
  sign-in vectors; no email syntax or strength check; the password is never trimmed.

## Assumptions

- A1 (Q3): A missing or non-positive-integer `Retry-After` on `429` → message without seconds,
  Sign In stays enabled (the api always sends it, US-01-12-api spec; this is only a fallback).
- A2 (Q3): Screen readers hear the rate-limited message once when it appears; the per-second
  countdown is not announced every second (WCAG 2.2: no repeated live announcements).

- A3 (Q9): The client IP is the rightmost `X-Forwarded-For` entry (the one Caddy adds); a value
  that is not an IP is still passed through and the api puts it in `unknown`.

## Out of scope

- Dashboard page (US-00-04-web, D-01-02); Forgot Password page (US-01-09-web) and adding
  `/forgot-password` to `PUBLIC_PATHS`; registration page (US-01-03-web).
- Continue with Google and the "or" divider (US-01-11-web); "You have been signed out"
  (US-01-05-web); Session Recovery return URL (US-01-04-web); Remember Me (UI-02 correction).
- Refresh and session renewal in the BFF (US-01-15-web).
- Caddy configuration (deployment); locale-aware plural formatting (needs an ADR when a story needs
  it).

## Needs an ADR

- None.

## Spec checklist

- Route `app/[locale]/(auth)/login/page.tsx` (composition only) with metadata title per locale.
- BFF route handler: path, method, `withSameOrigin`, request body, success response (no token, no
  user data), error responses (`400` with `fieldErrors`, `401 invalid_credentials`, `429
rate_limited` + `Retry-After`, `500 unexpected`), how `X-Client-Ip` is built (C7, A3).
- `lib/api` adapter for sign-in: base URL configuration (new env var in `apps/web/.env.example`),
  runtime HTTP client choice, `ApiError` → `BffError` mapping in one place, `Result<T>`; decoding
  `sub` (C1); `createSession` with `expiresAt = sessionExpiresAt`.
- Form: Zod schema mirroring C9 against `@archipelago/shared/validation-vectors`; RHF wiring in a
  hook; `Field`/`Input`/`PasswordInput`; `noValidate`; double-submit guard; states default,
  submitting, invalid credentials, rate-limited with countdown, field errors, unexpected (C3, C4,
  C8); focus after `401`; one `role="alert"` region announced once (A2).
- Navigation to `/<locale>/dashboard` on success (C5); links to `/register` and
  `/forgot-password` with the locale prefix (Q7).
- `en`/`uk` keys per Q6 and the parity test.
- 360 px: no horizontal scroll (AC-5).
- Logging: never the password, tokens, session id or email (AGENTS.md §7).
- Promote candidates: web-patterns §7 (`429` + `Retry-After`; only `session_invalid` ends a
  session), the `X-Client-Ip` BFF rule (C7), the `lib/api` client pattern.

## Story changes

Edits to story.md, applied after confirmation:

- AC-2 changed to: Given valid credentials, when Sign In is submitted, then the BFF calls the api
  with an `X-Client-Ip` it built itself, creates a BFF session and sets only the opaque session
  cookie (no token reaches the browser), and the browser opens `/<locale>/dashboard`; while the
  attempt runs, Sign In shows "Signing In…" and a second submit sends nothing.
  _(LOGIN-AC-03, LOGIN-AC-04, LOGIN-02, D-01-16, SES-05)_
- AC-3 changed to: Given invalid credentials, then "Invalid email or password." is shown, the
  email is kept, and the password is cleared and focused. _(LOGIN-AC-02, LOGIN-AC-04, LOGIN-01)_
- AC-4 changed to: Given the api answers `429` with `Retry-After: N`, then the form shows "Too many
  sign-in attempts." with the remaining seconds and Sign In stays disabled with a countdown until
  N reaches 0. _(LOGIN-AC-05, UI-02, LOGIN-04)_
- Notes: "no vector set is imported" replaced by the shared sign-in vectors (C9; the US-01-01-api
  spec, approved later, makes the form mirror presence, trim and the bound).
- Out of scope added: Dashboard page (US-00-04-web), Google sign-in (US-01-11-web), signed-out
  confirmation (US-01-05-web), Session Recovery return URL (US-01-04-web).
