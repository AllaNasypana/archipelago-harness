---
artifact_type: implementation_report
story: US-01-08-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-11-23T13:30:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-01/US-01-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-08-web/spec.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-08-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-08-web/tests.md, version: 3 }
  - { path: docs/stories/epic-01/decisions.md, version: 27 }
  - { path: docs/stories/epic-01/US-01-14-api/spec.md, version: 1 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: d4d1abdbf8f9 }
---

# US-01-08-web — Implementation

Paths relative to `apps/web/`. All 8 stubs of `tests.md` are replaced. No test file was edited
(SHA-256 of all 21 files listed in tests.md v3 re-checked: all match). `next build` was not run (`apps/web/.next` untouched).

## Changes

| File | Change | AC |
| ---- | ------ | -- |
| `src/lib/api/get-account.ts` | exports `Account`; `email` required in `isAccountBody`; returns `{ fullName, email, emailVerified }` | AC-1 |
| `src/features/auth/utils/require-account.ts` | returns `Account \| null` with `email` | AC-1 |
| `src/features/auth/types.ts` | `ResendOutcome`; `VerifyEmailAction` gains `'account'` | AC-2, AC-3, AC-5 |
| `src/features/auth/constants.ts` | `RESEND_COOLDOWN_SECONDS`, `ACCOUNT_EMAIL_HEADING_ID` | AC-2, AC-3 |
| `src/features/auth/schemas/resend-verification-body-schema.ts` (new) | `z.enum(locales)` with `.catch(en)` | AC-6 |
| `src/features/auth/utils/parse-resend-verification-body.ts` | real implementation, rebuilds `{ locale }` | AC-6 |
| `src/features/auth/utils/resend-outcome.ts` | `toResendOutcome`, `toResendToast`; type moved to `types.ts` | AC-2, AC-3 |
| `src/features/auth/utils/verify-email-view.ts` | signed-in expired/invalid → `account` | AC-5 |
| `src/lib/api/request-verification-email.ts` | server-only adapter per plan row 9 | AC-6 |
| `src/features/auth/hooks/use-resend-verification.ts` | mutation, lock, countdown, toasts, 409 focus → refresh → info toast | AC-2, AC-3, AC-6 |
| `src/components/ui/error-toast.tsx` | `info` tone via one `TONES` map | AC-2 |
| `src/features/auth/components/resend-verification.tsx` | `aria-disabled` button (`aria-label` only while waiting), hint, `role="status"` | AC-2, AC-3 |
| `src/features/auth/components/account-email.tsx` | Email card, three states | AC-1, AC-4 |
| `src/features/auth/components/unverified-banner.tsx` | Go to Account link | AC-5 |
| `src/features/auth/components/verify-email.tsx` | `ACTION_LINKS` map | AC-5 |
| `src/app/[locale]/(protected)/account/page.tsx` | page + metadata | AC-1, AC-4 |
| `src/app/api/account/verification-email/route.ts` | `withSameOrigin` BFF route | AC-6 |
| `src/features/auth/index.ts` | exports `AccountEmail`, `parseResendVerificationBody` | AC-1, AC-6 |
| `src/features/i18n/messages/en.json`, `uk.json` | `account` namespace + 2 `goToAccount` keys (18 keys) | AC-1..AC-5 |

## Deviations from the plan

- **D-b** `ErrorToast` `TONES.destructive.icon` is `''` (plan: `undefined`) so `cn` gets a string.
- `RESEND_COOLDOWN_SECONDS` and `ACCOUNT_EMAIL_HEADING_ID` carry a one-line doc comment each.

## Green run

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | ok |
| `pnpm --filter @archipelago/web typecheck` | 0 | clean |
| `pnpm --filter @archipelago/web lint` | 0 | clean |
| `pnpm --filter @archipelago/web test` | 0 | `Test Files 129 passed (129)`, `Tests 1763 passed (1763)` |
| `pnpm --filter @archipelago/web test:int` (`archipelago_bff_test`, derived by `vitest.config.integration.ts`) | 0 | `7 files, 165 tests passed` (incl. `verification-email/route.int-spec.ts`) |
| SHA-256 of the 21 files in tests.md v3 | 0 | 21 checked, 0 mismatches |

Re-entry v3 (review F1): `resend-verification.tsx` set `aria-label` while pending, which hid the
`sr-only` "Loading…" from the accessible name. Condition is now `isWaiting` only; the former
deviation D-a is removed (code matches spec/plan). The 2 red tests are green.

Re-entry v2: tests.md v2 fixed the two `test_gap` defects of v1 (locale-aware toast region name;
banner tab order link then ×). No production code changed: the v1 code already satisfies them, so
the earlier 5 failures are gone and nothing else needed work. The dev database `archipelago` was
not touched.

## Notes for review

- Risk high: the route reuses `withSameOrigin`, `getLiveAccessToken`, `sessionFailureResponse`
  unchanged; no cookie or `bff` session code added; adapter never logs.
- `already_verified` focuses the heading, calls `router.refresh()`, then `showErrorToast` directly
  (the toast survives the unmount); lock stays set. `session_ended` keeps the lock too.
- Manual 360 px / keyboard-only check on `/en/account`, `/uk/account` was not run (no browser in
  this stage); layout is `flex-wrap`, `break-all` address, `w-full sm:w-auto` button.
- `pnpm exec prettier --check src` lists 7 files, all pre-existing and untouched by this story.
- Promotion candidates (spec Open points 1, 2): `info` tone for notices and the
  `showErrorToast`-directly rule before a refresh (web-patterns §7).
