---
artifact_type: review
story: US-01-09-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-23T16:10:00Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-01/US-01-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-09-web/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-09-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-09-web/tests.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-09-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-09-api/spec.md, version: 1 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: a8b0ffeb452b }
---

# US-01-09-web — Review

Diff: `git diff f1671dd` plus the untracked files (story base commit). Paths are relative to
`apps/web/` unless they start with `docs/`. `README.md`'s uncommitted line is not part of this story.

## Verdict

PASS: both v1 blocking findings are resolved, every check passes, every AC is covered by a
passing test, and the test files still match the `tests.md` hashes.

## Checks

Run 2 (after IMPLEMENTATION v2):

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | PostgreSQL + Mailpit up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | client generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | client generated (AGENTS.md §6, plan Checks) |
| `pnpm turbo run lint typecheck test build --force` | 0 | `Tasks: 12 successful, 12 total`, no cache. web lint and typecheck are clean. web `Test Files 139 passed (139)`, `Tests 1952 passed (1952)`; api `Test Files 58 passed (58)`, `Tests 898 passed (898)`. The web build lists `/[locale]/forgot-password` (`○ /en/forgot-password`, `○ /uk/forgot-password`). The same 2 Turbopack `BroadcastChannel` warnings as run 1 come from `use-signed-out-listener.ts` and `use-log-out.ts`, which earlier stories added. |
| `pnpm --filter @archipelago/api test:e2e` | — | not run: this check is for api stories, and this is a web story |
| `pnpm --filter @archipelago/web test:int` | — | not run: plan D7 (no `bff` table, session or cookie) |
| `shasum -a 256 -c` of the 14 test files in `tests.md` | 0 | all 14 `OK` |
| `git diff --stat f1671dd -- packages apps/api` | 0 | empty: no contract change |
| grep of non-spec `.ts/.tsx` files in the diff (except `types.ts`) for `type`/`interface` declarations | — | only `ForgotPasswordPageProps`, `CheckInboxProps`, `ForgotPasswordFormProps` and the existing `ButtonProps`, all allowed by §8 |

Run 1 (v1, before the fixes) also passed every check. Its targeted vitest run and its grep for
storage, logging and `'use client'` barrel imports had no hits. Run 2 did not repeat the targeted
greps: the v2 diff only touches `types.ts`, `parse-password-reset-body.ts` and
`use-forgot-password-form.ts`.

## AC coverage

Spec AC numbering. Story AC mapping per plan F5: 1→1, 2→2+3, 3→5+6, 4→4, 5→7.

| AC | Test | Passing |
| -- | ---- | ------- |
| AC-1 | `components/forgot-password.spec.tsx` "Check Your Inbox (AC-1)": en/uk text, heading focus, one `h1`, same text for any email, trimmed echo, no URL or storage leak, fresh render empty, "Use a different email" keeps the email and focuses the field. `hooks/use-forgot-password-form.spec.tsx` success. `use-password-reset-request.spec.tsx`. `forgot-password/page.spec.tsx` | yes |
| AC-2 | `schemas/forgot-password-schema.spec.ts` iterates `emailVectors.accept` / `.reject` imported from `@archipelago/shared/validation-vectors` (ADR-004, no copied cases), plus 254/255 and `is_string`. `register-schema.spec.ts` unchanged and green. Component and hook validation specs | yes |
| AC-3 | `utils/password-reset-outcome.spec.ts`; `use-forgot-password-form.spec.tsx` failures (500, network, unreadable body, 429 countdown and constant name, missing or invalid `Retry-After`, focus before toast); `forgot-password.spec.tsx` submit failures | yes |
| AC-4 | `use-forgot-password-form.spec.tsx` and `use-check-inbox.spec.tsx` submit guard (two calls in one tick send one, lock released); `forgot-password.spec.tsx` pending submit and pending Resend; `components/ui/button.spec.tsx` `keepFocus` | yes |
| AC-5 | `use-check-inbox.spec.tsx` countdown (60 on mount, nothing sent early, same email after 60 s, info toast, restart at 60); `forgot-password.spec.tsx` Resend | yes |
| AC-6 | `use-check-inbox.spec.tsx` failures (429 + 45, missing or invalid header, 500, network, 400 → destructive, Resend enabled); `forgot-password.spec.tsx` "keeps Check Your Inbox after %s (AC-6)" | yes |
| AC-7 | `session-paths.spec.ts`, `redirect-by-session.spec.ts`, `proxy.spec.ts`, `parse-password-reset-body.spec.ts`, `lib/api/request-password-reset.spec.ts`, `app/api/auth/password-reset/route.spec.ts` (origin, rebuilt body, `X-Client-Ip` only from `X-Forwarded-For`, no cookie, no echo, no logging), `server-only.spec.ts` | yes |

## Findings

File:line values are from v1. v2 adds no findings: the three changed files add no logic, and
the `PasswordResetBody` change leaves the type the same shape (the `locale` enum still comes
from the schema).

| # | Severity | Status (v2) | Part | File:line | Finding | Fix |
| - | -------- | ----------- | ---- | --------- | ------- | --- |
| 1 | blocking (v1) | **resolved**: `PasswordResetBody = z.infer<typeof passwordResetBodySchema>` now lives in `types.ts:73`, and `parse-password-reset-body.ts:3` imports it | Readability (web-patterns §8 "File roles"; web code principles: types from `z.infer`) | `src/features/auth/utils/parse-password-reset-body.ts:6` | `type PasswordResetBody = { email: string; locale: 'en' \| 'uk' }` is a type in a util file. It also hand-writes what `passwordResetBodySchema` already infers, and hardcodes the locale list instead of using `Locale`. The precedent `parse-sign-in-body.ts` takes `SignInValues` from `types.ts`. | Add `export type PasswordResetBody = z.infer<typeof passwordResetBodySchema>;` to `features/auth/types.ts` and import it here. No test file changes, so the `tests.md` hashes stay valid. |
| 2 | blocking (v1) | **resolved**: the input type is inlined in the `useForgotPasswordForm` signature (`use-forgot-password-form.ts:17-23`), as in `use-sign-in-form.ts` | Readability (web-patterns §8 "File roles") | `src/features/auth/hooks/use-forgot-password-form.ts:17` | `type UseForgotPasswordFormInput` is a named type in a hook file, not `<Component>Props`. It has the same shape as `ForgotPasswordFormProps` (`forgot-password-form.tsx:9`). | Either inline it in the signature as `use-sign-in-form.ts` does (`{ initialEmail, onSent }: { initialEmail: string; onSent: (email: string) => void }`), or move one shared type to `types.ts` and use it in both places. No test file changes. |
| 3 | non-blocking | still open (accepted, non-blocking) | Correctness (scope of a shared primitive) | `src/components/ui/button.tsx:40` | `{isLoading ? ' ' : null}` changes the accessible name of every loading `Button` in the app ("Sign In Loading…" instead of "Sign InLoading…"). The plan did not include this (implementation.md "Deviations"). It is justified and every suite is green, and a whitespace-only flex child renders nothing. | Optional: put the space inside the `sr-only` span (`{' '}{messages.common.loading}` in the span), so the change lives in one node. Otherwise accept as is. |
| 4 | non-blocking | still open (follow-up) | Readability (DRY) | `src/features/auth/hooks/use-forgot-password-form.ts:15`, `:40-53` | `nextMacrotask` and the clear-on-change `register` wrapper now each exist three times (sign-in, register, forgot-password). | Follow-up: extract both into one hook or util in `features/auth`. Not in this story's scope. |
| 5 | non-blocking | still open (optional) | Readability (consistency) | `src/features/auth/components/check-inbox.tsx:26` | The form hook returns a ready `submitLabel`, but Check Your Inbox builds the Resend label with `formatMessage` in JSX. Both are fine on their own; the two views just do it differently. | Optional: have `useCheckInbox` return `resendLabel` / `resendName` like the form hook. |
| 6 | non-blocking | **resolved**: implementation.md v2 has `artifact_type: implementation_report`, complete `inputs` and "16 keys" | Workflow artifact | `docs/stories/epic-01/US-01-09-web/implementation.md:2-13` | Front matter `artifact_type: implementation` should be the registry key `implementation_report`. `inputs` leaves out the story, `dependency_spec` and the three rules files. The report says "15 keys", but 16 shipped (10 + 6 `inbox.*`). The 16 match spec "Strings" exactly, so the code is correct and only the count is wrong. | Fix in the IMPLEMENTATION revision. |
| 7 | non-blocking | still open (optional) | Correctness (edge) | `src/features/auth/hooks/use-forgot-password-form.ts:65` | A BFF `validation_failed` with `fieldErrors.email: []` reaches `setError` with an `undefined` message, so the field shows no text and no toast appears. The BFF never sends an empty array (`parsePasswordResetBody` and `apiFailure` always add a code), so this cannot happen today. | Optional: let `toPasswordResetFailure` treat an empty array as `unexpected`. |

Reviewed with no finding:

- **Boundaries.** The BFF route is `withSameOrigin`, anonymous (no session read, no cookie) and rebuilds `{ email, locale }` from the parsed body. `X-Client-Ip` comes only from `clientIpFrom`. The adapter is `server-only`, uses type-only imports from `@archipelago/api-client` with `satisfies RequestPasswordResetData['url']`, `cache: 'no-store'` and `AbortSignal.timeout`, and never throws or logs. The client maps by `code` only.
- **Security.** The email stays in React state only; nothing is logged; no token or session ID is touched. The response is the same for any email (RESET-AC-01).
- **Contract vs dependency spec.** `204`, `400 validation_failed` + `fieldErrors.email`, `429 rate_limited` + `Retry-After`, and the rest → `500 unexpected` match US-01-09-api "Errors" and ADR-008.
- **Framework.** Every doc path cited in plan D1 exists under `node_modules/next/dist/docs/`. `params` is awaited as a Promise. `generateMetadata` returns only `title`, none of the deprecated fields.
- **Styles.** Tokens only (`bg-primary-soft text-primary`, `status-icon`, `page-title`, `page-subtitle`, `link`); no raw hex, no `style={{}}`, no copied class set. F3 puts the header markup in one place.
- **Strings.** `en` and `uk` match spec "Strings" key for key; the parity test is green.
- **Scope.** Only `apps/web` and this story's docs changed. `ResendVerification` and `LogOutButton` are not migrated (plan Impact, Open point 1).

## Promote

Apply at HUMAN_ACCEPTANCE (findings 1 and 2 are fixed):

- `P1` — `apps/web/docs/web-patterns.md` §2, the `PUBLIC_PATHS` bullet: in the list
  `` `/`, `/login`, `/register`, `/session-expired`, `/terms`, `/privacy`, `/verify-email` ``
  append `` , `/forgot-password` ``. After the `/session-expired` bullet, insert:
  `` - `/forgot-password` is in both `PUBLIC_PATHS` and `AUTH_PATHS`: it renders without a session cookie, and a request with one is sent to Dashboard. (US-01-09-web, D-01-13) ``
- `P2` — `apps/web/docs/web-patterns.md` §10a, replace the sentence
  `A third use moves the pattern into `Button` (e.g. a `keepFocus` option).` with:
  `` From the third use on (Check Your Inbox Resend, US-01-09-web), the pattern is `Button keepFocus`: with `disabled` or `isLoading`, it sets `aria-disabled="true"` instead of the native `disabled`, adds `aria-disabled:pointer-events-none aria-disabled:opacity-50`, and keeps `aria-busy`, the spinner and the `sr-only` `common.loading` text. The caller still guards the click with its synchronous `useRef` lock and sets a constant `aria-label` only while a countdown runs. New non-form action buttons that must keep focus use `keepFocus` instead of hand-rolling the attributes. ``
- `P3` — `apps/web/docs/web-patterns.md` §10a, after the paragraph that starts "Zod messages are the api's field error codes", insert:
  `` The D-01-11 email rule has one home: `emailField` in `features/auth/schemas/email-field.ts` (`trim`, `EMAIL_PATTERN` → `is_email`, ≤ 254 UTF-16 units → `max_length`, non-string → `is_string`). Every schema with an email field imports it, and its specs iterate `emailVectors` (ADR-004). (US-01-09-web) ``
- `P4` — `apps/web/docs/web-patterns.md` §7, `lib/api` layout bullet, after
  `` an unreadable `201` into `500 session_not_established`, and adds `fieldErrors: { email: ['email_already_registered'] }` to the `409`. `` insert:
  `` An anonymous call needs no session (`lib/api/request-password-reset.ts`, `POST /api/auth/password-reset`). Its route is still `withSameOrigin`, rebuilds the body from the parsed fields, forwards `X-Client-Ip` and answers `204` or `bffErrorResponse(result)`. (US-01-09-web) ``

## For the human

- **Where to look in the diff:** `components/ui/button.tsx` (the `keepFocus` branch and the new
  whitespace node, which changes every loading button's accessible name), and
  `use-forgot-password-form.ts` (a `hasSent` ref and an element-ref mount focus instead of
  `form.setFocus`, both noted as deviations in implementation.md).
- **Earlier violations of the same §8 rule (not blocking here):** `DismissOutcome` in
  `hooks/use-unverified-banner.ts:9` and `FieldErrors` in `utils/sign-in-failure.ts:5` are types
  outside `types.ts` from earlier stories. A small cleanup story could move them.
- **Follow-ups:** migrate `ResendVerification` and `LogOutButton` to `Button keepFocus` (spec Open
  point 1). Extract `nextMacrotask` and the clear-on-change `register` wrapper (finding 4).
- **Residual risk:** the 60 s Resend countdown runs on the client and only mirrors the api cooldown
  (D-01-33). "Use a different email" followed by a quick resubmit can hit a `429`, which shows the
  warning toast as specified.
- **Build warnings:** the two Turbopack Edge `BroadcastChannel` warnings come from earlier stories
  (`proxy.ts` imports the whole `features/auth` barrel). Worth an epic-level look, but not caused by
  this story.
