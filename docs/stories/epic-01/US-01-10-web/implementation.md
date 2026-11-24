---
artifact_type: implementation
story: US-01-10-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-11-23T20:20:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-01/US-01-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-10-web/spec.md, version: 3 }
  - { path: docs/stories/epic-01/US-01-10-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-10-web/tests.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 29 }
  - { path: docs/stories/epic-01/US-01-10-api/spec.md, version: 1 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 56491240d762 }
feedback:
  - {
      at: 2026-11-23T18:11:50Z,
      from: REVIEW,
      key: implementation_issues,
      path: docs/stories/epic-01/US-01-10-web/review.md,
      version: 1,
    }
---

# US-01-10-web — Implementation

Paths relative to `apps/web/`; `fa/` = `src/features/auth/`.

## Changes

| File | Change | AC |
| ---- | ------ | -- |
| `fa/schemas/password-fields.ts` | new: `passwordField`, `passwordConfirmationField`, `isConfirmed`, `confirmationParams` moved verbatim from `register-schema.ts` (#1) | AC-1 |
| `fa/schemas/register-schema.ts` | imports the four exports (#2); its spec is untouched and green | AC-1 |
| `fa/schemas/confirm-password-reset-schema.ts` | stub replaced: form schema and body schema (`.extend` before `.refine`, token 1..1024 UTF-16 units, untrimmed) (#3) | AC-1, AC-6 |
| `fa/schemas/token-query-schema.ts` | stub deleted, `git mv` of `verify-email-query-schema.ts`, `tokenQuerySchema` (#4) | AC-3 |
| `fa/hooks/use-verify-email.ts` | imports `tokenQuerySchema` (#6) | - |
| `fa/schemas/login-query-schema.ts` | `password-updated` flag (#7) | AC-2 |
| `fa/types.ts` | `TokenQuery`, `ConfirmPasswordReset*` (inferred from the schemas), `ConfirmPasswordResetFieldErrors`, `ConfirmPasswordResetLinkFailure` (review F1), `ResetPasswordView`, `LoginNoticeKind` (#8) | AC-1..AC-4, AC-6 |
| `fa/constants.ts` | `/reset-password` in `PUBLIC_PATHS` only (#9) | AC-5 |
| `fa/utils/confirm-password-reset-outcome.ts` | stub replaced (#10) | AC-1, AC-3, AC-4 |
| `fa/utils/parse-confirm-password-reset-body.ts` | stub replaced, D3 precedence (#11) | AC-6 |
| `fa/utils/password-updated-path.ts` | stub replaced (#12) | AC-2 |
| `fa/hooks/use-login-notice.ts` | `git mv` of `use-signed-out-notice.ts`, returns the kind (#13) | AC-2 |
| `fa/hooks/use-reset-password.ts` | new: token, view, heading focus after an answer, `replaceState` (#14) | AC-3 |
| `fa/hooks/use-reset-password-form.ts` | stub replaced (#15), signature `{ token, onLinkFailure }` | AC-1, AC-2, AC-4 |
| `fa/components/reset-password-form.tsx` | new (#16) | AC-1, AC-4 |
| `fa/components/reset-password.tsx` | stub replaced (#17) | AC-1, AC-3 |
| `fa/components/login-notice.tsx` | stub deleted, `git mv` of `signed-out-notice.tsx` (#18) | AC-2 |
| `fa/index.ts` | `LoginNotice`, `ResetPassword`, `parseConfirmPasswordResetBody` (#20) | AC-2, AC-6 |
| `src/features/i18n/messages/en.json`, `uk.json` | 13 keys each (#21) | AC-1..AC-4 |
| `src/app/[locale]/(auth)/login/page.tsx` | renders `LoginNotice` (#22) | AC-2 |
| `src/app/[locale]/(public)/reset-password/page.tsx` | stub replaced (#24) | AC-1, AC-5 |
| `next.config.ts` | `Referrer-Policy: no-referrer` rule for `/:locale/reset-password` (#25) | AC-5 |
| `src/lib/api/confirm-password-reset.ts` | stub replaced (#26); `invalidResetLink` unchanged | AC-3, AC-6 |
| `src/app/api/auth/password-reset/confirm/route.ts` | stub replaced, wrapped in `withSameOrigin` (#27) | AC-2, AC-3, AC-6, AC-7 |

## Deviations from the plan

- `use-reset-password.ts` file name and role as the spec names them; plan #14 matches. No other deviation.
- `ConfirmPasswordResetFieldErrors` added to `types.ts` (a named type used by two types and the outcome util). Not in the plan; no behaviour.
- Review F1 (v3): `ConfirmPasswordResetLinkFailure = Extract<ConfirmPasswordResetFailure['kind'], 'link_expired' | 'link_invalid'>` added to `types.ts` and used in `use-reset-password.ts` (replaces the local `LinkFailureKind`), `use-reset-password-form.ts` (replaces the template-literal `Extract`) and `reset-password-form.tsx` (replaces `Parameters<…>`). Type-only; no behaviour or test change.

## Green run

Environment: local, Prisma client generated. v3 re-run after the F1 type-only fix (client-side files only, so `test:int` and `build` were not re-run; their rows are from v2).

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm --filter @archipelago/web lint` | 0 | clean |
| `pnpm --filter @archipelago/web typecheck` | 0 | clean |
| `pnpm --filter @archipelago/web test` | 0 | 148 files, 2160 passed, 0 failed |
| `pnpm --filter @archipelago/web test:int` | 0 | v2: 8 files, 175 passed (includes the 10 `route.int-spec.ts` cases); not re-run in v3 |
| `pnpm --filter @archipelago/web build` | 0 | v2: `/[locale]/reset-password` prerenders (en, uk), `/api/auth/password-reset/confirm` listed; not re-run in v3 |

The two earlier failures (`confirm-password-reset-schema.spec.ts`, missing-password vectors) are fixed by the corrected test input in tests.md v2; the schemas followed the spec and needed no change. The earlier `test_gap` is closed.

One first `test` run, started in parallel with lint and typecheck, ended with 16 unhandled errors (1794 passed, exit 1) under load. Two later full runs, including the one in the table, were clean (2160 passed, 0 errors). Treated as load-related flakiness; not reproduced.

## Notes for review

- Route: on `204`, `signOutSession()` runs in `try/catch` (throw = `null`), then `signOut(refreshToken)` only if non-null, then `204` (AC-7). Any failure before that touches nothing.
- Success navigation is `router.replace` as the spec says (plan N3 stays open for the manual check).
- Manual checks left for REVIEW: sign in, open a reset link, submit, Login with notice (not Dashboard); same without a session.
- `README.md` was not touched.
