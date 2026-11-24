---
artifact_type: test_report
story: US-01-09-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-23T15:40:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-01/US-01-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-09-web/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-09-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-09-api/spec.md, version: 1 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: a8b0ffeb452b }
---

# US-01-09-web — Test report

Paths are relative to `apps/web/`. Spec AC numbers; story AC mapping per plan F5. Tests name the
AC they cover in the title.

## Tests

| AC | Test file | Test name (describe) | Level |
| -- | --------- | -------------------- | ----- |
| AC-1 | `src/features/auth/components/forgot-password.spec.tsx` | ForgotPassword form view; Check Your Inbox (en/uk text, focus on heading, one `h1`, same text for any email, trimmed echo, no URL/storage leak, fresh render empty, "Use a different email" keeps email and focuses field) | component |
| AC-1 | `src/features/auth/hooks/use-forgot-password-form.spec.tsx` | success (`onSent` with trimmed email, body `{ email, locale }`, stays loading after 204); focus on mount | hook |
| AC-1, AC-5 | `src/features/auth/hooks/use-password-reset-request.spec.tsx` | `postPasswordReset` (204, en/uk body, 429 seconds, 400 fieldErrors, 500, malformed body, thrown fetch, never rejects); `usePasswordResetRequest` adds locale | hook |
| AC-2 | `src/features/auth/schemas/forgot-password-schema.spec.ts` | every `emailVectors` accept/reject case (ADR-004), 254/255 bound, `is_string`, `passwordResetBodySchema` locale fallback | unit |
| AC-2 | `src/features/auth/schemas/register-schema.spec.ts` (unchanged) | regression for the `emailField` extraction | unit |
| AC-2 | `src/features/auth/components/forgot-password.spec.tsx` | ForgotPassword validation (empty, malformed, non-ASCII, 255 units, clears on edit, server code under field + focus, unknown code) | component |
| AC-2 | `src/features/auth/hooks/use-forgot-password-form.spec.tsx` | validation (nothing sent, texts, clears on edit, server `validation_failed`, unknown code) | hook |
| AC-3 | `src/features/auth/utils/password-reset-outcome.spec.ts` | `toPasswordResetFailure` (Retry-After `30`/missing/`0`/`abc`/`1.5`, fieldErrors, unknown/non-object body); `toPasswordResetToast` (en, uk) | unit |
| AC-3 | `src/features/auth/hooks/use-forgot-password-form.spec.tsx` | failures (500/network/unreadable body toast, 429 countdown label and constant name, missing/invalid header, blocked during countdown and works after, focus before toast, previous toast dismissed) | hook |
| AC-3 | `src/features/auth/components/forgot-password.spec.tsx` | submit failures (toast, no inline alert, email kept; "Send Reset Link (30s)" disabled with constant name) | component |
| AC-4 | `src/features/auth/hooks/use-forgot-password-form.spec.tsx` | submit guard (two submits in one tick send one; lock released after failure) | hook |
| AC-4 | `src/features/auth/hooks/use-check-inbox.spec.tsx` | submit guard (two calls in one tick send one; lock released after ok, 429, 500) | hook |
| AC-4 | `src/features/auth/components/forgot-password.spec.tsx` | pending submit (`aria-busy`, "Sending Reset Link…", second click and Enter send nothing); pending Resend keeps focus, name "Resend Loading…" | component |
| AC-4, AC-5 | `src/components/ui/button.spec.tsx` | `keepFocus` (aria-disabled instead of `disabled` for `disabled`/`isLoading`, still focusable, `aria-busy`/spinner/sr-only kept, enabled has no aria-disabled) | component |
| AC-5 | `src/features/auth/hooks/use-check-inbox.spec.tsx` | countdown (waiting at 60 on mount, counts down, nothing sent early, same email after 60 s, info toast and restart at 60) | hook |
| AC-5 | `src/features/auth/components/forgot-password.spec.tsx` | Resend (waiting label and constant name, click ignored, after 60 s posts same email + info toast + "Resend (60s)") | component |
| AC-6 | `src/features/auth/hooks/use-check-inbox.spec.tsx` | failures (429 `Retry-After: 45` restarts from 45; missing/invalid header description and no countdown; 500, network, 400 -> destructive toast and Resend enabled; previous toast dismissed) | hook |
| AC-6 | `src/features/auth/components/forgot-password.spec.tsx` | Check Your Inbox kept after Resend 429 / 500 | component |
| AC-7 | `src/features/auth/utils/session-paths.spec.ts` (modified) | `/forgot-password` is public and an auth path; `/x` suffix and case variants are neither | unit |
| AC-7 | `src/features/auth/utils/redirect-by-session.spec.ts` (modified) | cookie -> `/<locale>/dashboard` (query dropped, en/uk); no cookie -> pass-through | unit |
| AC-7 | `src/proxy.spec.ts` (modified) | `/en|uk/forgot-password` with and without session cookie | unit |
| AC-7 | `src/features/auth/utils/parse-password-reset-body.spec.ts` | trim, unknown keys dropped, locale fallback, field error codes, bare `validation_failed` | unit |
| AC-7 | `src/lib/api/request-password-reset.spec.ts` | URL, method, JSON body, no-store, timeout signal, no Authorization/cookie, `X-Client-Ip`, 204, 400, 429 + Retry-After, 500/non-JSON/network/abort -> unexpected, nothing logged | unit |
| AC-7 | `src/lib/auth/server-only.spec.ts` (unchanged) | covers the new `lib/api` file | unit |
| AC-7 | `src/app/api/auth/password-reset/route.spec.ts` | origin (foreign/missing/null), invalid body, rebuilt `{ email, locale }`, `X-Client-Ip` from `X-Forwarded-For` only, 204, 429 + header, 500, 400 passthrough, no cookie, no email echo, no logging | route handler |
| AC-1, AC-7 | `src/app/[locale]/(auth)/forgot-password/page.spec.tsx` | renders `ForgotPassword` only (en, uk), tab title en/uk, unknown locale -> `notFound()` | route page |
| AC-1 ... AC-6 | `src/features/i18n/utils/messages.spec.ts` (unchanged) | en/uk key parity once `auth.forgotPassword` lands | unit |

## Stubs

Created only so the specs import; each throws `not implemented` and is replaced by IMPLEMENTATION
(plan rows in brackets). Files with `'use client'` / `import 'server-only'` keep that header.

- `src/features/auth/schemas/forgot-password-schema.ts` [5]
- `src/features/auth/utils/parse-password-reset-body.ts` [6]
- `src/features/auth/utils/password-reset-outcome.ts` [7]
- `src/lib/api/request-password-reset.ts` [8] (keeps `import 'server-only'` so `server-only.spec.ts` stays green)
- `src/features/auth/hooks/use-password-reset-request.ts` [10]
- `src/features/auth/hooks/use-forgot-password-form.ts` [11]
- `src/features/auth/hooks/use-check-inbox.ts` [12]
- `src/features/auth/components/forgot-password.tsx` [16]
- `src/app/[locale]/(auth)/forgot-password/page.tsx` [17]
- `src/app/api/auth/password-reset/route.ts` [18]

Not stubbed (the specs fail on assertions against current code): `constants.ts` [2], `button.tsx` [9].
The specs use the planned `keepFocus` prop and hook return shapes, so `pnpm typecheck` is red until
IMPLEMENTATION; `pnpm lint` shows only `no-unused-vars` warnings on the stub parameters.

Interface choices the specs rely on (from spec/plan, for IMPLEMENTATION):
`toPasswordResetFailure(body, retryAfter)` returns `{ kind, ... }`; `toPasswordResetToast(failure, messages)`;
`postPasswordReset({ email, locale })` returns `{ ok: true } | { ok: false, kind, ... }`;
`usePasswordResetRequest().mutateAsync(email)`; `useForgotPasswordForm({ initialEmail, onSent })` returns
`register`, `fieldError`, `isLoading`, `isWaiting`, `submitLabel`, `submitName`, `onSubmit`;
`useCheckInbox(email)` returns `isPending`, `isWaiting`, `seconds`, `handleResend`;
`requestPasswordReset({ email, locale }, clientIp)`.

## Red run

Command: `pnpm exec vitest run` in `apps/web` (equals `pnpm --filter @archipelago/web test`).
Exit code 1. `Test Files 14 failed | 125 passed (139)`, `Tests 184 failed | 1768 passed (1952)`.
No failure comes from a syntax, import or setup error.

| Test file | Failed | Reason |
| --------- | ------ | ------ |
| `forgot-password-schema.spec.ts` | 31 | `not implemented` (stub) |
| `parse-password-reset-body.spec.ts` | 12 | `not implemented` (stub) |
| `password-reset-outcome.spec.ts` | 22 | `not implemented` (stub) |
| `request-password-reset.spec.ts` | 16 | `not implemented` (stub) |
| `route.spec.ts` (password-reset) | 15 | `not implemented` (stub) |
| `page.spec.tsx` (forgot-password) | 5 | `not implemented` (stub); `notFound` case: expected `NEXT_NOT_FOUND`, got `not implemented` |
| `use-password-reset-request.spec.tsx` | 11 | `not implemented` (stub) |
| `use-forgot-password-form.spec.tsx` | 23 | `not implemented` (stub) |
| `use-check-inbox.spec.tsx` | 15 | `not implemented` (stub) |
| `forgot-password.spec.tsx` | 22 | `not implemented` (stub) |
| `session-paths.spec.ts` | 1 | `/forgot-password` expected public/auth, got false (constants not yet changed) |
| `redirect-by-session.spec.ts` | 4 | cookie case: expected 307, got 200; no-cookie case: expected 200, got 307 |
| `proxy.spec.ts` | 4 | same, through the proxy |
| `button.spec.tsx` | 3 | `aria-disabled` missing (x2), button not focusable (native `disabled`) |

The other 125 files pass unchanged, including `register-schema.spec.ts`, `messages.spec.ts` and
`server-only.spec.ts`.

## Green on entry

New tests that pass today because they guard against over-eager implementations (reason each):

- `session-paths.spec.ts`: `/forgot-password/x` and `/Forgot-Password` are not public/auth paths. Exact-match lists already behave so.
- `button.spec.tsx`: `keepFocus` + `isLoading` keeps `aria-busy`, spinner and sr-only text (today's loading output); `keepFocus` alone adds no `aria-disabled` (the unknown prop is ignored).

Not covered by a new test, with reason: the visual look (`aria-disabled:*` classes, icon size, 360 px
wrap) and Tab order are not asserted in jsdom (no CSS); the `uk` strings are asserted through
the component and page specs; `messages.spec.ts` parity needs no new test. The hook/component specs
could not be proven against a working implementation yet, so fake-timer and focus cases may need
a test fix if they time out after IMPLEMENTATION (REVIEW `test_gap`).

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| `src/app/[locale]/(auth)/forgot-password/page.spec.tsx` | `4a3735b12ee8a0ee966c86f6a715b4f5e66a248f931992cdf5fb3399e5a56136` |
| `src/app/api/auth/password-reset/route.spec.ts` | `a44e9b9d22efa4c2c49cc22e97bcdc0aa8f85b493b45381a8dc92e7ec070470b` |
| `src/components/ui/button.spec.tsx` | `e69aa240057ad5d68b74540e384316fce9ab892b736bec879e61bc04582777ee` |
| `src/features/auth/components/forgot-password.spec.tsx` | `d1b735b8cd72a80214a4102c8b1562743e288437e336784cd13ba770f8c06359` |
| `src/features/auth/hooks/use-check-inbox.spec.tsx` | `c6bd3d67b7633f9670198b918fb7b54f916915eec5902fff4e69d3756e321944` |
| `src/features/auth/hooks/use-forgot-password-form.spec.tsx` | `1b6cbe4c7327162564566935ecb830f2a089f39632a957e2a6076d3ace1cac90` |
| `src/features/auth/hooks/use-password-reset-request.spec.tsx` | `e2e42f2289179ad062d1b4a757b6a03990735dd74cad1191f7f2eb5a54b089b2` |
| `src/features/auth/schemas/forgot-password-schema.spec.ts` | `0e0462f822e242beede7857be94b6d0a95330364ba9ae1aa04742e6075fedbe7` |
| `src/features/auth/utils/parse-password-reset-body.spec.ts` | `23a8d2833ff5b5c6ffb65f5ded10fe69b961885c763ef35c45fee80b234947eb` |
| `src/features/auth/utils/password-reset-outcome.spec.ts` | `edc2763842fd4ecbdf67f3d71c5d5da2a23d173a8c21125a24cf8fb48a831043` |
| `src/features/auth/utils/redirect-by-session.spec.ts` | `1d095a639f58f8985c458f7f2b30f8ce884a081213eede432e1a3430bcc792ca` |
| `src/features/auth/utils/session-paths.spec.ts` | `221843020e24dde9afe87d513e83dac29199ed737841db2d77019842c9e7937b` |
| `src/lib/api/request-password-reset.spec.ts` | `7563bcc4793192c85a6956752eb012aeb83cb0596043897c2a8645cc9fae0f25` |
| `src/proxy.spec.ts` | `7bec7dd2a18708487dc268c8b4ce1bb57d34c139486e7329f763d43dba1373a9` |
