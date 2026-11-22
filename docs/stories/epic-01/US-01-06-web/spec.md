---
artifact_type: specification
story: US-01-06-web
layer: web
version: 1
status: APPROVED
risk: high
updated_at: 2026-11-22T14:19:47Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-01/US-01-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-06-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 25 }
  - { path: docs/stories/epic-01/US-01-06-api/spec.md, version: 1 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: faf284325366 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e9c4b124a4ff }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
---

# US-01-06-web — Verify email pages

## Summary

The emailed link `/<locale>/verify-email?token=…` opens a public page. Opening it consumes
nothing. **Verify Email** posts the token once through a same-origin BFF route to
`POST /api/v1/auth/verify-email`. The page then shows one result state with exactly one action,
chosen by whether the visitor is signed in. It never offers a resend, and it keeps the token out of
referrers, third parties, logs and (after a final result) the address bar. The page works for
signed-in and signed-out visitors alike.

## Acceptance criteria

The **viewer** is read once, when the page renders (C8, D-01-30):

- `isSignedIn` is true when the account read through the BFF session succeeds;
- `isEmailVerified` is the account's `emailVerified` (always false when not signed in).

Any other read result (no cookie, ended session, 5xx, timeout) counts as signed out. This page
never redirects because of the session.

- **AC-1** Given `/<locale>/verify-email?token=<token>` (non-empty), opened signed in or out, then:
  - the page shows **Verify Your Email**, its text and one **Verify Email** button;
  - no request to `/api/auth/verify-email` is made, and the proxy does not redirect the page
    (with or without a session cookie).

  _(EV-AC-04, EV-03, UI-10, C6, D-01-29)_

- **AC-2** Given the `token` query parameter is missing, empty or repeated, then the page shows
  the outcome "invalid" (AC-5 rules, viewer included) and posts nothing. _(story AC-1, A2)_
- **AC-3** Given Verify Email is pressed, then:
  - the button shows the verifying state (spinner, "Verifying…", disabled, `aria-busy`);
  - exactly one `POST /api/auth/verify-email` with body `{ "token": <token as in the URL> }` is
    sent, and further presses or Enter while it is pending send nothing;
  - the BFF route forwards that token unchanged to `POST /api/v1/auth/verify-email` and maps the
    answer per **BFF and data**.

  _(UI-10, UI-AC-04, C7, web-patterns §10a)_

- **AC-4** Given the BFF answers `204`, then the page shows **Email Verified** with exactly one
  action:
  - **Continue to App** (`/<locale>/dashboard`) when `isSignedIn`;
  - **Go to Login** (`/<locale>/login`) otherwise.

  After every POST answer (AC-4, AC-5, AC-6), focus moves to the state's heading; it never moves
  on the initial render.
  _(EV-AC-10, EV-06, UI-11)_

- **AC-5** Given the outcome is expired (`422 verification_link_expired`) or invalid
  (`422 verification_link_invalid`, or AC-2), then:
  - when `isSignedIn` and `isEmailVerified`: **Email Already Verified** with Continue to App;
  - otherwise **Verification Link Expired** or **Invalid Verification Link**, with:
    - one action, Continue to App when signed in or Go to Login when signed out;
    - a line saying that a new link can be requested on the Account page.

  No state has a control that requests a new email. _(EV-AC-11, EV-AC-12, EV-06, EV-07, UI-11,
  D-01-30, C1, C2)_

- **AC-6** Given any other BFF answer, then the page shows the server-error state with one
  **Try Again** button. "Any other answer" means a `5xx`, `403 origin_not_allowed`, an unknown
  status or code, a network failure or an unreadable body.
  - Try Again posts the same token again, with the same verifying state and double-submit guard
    as AC-3.
  - The URL keeps the token.

  _(UI-11, C4)_

- **AC-7** Token privacy:
  - responses for `/<locale>/verify-email` carry `Referrer-Policy: no-referrer`;
  - the page loads no third-party asset or analytics;
  - the token appears only in the page's own URL and in the same-origin POST body. The locale
    redirect and the EN / УКР toggle keep it on the same page. It never appears in a link, a
    `returnTo`, another route's URL, a header sent to NestJS, a log line or an error body;
  - after a final result (AC-4, AC-5 after a POST), the URL becomes `/<locale>/verify-email` via
    `history.replaceState`, and the state shown stays the same.

  _(epic §7.8, D-01-29, C3)_

## Out of scope

- Resend and its cooldown (US-01-14-api, US-01-08-web). The Account page itself, and changing the
  signed-in action to point to it (US-01-08-web may do that later).
- The Dashboard unverified banner (US-01-07-web) and the Account email status (US-01-08-web).
- Any GET that verifies (EV-03). The api has no GET route.
- Any change to the api contract, and shared validation vectors (the api spec "Shared vectors" says
  none).
- Reverse-proxy (Caddy) access-log settings for the token in the page URL (see Open points).

## Design — web

### Route

| Item         | Choice                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Path         | `app/[locale]/(public)/verify-email/page.tsx` → `/<locale>/verify-email` (D-01-13, D-01-29). The `(public)` group renders it in `AuthLayout` (web-patterns §2, D-01-28 pattern).                                                                                                                                                                                                                                                                                                                                                                                                               |
| Access       | `/verify-email` is added to `PUBLIC_PATHS` only (not `AUTH_PATHS`), so the proxy never redirects it, with or without a session cookie (C6).                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Metadata     | `generateMetadata` → `auth.verifyEmail.pageTitle` (same as `terms/page.tsx`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Server parts | `page.tsx` awaits only `params` (`resolveLocale`). It renders `<Suspense fallback={<VerifyEmailFallback locale={locale} />}><VerifyEmailGate query={searchParams} /></Suspense>` and passes the **unawaited** `searchParams` promise (web-patterns §6). `VerifyEmailGate` is an async Server Component, like `ShellProfile`: it awaits `readVerifyViewer()` and renders the client `VerifyEmail` with `query` and `viewer`. Under `cacheComponents` the static `AuthLayout` shell prerenders and the card content streams (`03-api-reference/05-config/01-next-config-js/cacheComponents.md`). |
| Client part  | `VerifyEmail` (`'use client'`) unwraps `query` with `use()` and parses it with `verifyEmailQuerySchema`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Header       | `next.config.ts` `headers()` adds `{ source: '/:locale/verify-email', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }] }`. Headers are applied before the filesystem, on every response for that path, with or without a query (`03-api-reference/05-config/01-next-config-js/headers.md`). There is no other `headers()` entry today.                                                                                                                                                                                                                                              |
| URL clean-up | `window.history.replaceState(null, '', '/<locale>/verify-email')`. It integrates with the Next router and does not reload (`01-getting-started/04-linking-and-navigating.md` "Native History API"). The view does not read `useSearchParams`, and the mutation result wins over the query (see **UI states**), so the shown state does not change.                                                                                                                                                                                                                                             |
| Not used     | `requireAccount` must not be called on this page or by the BFF route. It redirects ended sessions (forbidden by C8), and it would copy `x-return-to` (which holds `pathname + search`, i.e. the token) into a `/api/session/clear?returnTo=` URL. No `loading.tsx`: the Suspense fallback covers the one dynamic part.                                                                                                                                                                                                                                                                         |

### Components (`features/auth`, web-patterns §8)

```text
features/auth/
├── index.ts                         # + VerifyEmailGate, VerifyEmailFallback, parseVerifyEmailBody
├── types.ts                         # + VerifyViewer, VerifyOutcome, VerifyEmailView, VerifyEmailAction
├── constants.ts                     # PUBLIC_PATHS + '/verify-email'
├── components/
│   ├── verify-email-gate.tsx        # async Server Component: await readVerifyViewer() → <VerifyEmail …/>
│   ├── verify-email-fallback.tsx    # Suspense fallback (UI states)
│   └── verify-email.tsx             # 'use client'; UI only: icon, heading, text, one action
├── hooks/
│   └── use-verify-email.ts          # use(query), useMutation, useRef lock, replaceState, heading focus
├── schemas/
│   ├── verify-email-query-schema.ts # { token: z.string().min(1).optional().catch(undefined) }
│   └── verify-email-body-schema.ts  # BFF body: { token: z.string() } (no length or format rule)
└── utils/
    ├── read-verify-viewer.ts        # server-only: getAccount() → VerifyViewer; never throws, never redirects
    ├── parse-verify-email-body.ts   # BFF: rebuild { token } or null
    ├── verify-outcome.ts            # (status, body) → VerifyOutcome (client mapping, one place)
    └── verify-email-view.ts         # (token, outcome | undefined, viewer) → { view, action }
```

Types (`types.ts`):

- `VerifyViewer = { isSignedIn: boolean; isEmailVerified: boolean }`: display data only, no
  token or credential (web-patterns §5).
- `VerifyOutcome = 'verified' | 'expired' | 'invalid' | 'server_error'`.
- `VerifyEmailView = 'ready' | 'verified' | 'already_verified' | 'expired' | 'invalid' |
'server_error'`.
- `VerifyEmailAction = 'verify' | 'retry' | 'continue' | 'login'`.

Pure rules:

- `verifyEmailView(token, outcome, viewer)`:

  | Input                                                   | View                | Action                                |
  | ------------------------------------------------------- | ------------------- | ------------------------------------- |
  | no outcome, token present                               | `ready`             | `verify`                              |
  | no outcome, token missing (AC-2) → treated as `invalid` | per `invalid` rows  | per `invalid` rows                    |
  | `verified`                                              | `verified`          | `continue` if signed in, else `login` |
  | `expired` or `invalid`, `isSignedIn && isEmailVerified` | `already_verified`  | `continue`                            |
  | `expired` / `invalid`, otherwise                        | `expired`/`invalid` | `continue` if signed in, else `login` |
  | `server_error`                                          | `server_error`      | `retry`                               |

- `verifyOutcome(status, body)`:
  - `204` → `verified`;
  - `422` with `code` `verification_link_expired` → `expired`;
  - `422` with `code` `verification_link_invalid` → `invalid`;
  - anything else → `server_error`.

  The hook's `mutationFn` catches a network failure or an unreadable body and returns
  `server_error`. It never rejects (web-patterns §7).

Reused primitives: `Button` (`isLoading`), `ButtonLink` (Continue to App and Go to Login are
navigation, so they are links, web-patterns §9), lucide icons.

### Form

There is no form and no user input. The token is a URL value passed through unchanged; it is not
trimmed and has no client length or format rule. The api spec "Shared vectors" says there are none,
and ADR-004 applies only to a mirrored rule.

- `verifyEmailQuerySchema`: `token: z.string().min(1).optional().catch(undefined)`. A missing
  value, `''`, or an array from a repeated parameter becomes `undefined` (AC-2).
- **Submit** (`handleVerify`, used by both Verify Email and Try Again):
  1. If the `useRef` lock is set, return. Otherwise set it synchronously.
  2. Call `mutation.mutateAsync(token)`.
  3. On `server_error`, release the lock. On a final outcome, keep it (the button is gone anyway).

  The button is `isLoading` while `mutation.isPending` (web-patterns §10a, §6 `useMutation`; the
  query client has no mutation retry, §5).

### UI states

The mutation result, once present, decides the view. The query is used only before any result.

| View               | Icon (decorative, `aria-hidden`)                 | Heading key               | Text key                           | Action                                                              |
| ------------------ | ------------------------------------------------ | ------------------------- | ---------------------------------- | ------------------------------------------------------------------- |
| fallback           | none                                             | none                      | `common.loading` (`role="status"`) | none                                                                |
| `ready`            | `Mail`, `bg-primary-soft text-primary`           | `ready.heading`           | `ready.text`                       | Button **Verify Email**                                             |
| verifying          | same as ready                                    | `ready.heading`           | `ready.text`                       | same Button, `isLoading`, label `verifying`                         |
| `verified`         | `CircleCheck`, `bg-success-soft text-success`    | `verified.heading`        | `verified.text`                    | ButtonLink Continue to App / Go to Login                            |
| `already_verified` | `CircleCheckBig`, `bg-success-soft text-success` | `alreadyVerified.heading` | `alreadyVerified.text`             | ButtonLink Continue to App                                          |
| `expired`          | `Clock`, `bg-warning-soft text-warning`          | `expired.heading`         | `expired.text`                     | ButtonLink by session                                               |
| `invalid`          | `CircleX`, `bg-muted text-destructive`           | `invalid.heading`         | `invalid.text`                     | ButtonLink by session                                               |
| `server_error`     | `CircleAlert`, `bg-muted text-destructive`       | `serverError.heading`     | `serverError.text`                 | Button **Try Again** (`isLoading` while pending, label `verifying`) |

- **Fallback:** the gate waits for the viewer read. For a visitor without a session cookie this is
  immediate: `getLiveAccessToken` answers `absent` without calling NestJS. For a signed-in visitor
  it waits for one account read, at most the 5 s timeout (D-01-25). The fallback is a centred
  `common.loading` line, so the card is never empty with no explanation. `VerifyEmailFallback` is
  a Server Component that takes `locale` from the page and reads `getMessages(locale)`.
- **Server error:** this is a page state (UI-11, C4), not a toast. D-01-20 toasts are for form
  submits. This page has no form, and the result replaces the whole card.
- Every action button is full width (`w-full`). Each state has exactly one action (C5): there is no
  secondary "Go to Login" link.
- **Focus:** after every POST answer, the hook focuses the heading (`<h1 tabIndex={-1}>`, ref from
  the hook). The effect is keyed on the answer, not the view, so a repeated server error is
  announced again. It never runs on the initial render, so the AC-2 state does not steal focus on
  load. Focusing the heading announces the state, so no separate live region is added.
  While verifying, `Button` already exposes `aria-busy` and the sr-only `common.loading`.

### Design

- **Mockup** `epic-01-auth/email-verification.png`: panel 1 (Default, Verifying) and panel 2
  (Success, Already Verified, Expired, Invalid/Used), content area only, inside the existing
  `AuthLayout` card (logo, EN / УКР toggle). Panels 3–5 belong to other stories.
- **Corrections applied:**
  - No "← Go to Login" secondary link under any button (C5).
  - "Send New Link" on Expired and Invalid is replaced by the by-session action plus the
    Account-page line (C1, EV-07, EV-AC-12).
  - The server-error state is not drawn; it is built from UI-11 and C4 with the same layout.
  - The Verify Email fill is `--primary` `#c2410c` under white text, not the mockup's bright orange
    (D-01-19, D-01-21). The verifying state is `Button isLoading` (disabled styling), not the
    mockup's pale fill.
  - Mockup copy is reworded where the epic's terms differ (Strings).
- **Not color alone:** each state is named by its heading text. Icons are decorative, so the
  icon/fill pairs add no contrast obligation.
- **New shared class:** `.status-icon` in `src/styles/components.css` holds
  `mx-auto mb-4 flex size-16 items-center justify-center rounded-full`. Today this set lives on
  `session-expired/page.tsx`; this story is its second use, so per web-patterns §9 that page moves
  to `.status-icon` too. The class holds no color; each state adds its pair through `cn()`.
- **No new token.** There is no `destructive-soft`; the error states use the existing `bg-muted`.
- Heading `page-title`, text `page-subtitle`, wrapper `text-center`, as on Session Expired.

### Strings (`auth.verifyEmail`, en + uk; D-01-18 terms)

| Key                       | en                                                                                                          | uk                                                                                                                |
| ------------------------- | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `pageTitle`               | Verify Email · Archipelago                                                                                  | Підтвердження адреси · Archipelago                                                                                |
| `ready.heading`           | Verify Your Email                                                                                           | Підтвердьте електронну адресу                                                                                     |
| `ready.text`              | To confirm your email address and keep your account secure, select the button below.                        | Щоб підтвердити електронну адресу й захистити свій акаунт, натисніть кнопку нижче.                                |
| `verify`                  | Verify Email                                                                                                | Підтвердити адресу                                                                                                |
| `verifying`               | Verifying…                                                                                                  | Підтвердження…                                                                                                    |
| `verified.heading`        | Email Verified                                                                                              | Адресу підтверджено                                                                                               |
| `verified.text`           | Your email address has been verified.                                                                       | Вашу електронну адресу підтверджено.                                                                              |
| `alreadyVerified.heading` | Email Already Verified                                                                                      | Адресу вже підтверджено                                                                                           |
| `alreadyVerified.text`    | This email address has already been verified.                                                               | Цю електронну адресу вже підтверджено.                                                                            |
| `expired.heading`         | Verification Link Expired                                                                                   | Термін дії посилання минув                                                                                        |
| `expired.text`            | This link has expired. You can request a new verification link on your Account page.                        | Термін дії цього посилання минув. Нове посилання для підтвердження можна запросити на сторінці «Акаунт».          |
| `invalid.heading`         | Invalid Verification Link                                                                                   | Недійсне посилання для підтвердження                                                                              |
| `invalid.text`            | This verification link is invalid or has already been used. You can request a new one on your Account page. | Це посилання для підтвердження недійсне або вже використане. Нове посилання можна запросити на сторінці «Акаунт». |
| `serverError.heading`     | We Couldn't Verify Your Email                                                                               | Не вдалося підтвердити адресу                                                                                     |
| `serverError.text`        | Something went wrong on our side. Please try again.                                                         | Щось пішло не так з нашого боку. Спробуйте ще раз.                                                                |
| `tryAgain`                | Try Again                                                                                                   | Спробувати ще раз                                                                                                 |
| `continueToApp`           | Continue to App                                                                                             | Перейти до застосунку                                                                                             |
| `goToLogin`               | Go to Login                                                                                                 | Перейти до входу                                                                                                  |

The copy is drafted for approval at HUMAN_SPEC_APPROVAL (A1, Q10). Both message files get every
key, and the parity test covers them (web-patterns §10).

### BFF and data

**Route `app/api/auth/verify-email/route.ts`**: `POST`, wrapped in `withSameOrigin`
(web-patterns §11).

1. `parseVerifyEmailBody(await request.json().catch(() => undefined))`. If the body is not an
   object with a string `token`, answer `422 { code: 'verification_link_invalid' }` without
   calling NestJS. This gives the same client mapping as a NestJS `400` (C7). Otherwise rebuild
   `{ token }` from the parsed field only (web-patterns §11).
2. `const result = await verifyEmail(token)`. Answer `204` when `ok`; otherwise
   `bffErrorResponse(result)`.
3. The route does not read, renew or change the session or its cookie (A3, US-01-06-api A1). It
   sends no `X-Client-Ip`, because the endpoint has no rate limit (api spec C1). It logs nothing.

**Adapter `lib/api/verify-email.ts`** (`import 'server-only'`; type-only imports
`VerifyEmailData`, `VerifyEmailRequestDto` from `@archipelago/api-client`; path
`'/api/v1/auth/verify-email' satisfies VerifyEmailData['url']`):

- `verifyEmail(token): Promise<Result<null>>`: native `fetch` `POST`, JSON body `{ token }`, no
  `Authorization`, `cache: 'no-store'`, `signal: AbortSignal.timeout(API_TIMEOUT_MS)`.
- It never throws, retries or logs (web-patterns §7).

| NestJS answer                                                  | BFF answer                                                                                     | Client view                    |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------ |
| `204`                                                          | `204`                                                                                          | `verified`                     |
| `422 verification_link_expired`                                | `422 { code: 'verification_link_expired' }`                                                    | `expired` / `already_verified` |
| `422 verification_link_invalid`                                | `422 { code: 'verification_link_invalid' }`                                                    | `invalid` / `already_verified` |
| `400 validation_failed` (empty, over 1024, extra property)     | `422 { code: 'verification_link_invalid' }` (mapped in the adapter, the one mapping place, C7) | `invalid` / `already_verified` |
| `5xx`, other status or code, unreadable body, timeout, network | `500 { code: 'unexpected' }` (`unexpectedFailure`)                                             | `server_error`                 |
| (BFF) foreign `Origin`                                         | `403 { code: 'origin_not_allowed' }`                                                           | `server_error`                 |

**Viewer read `features/auth/utils/read-verify-viewer.ts`** (`import 'server-only'`):

- It calls `getAccount()`. On `ok` it returns
  `{ isSignedIn: true, isEmailVerified: data.emailVerified }`; on every failure
  `{ isSignedIn: false, isEmailVerified: false }`.
- No redirect, no `endSession()`; it never throws. A render cannot delete cookies, and C8 forbids
  the Session Expired redirect.
- Credential renewal through `getLiveAccessToken` may run, as for any render (web-patterns §11
  exception).

**`lib/api/get-account.ts` change (additive):**

- It returns `{ fullName, emailVerified }`. The 200 shape check also requires
  `typeof emailVerified === 'boolean'`; `AccountResponseDto.emailVerified` is already in the
  generated client.
- `requireAccount` still returns `{ fullName }` only, and `ShellProfile` is unchanged. Their
  existing tests stay green as regression checks.

**Client call (`use-verify-email.ts`):**

- `fetch('/api/auth/verify-email', { method: 'POST', headers: { 'Content-Type':
'application/json' }, body: JSON.stringify({ token }) })`, then `verifyOutcome(status, body)`.
- The token goes only in this same-origin POST body (C3).
- The client never maps session codes: this route never returns one.

**Session effects:** none from the route. The page render may renew credentials. A cookie whose
session has ended counts as signed out (see Open points 1).

### Accessibility

- **Keyboard:** the language toggle comes first, then the one action. Enter or Space on Verify Email
  or Try Again; Enter on the links. Focus is visible (`focus-ring`, D-01-22).
- **Focus:** after a result, focus goes to the heading (UI states). Icons are `aria-hidden`, and the
  heading text carries the meaning, so color is never the only signal (epic §7.12, NFR-007).
- **Verifying:** the button is disabled and `aria-busy`, with the sr-only "Loading…" and the visible
  label "Verifying…".
- **360 px:** `AuthLayout` (`px-4`, `max-w-md`) and full-width buttons; no horizontal page scroll
  (BRD D9, NFR-006).
- `<html lang>` follows the route locale (web-patterns §10).

### Test levels (ADR-001)

| AC         | Level            | What                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ---------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1       | unit             | `session-paths.spec` / `redirect-by-session.spec`: `/en/verify-email?token=x` passes through, with and without the session cookie                                                                                                                                                                                                                                                                                                                                                                                             |
| AC-1, AC-2 | unit             | `verifyEmailQuerySchema`: token kept unchanged (incl. `-`/`_`, 43 chars, 2000 chars), `''` / missing / array → `undefined`                                                                                                                                                                                                                                                                                                                                                                                                    |
| AC-1–AC-6  | unit             | `verifyEmailView`: every row of the table, incl. missing token × the 3 viewer cases                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| AC-3–AC-6  | unit             | `verifyOutcome`: 204, both 422 codes, 422 with an unknown code, 400, 403, 500, 200                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| AC-1–AC-7  | component + hook | `VerifyEmail` with mocked `fetch`: no fetch on render; one POST body `{ token }` on a double click; verifying state; each result heading and its single action and href; no resend control; Try Again re-posts; heading focused after each POST answer (also after a repeated `server_error`) and not on the initial render (AC-2 case); `replaceState` called with `/<locale>/verify-email` after a final result and not after `server_error`; the state stays after it; no element with an external `src`/`href`; en and uk |
| AC-3–AC-6  | route handler    | `route.spec.ts` (unit; no DB or session involved) with the adapter mocked: foreign Origin → 403 and no NestJS call; malformed body → 422 invalid, no NestJS call; extra body fields not forwarded; each adapter result passed through; no cookie set or cleared                                                                                                                                                                                                                                                               |
| AC-3–AC-6  | unit             | `lib/api/verify-email.ts` with `fetch` mocked: request URL, method, body, no `Authorization`, timeout signal; every row of the mapping table                                                                                                                                                                                                                                                                                                                                                                                  |
| AC-7       | unit             | route and adapter specs spy on `console.*` and check that the token appears in no output and no response body                                                                                                                                                                                                                                                                                                                                                                                                                 |
| AC-7       | unit             | `next.config.ts` `headers()` returns `Referrer-Policy: no-referrer` for `/:locale/verify-email` (Next does the path matching)                                                                                                                                                                                                                                                                                                                                                                                                 |
| AC-4, AC-5 | unit             | `readVerifyViewer`: ok → signed in with `emailVerified`; `session_missing`, `session_expired`, `session_invalid`, `unexpected` → signed out; never redirects                                                                                                                                                                                                                                                                                                                                                                  |
| regression | unit             | `get-account.spec`: `emailVerified` returned; a 200 without a boolean `emailVerified` → unexpected; `require-account.spec` unchanged                                                                                                                                                                                                                                                                                                                                                                                          |
| all        | unit             | message parity test (existing) with the new keys                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

## Open points

Non-blocking; for planning and the gate.

1. **Stale cookie and Go to Login.** The session cookie outlives its row by 7 days (D-01-25). A
   visitor with such a cookie is "signed out" here, so they see Go to Login. That link goes
   `/login` (cookie present, `AUTH_PATHS`) → `/dashboard` → `requireAccount` →
   `/api/session/clear` → Session Expired, which has a sign-in form. A render cannot delete the
   cookie. This is accepted; confirm at the gate.
2. **Refresh or locale toggle after a result.** The cleaned URL has no token. A refresh, or the
   EN / УКР toggle (which remounts the `[locale]` segment), derives the state as "missing token":
   - a signed-in Verified user sees Email Already Verified;
   - a signed-in Unverified user, or a signed-out visitor, sees Invalid Verification Link.

   C3 accepted this for refresh. Before a result, the toggle keeps the query, so the token
   survives.

3. **Token in the GET URL outside the app.** D-01-29 puts the token in the page URL.
   - `next dev` prints incoming request URLs to the terminal, in development only
     (`05-config/01-next-config-js/logging.md`). This spec does not change that.
   - Production reverse-proxy (Caddy) access logs are infrastructure and need their own task
     (AGENTS.md §7, epic §7.8).
4. **"Account" in Ukrainian.** This page says «Акаунт» (D-01-18). The approved verification email
   (US-01-06-api) says «Обліковий запис». A copy fix for the email belongs to an api change. Flag
   it to the owner.
5. **Promotion at HUMAN_ACCEPTANCE.** These belong in web-patterns:
   - §2: the `PUBLIC_PATHS` list gains `/verify-email`;
   - §9: the `.status-icon` class;
   - §11: the pattern of a public page that reads the viewer without redirecting
     (`readVerifyViewer`, never `requireAccount`);
   - §2/§7: the `next.config.ts` `headers()` entry as the place for per-page security headers.
6. **Viewer staleness.** The viewer is read at render, before the click. If the session ends, or the
   account gets verified in another tab, between render and click, the action can be off by one
   step: Continue to App still leads through the normal protected-page handling. This is accepted
   as the simplest design that also covers the missing-token state (AC-2), where nothing is posted.
