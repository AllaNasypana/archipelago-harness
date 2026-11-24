---
artifact_type: specification
story: US-01-11-web
layer: web
version: 1
status: APPROVED
risk: high
updated_at: 2026-11-24T07:29:05Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-01/US-01-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-11-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 29 }
  - { path: docs/stories/epic-01/US-01-16-api/spec.md, version: 4 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e7e72ecfe7d7 }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: bfbd3a4d11a3 }
---

# US-01-11-web — Continue with Google buttons and flow

## Summary

Login, Registration and Session Expired get a Google-branded **Continue with Google** button at
the top, an "or" divider, and on Registration a consent line. Pressing it starts an OIDC flow in
two new BFF GET routes. `start` keeps `state`, `nonce` and the PKCE verifier in a new `bff` table
behind a short-lived HttpOnly cookie. `callback` checks `state`, calls `signInWithGoogle`
(US-01-16-api), and then creates the BFF session and opens Welcome, Dashboard or the recovery
target. If anything fails, it returns to the starting page with a dismissible alert. No Google
code or token ever reaches the browser.

## Acceptance criteria

Story → spec: story AC-1 → AC-1; AC-2 → AC-2; AC-3 → AC-3; AC-4 → AC-4, AC-5; AC-5 → AC-6.
AC-7 comes from C1.

- **AC-1** **Given** Login, Registration or Session Expired **then** the page shows, in this
  order:
  1. a Google-branded **Continue with Google** button (white, official "G" logo);
  2. on Registration only, the line "By continuing with Google, you agree to the Terms of
     Service and Privacy Policy". Both document names link `/<locale>/terms` and
     `/<locale>/privacy` in a new tab;
  3. an "or" divider;
  4. the email path: the email form on Login and Registration, **Log in with Email** on Session
     Expired.

  This holds in `en` and `uk`, and Login has no horizontal scroll at 360 px. _(GOOG-AC-01,
  GOOG-01, GOOG-03, FR-047, D-01-28, NFR-006, design README "Continue with Google —
  corrections")_

- **AC-2** **Given** the button is pressed **then**:
  - its label becomes "Signing in with Google…", it shows a spinner and it is disabled;
  - every other control of the email path on that page is disabled (the submit buttons, and on
    Session Expired **Log in with Email**);
  - the browser navigates (full page) to `GET /api/auth/google/start`. That route:
    - stores `state`, `nonce` and the PKCE verifier in a `bff.google_auth_flow` row, together
      with the timezone, locale, starting page and, from Session Expired, the reason and the
      validated `returnTo`;
    - sets the HttpOnly flow cookie that holds only the row's random id;
    - answers `302` to Google's authorization endpoint with `response_type=code`,
      `scope=openid email profile`, `prompt=select_account`, `code_challenge_method=S256` and
      the `state`, `nonce` and `code_challenge` it generated.

  A page restored from the back-forward cache shows the button enabled again. _(UI-19, GOOG-02,
  UF-08 steps 1–2, NFR-001, ADR-002 §1–2, C1)_

- **AC-3** **Given** the callback carries a `state` that matches a live flow row, and NestJS
  answers `200` **then**:
  - a BFF session is created as on Sign In (`establishSession`);
  - the flow row and cookie are gone;
  - the browser is redirected to:
    - `/<locale>/welcome` when `isNewAccount` is `true`;
    - otherwise, when started on Session Expired, `recoveryDestination(returnTo, locale)`;
    - otherwise `/<locale>/dashboard`.

  `<locale>` is the locale stored at start. _(GOOG-AC-04, GOOG-06, UF-08 steps 4–6, D-01-23,
  D-01-26)_

- **AC-4** **Given** any of the following, **then** no session is created and the browser returns
  to the starting page:
  - Google returns `error` (including a cancel);
  - `code` is missing;
  - the flow cookie or row is missing or expired;
  - `state` mismatches;
  - NestJS answers `401 google_sign_in_failed`, `400`, `5xx`, times out or fails on the network,
    or sends a malformed `200`;
  - a `200` that does not become a BFF session.

  The starting page is Login if the row is unknown, and from Session Expired it keeps its
  `reason` and `returnTo`. It shows a dismissible (×) alert above the Google button: "Couldn't
  sign in with Google. Try again or use your email." Dismissing the alert, or its appearance, never
  clears or resets the email form. Nothing is restored from browser storage. _(GOOG-AC-08,
  GOOG-07, UF-08 step 7, C3)_

- **AC-5** **Given** NestJS answers the callback with `429 rate_limited` **then** the starting
  page instead shows a dismissible (×) alert: "Too many sign-in attempts." with "Please wait a
  moment before trying again.". No wait time is shown or carried. AC-4's form and URL rules
  apply. _(GOOG-06, GOOG-AC-09, C2)_

- **AC-6** **Given** any flow **then** the Google `code`, `state`, `nonce`, PKCE verifier, ID
  token and the NestJS credentials never appear in:
  - a `Location` header, or any URL after the callback;
  - a response body;
  - any prop of a Client Component;
  - `localStorage` or `sessionStorage`;
  - a non-HttpOnly cookie;
  - a log line of the BFF.

  The callback answers with `Cache-Control: no-store` and `Referrer-Policy: no-referrer`.
  _(GOOG-AC-10, epic §7.13, NFR-001, NFR-004, AGENTS.md §3.3, §7)_

- **AC-7** **Given** the flow row **then**:
  - it lives at most 600 s, and the cookie's `Max-Age` is the same;
  - the callback deletes it and reads it in one statement, so a second callback with the same
    cookie finds nothing (AC-4);
  - every callback path clears the flow cookie;
  - a new `start` deletes all expired rows first.

  _(C1, ADR-002 §2, epic §7.13)_

## Out of scope

- Deletion re-authentication (`intent=reauth`, GOOG-08, ADR-002 §6) and the Google-only Account
  page (UI-20): EPIC-09. `start` accepts no `intent`.
- Any NestJS contract change. US-01-16-api and US-01-17-api are frozen; linking changes no web
  contract.
- Restoring email-form values across the round trip (C3), and showing the Google rate-limit wait
  time (C2).
- The mockup's full-page "Redirecting" panel (title plus "You'll be redirected shortly."). AC-2
  (story AC-2, clarification Q3) puts "Signing in with Google…" on the button instead, so no
  string is added for that panel.
- Disabling the Google button while an email form is submitting (not asked by UI-19).

## Design — web

### Route

| Path                            | Group / kind               | Change                                                                                                                                                                                                        |
| ------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/[locale]/login`               | `(auth)`, Server page      | Adds `<Suspense><GoogleSignInAlert query={searchParams} /></Suspense>` after `LoginNotice`, then `<GoogleSignIn from="login"><SignInForm /></GoogleSignIn>`                                                   |
| `/[locale]/register`            | `(auth)`, Server page      | Takes the unawaited `searchParams` (`03-api-reference/03-file-conventions/page.md`). Adds `<Suspense><GoogleSignInAlert …/></Suspense>`, then `<GoogleSignIn from="register"><RegisterForm /></GoogleSignIn>` |
| `/[locale]/session-expired`     | `(auth)`, Server page      | Unchanged; `SessionRecovery` (already in `<Suspense>`) renders the alert and `GoogleSignIn from="session-expired" reason returnTo` around the **Log in with Email** path                                      |
| `GET /api/auth/google/start`    | Route Handler (`route.ts`) | New: AC-2, AC-7                                                                                                                                                                                               |
| `GET /api/auth/google/callback` | Route Handler (`route.ts`) | New: AC-3–AC-7                                                                                                                                                                                                |

- Route handlers: `03-api-reference/03-file-conventions/route.md`. They are dynamic by default
  (GET handlers stopped being static in v15.0.0-RC, per the version table in that file); no
  segment config is added. Cookies are read and written with `cookies()`
  (`03-api-reference/04-functions/cookies.md`, which allows `set` and `delete` in Route
  Handlers). Redirects use `NextResponse.redirect(new URL(path, request.url), 302)`
  (`03-api-reference/04-functions/next-response.md`); `/api/session/clear` builds its URLs the same way.
- **Rule exception (web-patterns §11).** §11 says GET handlers change no session or account
  state, with one exception (`/api/session/clear`). The callback is a second exception: Google
  returns with a top-level cross-site GET (ADR-002 §2), and it creates the session.
  `withSameOrigin` cannot apply, because the `Origin` is Google's. Two things defend it:
  - the `state` check against the HttpOnly flow row, which also stops login CSRF;
  - the flow cookie, which is `SameSite=Lax`, so it is sent only on that top-level navigation.

  `start` changes no session or account state; it writes only a `bff` flow row and its cookie.
  Promote this at HUMAN_ACCEPTANCE (Open points).

- The proxy matcher already excludes `api` (web-patterns §10), so both routes bypass
  `proxy.ts`. A session cookie is not required, and none is checked.
- **Pages with a session cookie.** The three pages already redirect to Dashboard (`AUTH_PATHS`),
  so the button is never shown to a signed-in visitor. A callback that arrives with an older
  session cookie replaces that session (`createSession` deletes the replaced row).

#### `GET /api/auth/google/start`

Query, parsed with `googleStartQuerySchema` (Zod, each field `.catch`):

| Param      | Rule                                                                             | Fallback |
| ---------- | -------------------------------------------------------------------------------- | -------- |
| `from`     | `login` \| `register` \| `session-expired`                                       | `login`  |
| `locale`   | `isLocale`                                                                       | `en`     |
| `timeZone` | string of 1–64 UTF-16 units (BFF storage bound only; NestJS resolves it, REG-05) | omitted  |
| `reason`   | `expired` \| `replaced`; kept only when `from=session-expired`                   | omitted  |
| `returnTo` | kept only when `from=session-expired` and `internalReturnPath` accepts it        | omitted  |

Steps:

1. Generate the secrets with `newGoogleFlowSecrets()`. Each is `randomBytes(32)` as base64url,
   43 characters:
   - `state` and `nonce` (the nonce meets the api `^[A-Za-z0-9\-._~]{22,128}$`);
   - `codeVerifier` (meets `{43,128}`, RFC 7636);
   - `codeChallenge = base64url(SHA-256(codeVerifier))`.
2. `deleteExpiredGoogleFlows(now)`, then insert the row (see Persistence below) with
   `expiresAt = now + 600 s`. The row id is `newSessionId()`, and `idHash = hashSessionId(id)`
   (`lib/auth/session-id.ts`, reused).
3. Set the flow cookie to the id.
4. Answer `302` to `googleAuthorizationUrl(...)`:
   - `https://accounts.google.com/o/oauth2/v2/auth`;
   - `client_id` and `redirect_uri` from config;
   - `response_type=code`, `scope=openid email profile`;
   - `state`, `nonce`, `code_challenge`, `code_challenge_method=S256`;
   - `prompt=select_account`.

A storage error in step 2 sends no Google redirect. It answers `302` to the starting page with
`google-error=failed` (AC-4); the `reason` and `returnTo` come from the query, as parsed above.

#### `GET /api/auth/google/callback`

1. `takeGoogleFlow()` returns the row or `null`. It reads the flow cookie, always clears it, and
   deletes and returns the row in one statement. A row whose `expiresAt <= now` counts as `null`.
2. Failure is decided before any NestJS call when:
   - the row is `null`;
   - the query has `error`;
   - `code` is not a string of 1–2048 visible ASCII characters (the api `code` rule);
   - `state` does not equal the row's `state` (`timingSafeEqual` on equal-length buffers).
3. Otherwise, call `signInWithGoogle(...)` (`lib/api`) with `{ code, codeVerifier, nonce,
timeZone?, locale }` and `clientIpFrom(request.headers)`.
4. Map the outcome:

| Outcome                                                                 | Redirect (`302`)                          |
| ----------------------------------------------------------------------- | ----------------------------------------- |
| `ok` and `establishSession(credentials)` is `true`, `isNewAccount` true | `/<locale>/welcome`                       |
| same, `isNewAccount` false, `from = session-expired`                    | `recoveryDestination(returnTo, locale)`   |
| same, otherwise                                                         | `/<locale>/dashboard`                     |
| `429 rate_limited`                                                      | `googleFailurePath(flow, 'rate-limited')` |
| anything else, including `establishSession` `false` and step 2 failures | `googleFailurePath(flow, 'failed')`       |

`googleFailurePath`:

- with a row:
  - `/<locale>/login?google-error=<kind>`, or
  - `/<locale>/register?google-error=<kind>`, or
  - `/<locale>/session-expired?reason=<reason>&returnTo=<returnTo>&google-error=<kind>`
    (`reason` and `returnTo` only when stored);
- with no row: `/<cookie locale or en>/login?google-error=<kind>` (`localeFromCookie`).

Every callback response carries `Cache-Control: no-store` and `Referrer-Policy: no-referrer`.
The handler logs nothing, so it never logs `code`, `state`, the query string or the row.

### Components

`features/auth` (web-patterns §8):

| File                                   | Role      | Content                                                                                                                                                                                                                                                                                                                                                                                        |
| -------------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/google-sign-in.tsx`        | client UI | `GoogleSignIn({ from, reason?, returnTo?, children })`. It calls `useGoogleSignIn` (its one hook) and renders `<GoogleButton isRedirecting={isRedirecting} onStart={start} />`, then `GoogleConsent` when `from === 'register'`, then `OrDivider`, then `<fieldset disabled={isRedirecting}>{children}</fieldset>`. The fieldset has no border, margin or padding, and keeps a `min-w-0` reset |
| `components/google-button.tsx`         | client UI | A `Button variant="outline" className="w-full" isLoading={isRedirecting}` with the "G" logo (`next/image`, `alt=""`). Its label is `continue`, or `redirecting` while loading; it is a `type="button"` with `onClick={onStart}`; props `{ isRedirecting, onStart }`                                                                                                                            |
| `components/google-consent.tsx`        | client UI | One `text-sm text-muted-foreground text-center` line: `consentBefore`, then `NewTabLink` to terms, `register.consentBetween`, and `NewTabLink` to privacy                                                                                                                                                                                                                                      |
| `components/or-divider.tsx`            | UI        | Two `h-px flex-1 bg-border` lines (`aria-hidden`) around the `or` text                                                                                                                                                                                                                                                                                                                         |
| `components/google-sign-in-alert.tsx`  | client UI | `GoogleSignInAlert({ query })`. It renders `null` or `<div role="alert">` wrapping `ErrorToast` (the `destructive` tone for `failed`; `warning` with title and description for `rate-limited`), `className="w-full"`, `onDismiss={dismiss}`                                                                                                                                                    |
| `components/new-tab-link.tsx`          | client UI | `NewTabLink`, moved unchanged out of `terms-consent.tsx`, which now imports it (second use, §8)                                                                                                                                                                                                                                                                                                |
| `components/session-recovery.tsx`      | changed   | After the reason text, it renders `<GoogleSignInAlert query={query} />`, then `<GoogleSignIn from="session-expired" reason={reason} returnTo={returnTo}>{existing email path}</GoogleSignIn>`                                                                                                                                                                                                  |
| `hooks/use-google-sign-in.ts`          | hook      | `{ isRedirecting, start }`. `start` is guarded by a synchronous `useRef` lock: it sets `isRedirecting`, then calls `window.location.assign(googleStartPath({ from, locale, timeZone: browserTimeZone(), reason, returnTo }))`. A `pageshow` listener with `event.persisted` resets both (bfcache)                                                                                              |
| `hooks/use-google-sign-in-alert.ts`    | hook      | Parses `use(query)` with `googleErrorQuerySchema` and returns `{ kind, dismiss }`. Once a kind is shown, it removes only `google-error` from the URL with `window.history.replaceState` in an effect and keeps the other params (`01-app/01-getting-started/04-linking-and-navigating.md` "`window.history.replaceState`"). `dismiss` sets local state                                         |
| `schemas/google-error-query-schema.ts` | schema    | `{ 'google-error': z.enum(['failed', 'rate-limited']).optional().catch(undefined) }`                                                                                                                                                                                                                                                                                                           |
| `schemas/google-start-query-schema.ts` | schema    | The start query table above                                                                                                                                                                                                                                                                                                                                                                    |
| `utils/google-start-path.ts`           | util      | `/api/auth/google/start?…` built with `URLSearchParams`; it omits absent values                                                                                                                                                                                                                                                                                                                |
| `utils/google-callback-destination.ts` | util      | `googleSuccessPath(flow, isNewAccount)` and `googleFailurePath(flow \| null, kind, cookieLocale)`: the tables above, pure                                                                                                                                                                                                                                                                      |
| `types.ts`                             | types     | `GoogleFlowOrigin = 'login' \| 'register' \| 'session-expired'`, `GoogleErrorKind = 'failed' \| 'rate-limited'`, `GoogleFlowContext` (`from`, `locale`, `reason?`, `returnTo?`), narrowed from the `lib` row by `googleSuccessPath` / `googleFailurePath`                                                                                                                                      |
| `index.ts`                             | exports   | `GoogleSignIn`, `GoogleSignInAlert`, `googleStartQuerySchema`, `googleSuccessPath`, `googleFailurePath`                                                                                                                                                                                                                                                                                        |

Server-only, each file starts with `import 'server-only'` (checked by `server-only.spec.ts`):

| File                                   | Content                                                                                                                                                                                                                                                                                                                                                                                                    |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lib/auth/google-config.ts`            | `parseGoogleConfig(env)` → `{ clientId, redirectUri }`. `GOOGLE_CLIENT_ID` must be non-empty. `GOOGLE_REDIRECT_URI` must be an absolute `http:`/`https:` URL. It throws a message that names the variable only. It is called in `instrumentation.ts` next to `parseApiBaseUrl` (fail fast) and read per call                                                                                               |
| `lib/auth/google-flow-secrets.ts`      | `newGoogleFlowSecrets()` (`node:crypto`), `isSameState(a, b)`                                                                                                                                                                                                                                                                                                                                              |
| `lib/auth/google-authorization-url.ts` | `googleAuthorizationUrl(config, secrets)`: pure, the URL of step 4                                                                                                                                                                                                                                                                                                                                         |
| `lib/auth/google-flow-cookie.ts`       | `setGoogleFlowCookie`, `clearGoogleFlowCookie`; `GOOGLE_FLOW_COOKIE = '__Host-google-flow'` in `lib/auth/constants.ts`                                                                                                                                                                                                                                                                                     |
| `lib/auth/google-flow.ts`              | `beginGoogleFlow(input: NewGoogleFlow, now?)` returns the Google URL, or `null` on a storage error. `takeGoogleFlow(now?)` returns `GoogleFlowRow \| null`; it never throws, and a storage error is `null`. Under Cache Components the clock is read after `cookies()` (web-patterns §12)                                                                                                                  |
| `lib/db/google-flow-repository.ts`     | Types `GoogleFlowRow` and `NewGoogleFlow` (plain strings for `origin`, `locale`, `reason`; `lib` imports no feature, web-patterns §8; the route narrows them through the feature utils), like `SessionRow`. `insertGoogleFlow(row)`, `deleteExpiredGoogleFlows(now)` (`deleteMany expiresAt <= now`), and `takeGoogleFlowByHash(hash)`, which does a `delete` by id and maps "not found" (P2025) to `null` |
| `lib/api/sign-in-with-google.ts`       | `signInWithGoogle(body, clientIp)` → `Result<{ credentials: SignInResponse; isNewAccount: boolean }>`. See "BFF and data"                                                                                                                                                                                                                                                                                  |

Flow cookie: `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, `Max-Age=600`, and no `Domain`. It
is cleared with the same attributes and `Max-Age=0`. It follows the `__Host-` precedent of
`session-cookie.ts`: always `Secure`, which browsers accept on `localhost`. That is stricter than
clarification Q3's "Secure in production".

Reused unchanged:

- `components/ui`: `Button` (`outline`, `isLoading`), `ErrorToast`;
- `features/auth`: `browserTimeZone`, `internalReturnPath`, `recoveryDestination`;
- `lib`: `establishSession`, `clientIpFrom`, `apiFailure`, `unexpectedFailure`,
  `API_TIMEOUT_MS`, `parseApiBaseUrl`.

`ErrorToast` gets an optional `className` merged with `cn()`, so the alert can use the full card
width; nothing else in `components/ui` changes.

**The Google button is a `<button>`, not `next/link` or `ButtonLink`.** This deviates from §9
("navigation that looks like a button is a link"). A `Link` would prefetch, or navigate
client-side, to a GET that writes a row and sets a cookie. The timezone also comes from the
browser at click time. `location.assign` makes a full-page navigation.

**Why a `<fieldset>`.** "Other submit buttons disabled" is met without a Provider (§5) or new
props on `SignInForm` or `RegisterForm`. `GoogleSignIn` owns the flag, and a disabled fieldset
disables every control in it. Values typed earlier stay, and a bfcache restore re-enables it.

### Form

No new form and no new Zod mirror of an api field. The flow sends machine values only, and
US-01-16-api has no shared vector set for them (ADR-004 does not apply). The existing forms are
unchanged; they are only wrapped in the fieldset.

The start query schema (above) is a BFF input bound, not a mirrored rule.

### UI states

| State                             | Shows                                                                                                                   |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Idle                              | Button "Continue with Google" with the "G" logo, divider, email path; on Registration the consent line under the button |
| Redirecting (UI-19)               | Button disabled, spinner, "Signing in with Google…" plus the `sr-only` `common.loading`; the email path is disabled     |
| Signing in (callback)             | No page: the callback answers with a redirect only                                                                      |
| Success                           | Welcome, Dashboard or the recovery target (AC-3)                                                                        |
| Failed (GOOG-07)                  | Destructive alert above the button, with × (`toast.dismiss` label); the form is enabled and empty as on a fresh load    |
| Rate-limited (C2)                 | Warning alert with title and description, and ×                                                                         |
| Back from Google via browser Back | bfcache restore: the button is enabled again (`pageshow`). Without bfcache the page reloads idle                        |
| Empty / loading                   | Not applicable: there is no data to load. The alert's `<Suspense fallback={null}>` renders nothing                      |

### Design

- Mockup: `docs/design/mockups/epic-01-auth/google-sign-in-screens.png`, content area only:
  - panel 1, Login;
  - panel 2, Create Account (consent line from the correction);
  - panel 3, Session Expired;
  - panel 4, the Redirecting button state only;
  - panels 5–6, Google errors.

  Panels 7–8 are EPIC-09.

- Design README corrections applied:
  - Google at the top, then "or", then the email form;
  - the Session Expired email path is **Log in with Email** (existing);
  - the Google consent line under the button, with the email form keeping its checkbox;
  - the GOOG-07 text and ×;
  - Google branding, not orange.
- **Inline alert, not a toast.** D-01-20 lists this story, but it governs form-submit errors. The
  Google alert shows on page load after a redirect, like `LoginNotice`. Design README "Google
  errors", panels 5–6 and clarification Q3 place it inline above the button. It reuses
  `ErrorToast`'s tones, so no class string is copied (§9). The failure tone is `destructive`,
  because orange is never an error colour (NFR-007).
- **Google logo.** The official multi-colour "G" goes in a new static asset,
  `apps/web/public/brand/google-g.svg`. It is unaltered, per Google's branding guidelines, and
  its brand hex colours stay out of components (§9).
  - It is rendered with `next/image`, `width`/`height` 18, `alt=""`.
  - SVG `src` is unoptimized automatically (`03-api-reference/02-components/image.md`,
    "`dangerouslyAllowSVG`": "This happens automatically when `src` ends with `.svg`"), so no
    `images` config is needed.
- The button is white through the existing `outline` variant (`bg-card`, `border-input`,
  `shadow-sm`). No new token is added. The app shell is not involved: these are `AuthLayout`
  pages.

### Strings

New keys in `auth.google` (`en` / `uk`):

| Key             | `en`                                                       | `uk`                                                                                   |
| --------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `continue`      | Continue with Google                                       | Продовжити з Google                                                                    |
| `redirecting`   | Signing in with Google…                                    | Вхід через Google…                                                                     |
| `or`            | or                                                         | або                                                                                    |
| `consentBefore` | By continuing with Google, you agree to the                | Продовжуючи з Google, ви погоджуєтеся з                                                |
| `failed`        | Couldn't sign in with Google. Try again or use your email. | Не вдалося увійти через Google. Спробуйте ще раз або скористайтеся електронною поштою. |

Reused keys (one home per string):

- `auth.register.consentTerms`, `consentBetween`, `consentPrivacy` and `opensInNewTab`. In `uk`
  they are already in the instrumental case after "з".
- `auth.signIn.rateLimitedTitle` / `rateLimitedWaitUnknown` (C2: the same text).
- `toast.dismiss` (×), `common.loading`.

The consent line ends with ".", which is static in the component, as in `TermsConsent`.

### BFF and data

**`lib/api/sign-in-with-google.ts`** follows the `lib/api/sign-in.ts` layout:

- `POST ${API_BASE_URL}/api/v1/auth/google/sign-in`, `satisfies SignInWithGoogleData['url']`.
- The body is rebuilt from fields: `{ code, codeVerifier, nonce, locale, timeZone? }`.
- Headers: `Content-Type: application/json`, and `X-Client-Ip` when present.
- `signal: AbortSignal.timeout(API_TIMEOUT_MS)`, with no retry, no throw and no log.

Mapping (US-01-16-api spec "Errors"):

| NestJS                                                                     | Adapter result                                          | Callback                      |
| -------------------------------------------------------------------------- | ------------------------------------------------------- | ----------------------------- |
| `200` with the four credential strings and a boolean `isNewAccount`        | `{ ok: true, data: { credentials, isNewAccount } }`     | AC-3                          |
| `200` with any other shape                                                 | `unexpectedFailure`                                     | `failed`                      |
| `401 google_sign_in_failed`                                                | `apiFailure` expected `[401, 'google_sign_in_failed']`  | `failed`; never a session end |
| `429 rate_limited`                                                         | expected `[429, 'rate_limited']` (`retryAfter` ignored) | `rate-limited`                |
| `400 validation_failed` (`fields: []`), any other status, network, timeout | `unexpectedFailure`                                     | `failed`                      |

`401 google_sign_in_failed` is not treated as "session ended" (ADR-008, web-patterns §7).

**Session effects:**

- Success: `establishSession` creates the row and the `__Host-session` cookie (`SameSite=Lax`).
  The cookie is set on the callback response, so the redirect to Dashboard or Welcome carries it,
  and the proxy and `requireAccount` accept it.
- Failure: no session cookie is touched.
- The flow cookie is cleared on every callback path.

**Persistence (`bff` schema, `apps/web/prisma`, owned by `apps/web`).** A new model with its
migration, `<timestamp>_google_auth_flow`, created as `bff_user` (AGENTS.md §3.4):

```prisma
model GoogleAuthFlow {
  idHash       String   @id @map("id_hash") @db.Char(64)
  state        String
  nonce        String
  codeVerifier String   @map("code_verifier")
  origin       String   // login | register | session-expired (checked in code)
  locale       String   // en | uk
  reason       String?  // expired | replaced, session-expired only
  returnTo     String?  @map("return_to")
  timeZone     String?  @map("time_zone")
  expiresAt    DateTime @map("expires_at") @db.Timestamptz(3)
  createdAt    DateTime @default(now()) @map("created_at") @db.Timestamptz(3)

  @@index([expiresAt])
  @@map("google_auth_flow")
}
```

- The migration is additive, with no data migration and no `app` access.
- `pnpm --filter @archipelago/web prisma:generate` regenerates the client.

**Configuration:**

- `GOOGLE_CLIENT_ID` and `GOOGLE_REDIRECT_URI` are server-only and never `NEXT_PUBLIC_`
  (ADR-002 §7). `GOOGLE_REDIRECT_URI` has the same value as NestJS:
  `<APP_ORIGIN>/api/auth/google/callback`.
- `.env.example` gets placeholders and one comment line. `instrumentation.ts` validates them at
  start.

**Logging:**

- Neither handler nor any `lib` file logs.
- `next.config.ts` adds `logging.incomingRequests.ignore: [/\/api\/auth\/google\/callback/]`.
  The dev server logs incoming request URLs, which include the query
  (`03-api-reference/05-config/01-next-config-js/logging.md`, "Incoming Requests":
  development-only). This keeps `code` out of the dev console.

### Accessibility

- **Keyboard:** Tab order is alert ×, then Google button, then the consent links (Registration),
  then the email path. The button is a native `<button>` with `focus-ring`, and Enter and Space
  start the flow.
- **Redirecting:** native `disabled` plus `aria-busy`. The label changes to "Signing in with
  Google…", so the state is not shown by the spinner alone. Focus loss is acceptable, because the
  page navigates away.
- **Alert:**
  - `role="alert"`, so it is announced on load;
  - × is a labelled button ("Close" / "Закрити");
  - after dismiss, focus moves to the Google button so it is not lost;
  - text plus icon plus border, never colour alone (NFR-005).
- **Logo and divider:** the logo is `alt=""`, and the divider lines are `aria-hidden`; the name
  comes from the text.
- **Consent links:** these new-tab links carry the `sr-only` "(opens in a new tab)".
- **360 px (NFR-006, D9):** the button, consent line and divider are full width and wrap. Login is
  checked at 360 px with no horizontal scroll.

## Open points

1. **Promote at HUMAN_ACCEPTANCE to web-patterns §11.** These items:
   - the callback is the second GET route that changes session state (defended by `state` and a
     `SameSite=Lax` cookie, not `withSameOrigin`);
   - the `bff.google_auth_flow` single-use pattern;
   - why the start control is never a `Link`.
2. **`reason` is stored in the flow row.** C1 lists the timezone, locale, starting page and
   `returnTo`. The row also keeps `reason` as part of "the starting page", so a failed attempt
   from Session Expired returns with the same copy (AC-4). Planning may drop it if the reviewer
   reads C1 strictly. The cost would be the default `expired` text after a failure.
3. **A `200` that cannot become a BFF session.** NestJS has already created the account or
   revoked older sessions. The user sees GOOG-07, and a retry signs in with `isNewAccount: false`,
   so Dashboard opens, not Welcome. This is the same trade-off as `session_not_established` on
   Register.
4. **Production logs.** Next.js does not log request URLs in production. The future Caddy access
   log (single-VPS ADR) must not record the callback query string. That is out of this story,
   so flag it to the infra story or runbook.
5. **Unbounded flow rows within 10 minutes.** Repeated `start` GETs each insert a row, and
   expired rows are purged only on the next `start`. This is acceptable for 20–100 users; no
   rate limit is added (none was asked).
6. **Branding detail.** Google's guidelines name Roboto Medium and specific grey stroke and text
   colours. The button uses the project font and `outline` tokens. If the owner wants exact
   Google colours, theme tokens would be added; that would be a design decision, not this spec.
