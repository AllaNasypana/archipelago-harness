---
artifact_type: specification
story: US-01-09-web
layer: web
version: 1
status: APPROVED
risk: normal
updated_at: 2026-11-23T14:00:00Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-01/US-01-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-09-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 28 }
  - { path: docs/stories/epic-01/US-01-09-api/spec.md, version: 1 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: a8b0ffeb452b }
---

# US-01-09-web — Forgot password and Check your inbox

## Summary

A public page `/<locale>/forgot-password` takes an email and posts it through a thin BFF route to
`POST /api/v1/auth/password-reset` (US-01-09-api). On `204` the same page switches to a neutral
Check Your Inbox view that echoes the typed email, says the link expires in 30 minutes and offers
Resend with a 60 s countdown. Refusals (`429`) show a toast plus a countdown; unexpected errors
show an error toast and keep the email.

## Acceptance criteria

- **AC-1** Given a well-formed email is submitted and the BFF answers `204`, when the answer
  arrives, then the page shows Check Your Inbox with identical text for any email: "If an account
  exists for `<email>`, we've sent a reset link. It expires in 30 minutes.", Resend, "Use a
  different email" and Back to Login, and focus moves to the heading. The email is held in
  component state only: it is never in the URL, `localStorage` or `sessionStorage`, and a reload
  shows the empty form. "Use a different email" returns to the form with the email kept and the
  field focused. _(RESET-AC-01, UI-06, UI-07, BR-005, C1, C2)_
- **AC-2** Given an invalid email (empty, malformed, non-ASCII, over 254 UTF-16 units), when the
  form is submitted, then nothing is sent, the error code shows under the field, and it clears as
  soon as the field is edited. The schema accepts and rejects exactly the `emailVectors` accept and
  reject cases (after trim). _(UI-06, RESET-AC-11, D-01-11, D-01-20, ADR-004)_
- **AC-3** Given a submit that fails with a server or unexpected error (BFF `500 unexpected`,
  network failure, unreadable body), then an error toast is shown (not an inline alert), the email
  stays in the field and the form can be submitted again. Given `429 rate_limited`, then a warning
  toast is shown (without the number) and the submit button is disabled with "Send Reset Link
  (Ns)" counting down from `Retry-After`; a missing or invalid `Retry-After` shows the toast with
  the "wait a moment" description and no countdown. _(UI-06, RESET-AC-11, D-01-20, D-01-33)_
- **AC-4** Given a request in progress (submit or Resend), then the button shows loading and the
  request is sent once: a second press or Enter in the same tick sends nothing. _(UI-AC-04,
  RESET-AC-11)_
- **AC-5** Given Check Your Inbox, then Resend is not available and shows "Resend (Ns)" counting
  down from 60 s (the countdown starts when the view appears); when it ends and Resend is pressed,
  the request is sent with the same email, and on `204` an `info` toast "We sent a new link." is
  shown and the 60 s restarts. _(RESET-AC-04, UI-07, BR-004, C3)_
- **AC-6** Given Resend answers `429`, then the warning toast is shown and the countdown restarts
  from `Retry-After` (no countdown when it is missing or invalid); given a server or unexpected
  error, then an error toast is shown and Resend stays enabled. Check Your Inbox is kept in both
  cases. _(UI-07, RESET-AC-04, C3)_
- **AC-7** Given `/<locale>/forgot-password`, then it opens without a session and a request that
  carries a session cookie is redirected by the proxy to `/<locale>/dashboard`. The BFF route
  `POST /api/auth/password-reset` is same-origin only, needs no session, validates and rebuilds
  `{ email, locale }` from the body, forwards `X-Client-Ip` and maps the api answers per the BFF
  error format; it never logs or echoes the email. _(D-01-13, D-01-16, ADR-008, C4)_

## Out of scope

- The Reset Password page and its result states (US-01-10-web).
- Any change to the api contract (US-01-09-api); any Resend that skips the api cooldown.
- Keeping Check Your Inbox across a reload or a locale switch (C1; the locale toggle already drops
  typed values, web-patterns §10).
- Migrating `ResendVerification` and `LogOutButton` to the new `Button` `keepFocus` option (Open
  points).
- A placeholder in the Email field (the mockup's `your@example.com` is illustrative; Sign In has
  none).

## Design — web

### Route

| Item     | Decision                                                                                                                                                                                                                                                                                               |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Page     | `app/[locale]/(auth)/forgot-password/page.tsx`, a Server Component in the `(auth)` group (`AuthLayout`: locale toggle, logo, card). It awaits `params`, exports `generateMetadata` (`auth.forgotPassword.pageTitle`) and renders `<ForgotPassword />` only: heading and subtitle differ per view, so they live in the feature component. Pattern: `login/page.tsx`. Docs: `01-app/03-api-reference/03-file-conventions/page.md` (`params` is a Promise), `04-functions/generate-metadata.md`. |
| Proxy    | `features/auth/constants.ts`: `/forgot-password` is added to `PUBLIC_PATHS` and `AUTH_PATHS`. `redirectBySession` is unchanged (cookie present → `/<locale>/dashboard`, query dropped). Docs: `01-app/03-api-reference/03-file-conventions/proxy.md`. `proxy.ts` is not edited.                          |
| BFF      | `app/api/auth/password-reset/route.ts` (`POST` only, wrapped in `withSameOrigin`). Docs: `01-app/03-api-reference/03-file-conventions/route.md`. Not localized (web-patterns §10).                                                                                                                      |
| Existing | The Login link `/<locale>/forgot-password` already exists (`sign-in-form.tsx`); no change.                                                                                                                                                                                                              |

The page is not behind a Suspense boundary: it reads no `searchParams`.

### Components

```text
features/auth/
├── index.ts                                  # + ForgotPassword, parsePasswordResetBody
├── types.ts                                  # + ForgotPasswordValues, PasswordResetFailure, PasswordResetOutcome
├── constants.ts                              # + '/forgot-password' in PUBLIC_PATHS and AUTH_PATHS
├── components/
│   ├── forgot-password.tsx                   # UI: picks the view, one hook call
│   ├── forgot-password-form.tsx              # UI: icon, heading, subtitle, field, submit, Back to Login
│   └── check-inbox.tsx                       # UI: icon, heading, text, Resend, different email, Back to Login
├── hooks/
│   ├── use-forgot-password.ts                # which view, the submitted email, heading focus
│   ├── use-forgot-password-form.ts           # RHF + zod, submit lock, outcome handling, 429 countdown
│   ├── use-check-inbox.ts                    # Resend: lock, countdown from 60 s, outcome handling
│   └── use-password-reset-request.ts         # the one useMutation + fetch to /api/auth/password-reset
├── schemas/
│   ├── email-field.ts                        # emailField: the D-01-11 email rule (extracted from register-schema)
│   ├── forgot-password-schema.ts             # forgotPasswordSchema { email }; passwordResetBodySchema (+ locale)
│   └── register-schema.ts                    # imports emailField; behavior unchanged
└── utils/
    ├── parse-password-reset-body.ts          # BFF body → { email, locale } | BffError
    └── password-reset-outcome.ts             # toPasswordResetFailure(body, retryAfter), toPasswordResetToast(failure, messages, ...)
lib/api/request-password-reset.ts             # server-only adapter
components/ui/button.tsx                      # + keepFocus option
```

| File                          | Role and contents                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `forgot-password.tsx`         | Client Component. `const { email, isSent, headingRef, handleSent, handleChangeEmail } = useForgotPassword()`; renders `<CheckInbox email=… headingRef=… onChangeEmail=… />` when `isSent`, else `<ForgotPasswordForm initialEmail=… headingRef=… onSent=… />`. Both views share the layout of the card content: `text-center` block with a `status-icon bg-primary-soft text-primary` holding a lucide `Mail` icon (`size-8`, `aria-hidden`), `h1.page-title` (`tabIndex={-1}`, the `headingRef`), `p.page-subtitle`. Only one view is mounted, so one `h1` exists. |
| `forgot-password-form.tsx`    | `<form noValidate>` with one `Field required` + `Input` (`type="text"`, `inputMode="email"`, `autoComplete="email"`, `autoCapitalize="none"`, `spellCheck={false}`), a full-width `Button type="submit"` (`isLoading`, `disabled` while waiting, constant `aria-label` while waiting) and a `ButtonLink variant="ghost"` or `link` to `/<locale>/login` with an `ArrowLeft` icon (`aria-hidden`) and "Back to Login". Same field wiring as `sign-in-form.tsx`.                                                                                                |
| `check-inbox.tsx`             | Heading "Check Your Inbox", the echoed text (`break-words` so a long address wraps at 360 px), Resend `Button` (below), a `type="button"` link-styled "Use a different email" (`className="link"`), and the same Back to Login link. Resend gets the lifecycle from `useCheckInbox(email)`.                                                                                                                                                                                                                                                                                         |
| `use-forgot-password.ts`      | State `submittedEmail: string \| null` (never persisted). `handleSent(email)` sets it and focuses the heading in an effect once the Check Your Inbox view is mounted; `handleChangeEmail()` clears the view flag but keeps the email as `initialEmail`. Returns `{ email, isSent, headingRef, handleSent, handleChangeEmail }`.                                                                                                                                                                                                                                                       |
| `use-forgot-password-form.ts` | Modeled on `use-sign-in-form.ts`: `useForm({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: initialEmail }, reValidateMode: 'onSubmit' })`; `register` wrapper clears the error on change; synchronous `isLocked` ref plus `countdown.remaining > 0` guard; `errorToast.clear()` at submit. Outcomes: `ok` → `onSent(trimmed email)`; `validation_failed` → `form.setError('email', { type: 'server', message: code })` with focus; `rate_limited` → `countdown.start(seconds)` when not `null`, `form.setFocus('email')`, then after `nextMacrotask()` the warning toast; `unexpected` → focus the field, then the destructive toast. The email field is **not** reset on failure (unlike the sign-in password). On an `ok` outcome the button stays `isLoading` until the view switches. When the form is shown again after "Use a different email", focus goes to the field (`useEffect` on mount, only when `initialEmail` is non-empty). Returns `register`, `fieldError`, `isLoading`, `isWaiting`, `submitLabel`, `submitName`, `onSubmit`. |
| `use-check-inbox.ts`          | `useRetryCountdown()` is started with `RESEND_COOLDOWN_SECONDS` in a mount effect, so Resend is waiting when the view appears. `handleResend`: synchronous `isLocked` ref and `remaining > 0` guard, `errorToast.clear()`, `mutateAsync({ email })`; `ok` → `countdown.start(RESEND_COOLDOWN_SECONDS)` + `errorToast.show({ tone: 'info', title: resendSent })`; `rate_limited` → `countdown.start(seconds)` when not `null`, then the warning toast; `unexpected` → destructive toast; `validation_failed` (cannot happen for an address the api accepted, but the BFF may report it) → destructive `unexpected` toast. The lock is released on every outcome. Returns `isPending`, `isWaiting`, `seconds`, `handleResend`. |
| `use-password-reset-request.ts` | `useMutation({ mutationFn: postPasswordReset })` plus the exported `postPasswordReset({ email, locale })`: `fetch('/api/auth/password-reset', { method: 'POST', JSON })`, `204` → `{ ok: true }`, otherwise reads the JSON body and `Retry-After` and returns `{ ok: false, ...toPasswordResetFailure(body, retryAfter) }`; a thrown `fetch` → `{ ok: false, kind: 'unexpected' }`. Never rejects. The `locale` comes from `useI18n()` and is added here, so both callers send it. Shared by the form and Resend (one request path). |
| `password-reset-outcome.ts`   | Pure. `toPasswordResetFailure` maps by BFF `code`, never by status (web-patterns §7): `rate_limited` → `{ kind, seconds: parseRetryAfter(...) }`, `validation_failed` with `fieldErrors.email` string codes → `{ kind, fieldErrors: { email } }`, anything else → `unexpected`. `toPasswordResetToast(failure, messages)` returns the `ErrorToastContent`: `rate_limited` → `{ tone: 'warning', title: forgotPassword.rateLimitedTitle }` plus `description: rateLimitedWaitUnknown` when `seconds === null`; `unexpected` → `{ tone: 'destructive', title: messages.errors.unexpected }`; `validation_failed` → `null`. Reuses `parseRetryAfter` and `errorText` from sign-in utils (`errorText` is imported from `sign-in-failure.ts`; moving it is not needed). |
| `parse-password-reset-body.ts`| Same shape as `parse-sign-in-body.ts`: `passwordResetBodySchema.safeParse(json)`; success → `{ ok: true, data: { email, locale } }` (email trimmed; unknown fields dropped; `locale` falls back to `en` for anything but `en`/`uk` via `z.enum(locales).catch(defaultLocale)`); failure on `email` → `{ ok: false, error: { code: 'validation_failed', fieldErrors: { email: [code] } } }`, any other path → `{ code: 'validation_failed' }`. |
| `email-field.ts`              | `emailField`: `z.string({ error: 'is_string' }).trim().refine(EMAIL_PATTERN.test, 'is_email').refine(length <= 254, 'max_length')` (UTF-16 units, web-patterns §10a). Extracted from `register-schema.ts`, which imports it; its existing tests (the `emailVectors` ones) must still pass unchanged. |
| `forgot-password-schema.ts`   | `forgotPasswordSchema = z.object({ email: emailField })`; `passwordResetBodySchema = forgotPasswordSchema.extend({ locale: z.enum(locales).catch(defaultLocale) })`. `ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>` in `types.ts`. |
| `types.ts`                    | `PasswordResetFailure = { kind: 'rate_limited'; seconds: number \| null } \| { kind: 'validation_failed'; fieldErrors: { email?: string[] } } \| { kind: 'unexpected' }`; `PasswordResetOutcome = { ok: true } \| ({ ok: false } & PasswordResetFailure)`. |
| `lib/api/request-password-reset.ts` | Server-only, one file per call (web-patterns §7). `requestPasswordReset({ email, locale }: RequestPasswordResetDto, clientIp: string \| null): Promise<Result<null>>`: path `'/api/v1/auth/password-reset' satisfies RequestPasswordResetData['url']`; headers `Content-Type` and `X-Client-Ip` when not `null`; body `JSON.stringify({ email, locale })`; `cache: 'no-store'`; `signal: AbortSignal.timeout(API_TIMEOUT_MS)`; `204` → `{ ok: true, data: null }`; otherwise `apiFailure(response, { expected: [[429, 'rate_limited']], fields: ['email'] })`; any throw → `unexpectedFailure`. No Authorization header, never throws, retries or logs. A `500 internal_error` is not in `expected`, so it becomes `unexpected`. |
| `components/ui/button.tsx`    | New `keepFocus?: boolean` (the third use of the web-patterns §10a `aria-disabled` pattern: Log out, Account resend, this Resend). With `keepFocus`, `isLoading` and `disabled` set `aria-disabled="true"` instead of the native `disabled` and add `aria-disabled:pointer-events-none aria-disabled:opacity-50`; `aria-busy` and the spinner / `sr-only` loading text behave as today. The caller guards the click with its synchronous lock. Without `keepFocus` nothing changes. |

Reused primitives: `Field`, `Input`, `Button`, `ButtonLink`, `useErrorToast`, `useRetryCountdown`,
`parseRetryAfter`, `formatMessage`, `RESEND_COOLDOWN_SECONDS` (BR-004's 60 s), `EMAIL_PATTERN`,
`withSameOrigin`, `clientIpFrom`, `apiFailure`, `bffErrorResponse`, `unexpectedFailure`.

`index.ts` adds `ForgotPassword` and `parsePasswordResetBody`. No `'use client'` file imports
`@/features/auth` (web-patterns §7): hooks and components import by direct path.

### Form

| Field   | Zod rule (`emailField`)                                                                                  | Source                                                           |
| ------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `email` | `trim`, WHATWG `type=email` pattern (`EMAIL_PATTERN`) → `is_email`; `length <= 254` UTF-16 units → `max_length`; non-string → `is_string` | US-01-09-api "Request DTO"; D-01-11; shared set `emailVectors` (ADR-004), the same set `register-schema.spec.ts` iterates |

- Submit: one request per press (synchronous ref lock, guards Enter in the same tick), and no
  request while the countdown runs or the form has succeeded. Invalid input sends nothing.
- A BFF `validation_failed` with `fieldErrors.email` is shown under the field through
  `errors.<code>`; an unknown code reads as `errors.unexpected` (`errorText`).
- The sent email is the trimmed value; Check Your Inbox shows that same value.

### UI states

| State                   | Shows                                                                                                                                                                         |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Default (empty)         | Mail icon, "Forgot Password", subtitle, empty Email field, Send Reset Link enabled, Back to Login (mockup panel Default)                                                      |
| Field error             | Red field border, error text under the field (mockup panel Validation error); clears on edit; focus on the field                                                              |
| Loading                 | Button `isLoading` with spinner, "Sending Reset Link…", field kept (mockup panel Loading); the button stays loading after `204` until the view switches                        |
| Server / unexpected     | Destructive error toast (persistent, Close button); email kept; focus on the field; submit enabled. The mockup's inline "Error (server)" panel is replaced (D-01-20)          |
| Rate limited (submit)   | Warning toast `rateLimitedTitle` (no number); button disabled "Send Reset Link (Ns)", `aria-label` "Send Reset Link" while waiting; with no `Retry-After`: description, no timer |
| Check Your Inbox        | Mail icon, "Check Your Inbox", echoed text with 30 minutes, Resend "Resend (60s)" waiting, "Use a different email", Back to Login (no mockup; layout reuses the form view)      |
| Resend waiting          | `aria-disabled` Resend with "Resend (Ns)", constant `aria-label` "Resend"; the click does nothing                                                                              |
| Resend pending          | `aria-disabled` + `aria-busy`, spinner, accessible name "Resend Loading…", label unchanged; focus stays on the button                                                          |
| Resend success          | `info` toast "We sent a new link."; countdown restarts at 60 s                                                                                                                |
| Resend 429 / error      | Warning toast (countdown restarts from `Retry-After`) or destructive toast (Resend enabled)                                                                                    |

Empty and disabled states beyond these do not exist. The success state is the Check Your Inbox
view itself.

### Design

- **Mockup** `epic-01-auth/forgot-password-states.png`, content area only, panels Default (empty),
  Validation error and Loading. Panel Error (server) is replaced by a toast (D-01-20, design
  README precedence: the written decision wins). The mockup's page-level logo and the repeated
  title above the card are not rebuilt: `AuthLayout` already renders the logo (app shell only from
  `general/`, BRD D17, applies to the shell, not auth pages).
- Check Your Inbox has no mockup (C2): it reuses the form view's layout (icon, title, subtitle
  slot, actions) and the existing tokens.
- Mail icon: `status-icon bg-primary-soft text-primary` (the `Mail` use in `verify-email.tsx`);
  Submit fill is `bg-primary` under white text, not the mockup's bright orange (D-01-19).
- Back to Login: text link with an `ArrowLeft` (`size-4`, `aria-hidden`) in the `link` utility,
  centered like the "Forgot Password?" link of Sign In; points to `/<locale>/login`.
- No new token, `@utility` or `components.css` class; one-off layout in Tailwind classes.

### Strings

New namespace `auth.forgotPassword` in both `messages/en.json` and `messages/uk.json` (parity
test enforces equal keys; `{seconds}` and `{email}` through `formatMessage`; no plurals, D-01-18
terms untouched). Error texts reuse `errors.is_email`, `errors.max_length`, `errors.unexpected`.

| Key                      | `en`                                                                             | `uk`                                                                                         |
| ------------------------ | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `pageTitle`              | Forgot Password · Archipelago                                                    | Відновлення пароля · Archipelago                                                              |
| `heading`                | Forgot Password                                                                  | Забули пароль                                                                                |
| `subtitle`               | Enter your email and we'll send you a link to reset your password.               | Введіть електронну пошту, і ми надішлемо посилання для скидання пароля.                       |
| `email`                  | Email                                                                            | Електронна пошта                                                                             |
| `submit`                 | Send Reset Link                                                                  | Надіслати посилання                                                                          |
| `submitting`             | Sending Reset Link…                                                              | Надсилання посилання…                                                                        |
| `submitWaiting`          | Send Reset Link ({seconds}s)                                                     | Надіслати посилання ({seconds} с)                                                            |
| `backToLogin`            | Back to Login                                                                    | Назад до входу                                                                               |
| `rateLimitedTitle`       | Too many reset requests.                                                         | Забагато запитів на скидання пароля.                                                         |
| `rateLimitedWaitUnknown` | Please wait a moment before trying again.                                        | Зачекайте трохи і спробуйте знову.                                                           |
| `inbox.heading`          | Check Your Inbox                                                                 | Перевірте пошту                                                                              |
| `inbox.text`             | If an account exists for {email}, we've sent a reset link. It expires in 30 minutes. | Якщо для {email} існує обліковий запис, ми надіслали посилання для скидання пароля. Воно дійсне 30 хвилин. |
| `inbox.resend`           | Resend                                                                           | Надіслати ще раз                                                                             |
| `inbox.resendWaiting`    | Resend ({seconds}s)                                                              | Надіслати ще раз ({seconds} с)                                                               |
| `inbox.resendSent`       | We sent a new link.                                                              | Ми надіслали нове посилання.                                                                 |
| `inbox.differentEmail`   | Use a different email                                                            | Використати іншу адресу                                                                      |

The "30 minutes" is the api's fixed token TTL (BR-004, US-01-09-api); the web does not read or
configure it. No string says whether an account exists (RESET-AC-01).

### BFF and data

`POST /api/auth/password-reset` (`app/api/auth/password-reset/route.ts`):

```ts
export const POST = withSameOrigin(async (request) => {
  const body = parsePasswordResetBody(await request.json().catch(() => undefined));
  if (!body.ok) return Response.json(body.error, { status: 400 });

  const result = await requestPasswordReset(body.data, clientIpFrom(request.headers));
  return result.ok ? new Response(null, { status: 204 }) : bffErrorResponse(result);
});
```

- Pattern: `app/api/auth/sign-in/route.ts` without `establishSession`. Docs:
  `01-app/01-getting-started/15-route-handlers.md`. No session read, no cookie set, no
  `sessionFailureResponse`: the call is anonymous.
- The outgoing body is rebuilt from the parsed `{ email, locale }`; a browser-sent
  `X-Client-Ip` is never forwarded (`clientIpFrom`, D-01-16). Nothing is logged.

| NestJS (US-01-09-api "Errors")                              | BFF answer                                                | UI                                                                                    |
| ----------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `204`                                                       | `204`, empty                                              | Check Your Inbox (AC-1); Resend: info toast + 60 s (AC-5)                             |
| `400 validation_failed`, `fieldErrors.email`                | `400 { code, fieldErrors: { email } }`                    | Error under the field (AC-2); on Resend an `unexpected` toast (AC-6)                  |
| `429 rate_limited` + `Retry-After`                          | `429 { code }` + `Retry-After` copied verbatim            | Warning toast, countdown from `Retry-After` (AC-3, AC-6)                              |
| `500 internal_error`, any other body, timeout, network      | `500 { code: 'unexpected' }`                              | Destructive toast, email kept, retry allowed (AC-3, AC-6)                             |
| Invalid browser body (BFF validation)                       | `400 { code: 'validation_failed', fieldErrors? }`         | As `400` above                                                                        |
| Foreign or missing `Origin`                                 | `403 { code: 'origin_not_allowed' }` (`withSameOrigin`)   | `unexpected` toast                                                                    |

The client maps by `code`, never by status. A `401` cannot occur on this route, and no session end
handling (`useSessionEndedRedirect`) is wired.

### Accessibility

- Labelled field with `Field` (id, `aria-invalid`, `aria-describedby`); errors are text under the
  field, no per-field `role="alert"`; toasts use the polite live region (web-patterns §7).
- Keyboard: Tab order is field → submit → Back to Login; in Check Your Inbox it is Resend → "Use a
  different email" → Back to Login. Enter submits the form once (the lock covers it).
- Focus: after the view switch the heading is focused (`tabIndex={-1}`); after "Use a different
  email" the Email field; after a failure the field first, then the toast, which never takes focus.
  Resend keeps focus while waiting or pending (`aria-disabled`, not `disabled`).
- Countdowns are visible text whose `aria-label` stays constant while waiting ("Send Reset Link",
  "Resend"), so they are not re-announced each second; the rate-limit toast carries no number
  (web-patterns §10a). Not by color alone: the field error has text, the waiting state has text.
- 360 px (BRD D9): the card is `max-w-md` with a 16 px gutter; buttons are full width; the echoed
  email wraps (`break-words`); no horizontal scroll.

### Tests (for planning)

- Unit: `forgotPasswordSchema` and `emailField` iterate every `emailVectors` accept and reject case
  (plus the `max_length` 254/255 boundary); `register-schema.spec.ts` unchanged and green;
  `parsePasswordResetBody` (trim, locale fallback, unknown fields dropped, field error codes);
  `toPasswordResetFailure` / `toPasswordResetToast` (`Retry-After` present, missing, malformed);
  `isPublicPath('/forgot-password')` and `isAuthPath('/forgot-password')` true; `redirectBySession`
  with and without the cookie on `/<locale>/forgot-password`; en/uk parity.
- Adapter `request-password-reset.spec.ts`: path, body, `X-Client-Ip`, no `Authorization`, `204`,
  `400` fieldErrors, `429` with `Retry-After`, `500`, a malformed body, abort; `server-only.spec.ts`
  covers the new file.
- Route `route.spec.ts`: same-origin, invalid body, `204`, `429` with header, unexpected, the body
  sent to NestJS is rebuilt.
- Hooks and components (Testing Library, fake timers for countdowns): every AC above, including
  the double press in one tick, the email absent from `location` and storage, the countdown
  `aria-label`, focus targets, Resend `204` / `429` / error, "Use a different email" keeps the
  value. `Button` `keepFocus` spec: `aria-disabled` instead of `disabled`, focus kept.
- Page spec: `forgot-password/page.spec.tsx` (metadata title, renders the feature, `en` and `uk`).

## Open points

- `ResendVerification` and `LogOutButton` still hand-roll the `aria-disabled` pattern. After
  `Button` gets `keepFocus` they could migrate; the plan decides whether that fits this story or is
  a follow-up (web-patterns §10a says a third use moves the pattern into `Button`).
- web-patterns §2 (`PUBLIC_PATHS` / `AUTH_PATHS` lists), §10a (the `keepFocus` option) and §7
  (the new adapter and BFF route) change at HUMAN_ACCEPTANCE; this spec does not edit them.
- The api-client already exports `RequestPasswordResetDto` / `RequestPasswordResetData`
  (`packages/api-client/src/generated/types.gen.ts`); no regeneration is needed.
- The 60 s Resend countdown starts on the client and mirrors the api cooldown, which counts from
  the last accepted request for the email (D-01-33). Resend after "Use a different email" and a
  quick resubmit of the same address can get a `429`; AC-3 covers it.
