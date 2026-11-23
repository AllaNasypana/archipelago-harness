---
artifact_type: specification
story: US-01-10-web
layer: web
version: 3
status: APPROVED
risk: high
updated_at: 2026-11-23T16:40:00Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-01/US-01-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-10-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 29 }
  - { path: docs/stories/epic-01/US-01-10-api/spec.md, version: 1 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 56491240d762 }
feedback:
  - {
      at: 2026-11-23T16:20:48Z,
      from: SPEC_REVIEW,
      key: changes_required,
      path: docs/stories/epic-01/US-01-10-web/spec-review.md,
      version: 1,
    }
  - {
      at: 2026-11-23T16:28:26Z,
      from: HUMAN_SPEC_APPROVAL,
      comment: 'Щоб маршрут також намагався відкликати сесію A, як Logout: відхиліть із цим коментарем на SPECIFICATION',
    }
---

# US-01-10-web — Reset password form and result

## Summary

A public page `/<locale>/reset-password?token=…` shows New Password and Confirm Password with the
shared checklist and posts them, with the token, through a thin BFF route to
`POST /api/v1/auth/password-reset/confirm` (US-01-10-api). On `204` the BFF ends any local session,
makes a best-effort revoke of that session's NestJS refresh token (as Logout does), and the page
opens Login with a "password updated" notice. An expired, invalid or missing token
replaces the form with a result view that offers a new request; other failures toast and keep the
form.

**Risk: high** (raised from the story's `normal`): on `204` the confirm route deletes the
`bff.session` row, clears the session and banner cookies (C1) and revokes the deleted row's
refresh token at NestJS (human decision at HUMAN_SPEC_APPROVAL, 2026-11-23), and the proxy allowlist
(`PUBLIC_PATHS`) changes; `story_rules.risk.high_when` ("touches authentication, sessions, cookies
or the BFF token boundary") applies.

D-01-34 (a completed reset also verifies an Unverified email and clears the `sign_in` account
throttle) happens inside the api transaction; it needs no web change.

## Acceptance criteria

Story → spec: story AC-1 → AC-1; AC-2 → AC-2; AC-3 → AC-3; AC-4 → AC-4; story AC-5 is split into
AC-5 (page access and header) and AC-6 (BFF contract). AC-7 comes from the human decision at
HUMAN_SPEC_APPROVAL (revoke of the local session, see "Feedback addressed").

- **AC-1** Given `/<locale>/reset-password?token=…` with a non-empty token, then the form shows New
  Password and Confirm Password (hidden, each with Show/Hide) and the password checklist; it
  accepts and rejects exactly `passwordVectors` for New Password and `passwordConfirmationVectors`
  (against `passwordConfirmationPassword`) for Confirm Password; an invalid form sends nothing;
  field errors, including the server's `fieldErrors` for `password` and `passwordConfirmation`,
  appear as text under the field at submit and clear as soon as that field is edited.
  _(RESET-AC-05, UI-08, UI-AC-01, BR-002, D-01-11, D-01-20, ADR-004)_
- **AC-2** Given a valid submit and the BFF answers `204`, then the browser goes to
  `/<locale>/login?password-updated=1`, Login shows the notice "Your password has been updated…"
  and no session exists: a visitor who opened the link with a session has its `bff.session` row
  deleted and the cookie cleared by the same response, so Login is not bounced to Dashboard. A
  failed update never ends the local session. _(RESET-AC-09, RESET-03, UI-09, C1)_
- **AC-7** Given NestJS answers `204` to the confirm call and the request carried a session whose
  `bff.session` row exists, then, only after that row is deleted, the route makes one best-effort
  revoke of the row's refresh token at NestJS (`POST /api/v1/auth/sign-out`, as Logout); the BFF
  still answers `204` whatever the revoke answers (any status, timeout, network error) and shows
  nothing of it. No revoke is made when there is no row or the row delete fails (the BFF still
  answers `204`), nor on any non-`204` confirm answer. _(HUMAN_SPEC_APPROVAL 2026-11-23, supersedes
  the "no NestJS call" part of C1; web-patterns §11)_
- **AC-3** Given the BFF answers `password_reset_link_expired`, or `password_reset_link_invalid`, or
  the link has no usable token (missing, empty, repeated), then the expired or invalid view
  replaces the form (no request is sent for a missing token) with Request New Link (to
  `/<locale>/forgot-password`) and Back to Login, and the token query is removed from the URL
  (`/<locale>/reset-password` without a query) whenever an expired or invalid view is shown,
  including on first render for an unusable token. Focus moves to the view's heading only when the
  view switches after a submit answer; a view shown on first render (no usable token) does not move
  focus. _(UI-09, RESET-AC-10, RESET-AC-11)_
- **AC-4** Given a submit is in progress, then the button shows the spinner and "Updating…", the
  form stays visible and exactly one request is sent however often the form is submitted; given the
  BFF answers anything else (a `500`, an unknown code, a network failure), then an error toast is
  shown, the typed values are kept, focus returns to New Password and the user can submit again.
  _(RESET-AC-11, UI-AC-04, D-01-20, C2)_
- **AC-5** Given `/<locale>/reset-password` is requested with or without a session cookie, then the
  page renders (no redirect to Login or Dashboard) and the response carries
  `Referrer-Policy: no-referrer`. _(D-01-13, C1, web-patterns §2)_
- **AC-6** Given `POST /api/auth/password-reset/confirm`, then it is refused from a foreign origin
  (`withSameOrigin`), rebuilds the NestJS body from the parsed `token`, `password`,
  `passwordConfirmation` only, maps every NestJS answer to the BFF error format (table in "BFF and
  data") and writes no log line containing the token or a password. _(D-01-13, ADR-008, AGENTS.md
  §7, web-patterns §7)_

## Out of scope

- Any change to the api contract (US-01-10-api).
- Google-only specifics (RESET-05 first password; US-01-17-api and a later web story).
- The mockup's success card and "Updating your password…" card (RESET-03, C2).
- Checking the token before a submit (no api endpoint for it).
- A Change Password form in Account (EPIC-01 later story).
- Strings or behaviour for `429` (the api has no throttle on this endpoint, US-01-10-api C1).

## Design — web

### Route

| Item                | Decision                                                                                                                                                                                                                                                                                                                                               |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Page                | `app/[locale]/(public)/reset-password/page.tsx`: `(public)` renders in `AuthLayout` and is outside `AUTH_PATHS` (web-patterns §2); a session cookie does not redirect it (AC-5)                                                                                                                                                                        |
| Server vs Client    | Page is a Server Component: `await resolveLocale(params)`, `generateMetadata` title `auth.resetPassword.pageTitle`, and `<Suspense fallback={<p role="status" className="page-subtitle text-center">{common.loading}</p>}><ResetPassword query={searchParams} /></Suspense>` with the **unawaited** `searchParams` (web-patterns §6). No `loading.tsx` |
| Proxy               | `/reset-password` added to `PUBLIC_PATHS` only (`features/auth/constants.ts`), not to `AUTH_PATHS`; specs for `session-paths`, `redirect-by-session` and `proxy` assert: no cookie → pass-through, cookie → pass-through (unlike `/forgot-password`)                                                                                                   |
| Referrer-Policy     | `next.config.ts` `headers()` gains `{ source: '/:locale/reset-password', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }] }`; `next.config.spec.ts` asserts it (docs: `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/headers.md`)                                                                |
| BFF route           | `app/api/auth/password-reset/confirm/route.ts` (docs: `03-api-reference/03-file-conventions/route.md`); sibling of `password-reset/route.ts`                                                                                                                                                                                                           |
| Next.js conventions | `page.md` (`searchParams` is a promise; reading it makes the route dynamic, so it sits behind `<Suspense>` with Cache Components, as `/verify-email` and `/login`), `route.md` (Route Handlers), under `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/`                                                             |

### Components

Feature `features/auth` (web-patterns §8). Existing files reused unchanged: `PasswordChecklist`,
`useErrorToast`, `passwordChecks`, `errorText`, `components/ui` `Field`, `PasswordInput`, `Button`,
`ButtonLink`; server-only `lib/auth/session.ts` `signOutSession` and `lib/api/sign-out.ts` `signOut`
(the Logout pair, web-patterns §11).

| File                                                                                                            | Role                    | Content                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| --------------------------------------------------------------------------------------------------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/reset-password.tsx` (new, `'use client'`)                                                           | component               | `ResetPassword({ query })`: `.status-icon` + `<h1 ref tabIndex={-1}>` + subtitle per view, then the form (`view === 'form'`) or the result actions. Form view icon `KeyRound` `bg-primary-soft text-primary`; expired `Clock` `bg-warning-soft text-warning`; invalid `Link2Off` `bg-muted text-destructive` (the `verify-email.tsx` pairs); icons `aria-hidden`. Result actions: `ButtonLink` Request New Link, link Back to Login. Back to Login also under the form (as `ForgotPassword`)                                       |
| `components/reset-password-form.tsx` (new)                                                                      | component               | `ResetPasswordForm({ token, onLinkFailure })`: `<form noValidate>`, `Field required` + `PasswordInput` ×2 (`autoComplete="new-password"`), `PasswordChecklist` (`describedBy` of New Password), submit `Button isLoading`                                                                                                                                                                                                                                                                                                          |
| `hooks/use-reset-password.ts` (new)                                                                             | hook                    | Parses `use(query)` with `tokenQuerySchema` (renamed, row below), holds `answer` (`'expired' \| 'invalid' \| null`), derives `view` (`token` undefined → `invalid`), `headingRef`; an effect runs `window.history.replaceState(null, '', `/${locale}/reset-password`)` whenever `view !== 'form'` (also on first render with no usable token); `handleLinkFailure(kind)` sets the answer and focuses the heading after the switch (first-render views do not move focus); returns `{ token, view, headingRef, handleLinkFailure }` |
| `hooks/use-reset-password-form.ts` (new)                                                                        | hook                    | `useForm` + `zodResolver(confirmPasswordResetSchema)`, `reValidateMode: 'onSubmit'`, `register` wrapper that calls `clearErrors(name)` on change (the pattern of `use-register-form.ts`), `useWatch` for `passwordChecks`, `useMutation(postConfirmPasswordReset)`, synchronous `useRef` locks, `useErrorToast`; returns `register`, `fieldErrors`, `passwordChecks`, `isLoading`, `onSubmit`                                                                                                                                      |
| `schemas/token-query-schema.ts` (renamed from `verify-email-query-schema.ts`, with its spec)                    | schema                  | `verifyEmailQuerySchema` renamed to `tokenQuerySchema`, rule and doc comment unchanged (spec-review v2 F11: two pages now read the same `token` query). `hooks/use-verify-email.ts` imports the new name; `types.ts` `VerifyEmailQuery` (no consumer) becomes `TokenQuery`. Verify Email behaviour and the moved spec's cases do not change                                                                                                                                                                                        |
| `schemas/password-fields.ts` (new)                                                                              | schema                  | The one home of `passwordField`, `passwordConfirmationField`, `isConfirmed` and `confirmationParams`: the inline `password` / `passwordConfirmation` rules of `register-schema.ts` extracted as named exports, rules unchanged (second use; web-patterns §10a "one home", cf. `emailField`). `register-schema.ts` imports them; its behaviour and specs do not change                                                                                                                                                              |
| `schemas/confirm-password-reset-schema.ts` (new)                                                                | schema                  | `confirmPasswordResetSchema` (form) and `confirmPasswordResetBodySchema` (BFF), below                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `utils/confirm-password-reset-outcome.ts` (new)                                                                 | util                    | `toConfirmPasswordResetFailure(body)` maps a BFF body by `code` (distinct from US-01-09's `password-reset-outcome.ts`)                                                                                                                                                                                                                                                                                                                                                                                                             |
| `utils/parse-confirm-password-reset-body.ts` (new)                                                              | util                    | Validates and rebuilds the BFF request body (distinct from US-01-09's `parse-password-reset-body.ts`)                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `utils/password-updated-path.ts` (new)                                                                          | util                    | `passwordUpdatedPath(locale)` → `/${locale}/login?password-updated=1` (next to `signed-out-path.ts`)                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `schemas/login-query-schema.ts`, `hooks/use-signed-out-notice.ts`, `components/signed-out-notice.tsx` (changed) | schema, hook, component | `loginQuerySchema` gains `'password-updated': z.literal('1').optional().catch(undefined)`. The notice becomes `LoginNotice` (hook `useLoginNotice`, returns `'password-updated' \| 'signed-out' \| null`, `password-updated` first; one notice at most), same markup (`role="status"`, `CircleCheck`, `bg-success-soft`), text by kind. Exported from `index.ts` and used by `login/page.tsx`; the `signed-out` behaviour and its specs are unchanged                                                                              |
| `constants.ts` (changed)                                                                                        | constants               | `PUBLIC_PATHS` + `'/reset-password'`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `types.ts` (changed)                                                                                            | types                   | `ConfirmPasswordResetValues`, `ConfirmPasswordResetBody`, `ConfirmPasswordResetFailure`, `ConfirmPasswordResetOutcome`, `ResetPasswordView` (the `ConfirmPasswordReset*` prefix keeps them apart from US-01-09's `PasswordReset*`)                                                                                                                                                                                                                                                                                                 |
| `index.ts` (changed)                                                                                            | exports                 | `ResetPassword`, `LoginNotice` (replaces `SignedOutNotice`), `parseConfirmPasswordResetBody`                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `lib/api/confirm-password-reset.ts` (new, server-only)                                                          | adapter                 | See "BFF and data"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `app/api/auth/password-reset/confirm/route.ts` (new)                                                            | route                   | See "BFF and data"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

`ConfirmPasswordResetOutcome` = `{ ok: true } | { ok: false; kind: 'field_errors'; fieldErrors: Partial<Record<'password' | 'passwordConfirmation', string[]>> } | { ok: false; kind: 'link_expired' } | { ok: false; kind: 'link_invalid' } | { ok: false; kind: 'unexpected' }`.
No `'use client'` file imports `@/features/auth` (web-patterns §7); feature files import each other
directly.

### Form

| Field                  | Zod (`schemas/confirm-password-reset-schema.ts`)                                                                                                                             | api rule (US-01-10-api "Request DTO")                                             | Vectors (ADR-004)                                                    |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `password`             | `passwordField`: `is_string`, `min_length` (≥ 8 UTF-16 units), `max_length` (≤ 128), `password_policy`; never trimmed                                                        | `@IsString`, `@MinUtf16Length(8)`, `@MaxUtf16Length(128)`, `@MeetsPasswordPolicy` | `passwordVectors` (`accept` / `reject`)                              |
| `passwordConfirmation` | `passwordConfirmationField`: `is_string`; object `.refine(isConfirmed, confirmationParams)` → `matches_password` on `passwordConfirmation`, run when both values are strings | `@IsString`, `@MatchesPassword` (exact `===`)                                     | `passwordConfirmationVectors` against `passwordConfirmationPassword` |

- `confirmPasswordResetSchema = z.object({ password, passwordConfirmation }).refine(isConfirmed, confirmationParams)`.
  `confirmPasswordResetBodySchema = z.object({ token, password, passwordConfirmation })` with `.extend`-style
  construction before the refinement (web-patterns §10a), where `token` is a string of 1–1024
  UTF-16 units, never trimmed (the api rule; no vector set, it is not typed).
- Specs iterate the vector sets with the same accept/reject expectations as `register-schema.spec.ts`
  (`accept` → no issue, `reject` → the schema fails on that field), including Unicode and bounds
  (ADR-004, AGENTS.md §6).
- Submit: `onSubmit` sets the `useRef` lock synchronously, calls `errorToast.clear()`, runs
  `form.handleSubmit`. Invalid → nothing is sent, first failing field focused. Valid → `mutateAsync`
  (never rejects); `ok` → `hasSucceeded = true`, `router.replace(passwordUpdatedPath(locale))`; the
  button stays loading until the route changes (`isSubmitting || mutation.data?.ok === true`).
  Further submits are ignored once `hasSucceeded` is set.
- `field_errors` → `setError(field, { type: 'server', message: code })` per field in order
  `password`, `passwordConfirmation`, focus the first. `link_expired` / `link_invalid` →
  `onLinkFailure(kind)`. `unexpected` → `form.setFocus('password')`, wait one macrotask, then
  `errorToast.show({ tone: 'destructive', title: messages.errors.unexpected })`; values kept.
  Release the lock in `finally`.
- The token comes from the page prop, is posted only in the request body, and is never stored in
  state other than the query value, never logged.

### UI states

| State                           | Shows                                                                                                                                                   |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Default                         | Heading "Reset Password", subtitle, two empty password fields (hidden), checklist with all rules unmet, enabled "Update Password"                       |
| Typing                          | Checklist rows turn met per `passwordChecks(password)` (icon + `sr-only` "met" / "not met"); a field's error and `aria-invalid` clear on its first edit |
| Field errors (client or server) | Error text under the field via `errors.<code>`; nothing is sent for client errors                                                                       |
| Loading                         | Button `isLoading`, label "Updating…", locked; fields stay visible; no separate card (C2)                                                               |
| Server / unexpected / network   | Persistent destructive error toast (`errors.unexpected`), values kept, button enabled, focus on New Password                                            |
| Expired                         | Clock icon, heading "Reset Link Expired", text "The link is only valid for 30 minutes…", Request New Link (primary) and Back to Login; focus on heading |
| Invalid / used / no token       | Broken-link icon, heading "Invalid Reset Link", text, same actions; focus on heading after a submit answer (not on first render)                        |
| Success                         | No view of its own: navigation to Login with the notice (RESET-03; the mockup's success card is not used)                                               |
| Empty                           | n/a                                                                                                                                                     |

### Design

- Mockup: `docs/design/mockups/epic-01-auth/password-reset-states.png`, **content area only**
  (README: auth pages have no sidebar; logo and `AuthLayout` come from the existing layout, not
  from the mockup). Panels used: top right (expired) and bottom left (invalid/used) for the two
  result views. Panels **not** used: top left (success) and bottom right (updating) (RESET-03,
  C2). The form has no mockup panel; it follows the Register form layout (UI-08, "shared password
  checklist and Show/Hide").
- Corrections applied: checklist per BR-002 (the five rules of `PasswordChecklist`, not the
  mockup's); epic text over mockup: success redirects to Login (RESET-AC-09).
- Copy choice (not a README correction): the result headings ("Reset Link Expired", "Invalid Reset
  Link") follow the `verify-email` status pages rather than the mockup's wording.
- Reused styles only: `.status-icon`, `.page-title`, `.page-subtitle`, `link`, `Button`,
  `ButtonLink`, `Field`, `PasswordInput`, token pairs `primary-soft/primary`,
  `warning-soft/warning`, `muted/destructive`, `success-soft/success`. No new token, class or
  utility. Orange is not used as an error color.

### Strings

New keys in `src/features/i18n/messages/en.json` and `src/features/i18n/messages/uk.json` (under `apps/web`) under `auth.resetPassword` and
`auth.signIn`; the `uk` file carries real text (parity test). Reused: `auth.register.*` checklist
keys, `auth.forgotPassword.backToLogin`, `errors.matches_password`, `errors.password_policy`,
`errors.min_length`, `errors.max_length`, `errors.unexpected`, `common.loading`,
`fields.showPassword` / `fields.hidePassword`.

| Key                                  | en                                                                            | uk                                                                         |
| ------------------------------------ | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `auth.resetPassword.pageTitle`       | Reset Password · Archipelago                                                  | Скидання пароля · Archipelago                                              |
| `auth.resetPassword.heading`         | Reset Password                                                                | Скидання пароля                                                            |
| `auth.resetPassword.subtitle`        | Choose a new password for your account.                                       | Придумайте новий пароль для свого облікового запису.                       |
| `auth.resetPassword.newPassword`     | New password                                                                  | Новий пароль                                                               |
| `auth.resetPassword.confirmPassword` | Confirm new password                                                          | Підтвердіть новий пароль                                                   |
| `auth.resetPassword.submit`          | Update Password                                                               | Оновити пароль                                                             |
| `auth.resetPassword.submitting`      | Updating…                                                                     | Оновлення…                                                                 |
| `auth.resetPassword.expired.heading` | Reset Link Expired                                                            | Термін дії посилання минув                                                 |
| `auth.resetPassword.expired.text`    | The link is only valid for 30 minutes. Request a new one to continue.         | Посилання дійсне лише 30 хвилин. Запросіть нове, щоб продовжити.           |
| `auth.resetPassword.invalid.heading` | Invalid Reset Link                                                            | Недійсне посилання для скидання                                            |
| `auth.resetPassword.invalid.text`    | This link is invalid or has already been used. Request a new one to continue. | Це посилання недійсне або вже використане. Запросіть нове, щоб продовжити. |
| `auth.resetPassword.requestNewLink`  | Request New Link                                                              | Запросити нове посилання                                                   |
| `auth.signIn.passwordUpdated`        | Your password has been updated. Sign in with your new password.               | Пароль оновлено. Увійдіть з новим паролем.                                 |

The `errors.<code>` texts for field codes already exist; `password_reset_link_*` codes never reach
`errorText` (they switch the view).

### BFF and data

**Browser → BFF** (`'use client'` hook, never throws, never logs): `POST /api/auth/password-reset/confirm`,
`Content-Type: application/json`, body `{ token, password, passwordConfirmation }`; `fetch` has no
retry; `204` → `{ ok: true }`; any other answer → `toConfirmPasswordResetFailure(await response.json().catch(() => null))`
by `code`, never by status (web-patterns §7): `validation_failed` with `fieldErrors.password` /
`passwordConfirmation` arrays of strings → `field_errors`; `password_reset_link_expired` →
`link_expired`; `password_reset_link_invalid` → `link_invalid`; anything else, a non-object body or
a network error → `unexpected`.

**Route handler** `POST /api/auth/password-reset/confirm`, wrapped in `withSameOrigin`:

1. `parseConfirmPasswordResetBody(await request.json().catch(() => undefined))`:
   - a token that is missing, not a string, empty or over 1024 units → `422 { code: 'password_reset_link_invalid' }` (the `verify-email` precedent, `lib/api/verify-email.ts` `invalidLink`; no NestJS call);
   - otherwise, password failures → `400 { code: 'validation_failed', fieldErrors }` with codes from the Zod schema for `password` and `passwordConfirmation` (a non-object body or an unknown path → `400 validation_failed` without `fieldErrors`);
   - success → `{ token, password, passwordConfirmation }` rebuilt from parsed fields only (unknown properties dropped; no trimming).
2. `confirmPasswordReset(data)` (`lib/api/confirm-password-reset.ts`, `import 'server-only'`, listed in the `server-only` spec): anonymous `fetch` to `${parseApiBaseUrl(process.env)}/api/v1/auth/password-reset/confirm` (`satisfies ConfirmPasswordResetData['url']`, body typed `ConfirmPasswordResetRequestDto`), `cache: 'no-store'`, `signal: AbortSignal.timeout(API_TIMEOUT_MS)`, no `X-Client-Ip` (the api has no throttle here), never throws, never retries, never logs. Returns `Result<null>`.
3. `204` from the adapter → the route ends the local session the way Logout does (web-patterns §11, AC-7):
   - `refreshToken = await signOutSession()` (`lib/auth/session.ts`: locks the row with `deleteLockedSession`, reads its refresh token and deletes it in one transaction; clears the session and banner cookies in `finally` on every path); a thrown storage error is swallowed and treated as `null` (the reset already succeeded, so the answer stays `204`);
   - only after that commit, `if (refreshToken !== null) await signOut(refreshToken)` (`lib/api/sign-out.ts`, unchanged: anonymous `POST /api/v1/auth/sign-out`, never throws, retries or logs, returns `void`); its outcome is ignored;
   - then `new Response(null, { status: 204 })`.

   Why: if user A is signed in and completes user B's reset link, the api revokes only B's sessions; this revoke also closes A's NestJS session instead of leaving it open until it expires (spec-review v2 F4, human decision). If A is B, the token is already revoked by the api and the revoke's answer is ignored. Any confirm failure → `bffErrorResponse(result)`; the session is untouched and no revoke is made.

| NestJS answer                                                                      | Adapter result                                           | BFF answer                                                                                               | Browser outcome |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | --------------- |
| `204`                                                                              | `ok`                                                     | `204` + session ended + best-effort revoke (any revoke outcome, or no row / storage error → still `204`) | `ok` → Login    |
| `400 validation_failed`, `fieldErrors` only of `password` / `passwordConfirmation` | `400 validation_failed` with those `fieldErrors`         | `400` same                                                                                               | `field_errors`  |
| `400 validation_failed` with a `token` field error (alone or with others)          | `422 password_reset_link_invalid` (the link is unusable) | `422 password_reset_link_invalid`                                                                        | `link_invalid`  |
| `422 password_reset_link_expired`                                                  | same                                                     | `422 password_reset_link_expired`                                                                        | `link_expired`  |
| `422 password_reset_link_invalid`                                                  | same                                                     | `422 password_reset_link_invalid`                                                                        | `link_invalid`  |
| `429`, `5xx`, unknown code or shape, timeout, network error                        | `unexpectedFailure`                                      | `500 { code: 'unexpected' }`                                                                             | `unexpected`    |

`apiFailure(response, { expected: [[422, 'password_reset_link_expired'], [422, 'password_reset_link_invalid']], fields: ['token', 'password', 'passwordConfirmation'] })`
does the mapping; the adapter then replaces a `400` whose `fieldErrors` contain `token` with the
invalid-link failure. Session effects: only the `204` path touches the session and calls `sign-out` (above); a failed
or refused confirm never calls `sign-out`. The token
and passwords are never in a URL, header, log line or error body.

### Accessibility

- Keyboard: tab order New Password → its Show/Hide → Confirm Password → its Show/Hide → Update
  Password → Back to Login; Enter submits; Show/Hide buttons have names from
  `fields.showPassword` / `fields.hidePassword`.
- Each input has a visible `<label>` (via `Field`), `required`, `aria-invalid` and
  `aria-describedby` to its error; New Password also describes by the checklist. The checklist
  states met / not met in text (`sr-only`), not by color alone.
- After a view switch caused by a submit answer the heading (`tabIndex={-1}`) takes focus (a result view shown on first render does not move focus); a toast never takes focus; on
  field errors the first failing field takes focus.
- Icons are decorative (`aria-hidden`); each result heading names its state.
- 360 px: `AuthLayout` card, single column, buttons `w-full`; no horizontal page scroll (BRD D9).
- Contrast uses existing token pairs already asserted in `theme.spec.ts`.

## Feedback addressed

| Source                                             | Item                                                               | Change                                                                                                                                                                                                                              |
| -------------------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HUMAN_SPEC_APPROVAL 2026-11-23T16:28:26Z (comment) | Revoke session A at NestJS as Logout does (spec-review v2 F4 case) | New AC-7; Summary and risk note; Components reuse `signOut`; "BFF and data" step 3 now deletes the row, then revokes its refresh token, answer `204` regardless; mapping table `204` row; Session effects; test hints; promote note |
| HUMAN_SPEC_APPROVAL (same)                         | Supersedes "no NestJS call" in C1                                  | AC-7 cites it; clarification.md not edited (owned by CLARIFICATION)                                                                                                                                                                 |
| spec-review v2 F10 (non-blocking)                  | Missing "Feedback addressed" section                               | This section; v1 findings were resolved in v2 as spec-review v2 records (F1–F9)                                                                                                                                                     |
| spec-review v2 F11 (non-blocking)                  | `reset-password` hook importing a `verify-email` schema            | Settled: rename to `schemas/token-query-schema.ts` / `tokenQuerySchema` (Components row); Open point removed                                                                                                                        |

## Open points

- The `register` wrapper that clears a field's error on change now exists in four hooks; planning
  may extract a shared helper only if it stays a small, typed function.
- Renaming `SignedOutNotice` to `LoginNotice` touches its spec, `login/page.tsx` and `index.ts`;
  planning confirms no other import exists.
- To promote at HUMAN_ACCEPTANCE (not by this stage): `PUBLIC_PATHS` list in web-patterns §2 gains
  `/reset-password` (public, not an auth path, no-referrer header); §7 / §11 note the confirm route
  (on `204` the local session is ended and its refresh token revoked as in Logout, the answer stays
  `204` whatever the revoke does; token errors map to `link_invalid`); §11 notes the
  `password-updated` Login flag beside `signed-out`.
- Test-first hints (AC-2, AC-7): the BFF route spec mocks `lib/api/confirm-password-reset`,
  `signOutSession` and `lib/api/sign-out` and asserts: on `204`, `signOutSession` runs before
  `signOut`, and `signOut` receives the returned token; `signOutSession` → `null` or throws →
  `signOut` not called, answer `204`; `signOut` is `void`, so the route answers `204` for any revoke
  outcome (the adapter's own spec already covers its never-throw); on every non-`204` confirm answer
  neither is called. Following the Logout precedent (`app/api/auth/sign-out/route.int-spec.ts`),
  planning decides whether an `*.int-spec.ts` with a real `bff.session` row is added for the
  delete-then-revoke order; the row logic itself is unchanged and already integration-tested.
