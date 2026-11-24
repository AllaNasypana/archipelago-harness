---
artifact_type: clarification
story: US-01-11-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-24T07:09:41Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-01/US-01-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 29 }
  - { path: docs/stories/epic-01/US-01-16-api/spec.md, version: 4 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e7e72ecfe7d7 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: bfbd3a4d11a3 }
---

# US-01-11-web — Clarification

## Hypothesis

A Google button on Login, Registration and Session Expired navigates to a BFF
`GET /api/auth/google/start`, which stores the OIDC flow state and redirects to Google; the BFF
`GET /api/auth/google/callback` checks `state`, calls `POST /api/v1/auth/google/sign-in`, creates
the BFF session like Login and redirects to Welcome, Dashboard or the recovery target, or back to
the starting page with the GOOG-07 message. The open points are where the flow state lives
(left to this story by ADR-002) and how a throttled callback is shown.

## Questions

### Q1 [bff] — Where the Google flow state lives

- **Status:** answered
- **Question:** Are `state`, `nonce`, the PKCE verifier, timezone, locale, the starting page and
  `returnTo` kept in a new `bff` table with only a random id in the flow cookie, or in an encrypted
  cookie with no table?
- **Why it matters:** ADR-002 §2 and "Still open" leave this to US-01-11-web. A table means a `bff`
  migration and real single use (the row is deleted at the callback); an encrypted cookie means a
  new BFF secret (`GOOGLE_FLOW_COOKIE_KEY`) and AES-GCM from Node `crypto`, no migration, and a
  captured cookie stays replayable until it expires.
- **Recommended:** A `bff` table (`google_auth_flow`): the same model as the session store
  (random id in an HttpOnly cookie, data server-side), no new secret, single use, ≤ 10 min expiry;
  expired rows are deleted when a new flow starts.
- **Answer:** "Таблиця в bff (Recommended)"
- **Decision:** Flow state lives in a new `bff` table (migration owned by `apps/web`); the flow
  cookie holds only a random id; the callback deletes the row (single use); a row lives ≤ 10 min
  and expired rows are deleted when a new flow starts. No new secret.

### Q2 [bff] — A throttled callback (`429 rate_limited`)

- **Status:** answered
- **Question:** When NestJS answers `429` at the callback, does the starting page show the GOOG-07
  message, or a rate-limit message?
- **Why it matters:** UI-19 lists only redirecting, signing in and failed; GOOG-06 says the
  callback is rate-limited. Login shows a rate-limit message with the wait time.
- **Recommended:** A Google-specific rate-limit message on the starting page, in the existing
  wait-unknown form ("Too many sign-in attempts." + "Please wait a moment before trying again."),
  dismissible like the GOOG-07 alert; no wait time is carried through the redirect.
- **Answer:** "Повідомлення rate-limit (Recommended)"
- **Decision:** A callback `429` returns to the starting page with a dismissible rate-limit alert
  ("Too many sign-in attempts." / "Please wait a moment before trying again.", `en` + `uk`), not
  the GOOG-07 text; no wait time.

### Q4 [states] — "Entered email-form values are kept" after a Google error

- **Status:** answered
- **Question:** The design README says entered email-form values are kept on a Google error. The
  Google round trip is a full page navigation, so values typed before pressing Google are lost
  unless stored in the browser. Is "kept" read as "the error alert never clears the form", or must
  the typed email be restored after the round trip?
- **Why it matters:** Restoring needs browser storage (e.g. `sessionStorage`) of the email (never
  the password); NFR-004 and AC-5 keep secrets out of browser storage.
- **Recommended:** The alert never clears or resets the form; nothing is stored or restored
  across the round trip (a full navigation starts a fresh form).
- **Answer:** "Алерт не чистить форму (Recommended)"
- **Decision:** Showing or dismissing a Google alert never clears or resets the email form;
  nothing is stored in or restored from browser storage across the Google round trip.

### Q3 [design] — Answered from the repo

- **Status:** answered-from-repo
- **Answer:**
  - API (US-01-16-api spec v4, inherited): `POST /api/v1/auth/google/sign-in`
    (`signInWithGoogle`) `{ code, codeVerifier, nonce, timeZone?, locale? }`, no redirect URI
    (ADR-002 §2, §7); `200` = the sign-in credentials + `isNewAccount`; `401
google_sign_in_failed` (every refusal; not "session ended", ADR-008 split); `429 rate_limited`
    with `Retry-After`; anything else (`400`, `5xx`, network, timeout) is a failure. The BFF sends
    `X-Client-Ip` and a body rebuilt from its own fields (web-patterns §11). Linking
    (US-01-17-api) changes nothing here.
  - Start: `GET /api/auth/google/start` (ADR-002 §2) with the starting page (`login`, `register`,
    `session-expired`), the browser timezone and, from Session Expired only, `returnTo`; the locale
    comes from the page. It creates `state`, `nonce` and a PKCE verifier (random, base64url; `S256`
    challenge), stores them with timezone, locale, starting page and the validated `returnTo` in the
    C1 row, sets the flow cookie (HttpOnly, `SameSite=Lax`, `Secure` in production, ≤ 10 min) and
    redirects to Google with `openid email profile` and `prompt=select_account` (GOOG-02). It
    changes no session or account state, so it is a GET (web-patterns §11).
  - Callback: `GET /api/auth/google/callback` reads and deletes the flow row and clears the cookie
    on every path; a missing or expired row, `error` from Google, or a `state` mismatch → failure
    without a NestJS call. `200` → `createSession` as Sign In (web-patterns §11); `isNewAccount` →
    `/<locale>/welcome` (D-01-23, GOOG-06); started on Session Expired →
    `recoveryDestination(returnTo, locale)` (D-01-26, web-patterns §11);
    otherwise `/<locale>/dashboard`. A failure redirects to the starting page with a query flag
    (failed or rate-limited, C2); with no row the starting page is `/<locale>/login` (locale from
    the request, else `en`). The callback never logs `code`, `state` or the query string, and its
    response is `Cache-Control: no-store` with `Referrer-Policy: no-referrer`, so the Google `code`
    never leaves the callback URL (AC-5).
  - Pages: the button sits at the top of Login, Registration and Session Expired, then the "or"
    divider, then the email form (GOOG-01, design README); on Registration the consent line under
    the button links `/<locale>/terms` and `/<locale>/privacy` in a new tab (D-01-28); on Session Expired the email path is "Log in with Email" (existing). A page
    with a session cookie still redirects to Dashboard (`AUTH_PATHS`, web-patterns §2), so the
    button is never shown to a signed-in visitor.
  - Button: Google branding (official "G" logo, white button, "Continue with Google"; `uk`
    "Продовжити з Google"); on press it navigates to the start route, shows "Signing in with
    Google…" with a spinner, disabled, and the page's other submit buttons are disabled (UI-19); a
    page restored from the back-forward cache resets the loading state (`pageshow`).
  - Alert: the flag is read through a Suspense-wrapped component from unawaited `searchParams`
    (web-patterns §6, §11 `loginQuerySchema` precedent), shown as a dismissible (×) alert above
    the button, and removed from the URL with `history.replaceState` once shown.
  - Configuration: `GOOGLE_CLIENT_ID` and `GOOGLE_REDIRECT_URI` (the same value as NestJS) are
    server-only BFF env (ADR-002 §7), read like `API_BASE_URL`, never `NEXT_PUBLIC_`;
    `.env.example` gets placeholders.
  - Strings: every new string has `en` and `uk` keys (AGENTS.md §1); Login stays usable at 360 px
    (NFR-006).
- **Decision:** Taken as given unless the human vetoes.

## Decisions

- C1 (Q1): Google flow state in a `bff` table; the cookie holds only a random id; single use.
- C2 (Q2): A callback `429` shows a dismissible rate-limit alert on the starting page.

- C3 (Q4): A Google alert never clears the email form; nothing is stored or restored across the
  round trip.
- No new epic decision: all three answers are local to this story.

## Assumptions

- None beyond the repo answers in Q3.

## Out of scope

- Deletion re-authentication (`intent=reauth`, GOOG-08, EPIC-09) and the Google-only Account page
  (UI-20, EPIC-09).
- Any change to the NestJS contract (US-01-16-api, US-01-17-api).
- Restoring email-form values across the Google round trip (C3).
- Showing the wait time of a Google rate limit (C2).

## Needs an ADR

- None (ADR-002 accepted; it leaves the flow-state storage to this story).

## Spec checklist

- `bff` Prisma model and migration for the flow row (C1): random id, `state`, `nonce`, PKCE
  verifier, timezone, locale, starting page, `returnTo`, `expires_at`; repository in `lib/db`;
  expired rows deleted when a flow starts; integration tests.
- Route handlers `GET /api/auth/google/start` and `GET /api/auth/google/callback` (Q3); adapter in
  `lib/api` for `signInWithGoogle` mapping `200`, `401 google_sign_in_failed`, `429`, anything
  else; flow cookie attributes; every failure path; never logs `code`, `state` or the query.
- Destinations: Welcome (`isNewAccount`), Dashboard, recovery `returnTo` (Session Expired only);
  failure flags (failed, rate-limited) back to the starting page.
- Components in `features/auth`: the Google button (branding, loading, disabled page,
  `pageshow` reset), the "or" divider, the consent line (Registration), the dismissible alert
  (GOOG-07 text, rate-limit text, C2), flag removed from the URL; placement on the three pages.
- `en` + `uk` keys for every string; 360 px; keyboard and focus; the alert never clears the form
  (C3).
- Config: `GOOGLE_CLIENT_ID`, `GOOGLE_REDIRECT_URI` server-only, `.env.example` placeholders.
- AC-5 tests: no code or token in the browser, any client prop, the post-callback URL or logs.

## Story changes

- AC-2 → Given the button is pressed, then it shows "Signing in with Google…" disabled with a
  spinner and the page's other submit buttons are disabled; the BFF starts the flow with `state`,
  `nonce` and PKCE kept server-side in a `bff` record that a short-lived HttpOnly flow cookie
  points to, together with the timezone, locale, starting page and (from Session Expired) the
  return destination. _(UI-19, GOOG-02, UF-08, NFR-001, C1)_
- AC-4 → Given a cancel, provider error, `state` mismatch, expired flow or failure outcome, then
  the starting page shows the dismissible message "Couldn't sign in with Google. Try again or use
  your email."; given the callback is rate-limited, then it shows the dismissible "Too many
  sign-in attempts." message instead; neither clears the email form. _(GOOG-AC-08, GOOG-07,
  GOOG-06, C2, C3)_
- AC-1, AC-3, AC-5 unchanged.
