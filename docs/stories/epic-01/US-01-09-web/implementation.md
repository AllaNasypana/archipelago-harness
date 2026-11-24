---
artifact_type: implementation_report
story: US-01-09-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-23T14:05:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-01/US-01-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-09-web/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-09-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-09-web/tests.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 28 }
  - { path: docs/stories/epic-01/US-01-09-api/spec.md, version: 1 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: a8b0ffeb452b }
feedback:
  - {
      at: 2026-11-23T13:49:45Z,
      from: REVIEW,
      key: implementation_issues,
      path: docs/stories/epic-01/US-01-09-web/review.md,
      version: 1,
    }
---

# US-01-09-web — Implementation

Paths relative to `apps/web/`.

## Changes

| File | Change | AC |
| ---- | ------ | -- |
| `src/features/auth/types.ts` | `ForgotPasswordValues`, `PasswordResetBody` (`z.infer` of `passwordResetBodySchema`), `PasswordResetFailure`, `PasswordResetOutcome` | AC-1, AC-3, AC-6, AC-7 |
| `src/features/auth/constants.ts` | `/forgot-password` in `PUBLIC_PATHS` and `AUTH_PATHS` | AC-7 |
| `src/features/auth/schemas/email-field.ts` (new), `register-schema.ts` | `emailField` extracted, same chain | AC-2 |
| `src/features/auth/schemas/forgot-password-schema.ts` | real schemas (stub replaced) | AC-2, AC-7 |
| `src/features/auth/utils/parse-password-reset-body.ts`, `password-reset-outcome.ts` | stubs replaced | AC-3, AC-6, AC-7 |
| `src/lib/api/request-password-reset.ts` | server-only adapter (stub replaced) | AC-7 |
| `src/components/ui/button.tsx` | `keepFocus` prop (`aria-disabled` instead of `disabled`) | AC-4, AC-5 |
| `src/features/auth/hooks/use-password-reset-request.ts`, `use-forgot-password-form.ts`, `use-check-inbox.ts` | stubs replaced | AC-1..AC-6 |
| `src/features/auth/hooks/use-forgot-password.ts` (new) | `email` / `isSent` state, heading focus | AC-1 |
| `src/features/auth/components/forgot-password.tsx`, `forgot-password-form.tsx` (new), `check-inbox.tsx` (new) | UI | AC-1..AC-6 |
| `src/app/[locale]/(auth)/forgot-password/page.tsx`, `src/app/api/auth/password-reset/route.ts` | stubs replaced | AC-1, AC-7 |
| `src/features/auth/index.ts` | export `ForgotPassword`, `parsePasswordResetBody` | AC-1, AC-7 |
| `src/features/i18n/messages/en.json`, `uk.json` | `auth.forgotPassword` (16 keys: 10 + 6 `inbox.*`) | AC-1..AC-6 |

All stubs listed in `tests.md` are removed. No test file was edited.

## Revision 2 (review v1 blocking findings)

- Finding 1: `utils/parse-password-reset-body.ts` no longer declares a hand-written
  `PasswordResetBody`; it imports `PasswordResetBody = z.infer<typeof passwordResetBodySchema>`
  from `features/auth/types.ts` (web-patterns §8; same pattern as `parse-sign-in-body.ts`).
- Finding 2: `hooks/use-forgot-password-form.ts` drops `UseForgotPasswordFormInput`; the input
  type is inlined in the signature, as in `use-sign-in-form.ts`.
- Finding 6: front matter `artifact_type`, `inputs` and the key count corrected.
- Non-blocking findings 3, 4, 5, 7 not addressed (out of the requested scope). No test file was
  touched; the `tests.md` hashes stay valid.

## Deviations from the plan

- `Button` renders `{' '}` between `children` and the sr-only loading span while `isLoading`. jsdom
  computes the accessible name without a space ("ResendLoading…"); the test expects
  "Resend Loading…". A whitespace-only text node in a flex container renders nothing, so the look
  is unchanged. It affects every loading `Button` (all suites stay green).
- `use-forgot-password-form.ts` focuses the field on mount through a captured element ref instead
  of `form.setFocus`: react-hook-form defers `setFocus` with `setTimeout`, and the spec asserts
  focus synchronously after render.
- `use-forgot-password-form.ts` has a `hasSent` ref that blocks submits after `204` (the spec
  "stays loading after 204 and sends nothing more"); same idea as `hasSucceeded` in sign-in.
- `postPasswordReset` takes `locale: string` (the spec passes a plain string).

## Green run

Revision 2, in `apps/web`:

- `pnpm lint`: exit 0, no findings.
- `pnpm typecheck` (`next typegen && tsc --noEmit`): exit 0.
- `pnpm test`: exit 0, `Test Files 139 passed (139)`, `Tests 1952 passed (1952)`.
- `npx prettier --check` on the three changed files: all formatted.
- `pnpm build`, `test:int`: not run (not required by plan D7 for this stage).

## Notes for review

- Open point 1 follow-up: `ResendVerification` and `LogOutButton` can migrate to `keepFocus`.
- Promote at HUMAN_ACCEPTANCE: web-patterns §2, §7, §10a (`keepFocus`).
- The `Button` whitespace node and the mount-focus approach above are worth a look.
