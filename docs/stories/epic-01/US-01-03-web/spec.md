---
artifact_type: specification
story: US-01-03-web
layer: web
version: 1
status: APPROVED
risk: high
updated_at: 2026-11-19T07:19:14Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-01/US-01-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-03-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 22 }
  - { path: docs/stories/epic-01/US-01-03-api/spec.md, version: 2 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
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
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 8b515b92c709 }
---

# US-01-03-web — Registration page

## Summary

A public `/<locale>/register` page lets a visitor create an account. The form checks Full Name,
Email, Password, the confirmation and the consent with the same rules as US-01-03-api. On submit it
shows field errors, and while the visitor types, a live checklist shows each BR-002 rule. A new BFF
route `POST /api/auth/register` forwards the request to NestJS together with `X-Client-Ip`, turns
the `201` credentials into a BFF session and opens Welcome. The story also adds placeholder Terms
of Service and Privacy Policy pages, which the consent links open in a new tab (D-01-28).

## Acceptance criteria

- **AC-1** Given a visitor without a session cookie on `/<locale>/register`, then the page shows,
  in this order:
  - heading "Create your account" and its subtitle;
  - the required fields Full name, Email address, Password and Confirm password; both password
    fields are hidden and each has its own Show/Hide button;
  - the five-rule password checklist (AC-2);
  - an unchecked consent checkbox whose label links "Terms of Service" to `/<locale>/terms` and
    "Privacy Policy" to `/<locale>/privacy`. Each link has `target="_blank"`,
    `rel="noopener noreferrer"` and visually hidden "(opens in a new tab)" text;
  - a "Create account" button;
  - "Already have an account? Sign in", linking to `/<locale>/login`.

  No Google elements are shown. A request that carries a session cookie is redirected to
  `/<locale>/dashboard` (existing `AUTH_PATHS`).
  _(REG-AC-01, REG-AC-02, UI-01, UI-AC-01, D-01-13, D-01-28, C5, Q7, Q12, A1, A3)_

- **AC-2** Given invalid input, when the visitor submits, then:
  - no request is sent;
  - every failing field shows the text of its first error code under it (table "Form"), so a
    password mismatch and missing consent are shown together with the other fields' errors;
  - focus moves to the first failing field.

  The form schema accepts every `accept` value and rejects every `reject` value of
  `fullNameVectors`, `emailVectors`, `passwordVectors` and `passwordConfirmationVectors` (the
  confirmation set is compared with `passwordConfirmationPassword`). Editing a field removes its
  error and `aria-invalid` at once; the field is checked again only on the next submit. While the
  password is typed, each checklist rule shows "met" or "not met". The checklist uses the same
  predicates as the schema and is never an error.
  _(REG-AC-02, REG-AC-03, REG-AC-05, REG-AC-06, BR-002, BR-006, D-01-11, D-01-20, C1, A2, ADR-004)_

- **AC-3** Given NestJS answers `409 email_already_registered`, then the BFF answers `409` with
  `{ code: 'email_already_registered', fieldErrors: { email: ['email_already_registered'] } }`.
  The form shows "This email is already registered." with a "Sign in" link to `/<locale>/login`
  under Email, and focuses Email. No toast is shown, and every typed value (both passwords too)
  is kept. _(REG-AC-04, REG-02, BR-005, C2)_

- **AC-4** Given valid input and NestJS answering `201`:
  - the browser posted `timeZone` (`Intl.DateTimeFormat().resolvedOptions().timeZone`) and
    `locale` (the current route locale) with the form fields;
  - the BFF sent NestJS a body rebuilt from the parsed fields only, with `X-Client-Ip` from
    `clientIpFrom` (omitted when there is none);
  - the BFF stored a `bff.session` row from the credentials, set the session cookie and answered
    `204`.

  The page then navigates with `router.replace` to `/<locale>/welcome`. The submit button stays
  loading until the route changes, and a second submit sends nothing.
  _(REG-AC-08, ONB-AC-01, ONB-AC-03, REG-04, REG-05, D-01-04, D-01-16, D-01-23, C4, Q8, Q10)_

- **AC-5** Given NestJS answered `201` but the BFF could not establish the session (the `201` body
  was missing or malformed, the access token has no subject, a date fails to parse, or the
  session store throws), then the BFF answers `500 { code: 'session_not_established' }`. The page
  replaces the form with a panel: "Your account was created, but we couldn't sign you in. Please
  sign in." plus a "Sign in" button link to `/<locale>/login`. Focus moves to the panel text, and
  no form or submit button remains, so nothing can be resubmitted.
  _(REG-AC-10, REG-03, C3)_

- **AC-6** Given the BFF answers `429 rate_limited`, then a warning toast "Too many registration
  attempts." appears, without a number. When `Retry-After` is a valid number, the submit button
  is disabled and shows "Create account (Ns)" counting down, and its accessible name stays
  "Create account". Without one, the toast adds "Please wait a moment before trying again." and
  the button is not disabled.

  Given any other failure (`unexpected`, an unknown code, `validation_failed` without usable
  `fieldErrors`, a network error), then the `errors.unexpected` toast appears. In both cases:
  - typed values are kept;
  - focus moves to Full name before the toast appears;
  - at most one error toast is shown, and a new one is made per failed attempt;
  - toasts stay until dismissed (§7).

  _(NFR-003, D-01-20, Q11, web-patterns §7, §10a)_

- **AC-7** Given anyone, with or without a session cookie, opens `/<locale>/terms` or
  `/<locale>/privacy`, then the page renders in the auth card layout (logo, EN/УКР toggle) with
  the localized title "Terms of Service" / "Privacy Policy" and one line saying the document is
  being prepared. The proxy redirects neither case: both paths are in `PUBLIC_PATHS`, not in
  `AUTH_PATHS`. _(D-01-28, C5, BRD §13)_

## Out of scope

- Continue with Google, the "or" divider and the Google consent line (US-01-11-web, Q12).
- The mockup's "Account Created!" panel (C4).
- The verification email and banner (US-01-06-api / US-01-06-web).
- Real Terms of Service and Privacy Policy content (BRD §13, owner: user).
- The Next.js "uncached data during navigation" insight in `lib/auth/session.ts` (C6).
- Any api contract change: `packages/api-client` already has `RegisterData`,
  `RegisterRequestDto`, `RegisterResponseDto` and the `X-Client-Ip` header.

## Design — web

### Route

| Path                 | File                                                | Kind                                                                                                         | Notes                                                                              |
| -------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| `/<locale>/register` | `app/[locale]/(auth)/register/page.tsx`             | Server Component; `generateMetadata` → `auth.register.pageTitle`; renders heading, subtitle, `<RegisterForm />` | Same shape as `login/page.tsx`. Already in `PUBLIC_PATHS` + `AUTH_PATHS` (Q7)      |
| `/<locale>/terms`    | `app/[locale]/(public)/terms/page.tsx`              | Server Component, static markup with message texts; `generateMetadata`                                        | New `PUBLIC_PATHS` entry `'/terms'`                                                |
| `/<locale>/privacy`  | `app/[locale]/(public)/privacy/page.tsx`            | Same                                                                                                          | New `PUBLIC_PATHS` entry `'/privacy'`                                              |
| —                    | `app/[locale]/(public)/layout.tsx`                  | Renders `<AuthLayout>{children}</AuthLayout>`, like `(auth)/layout.tsx`                                       | `(public)` holds pages that are not auth flows (only `.gitkeep` there today)        |
| `POST /api/auth/register` | `app/api/auth/register/route.ts`               | Route Handler wrapped with `withSameOrigin`                                                                   | Not localized (web-patterns §10)                                                    |

- Pages `await resolveLocale(params)` and call `getMessages(locale)` (web-patterns §8, §10).
  Docs: `01-app/03-api-reference/03-file-conventions/page.md` (`params` is a Promise),
  `layout.md`, `route-groups.md`, `04-functions/generate-metadata.md`.
- The Route Handler exports `POST`: `01-app/03-api-reference/03-file-conventions/route.md`.
- Navigation after success uses `router.replace`: `01-app/03-api-reference/04-functions/use-router.md`.
- The new-tab links are `next/link` with `target`/`rel`, which pass to the `<a>`:
  `01-app/03-api-reference/02-components/link.md` ("Good to know", `target="_blank"`).
- No proxy code change beyond the two `PUBLIC_PATHS` entries (`features/auth/constants.ts`). The
  `isPublicPath` / `isAuthPath` tests and `proxy.spec.ts` get cases for `/terms` and `/privacy`.

### Components (`features/auth`, web-patterns §8)

| File                                     | Role      | Content                                                                                                                                                                                                                                                                                         |
| ---------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/register-form.tsx`           | UI        | `'use client'`. One `useRegisterForm()` call. When `isSessionNotEstablished`, renders `<RegistrationIncomplete />` **instead of** the form. Otherwise it renders the `<form noValidate>` with four `Field`s, `PasswordChecklist`, `TermsConsent`, the submit `Button` and the Sign in line                                                         |
| `components/password-checklist.tsx`      | UI        | `<ul id=… aria-label={checklistLabel}>`, five `<li>` with an icon (`Check` when met, `Circle` when not met, `aria-hidden`), the rule text and a `sr-only` "met" / "not met". Props: `{ id, checks: PasswordChecks }`. Not a live region                                                                    |
| `components/terms-consent.tsx`           | UI        | Native `<input type="checkbox">` plus a `<label htmlFor>` holding the text and the two new-tab links. The error text under it has an `id`; the input gets `aria-invalid` / `aria-describedby` when there is an error. Props: the `register('acceptTerms')` result and `error?: string`                         |
| `components/registration-incomplete.tsx` | UI        | Panel for AC-5: message `<p tabIndex={-1}>` (focused on mount by the hook through a ref prop) and `ButtonLink` "Sign in" → `/<locale>/login`                                                                                                                                                    |
| `hooks/use-register-form.ts`             | hook      | `useForm({ resolver: zodResolver(registerSchema), defaultValues, reValidateMode: 'onSubmit' })`. A `register` wrapper that clears the field's error on change (§10a). `useWatch` on `password` → `passwordChecks`. `useMutation(postRegister)`. Also the synchronous submit lock, succeeded flag, `useRetryCountdown`, toast id handling, failure handling (table "UI states") and the panel focus ref |
| `schemas/register-schema.ts`             | schema    | `registerFieldsSchema` (object), `registerSchema` (+ confirmation refinement), `registerRequestSchema` (`registerFieldsSchema.extend({ timeZone, locale })` + the same refinement; the keys do not overlap, so `.extend` is allowed)                                                                    |
| `utils/password-checks.ts`               | util      | `passwordChecks(value): PasswordChecks` → `{ length, uppercase, lowercase, digit, special }`; `meetsPasswordPolicy(value)` = the four class checks. The one home for these predicates, used by the schema and the checklist                                                                      |
| `utils/parse-register-body.ts`           | util      | Like `parseSignInBody`: `registerRequestSchema.safeParse(json)` → data, or `validation_failed` with the first code per field. An issue outside the five form fields gives `validation_failed` without `fieldErrors`                                                                              |
| `utils/register-failure.ts`              | util      | `toRegisterFailure(body, retryAfter)` → `RegisterFailure` by `code` only (§7)                                                                                                                                                                                                                  |
| `utils/register-toast.ts`                | util      | `registerToastOf(failure, messages)` → `ErrorToastContent \| null`                                                                                                                                                                                                                              |
| `utils/browser-time-zone.ts`             | util      | `browserTimeZone(): string \| undefined`. Reads `Intl.DateTimeFormat().resolvedOptions().timeZone` and returns `undefined` on a throw or a non-string                                                                                                                                                                                 |
| `types.ts`                               | types     | `RegisterValues = z.infer<typeof registerSchema>`, `PasswordChecks`, `RegisterFailure`, `RegisterOutcome`                                                                                                                                                                                      |
| `constants.ts`                           | constants | `PUBLIC_PATHS` gains `'/terms'`, `'/privacy'`; `EMAIL_PATTERN` (the WHATWG regex, copied verbatim from the US-01-03-api spec "Request DTO", with a comment naming that source)                                                                                                                  |
| `index.ts`                               | API       | Adds `RegisterForm` and `parseRegisterBody`                                                                                                                                                                                                                                                    |

Shared and server code:

| File                              | Change                                                                                                                                                                                                                                                               |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lib/api/register.ts`             | New adapter (see "BFF and data")                                                                                                                                                                                                                                     |
| `components/ui/field.tsx`         | `error?: string` becomes `error?: ReactNode`, so the AC-3 error can hold the Sign in link inside the described-by `<p>`. A new `describedBy?: string` prop is appended to the control's `aria-describedby`: the password field passes the checklist id. Existing callers are unchanged |
| `styles/theme.spec.ts`            | Adds the pair `success` on `card` at 3:1 (non-text: the met icon)                                                                                                                                                                                                    |
| `features/i18n/messages/*.json`   | Keys in "Strings"                                                                                                                                                                                                                                                    |

Reused: `Field`, `Input`, `PasswordInput` (independent Show/Hide per field, A3), `Button`
(`isLoading`), `ButtonLink`, `showErrorToast` / `dismissErrorToast`, `useRetryCountdown`,
`parseRetryAfter`, `errorText`, `formatMessage`, `withSameOrigin`, `clientIpFrom`, `apiFailure`,
`bffErrorResponse`, `createSession`, `subjectOf`, the `link` utility. Where `use-register-form.ts`
repeats `use-sign-in-form.ts` (clearing `register` wrapper, toast id handling, submit lock),
planning may extract the shared part inside `features/auth/hooks` (second use, web-patterns §8).

### Form

Fields, in tab order: Full name → Email address → Password (+ Show/Hide) → Confirm password
(+ Show/Hide) → consent checkbox → Terms link → Privacy link → Create account → Sign in link.

| Field                  | Control / attributes                                                                     | Zod (messages are api codes, §10a)                                                                                                                                                                                                                      | Vector set (US-01-03-api "Shared vectors")          |
| ---------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `fullName`             | `Input`, `autoComplete="name"`                                                           | `z.string({ error: 'is_string' }).trim()` → `.refine(v => v.length >= 2, 'min_length')` → `.refine(v => v.length <= 100, 'max_length')` → `.refine(v => !/\p{Cc}/u.test(v), 'control_characters')`                                                       | `fullNameVectors`                                   |
| `email`                | `Input type="text" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false}` (as sign-in) | `z.string({ error: 'is_string' }).trim()` → `.refine(v => EMAIL_PATTERN.test(v), 'is_email')` → `.refine(v => v.length <= 254, 'max_length')`                                                                                                           | `emailVectors`                                      |
| `password`             | `PasswordInput autoComplete="new-password"`, `describedBy` = checklist id                | `z.string({ error: 'is_string' })` (no trim, ADR-009) → `.refine(v => v.length >= 8, 'min_length')` → `.refine(v => v.length <= 128, 'max_length')` → `.refine(meetsPasswordPolicy, 'password_policy')`                                                  | `passwordVectors`                                   |
| `passwordConfirmation` | `PasswordInput autoComplete="new-password"`                                              | `z.string({ error: 'is_string' })`. Object refinement `v.passwordConfirmation === v.password` → `'matches_password'`, `path: ['passwordConfirmation']`, with **`when`** = both raw values are strings. Zod 4 skips a refinement after earlier issues by default (`zod/v4/core/api.d.ts`, `when`), and the api checks the confirmation even when the password is invalid (api A4) | `passwordConfirmationVectors` + `passwordConfirmationPassword` |
| `acceptTerms`          | `TermsConsent` checkbox, default `false`                                                 | `z.boolean({ error: 'equals' }).refine(v => v === true, 'equals')`. Missing, `false`, `"true"` and `1` are all rejected, as with the api's `Equals(true)`                                                                                                 | none (boolean; api spec has no set) — schema spec covers `true` / `false` / missing / `"true"` / `1` |

- Every length is `string.length` (UTF-16 units, D-01-11). Zod's `.min` / `.max` count code
  points, so they are not used. This matters for the vectors `😀` (full name, 2 units) and
  `Abc1😀xy` (password, 8 units) (§10a).
- `.trim()` happens before the length checks, as in the api, so the trimming vectors (`'﻿Al'`,
  `' '+254 units+' '`) behave the same. The submitted value is the trimmed one.
- The checklist rule "length" means `8 ≤ length ≤ 128`. Rules uppercase / lowercase / digit /
  special are `\p{Lu}`, `\p{Ll}`, `[0-9]` and `[^\p{L}\p{N}]` (all with the `u` flag), which is
  exactly the api's `meetsPasswordPolicy`. The empty password shows all five as "not met".
- `registerRequestSchema` (BFF only) adds two keys. `timeZone` is `z.string().optional().catch(undefined)`.
  `locale` is `z.enum(['en', 'uk']).optional().catch(undefined)`. Neither can cause a `400`, which
  matches api AC-6 / Q10 (anything else would be stricter than the contract).
- Codes by field, which is what the `errors.<code>` texts must read correctly for:

| Code                       | Emitted by                                                       |
| -------------------------- | ---------------------------------------------------------------- |
| `min_length`               | fullName (empty, blank, 1 unit); password (empty, < 8 units)     |
| `max_length`               | fullName (> 100); email (> 254); password (> 128) — existing key |
| `control_characters`       | fullName                                                         |
| `is_email`                 | email (including empty)                                          |
| `password_policy`          | password                                                         |
| `matches_password`         | passwordConfirmation (including empty)                           |
| `equals`                   | acceptTerms                                                      |
| `email_already_registered` | email (BFF `409`, AC-3)                                          |
| `is_string`, others        | only from a non-form client: `errorText` falls back to `errors.unexpected` |

Submit (`onSubmit` in the hook):

1. If locked, succeeded or counting down → return (nothing sent). Otherwise lock, dismiss the
   previous toast, run `form.handleSubmit`.
2. Valid → `postRegister({ ...values, timeZone: browserTimeZone(), locale })` →
   `fetch('/api/auth/register', { method: 'POST', JSON })`. `204` → `{ ok: true }`. Otherwise
   `toRegisterFailure(body, Retry-After)`. A thrown fetch gives `unexpected`. `mutationFn` never
   rejects (§7).
3. Outcome → table "UI states". Unlock in `finally`.

### UI states

| State                                 | Trigger                                                    | What shows                                                                                                                                                                                                                       |
| ------------------------------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Idle                                  | page load                                                  | Empty fields, unchecked consent, checklist all "not met", "Create account" enabled                                                                                                                                              |
| Typing                                | password changes                                           | Checklist updates per rule; no field error appears before submit (C1)                                                                                                                                                           |
| Client field errors                   | submit with invalid input                                  | Error text under each failing field (`destructive` + text), `aria-invalid`, focus on the first failing field; nothing sent; no toast                                                                                            |
| Submitting                            | valid submit                                               | Button `isLoading` with label "Creating account…"; it stays loading until the route changes after success (`isSubmitting \|\| mutation.data?.ok === true`)                                                                                    |
| Server field errors                   | BFF `400 validation_failed` with `fieldErrors`             | `setError(field, { type: 'server', message: code })` per field, the first one focused; values kept; no toast                                                                                                                  |
| Duplicate email                       | BFF `409 email_already_registered`                         | Under Email: "This email is already registered." + `link` "Sign in" → `/<locale>/login`; Email focused; values kept; no toast (AC-3)                                                                                           |
| Rate limited                          | BFF `429 rate_limited`                                     | Warning toast; countdown on the disabled button "Create account (Ns)" with `aria-label` "Create account"; a submit while it counts down sends nothing and keeps the toast (AC-6)                                                   |
| Unexpected                            | anything else                                              | Destructive toast `errors.unexpected`; values kept; focus to Full name before the toast (AC-6)                                                                                                                                 |
| Session not established               | BFF `session_not_established`                              | Form replaced by `RegistrationIncomplete`; focus on its message; no toast (AC-5)                                                                                                                                               |
| Success                               | BFF `204`                                                  | `router.replace('/<locale>/welcome')`; the button stays loading (AC-4)                                                                                                                                                         |

Values are kept on every failure: the clarification sets no clearing, and the duplicate-email
mockup panel keeps both passwords. The hook dismisses its toast on unmount (§7).

### Design

- Mockups (content area only): `create-account.png`, from which come the copy (A1), the field
  order, the consent row under Confirm password and the divider-free "Already have an account?"
  line. From `registration-states.png` come the panels Default, With validation errors,
  Duplicate email, Loading and Password visibility.
- Corrections applied: (a) the "6–15 characters…" hint is replaced by the BR-002 checklist (story
  UI note, BR-002 Source); (b) the explicit consent checkbox stays (README "Consent on Create
  Account"); (c) no "Account Created!" panel (C4); (d) no Google elements (Q12); (e) no leading
  icons inside inputs and no placeholders. The mockup draws them, but existing `Input` and
  sign-in have neither and A1 lists labels only. (f) The mockup's title case ("Create Your
  Account") gives way to A1's sentence case.
- Card: `AuthLayout` (logo, EN/УКР toggle, `.card`), heading `.page-title` + `.page-subtitle` as
  on Login. No app shell (UI-AC-06).
- Tokens (web-patterns §9, D-01-19…22):
  - links use `link` (`text-primary`);
  - the required asterisk comes from `Field`;
  - field errors use `text-destructive`;
  - the checkbox is `size-4 accent-primary focus-ring rounded-sm` (`#c2410c` fill, the button
    focus ring);
  - checklist: met → `Check` icon `text-success` + text `text-foreground`; not met → `Circle`
    icon `text-muted-foreground` + text `text-muted-foreground`, all `text-sm`. The `success`
    color is never used for text (3.3:1).
- New style homes: none. New theme pair asserted: `success` on `card`, 3:1.

### Strings

New keys; `en` and `uk` added in the same change (§10). Namespaces: `auth.register`, `legal`,
`errors`.

| Key                                     | en                                                                 | uk                                                                                  |
| --------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| `auth.register.pageTitle`               | Create Account · Archipelago                                       | Реєстрація · Archipelago                                                            |
| `auth.register.heading`                 | Create your account                                                | Створіть обліковий запис                                                            |
| `auth.register.subtitle`                | Start your journey to a focused life                               | Почніть свій шлях до зосередженого життя                                            |
| `auth.register.fullName`                | Full name                                                          | Повне ім'я                                                                          |
| `auth.register.email`                   | Email address                                                      | Адреса електронної пошти                                                            |
| `auth.register.password`                | Password                                                           | Пароль                                                                              |
| `auth.register.confirmPassword`         | Confirm password                                                   | Підтвердіть пароль                                                                  |
| `auth.register.checklistLabel`          | Password requirements                                              | Вимоги до пароля                                                                    |
| `auth.register.ruleLength`              | 8–128 characters                                                   | 8–128 символів                                                                      |
| `auth.register.ruleUppercase`           | An uppercase letter                                                | Велика літера                                                                       |
| `auth.register.ruleLowercase`           | A lowercase letter                                                 | Мала літера                                                                         |
| `auth.register.ruleDigit`               | A digit (0–9)                                                      | Цифра (0–9)                                                                         |
| `auth.register.ruleSpecial`             | A special character, such as ! # ? or a space                      | Спеціальний символ, наприклад ! # ? або пробіл                                      |
| `auth.register.ruleMet`                 | met                                                                | виконано                                                                            |
| `auth.register.ruleNotMet`              | not met                                                            | не виконано                                                                         |
| `auth.register.consentBefore`           | I agree to the                                                     | Я погоджуюся з                                                                      |
| `auth.register.consentTerms`            | Terms of Service                                                   | Умовами використання                                                                |
| `auth.register.consentBetween`          | and                                                                | та                                                                                  |
| `auth.register.consentPrivacy`          | Privacy Policy                                                     | Політикою конфіденційності                                                          |
| `auth.register.opensInNewTab`           | (opens in a new tab)                                               | (відкривається в новій вкладці)                                                     |
| `auth.register.submit`                  | Create account                                                     | Створити обліковий запис                                                            |
| `auth.register.submitting`              | Creating account…                                                  | Створення облікового запису…                                                        |
| `auth.register.submitWaiting`           | Create account ({seconds}s)                                        | Створити обліковий запис ({seconds} с)                                              |
| `auth.register.haveAccount`             | Already have an account?                                           | Вже маєте обліковий запис?                                                          |
| `auth.register.signIn`                  | Sign in                                                            | Увійти                                                                              |
| `auth.register.rateLimitedTitle`        | Too many registration attempts.                                    | Забагато спроб реєстрації.                                                          |
| `auth.register.rateLimitedWaitUnknown`  | Please wait a moment before trying again.                          | Зачекайте трохи і спробуйте знову.                                                  |
| `auth.register.sessionNotEstablished`   | Your account was created, but we couldn't sign you in. Please sign in. | Ваш обліковий запис створено, але увійти не вдалося. Будь ласка, увійдіть.      |
| `legal.terms.pageTitle`                 | Terms of Service · Archipelago                                     | Умови використання · Archipelago                                                    |
| `legal.terms.heading`                   | Terms of Service                                                   | Умови використання                                                                  |
| `legal.privacy.pageTitle`               | Privacy Policy · Archipelago                                       | Політика конфіденційності · Archipelago                                             |
| `legal.privacy.heading`                 | Privacy Policy                                                     | Політика конфіденційності                                                           |
| `legal.inPreparation`                   | This document is being prepared.                                   | Цей документ готується.                                                             |
| `errors.min_length`                     | This value is too short.                                           | Значення закоротке.                                                                 |
| `errors.control_characters`             | Remove line breaks, tabs and other control characters.             | Приберіть розриви рядків, табуляцію та інші керівні символи.                         |
| `errors.is_email`                       | Enter a valid email address.                                       | Введіть дійсну адресу електронної пошти.                                            |
| `errors.password_policy`                | The password does not meet every requirement in the list.          | Пароль не відповідає всім вимогам зі списку.                                        |
| `errors.matches_password`               | Passwords do not match.                                            | Паролі не збігаються.                                                               |
| `errors.equals`                         | Accept the Terms of Service and Privacy Policy to continue.        | Щоб продовжити, прийміть Умови використання та Політику конфіденційності.           |
| `errors.email_already_registered`       | This email is already registered.                                  | Ця електронна пошта вже зареєстрована.                                              |

The consent label is assembled from its parts with spaces between them:
`{consentBefore} <Link>{consentTerms}</Link> {consentBetween} <Link>{consentPrivacy}</Link>.`
Each link carries its own `sr-only` `opensInNewTab`.

### BFF and data

**`lib/api/register.ts`** (`import 'server-only'`, native `fetch`, type-only imports of
`RegisterData`, `RegisterRequestDto`, `RegisterResponseDto` from `@archipelago/api-client`):

- `register(body: RegisterRequestDto, clientIp: string | null): Promise<Result<RegisterResponseDto>>`.
- `POST ${API_BASE_URL}/api/v1/auth/register` (`satisfies RegisterData['url']`). The JSON body
  is rebuilt from the named fields; `timeZone` and `locale` are included only when defined.
  `X-Client-Ip` is set only when `clientIp` is not null.
  `signal: AbortSignal.timeout(API_TIMEOUT_MS)`. It never throws, retries or logs.
- Mapping:

| NestJS                                 | Adapter result                                                                                                       |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `201` + body with the four string fields | `{ ok: true, data }` (only those four fields)                                                                      |
| `201` + body unreadable / wrong shape  | `{ ok: false, status: 500, error: { code: 'session_not_established' } }` — the account exists (C3)                  |
| `400 validation_failed` + `fieldErrors` within the five form fields | `400 { code: 'validation_failed', fieldErrors }` (`apiFailure`)                          |
| `409 email_already_registered`         | `409 { code: 'email_already_registered', fieldErrors: { email: ['email_already_registered'] } }`. The adapter adds `fieldErrors` after `apiFailure` recognises the pair; this is the one mapping place (§7, C2) |
| `429 rate_limited`                     | `429 { code: 'rate_limited' }` + `retryAfter` copied verbatim                                                        |
| anything else, network, timeout        | `unexpectedFailure` (`500 { code: 'unexpected' }`)                                                                   |

**`app/api/auth/register/route.ts`** — `POST = withSameOrigin(async (request) => …)`:

1. `parseRegisterBody(await request.json().catch(() => undefined))`. If it fails, answer
   `400 { code: 'validation_failed', fieldErrors? }` without calling NestJS.
2. `register(parsed, clientIpFrom(request.headers))`; `!ok` → `bffErrorResponse(result)`.
3. Establish the session from the credentials. The steps are the same as the sign-in route:
   `subjectOf(accessToken)`, parse both dates, then `createSession(...)`. A `null` subject, an
   invalid date or a throw answers `500 { code: 'session_not_established' }`. The sign-in route
   keeps answering `unexpected` for the same failures.
4. `204` with no body (the cookie is set by `createSession`).

The route never logs credentials or the body (AGENTS.md §7). Session effects: on success, a new
random session id is stored in a new `bff.session` row and the cookie
(`createSession`, web-patterns §11). Nothing else changes. NestJS is public here, so no
`getLiveAccessToken` is used and there is no session-ended handling.

**Client failure mapping** `toRegisterFailure(body, retryAfter)`, keyed by `code` only:

| BFF `code`                                         | `RegisterFailure`                                       |
| -------------------------------------------------- | ------------------------------------------------------- |
| `validation_failed` / `email_already_registered` with `fieldErrors` limited to the five fields (string arrays) | `{ kind: 'field_errors', fieldErrors }` |
| `rate_limited`                                     | `{ kind: 'rate_limited', seconds: parseRetryAfter(retryAfter) }` |
| `session_not_established`                          | `{ kind: 'session_not_established' }`                   |
| anything else, no body, `fieldErrors` missing or empty | `{ kind: 'unexpected' }`                            |

The Email field shows the Sign in link when its error code is `email_already_registered`.

### Accessibility

- Labels: `Field` (`htmlFor`, required asterisk `aria-hidden`, native `required`). The consent
  checkbox has its own `<label htmlFor>`. The links inside it are interactive content, so
  clicking them does not toggle the box.
- Errors: text under the field, linked through `aria-describedby`, `aria-invalid`; no per-field
  `role="alert"` (§10a). Error state is shown with text and a `destructive` border, not by colour
  alone.
- Checklist: linked to the password input via `aria-describedby` (`Field describedBy`), and each
  rule says "met" / "not met" in `sr-only` text plus a distinct icon shape. It is not a live
  region, so it does not announce every keystroke.
- Focus: first failing field on errors; Email on duplicate; Full name before a toast; the panel
  message on AC-5. Toasts never take focus (§7). Visible focus: `field-focus` on inputs and
  `focus-ring` on the checkbox, links and buttons.
- Keyboard: the tab order of "Form". Show/Hide buttons are `type="button"`.
- New-tab links announce "(opens in a new tab)".
- 360 px: no horizontal page scroll (BRD D9 / NFR-006 applies "no horizontal scroll" to every
  screen). The consent label and checklist wrap; `AuthLayout` already has `px-4`.

### Test levels (for planning)

| AC   | Level                                                                                                                                                                                                                                                                                            |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC-1 | page spec (`register/page.spec.tsx`: heading, metadata); component spec (`register-form.spec.tsx`: fields, Show/Hide, checklist, consent links `href` / `target` / `rel` / sr text, Sign in link, no Google); `session-paths.spec.ts` / `proxy.spec.ts` (`/register` with cookie → Dashboard) |
| AC-2 | schema spec iterating the four vector sets + consent cases + a combined case (short password **and** mismatched confirmation → errors on both); `password-checks.spec.ts`; `parse-register-body.spec.ts`; form spec (no `fetch` on invalid submit, errors under fields, first field focused, edit clears error, checklist live); route int-spec (invalid body → `400`, NestJS not called) |
| AC-3 | `register.spec.ts` (409 → exact body); `register-failure.spec.ts`; form spec (text + link href, Email focused, no toast, values kept)                                                                                                                                                         |
| AC-4 | `register.spec.ts` (URL, rebuilt body, `X-Client-Ip` present/absent, timeout signal, 201 mapping); `browser-time-zone.spec.ts`; route int-spec (row + cookie, `204`, NestJS stubbed); form spec (posted `timeZone` + `locale`, `router.replace('/en/welcome')`, button loading, double submit sends once) |
| AC-5 | `register.spec.ts` (201 with bad body → `session_not_established`); route int-spec (`createSession` failure / null subject → `500 session_not_established`); form spec (panel replaces form, link to login, focus on message, no submit button)                                                 |
| AC-6 | `register-toast.spec.ts`; form spec (429 with / without `Retry-After`: toast, countdown label, `aria-label`, blocked submit; unexpected and network → toast; one toast per attempt; focus Full name)                                                                                          |
| AC-7 | page specs for `terms` / `privacy` (title, line, metadata, both locales); `session-paths.spec.ts` (`/terms`, `/privacy` public, not auth); `proxy.spec.ts` (with and without cookie → passes through)                                                                                          |

Strings: the existing `en`/`uk` parity test covers the new keys.

## Open points

- **Generic error texts.** `errors.<code>` is one lookup per code (§10a). `min_length` therefore
  reads "This value is too short." for an empty Full Name, an empty password and a short one. The
  mockup's field-specific wording ("Please enter your full name (at least 2 characters)") would
  need per-field keys, which is a pattern change. `errors.equals` is worded for consent, its only
  emitter so far. Confirm both at HUMAN_SPEC_APPROVAL.
- **Timeout after commit.** If NestJS commits but the 5 s timeout (D-01-25) or a network error hits
  first, the page shows `unexpected`. A retry then gets `409` and "already registered, Sign in".
  No duplicate account is created (api AC-3). The same applies when the locale toggle or a reload
  clears the AC-5 panel and the visitor submits again.
- **Shared credentials-to-session step.** Steps 3 of the register and sign-in routes are the
  same. Planning may extract them into one server-only helper that reports success or failure;
  each route then maps a failure to its own code (`unexpected` / `session_not_established`).
- **`Field` changes** (`error: ReactNode`, `describedBy`) are backward-compatible and touch a
  shared primitive. Its spec gets cases for both.
- **Promote at HUMAN_ACCEPTANCE (web-patterns):**
  - §2's `PUBLIC_PATHS` list should read `/`, `/login`, `/register`, `/session-expired`,
    `/terms`, `/privacy` (it already lags `constants.ts` on `/session-expired`), with `(public)`
    holding non-auth public pages in `AuthLayout`;
  - §10a: UTF-16 minimum lengths use `.refine` too; a cross-field rule uses Zod 4's `when` so it
    is reported alongside other field errors;
  - a BFF code a form must tell apart from `unexpected` (`session_not_established`) is mapped in
    the adapter.
- `@archipelago/shared` must be built before the web tests import the new sets
  (`pnpm --filter @archipelago/shared build`). The sets exist already: `full-name.ts`,
  `email.ts`, `password.ts`.
