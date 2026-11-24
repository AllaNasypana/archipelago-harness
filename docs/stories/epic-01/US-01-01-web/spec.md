---
artifact_type: specification
story: US-01-01-web
layer: web
version: 1
status: APPROVED
risk: high
updated_at: 2026-11-14T10:44:01Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-01/US-01-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-01-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 10 }
  - { path: docs/stories/epic-01/US-01-12-api/spec.md, version: 2 }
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

# US-01-01-web — Sign-in page

## Summary

A visitor signs in at `/<locale>/login`. The form posts to a same-origin BFF route handler. The
handler calls `POST /api/v1/auth/sign-in` with an `X-Client-Ip` it builds itself. On `200` it
creates the BFF session, sets only the opaque `__Host-session` cookie and the browser opens
`/<locale>/dashboard`. A `401` shows the generic credentials error. A `429` shows a wait with a
live countdown from `Retry-After`. No token ever reaches the browser.

## Acceptance criteria

Seven ACs: the five story ACs plus two that collect the clarified edge cases (other failures, and
the BFF boundary), so each stays testable on its own.

- **AC-1** Given a visitor opens `/<locale>/login` (`en` and `uk`), then the page shows the heading
  "Sign In" (the page `h1`), the subtitle, the Email field, the Password field (hidden by default, with a
  Show/Hide control), the Sign In button, a "Forgot Password?" link to `/<locale>/forgot-password`
  and "Don't have an account? Create one" with a link to `/<locale>/register`. The tab title is
  "Sign In · Archipelago" (`uk`: "Вхід · Archipelago"). There is no Remember Me, no Google button
  and no "or" divider. _(LOGIN-AC-01, UI-AC-01, UI-02, C6, Q7, Q12)_
- **AC-2** Given valid credentials, when Sign In is submitted, then:
  - the BFF calls the api once with only `{ email, password }` and its own `X-Client-Ip`;
  - it writes one `bff` session row (`userId` = the access token's `sub`, `expiresAt` = the
    response's `sessionExpiresAt`, capped at 30 days);
  - it answers `204` with no body and sets no cookie other than `__Host-session`;
  - the browser replaces the URL with `/<locale>/dashboard`.

  While the attempt runs, Sign In shows "Signing In…" and is disabled. A second submit (Enter or
  click) sends no second request. _(LOGIN-AC-03, LOGIN-AC-04, LOGIN-02, SES-05, D-01-16, C1, C5)_
- **AC-3** Given the api answers `401 invalid_credentials`, then:
  - the form shows "Invalid email or password." in its alert region;
  - the email keeps its value;
  - the password is cleared and focused;
  - no session row or cookie is written;
  - no redirect to login happens (this `401` is not "session ended").

  The same holds for an unknown email, a wrong password and a Google-only account, which the api
  does not tell apart. _(LOGIN-AC-02, LOGIN-AC-04, LOGIN-01, ADR-008, C4, C8)_
- **AC-4** Given the api answers `429` with `Retry-After: N` (a positive integer), then:
  - the form shows "Too many sign-in attempts." and "Please wait N seconds before trying again.";
  - Sign In is disabled and reads "Sign In (Ns)";
  - both counts drop by 1 every second;
  - at 0 the message disappears and Sign In is enabled again;
  - a submit during the wait sends nothing;
  - the email is kept, and the password is cleared and focused (S1);
  - screen readers hear the message once, not every second.

  Given `Retry-After` is missing or not a positive integer, the message has no number ("Please
  wait a moment before trying again.") and Sign In stays enabled. _(LOGIN-AC-05, LOGIN-04, UI-02,
  C2, C3, C4, A1, A2, S1)_
- **AC-5** Given a 360 px wide viewport, then the page has no horizontal page scroll and every
  control is usable. The page adds no fixed width, and the long `uk` texts wrap. _(NFR-006, BRD D9)_
- **AC-6** Other failures:
  - **(a) Client-side check.** A value that `signInEmailVectors` or `signInPasswordVectors` reject
    shows a field error ("This field is required." / "This value is too long.") and sends no
    request. Every accepted vector passes the client check.
  - **(b) Api `400 validation_failed`.** It shows its `fieldErrors` under the matching fields.
  - **(c) Unexpected failure.** This covers an api `400` without `fieldErrors`, any other status,
    a network error, a `200` body without the four fields, a non-date `sessionExpiresAt`, a token
    without a string `sub`, and a session deadline under 1 s. Each one shows "Something went
    wrong. Please try again." and writes no session row and no cookie.

  After (b) and (c) the email is kept and the password is cleared. Each lettered part has its own
  named test. _(LOGIN-AC-04, ADR-004, C1, C4,
  C8, C9)_
- **AC-7** The BFF boundary on `POST /api/auth/sign-in`:
  - **(a) Origin.** A request with a missing or foreign `Origin` gets
    `403 { code: 'origin_not_allowed' }`, and the api is not called.
  - **(b) `X-Client-Ip`.** The header sent to the api is the rightmost entry of the request's
    `X-Forwarded-For`, trimmed. A browser-sent `X-Client-Ip` is never forwarded. Without a
    non-empty `X-Forwarded-For` entry the header is omitted.
  - **(c) Body.** The body sent to the api is rebuilt from `email` (trimmed) and `password` only.
    A body that is not JSON, or not an object, or that fails the schema, gets
    `400 validation_failed` (with `fieldErrors` when the schema failed), and the api is not called.
  - **(d) Response.** No response of this handler carries an access token, a refresh token, a
    user id or `sessionExpiresAt` in its body or headers.

  Each lettered part has its own named test. _(D-01-16, SES-05, AGENTS.md §3.3, web-patterns §11, C7, A3)_

## Out of scope

- The Dashboard page (US-00-04-web, D-01-02). Until it ships, the success target renders the 404.
- The Forgot Password page and adding `/forgot-password` to `PUBLIC_PATHS` (US-01-09-web). Until
  then, proxy sends the link back to `/login`.
- The registration page (US-01-03-web).
- Continue with Google and the "or" divider (US-01-11-web).
- "You have been signed out" (US-01-05-web).
- The Session Recovery return URL (US-01-04-web).
- Remember Me (UI-02 correction).
- Refresh and renewal of the BFF session (US-01-15-web).
- Caddy configuration.
- Plural and locale-aware number formatting (web-patterns §10).
- A BFF log line (Open point 2).
- Any change to the api contract.

## Design — web

### Route

| Item          | Decision                                                                                                                                                                                                                                                                                                                                       |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Page          | `src/app/[locale]/(auth)/login/page.tsx`, Server Component. Composition only (web-patterns §8): `resolveLocale(params)`, `getMessages(locale)`, the heading and subtitle as static markup, then `<SignInForm />`. It renders inside the existing `(auth)/layout.tsx` (`AuthLayout`: logo card, EN/УКР toggle). Docs: `01-app/03-api-reference/03-file-conventions/page.md` (`params` is a Promise). |
| Metadata      | `generateMetadata({ params })` in the page returns `{ title: auth.signIn.pageTitle }` for the route locale. Docs: `01-app/03-api-reference/04-functions/generate-metadata.md` ("`title`").                                                                                                                                                       |
| BFF handler   | `src/app/api/auth/sign-in/route.ts`, `export const POST = withSameOrigin(…)`. Not localized (web-patterns §10). Docs: `01-app/03-api-reference/03-file-conventions/route.md`, `01-app/01-getting-started/15-route-handlers.md`. It sets the cookie through `createSession` → `cookies().set`, which is allowed in a Route Handler (`01-app/03-api-reference/04-functions/cookies.md`, "Good to know"). |
| Navigation    | On `204` the hook calls `router.replace('/<locale>/dashboard')`, so Back does not return to the form. The target is built from the current locale only, never from input. Docs: `01-app/03-api-reference/04-functions/use-router.md` (`router.replace`; its untrusted-URL warning does not apply). |
| Links         | `next/link` to `/<locale>/forgot-password` and `/<locale>/register` (`01-app/03-api-reference/02-components/link.md`).                                                                                                                                                                                                                           |
| Proxy         | No change. `/login` is already in `PUBLIC_PATHS`, and a visitor with a session cookie is already sent from `/login` to Dashboard (web-patterns §2).                                                                                                                                                                                              |
| Client parts  | Only `SignInForm` and below (`'use client'`).                                                                                                                                                                                                                                                                                                    |

### Components (web-patterns §8)

```text
src/
├── app/[locale]/(auth)/login/page.tsx          # composition + generateMetadata
├── app/[locale]/layout.tsx                     # + <QueryProvider> inside <I18nProvider>
├── app/api/auth/sign-in/route.ts               # POST, withSameOrigin
├── providers/query-provider.tsx                # 'use client'; one QueryClient per browser tab
├── features/auth/
│   ├── index.ts                                # + SignInForm, signInSchema
│   ├── types.ts                                # SignInValues (z.infer), SignInFailure
│   ├── components/sign-in-form.tsx             # UI only: fields, alert region, button, links
│   ├── components/sign-in-alert.tsx            # UI only: invalid / rate-limited / unexpected notice
│   ├── hooks/use-sign-in-form.ts               # RHF + useMutation + failure handling + focus
│   ├── hooks/use-retry-countdown.ts            # deadline → remaining seconds, 1 s tick
│   ├── schemas/sign-in-schema.ts               # Zod (Form)
│   └── utils/parse-retry-after.ts              # header value → positive integer | null
├── features/i18n/
│   ├── index.ts                                # + formatMessage
│   └── utils/format-message.ts                 # '{name}' → String(value); no Intl, no plurals
└── lib/
    ├── api/config.ts                           # server-only: parseApiBaseUrl(env)
    ├── api/client-ip.ts                        # server-only: clientIpFrom(headers)
    ├── api/errors.ts                           # server-only: ApiError → Result failure, the one mapper (§7)
    ├── api/sign-in.ts                          # server-only: signIn(values, clientIp) → Result
    └── auth/access-token.ts                    # server-only: subjectOf(accessToken) → string | null
```

- Names are indicative. The plan may merge or rename files, but it keeps the roles: UI files hold
  no state, side effects or async logic, and `lib/api` stays the only place that maps api errors.
- Every new `lib/api` and `lib/auth` file starts with `import 'server-only';`. The existing
  `server-only.spec.ts` covers `lib/auth`. The plan extends it to `lib/api`.
- Reused primitives: `Field`, `Input`, `PasswordInput` (Show/Hide, `UI-AC-01`), `Button isLoading`,
  `Label`, `cn`. Also `AuthLayout`, `withSameOrigin`, `createSession`, `getMessages`, `useI18n`,
  `resolveLocale`.
- **`QueryProvider`** is new and the first Provider of its kind (web-patterns §5, §6, §7: form
  mutations use `useMutation`). Rules:
  - It creates the `QueryClient` once per mount (`useState(() => new QueryClient())`).
  - It sets no retry for mutations (the TanStack default; stated so the plan does not change it).
  - It is mounted in `[locale]/layout.tsx` inside `I18nProvider`.
  - It is a Promote candidate.
- `formatMessage(template, values)` replaces each `{name}` with `String(values[name])`.
  - It has no `Intl`, plural rules or HTML.
  - It is the minimal tool for `{seconds}` (C6).
  - It is a Promote candidate for web-patterns §10.
- **Runtime HTTP client** (Q8: the plan chooses it):
  - The contract here is a server-only call typed by `SignInData`, `SignInResponses` and
    `SignInErrors` from `@archipelago/api-client` (`packages/api-client/src/generated/types.gen.ts`).
  - It uses no new dependency unless the plan justifies one. Native `fetch` is enough.
  - It does no automatic retry.

### Form

| Field      | Control                                                                                                                                                                                                                                                                                                                             | Zod (`signInSchema`)                                                                                    | Vectors (ADR-004)       |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ----------------------- |
| `email`    | `Field required` + `Input`, `type="text"`, `inputMode="email"`, `autoComplete="email"`, `autoCapitalize="none"`, `spellCheck={false}`. Not `type="email"`: some browsers rewrite a Unicode domain (punycode) or strip characters in the value, so the value would no longer match the vectors, e.g. `ім'я@приклад.укр` (C9: no email syntax at sign-in). | `z.string({ error: 'is_string' }).trim().min(1, 'is_not_empty').max(1024, 'max_length')`. It trims first, then counts UTF-16 units (`.length`). | `signInEmailVectors`    |
| `password` | `Field required` + `PasswordInput`, `autoComplete="current-password"`                                                                                                                                                                                                                                                              | `z.string({ error: 'is_string' }).min(1, 'is_not_empty').max(1024, 'max_length')`. Never trimmed.                              | `signInPasswordVectors` |

- **Source of the rules:** `apps/api/src/modules/identity/presentation/sign-in.request.dto.ts`
  (`@IsNotEmpty`, `@MaxUtf16Length(1024)`, email `trim`) and the vector sets in
  `packages/shared/src/validation-vectors/sign-in.ts`, imported from
  `@archipelago/shared/validation-vectors`. There is no email syntax rule and no strength rule
  (PWD-02, C9).
- **Error codes:** every Zod message is one of the api's codes (`is_string`, `is_not_empty`,
  `max_length`), never Zod's default English text, so one
  lookup `errors.<code>` serves both client and api field errors (web-patterns §7). An unknown
  field code (e.g. `is_string`) shows `errors.unexpected` under that field.
- **One schema, two places.** The same `signInSchema` validates the form (`zodResolver`) and the
  BFF request body (AC-7 c). It is exported from `features/auth/index.ts` for the route handler.
  The BFF maps each Zod issue to `fieldErrors[path[0]] = [message]` when `path[0]` is `email` or
  `password`. Any other issue → `400 validation_failed` without `fieldErrors`. A missing field and
  a non-string field therefore give `is_string`, the same code the api would give.
- **Form setup:** `noValidate`, `mode: 'onSubmit'` (the RHF default), and the submit button
  `isLoading` while submitting (web-patterns §10a).
- **Submit flow** (`use-sign-in-form.ts`):
  1. Guard. If a request is in flight or a wait is running, return and send nothing (AC-2, AC-4).
     The disabled button alone is not the guard (web-patterns §10a).
  2. Clear the alert. `mutateAsync(values)` → `fetch('/api/auth/sign-in', { method: 'POST',
     body: JSON.stringify(values) })` with `Content-Type: application/json`. Same-origin, so the
     browser sends `Origin`.
  3. `204` → `router.replace('/' + locale + '/dashboard')`. The button stays in the loading state
     until navigation finishes, so a second submit stays blocked.
  4. Failure → the matching UI state (below). For the api failures the hook calls
     `resetField('password')` (value `''`) and keeps the email. On `401`, `429` and unexpected
     failures it focuses the password. On `400` with `fieldErrors` it calls `setError` per field
     and focuses the first field in error (`shouldFocus`).
- **Unchanged values on a client-side Zod error:** nothing is sent, so no field is cleared.
- **Retry-After** (`parse-retry-after.ts`): `/^\d+$/` and `> 0` → that number. Anything else (a
  missing value, `0`, a negative number, a decimal, an HTTP-date) → `null` (A1).
- **Countdown** (`use-retry-countdown.ts`):
  - `deadline = now + N × 1000` is set once, when the `429` arrives.
  - `remaining = max(0, ceil((deadline − now) / 1000))`. It is a pure function that takes
    `now: Date = new Date()` (web-patterns §12).
  - A 1 s interval re-renders it. At 0 the interval stops and the state returns to default.
  - The interval is cleared on unmount.
  - A tab that sleeps does not prolong the wait, because the value is computed from the deadline.

### UI states

| State                 | Alert region (`role="alert"`, always in the DOM, empty when there is no notice)                                                                                                                                                                                                                         | Sign In                                         | Fields                                           |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------------ |
| Default               | empty                                                                                                                                                                                                                                                                                                   | enabled, "Sign In"                              | empty, password hidden                           |
| Field errors          | empty. Errors are text under each field, via `Field error` (`aria-invalid`, `aria-describedby`), with no per-field `role="alert"`.                                                                                                                                                                       | enabled                                         | values kept (client) / password cleared (api 400) |
| Submitting            | empty                                                                                                                                                                                                                                                                                                   | disabled, spinner, "Signing In…" (`isLoading`) | editable; a second submit is ignored              |
| Invalid credentials   | `destructive` notice with a `CircleAlert` icon (`aria-hidden`) and "Invalid email or password."                                                                                                                                                                                                          | enabled                                         | email kept, password cleared + focused            |
| Rate-limited, N known | warning notice with a `Clock` icon (`aria-hidden`), the title "Too many sign-in attempts." and the visible "Please wait {seconds} seconds…" (live value, `aria-hidden`). An `sr-only` copy of the same sentence is fixed at the first N, so the live region announces once (A2).                        | disabled, "Sign In ({seconds}s)", live value    | email kept, password cleared + focused            |
| Rate-limited, N unknown | the same notice with "Please wait a moment before trying again."                                                                                                                                                                                                                                       | enabled                                         | same                                              |
| Unexpected            | `destructive` notice with "Something went wrong. Please try again."                                                                                                                                                                                                                                      | enabled                                         | email kept, password cleared + focused            |
| Success               | empty                                                                                                                                                                                                                                                                                                   | stays loading until the route changes           | —                                                 |

- **Changing notices.** A new submit clears the previous notice. The rate-limited notice is
  removed at 0 s.
- **Locale switch.** The EN/УКР toggle navigates to the other locale, which resets the form; typed
  values are not kept (web-patterns §10). That also ends a running countdown on the page, and the
  api still refuses until the wait has passed.
- **No `loading.tsx`:** the page loads no data.

### Design

- **Mockups:**
  - `sign-in-states.png` gives the content of the Default, Invalid, Loading and Rate-limited
    panels.
  - `login-page.png` gives only the registration line under the form.
  - The "Signed out confirmation" panel belongs to US-01-05-web.
- **Corrections applied:**
  - No Remember Me (UI-02, design README).
  - No "or" divider and no Google button (US-01-11-web).
  - The 30 s in the mockup is illustrative: the number comes from `Retry-After` (UI-02, LOGIN-04).
  - The kept password dots after a failure are illustrative: the password is cleared (C4).
  - The mockup's page-level "Sign In to Archipelago" header and the person icon are not drawn.
    `AuthLayout` already shows the logo, and the card heading is "Sign In" (C6).
  - The mockup's placeholder `your@example.com` is not used, because no copy was approved for it
    (C6).
- **Layout, top to bottom, inside the `AuthLayout` card:**
  1. the heading "Sign In" (`.page-title`, centered) and the subtitle (`.page-subtitle`);
  2. the form: Email, Password, the alert region, then Sign In (`w-full`);
  3. "Forgot Password?" (`text-primary`, centered);
  4. the registration line (`text-muted-foreground` + `text-primary` link).
- **Required marker.** `Field required` shows the existing ` *` marker, which the mockup does not
  draw. It stays, because both fields are required and the marker is the primitive's behavior.
- **Colors:**
  - The destructive notice is `border-destructive text-destructive bg-card`: `#dc2626` on white is
    about 4.8:1, which passes AA.
  - The warning notice is `bg-warning-soft border-warning`, with `text-foreground` text (orange
    and amber are never error or text colors here, NFR-007, D-01-14). The icon is `text-warning`
    and decorative; the text carries the meaning.
  - Links use `text-primary` (`#c2410c` on `--card`, AA per D-01-14).
  - No new token, class or `components/ui` primitive. The notice has two variants and one user,
    so it stays a feature component. It moves to `components/ui` when a second feature needs it
    (web-patterns §8).
- **App shell:** none. Auth pages have no sidebar (UI-AC-06), and `AuthLayout` already provides
  the logo and the toggle.

### Strings (`messages/en.json`, `messages/uk.json`)

New namespace `auth.signIn` and new keys under `errors`. Both files change in the same commit, and
the existing parity test covers them. The table is C6 verbatim; the registration line is split
into text and link.

| Key                                   | en                                                 | uk                                       |
| ------------------------------------- | -------------------------------------------------- | ---------------------------------------- |
| `auth.signIn.pageTitle`               | Sign In · Archipelago                              | Вхід · Archipelago                       |
| `auth.signIn.heading`                 | Sign In                                            | Вхід                                     |
| `auth.signIn.subtitle`                | Welcome back to Archipelago.                       | З поверненням до Archipelago.            |
| `auth.signIn.email`                   | Email                                              | Електронна пошта                         |
| `auth.signIn.password`                | Password                                           | Пароль                                   |
| `auth.signIn.submit`                  | Sign In                                            | Увійти                                   |
| `auth.signIn.submitting`              | Signing In…                                        | Вхід…                                    |
| `auth.signIn.submitWaiting`           | Sign In ({seconds}s)                               | Увійти ({seconds} с)                     |
| `auth.signIn.forgotPassword`          | Forgot Password?                                   | Забули пароль?                           |
| `auth.signIn.noAccount`               | Don't have an account?                             | Немає облікового запису?                 |
| `auth.signIn.createAccount`           | Create one                                         | Створити                                 |
| `auth.signIn.rateLimitedTitle`        | Too many sign-in attempts.                         | Забагато спроб входу.                    |
| `auth.signIn.rateLimitedWait`         | Please wait {seconds} seconds before trying again. | Зачекайте {seconds} с і спробуйте знову. |
| `auth.signIn.rateLimitedWaitUnknown`  | Please wait a moment before trying again.          | Зачекайте трохи і спробуйте знову.       |
| `errors.invalid_credentials`          | Invalid email or password.                         | Неправильна електронна пошта або пароль. |
| `errors.is_not_empty`                 | This field is required.                            | Це поле обов'язкове.                     |
| `errors.max_length`                   | This value is too long.                            | Значення задовге.                        |
| `errors.unexpected`                   | Something went wrong. Please try again.            | Щось пішло не так. Спробуйте ще раз.     |

- `{seconds}` is filled by `formatMessage` with `String(n)`.
- The `uk` "{seconds} с" form avoids plurals (C6, web-patterns §10).
- The `rate_limited` code has no `errors.rate_limited` key, because the notice is built from the
  `auth.signIn.rateLimited*` keys.

### BFF and data

**`POST /api/auth/sign-in`** (browser → BFF)

| Aspect   | Rule                                                                                                                                                                                                                                                                         |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Guard    | `withSameOrigin` (web-patterns §11). A bad `Origin` gets `403 { code: 'origin_not_allowed' }` before anything else (AC-7 a).                                                                                                                                                  |
| Request  | JSON `{ email: string, password: string }`. `request.json()` failing, or a non-object → `400 { code: 'validation_failed' }`. `signInSchema.safeParse` failing → `400 { code: 'validation_failed', fieldErrors: { <field>: [<code>] } }`. The api is not called in either case (AC-7 c). |
| Success  | `204`, empty body. The only extra header is the `Set-Cookie` from `createSession` (`__Host-session`, `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, `Max-Age` = the session's remaining seconds) (AC-2, AC-7 d).                                                                |
| Failures | `BffError` bodies only (web-patterns §7), and `BffError` is unchanged (C2): see the mapping table below.                                                                                                                                                                       |

**Handler steps**

1. `withSameOrigin`.
2. Parse and validate the body (schema output: email trimmed).
3. `clientIp = clientIpFrom(request.headers)`.
4. `signIn({ email, password }, clientIp)` (`lib/api`).
5. `ok` → `subjectOf(accessToken)`: it base64url-decodes the payload segment, with no
   signature check, and returns `sub` only when it is a non-empty string, else `null` (C1). A
   `null` → `500 unexpected`.
6. Parse `sessionExpiresAt` with `new Date(…)`. An invalid date → `500 unexpected`.
7. `createSession({ userId, accessToken, refreshToken, expiresAt })`.
   - It caps the deadline at 30 days and replaces the row of an existing cookie (fixation,
     US-00-02-web).
   - It throws when the deadline is less than 1 s away; the check runs before the insert.
   - **Any** error in steps 5–7 (including a database failure, or a `sub` the `userId` column
     rejects) is caught → `500 unexpected`, with no row and no cookie: `createSession` sets the
     cookie only after the insert succeeds.
8. Return `204`.

**`lib/api/sign-in.ts` → NestJS** (`POST {API_BASE_URL}/api/v1/auth/sign-in`)

- **Body.** `JSON.stringify({ email, password })`, built from the parsed values, never the raw
  body.
- **Headers.**
  - `Content-Type: application/json`.
  - `X-Client-Ip: <clientIp>`, only when `clientIp` is not `null`. A browser-sent `X-Client-Ip` is
    never copied, because no request header is forwarded (C7, US-01-12-api spec "Client-IP
    header").
  - No cookie and no `Authorization` header.
- **`clientIpFrom(headers)`.**
  - It takes the rightmost comma-separated entry of `X-Forwarded-For`, trimmed (A3).
  - An empty or missing value → `null`.
  - It does not validate the IP: a malformed value is sent as is, and the api puts it in `unknown`
    (US-01-12-api AC-2).
  - Behind Caddy, Next keeps the proxy's header. Next fills `x-forwarded-for` only when it is
    absent: `req.headers['x-forwarded-for'] ??= …socket.remoteAddress` in
    `apps/web/node_modules/next/dist/server/base-server.js` (line 604 in 16.4.5).
  - In local dev, without Caddy, the value is therefore the socket address (e.g. `::1`), so the
    header is usually present. That is harmless.
- **Response mapping**, done once in `lib/api/errors.ts` (web-patterns §7, ADR-008). The result is
  `Result<SignInResponse>`, whose failure adds `retryAfter?: string` for `429` only:

| NestJS answer                                                                                         | `Result` failure → BFF response                                                                             | Form shows                                   |
| ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `200` with the four string fields                                                                     | `ok` → session → `204`                                                                                      | navigate to Dashboard                        |
| `400 validation_failed` with `fieldErrors` whose keys are `email` / `password`                        | `400 { code: 'validation_failed', fieldErrors }` (codes passed through)                                     | field errors via `errors.<code>`             |
| `401 invalid_credentials`                                                                             | `401 { code: 'invalid_credentials' }`                                                                       | invalid-credentials notice                   |
| `429 rate_limited`                                                                                    | `429 { code: 'rate_limited' }` plus `Retry-After` copied verbatim when NestJS sent one (C2)                 | rate-limited notice / countdown              |
| anything else: other status or code, `400` without `fieldErrors`, a non-JSON body, a `200` missing a field, a network error | `500 { code: 'unexpected' }`                                                    | unexpected notice                            |

- **Client side.** The hook maps a BFF failure by `code`, not by status:
  `invalid_credentials`, `rate_limited`, `validation_failed` + `fieldErrors`, else `unexpected`.
  This `401` never triggers the "session ended" flow: only `session_invalid` does (ADR-008).
- **Session effects.** Exactly one `bff.sessions` row on success and none on any failure. No
  `endSession` on failure: a visitor reaching `/login` has no valid cookie, and proxy already
  redirects one with a cookie.
- **Configuration.**
  - New server-only variable `API_BASE_URL` (no `NEXT_PUBLIC_` prefix, so it never reaches the
    bundle: `01-app/02-guides/environment-variables.md`).
  - It is the origin of the private NestJS API, e.g. `http://localhost:3001` in
    `apps/web/.env.example` (the api listens on `PORT ?? 3001`, `apps/api/src/main.ts`).
  - `parseApiBaseUrl(env)` follows `parseAppOrigin`: it is required, `http`/`https`, an origin
    only, and its messages name the rule, not the value.
  - `instrumentation.ts` validates it at server start, like `APP_ORIGIN`.
- **Logging.** This story adds no log line (Open point 2). Nothing in the handler or `lib/api`
  passes the password, the tokens, the session id, the email or the client IP to `console` or to
  an error message (AGENTS.md §7). An unexpected failure is swallowed into `500 unexpected` and is
  not rethrown, so Next does not print a stack that could contain the body.

### Accessibility

- **Keyboard path:** EN/УКР → Email → Password → Show/Hide → Sign In → Forgot Password? → Create
  one. Enter in a field submits. Focus is visible (`focus-ring`).
- **Labels:** both inputs are labelled through `Field`. Show/Hide has the `aria-label`s "Show
  password" / "Hide password" (existing `fields.*` keys).
- **One `role="alert"` region** sits above Sign In and is always mounted, so insertions are
  announced (Q13).
  - The rate-limited countdown text is `aria-hidden`, and an `sr-only` sentence with the first N
    is announced once (A2).
  - The button's changing label is not live.
  - Focus moves to the password field on `401`, `429` and unexpected failures, so a keyboard user
    is never left on a disabled button (AC-3, AC-4).
- **Not color alone:** each notice has text and an icon (NFR-007). Field errors are text plus
  `aria-invalid`.
- **360 px (NFR-006, BRD D9):**
  - `AuthLayout` is already fluid (`w-full max-w-md px-4`, US-00-03-web).
  - The form uses `w-full`, `min-w-0` inputs and no fixed px width. The registration line and
    notices wrap (`flex-wrap`).
  - Verified by class assertions, the `auth-layout.spec.tsx` approach (no `w-[Npx]` / `min-w-[Npx]`
    in the form), plus a manual check at 360 px in `en` and `uk` with the rate-limited notice
    visible. jsdom cannot measure overflow, so the manual check is the stated reason for AC-5
    (AGENTS.md §8.7).

### Tests (levels per ADR-001, web-patterns §12)

| Level                           | Covers                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| unit                            | `signInSchema` against every accept and reject vector of both sets (AC-6 a). `parseRetryAfter` (`'30'`, `'1'`, `'0'`, `'-1'`, `'1.5'`, an HTTP-date, `null`). Remaining seconds at the deadline −1 ms, exact and +1 ms with a fixed `now`. `clientIpFrom` (one entry, a list → the rightmost, spaces, empty, missing). `subjectOf` (valid, no `sub`, non-string `sub`, malformed token). The `lib/api` mapper rows. `formatMessage`. `parseApiBaseUrl`. The `en`/`uk` parity (existing test). |
| component (Testing Library)     | `SignInForm` with `fetch` mocked and fake timers. AC-1 elements and links per locale. AC-2 "Signing In…", the double submit → one `fetch`, and `router.replace` with `/<locale>/dashboard`. AC-3 text, email kept, password empty and focused. AC-4 countdown ticks, disabled until 0, a submit during the wait → no `fetch`, the fallback without a number, and the alert content not changing per tick (only the `aria-hidden` part changes). AC-6 field errors and the unexpected notice. AC-5 class assertions. |
| route handler (`*.int-spec.ts`) | `POST /api/auth/sign-in` against `archipelago_bff_test`, with the NestJS call stubbed at `fetch`. AC-2 row (`userId` = `sub`, `expiresAt`), `Set-Cookie` only, `204` with no body. AC-6 c no row and no cookie per unexpected case. AC-7 a `403` with no api call. AC-7 b header from `X-Forwarded-For`, a browser `X-Client-Ip` not forwarded, omitted when absent. AC-7 c bad JSON / non-object / missing field / non-string field (`is_string`) / schema failure → `400` with no call and no English text, and the outgoing body only `{email,password}` with the email trimmed. AC-7 d no token, user id or `sessionExpiresAt` in any response. |
| page                            | `page.tsx` renders the heading and subtitle in `en`/`uk`. `generateMetadata` gives the tab title (AC-1).                                                                                                                                                                                                                                                                                             |
| manual                          | 360 px in `en` and `uk` (AC-5). One end-to-end sign-in against a running api: the browser's DevTools show only the cookie and no token (AC-2, AC-7 d).                                                                                                                                                                                                                                                  |

## Decisions at HUMAN_SPEC_APPROVAL

These choices are not settled by the story or the clarification. The spec proceeds with each
recommendation, and approving the spec confirms them.

| #   | Question                                     | Options                                                                                                   | Recommendation and reason                                                                                                                                                      |
| --- | -------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| S1  | Focus after `429` and unexpected failures    | **A** focus the cleared password (as C4 does for `401`) · **B** leave focus where it is                    | **A.** Sign In becomes disabled during a wait, so with B a keyboard user is left on a disabled button. The password is cleared anyway (C4).                                     |
| S2  | BFF log line for unexpected failures         | **A** no log line in this story · **B** log now                                                           | **A.** ADR-007 leaves the web log format to the first story that logs, and AGENTS.md §5 forbids inventing it. B needs an ADR first (Open point 2).                              |
| S3  | How the form calls the BFF                   | **A** `useMutation` with a new `QueryProvider` in `[locale]/layout.tsx` · **B** a plain `fetch` in the hook | **A.** web-patterns §6/§7 prescribe `useMutation` for form mutations. This is the first one, so the Provider (§5 allows it for the query client) arrives now.                  |
| S4  | Email input type                             | **A** `type="text"` + `inputMode="email"` · **B** `type="email"`                                          | **A.** With B some browsers rewrite or sanitize the value (e.g. a Unicode domain), so the form would no longer match the accepted vectors (C9). The mobile keyboard is the same. |
| S5  | BFF success response                         | **A** `204` with no body · **B** `200 {}`                                                                 | **A.** The browser needs no data (AC-7 d), and `204` states that.                                                                                                              |
| S6  | Required marker ` *` (not drawn in the mockup) | **A** keep the `Field required` marker · **B** hide it on this form                                     | **A.** Both fields are required, the marker is the primitive's behavior (US-00-03-web), and mockups are references only (design README).                                      |

## Open points

Non-blocking, for planning and the owner:

1. **New required env var.** `API_BASE_URL` fails server start when missing. The plan adds it to
   `apps/web/.env.example`, the local `.env`, the Vitest setup and CI. Deployment (the Compose
   file) needs it before the first release that ships this story.
2. **BFF logging is not decided** (ADR-007: "its format is decided when the BFF first logs";
   AGENTS.md §5).
   - This story writes no log line. An unexpected api failure is therefore invisible in BFF logs:
     only the api's own `500` logs exist.
   - A small ADR (or an ADR-007 amendment) for the web log format is needed before a story needs
     BFF diagnostics. The first candidate is US-01-15-web.
3. **No timeout on the NestJS call.** None is decided project-wide. A hung api keeps the form in
   "Signing In…" until the browser or Node gives up. The plan may propose a timeout as a decision
   for the human; this spec does not set one.
4. **Client IP depends on Caddy.** A3 holds only if Caddy is the single hop that sets
   `X-Forwarded-For` and overwrites any client-sent value (Caddy's `trusted_proxies` default). The
   deployment story must keep that; otherwise a client could choose its own throttle bucket. The
   account scope still protects each account.
5. **Proxy bundle.** `features/auth/index.ts` is imported by `proxy.ts` and `lib/auth/session.ts`.
   Re-exporting the `'use client'` `SignInForm` and Zod there may pull them into the proxy bundle.
   The plan confirms `pnpm build` and keeps the proxy lean, e.g. by importing only what it needs.
6. **Promote at HUMAN_ACCEPTANCE:**
   - web-patterns §7: BFF `429` = `{ code: 'rate_limited' }` + a copied `Retry-After` (C2). Also
     narrow "`401` → session ended" to `code: 'session_invalid'` (ADR-008). Also: the client maps
     failures by `code`.
   - A new web-patterns rule: the BFF builds `X-Client-Ip` from the rightmost `X-Forwarded-For`
     entry, never forwards a browser value, and rebuilds the outgoing body from parsed fields
     (C7).
   - The `lib/api` pattern: `parseApiBaseUrl`, a typed server-only call, the one mapper,
     `Result<T>` with `retryAfter`.
   - `QueryProvider` in `[locale]/layout.tsx` (web-patterns §5/§6).
   - `formatMessage` for `{name}` placeholders (web-patterns §10).
   - Zod messages use the api's field error codes, so `errors.<code>` is the one lookup.

## Spec checklist trace

| Clarification checklist item                                                                | Covered in                                                       |
| ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Route `(auth)/login/page.tsx` + metadata title                                              | Route; AC-1                                                      |
| BFF handler: path, method, `withSameOrigin`, body, success, errors, `X-Client-Ip` (C7, A3)  | Route, BFF and data; AC-2, AC-7                                  |
| `lib/api` adapter: base URL env var, client choice, one mapper, `Result`, `sub`, `createSession` | Components, BFF and data; Open point 1; AC-2, AC-6 c          |
| Form: Zod vs vectors, RHF hook, primitives, `noValidate`, guard, states, focus, one alert   | Form, UI states, Accessibility; AC-2, AC-3, AC-4, AC-6           |
| Navigation to Dashboard; links with the locale                                              | Route (Navigation, Links); AC-1, AC-2                            |
| `en`/`uk` keys + parity test                                                                | Strings                                                          |
| 360 px                                                                                      | Accessibility; AC-5                                              |
| Logging never the secrets                                                                   | BFF and data (Logging); Open point 2                             |
| Promote candidates                                                                          | Open point 5                                                     |
