---
artifact_type: implementation_report
story: US-01-07-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-22T21:40:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-01/US-01-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-07-web/spec.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-07-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-07-web/tests.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 26 }
  - { path: docs/stories/epic-01/US-01-13-api/spec.md, version: 1 }
  - { path: docs/design/README.md, commit: not-checked }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: bdfa978c62d1 }
---

# US-01-07-web: Implementation

Result: `PASS`. All plan changes are implemented; against tests v2 all 1582 unit and 157 integration
tests pass, lint and typecheck are clean. The two v1 `test_gap` items were fixed in tests v2 (no code change).

## Changes

Paths under `apps/web/src/`. Plan row numbers in brackets.

| File | Change | AC |
| ---- | ------ | -- |
| `lib/auth/constants.ts` [1] | `UNVERIFIED_BANNER_COOKIE` | AC-2, AC-5 |
| `lib/auth/unverified-banner-cookie.ts` [2] | stub replaced: `setBannerDismissed` (no `maxAge`), `clearBannerDismissed` (only when the cookie is present, P1), `isBannerDismissed` | AC-2, AC-5, AC-6 |
| `lib/auth/session.ts` [3] | `getSessionState`; `clearBannerDismissed` in `createSession` (after the session cookie), `endSession` and `signOutSession` `finally` (before the session clear) | AC-5, AC-6 |
| `lib/api/errors.ts`, `lib/api/live-access-token.ts` [4, 5] | `sessionMissingFailure`, `sessionExpiredFailure` exported; private copies removed | AC-6 |
| `features/auth/utils/require-account.ts` [6] | returns `emailVerified` | AC-1, AC-3 |
| `features/auth/utils/is-unverified-banner-shown.ts` [7] | pure decision | AC-1..3 |
| `features/auth/hooks/use-unverified-banner.ts` [8] | optimistic hide, lock, mutation, restore + toast + focus, session-ended redirect | AC-2, AC-4, AC-7 |
| `features/auth/components/unverified-banner.tsx` [9] | markup per spec Design; `type="button"` added (the shared `Button` has no default type) | AC-1, AC-2, AC-4 |
| `features/auth/components/unverified-banner-gate.tsx` [10], `features/auth/index.ts` [11] | server gate, export | AC-1..3 |
| `features/i18n/messages/en.json`, `uk.json` [12] | `auth.unverifiedBanner.{title,text,dismiss}` | AC-1, AC-4 |
| `app/[locale]/(protected)/dashboard/page.tsx` [13] | `h1 tabIndex={-1}`, gate last | AC-1, AC-3, AC-4 |
| `app/api/auth/dismiss-unverified-banner/route.ts` [14] | `POST`: 403 / 401 / 204 / 500 as planned | AC-6, AC-7 |

`styles/theme.spec.ts` [15] was already changed by TEST_FIRST. Next.js docs cited by the plan (P6) were
followed as written; no new API used. The `h1` focus outline was not checked in a browser (jsdom).

## Deviations from the plan

- `focus` after restore: a ref flag consumed by an effect on `isDismissed`, because the lint rule
  `react-hooks/set-state-in-effect` rejects a state flag reset in the effect. Same behavior.
- `type="button"` on the dismiss button (test requires it).

## Green run

From `apps/web`, DB up (`pnpm db:up`):

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm lint` | 0 | no errors |
| `pnpm typecheck` | 0 | clean |
| `pnpm test` | 0 | 121 files, 1582 passed |
| `pnpm test:int` | 0 | 6 files, 157 passed |
| `pnpm build` | not run | a `next dev` server is listening on :3000 and shares `apps/web/.next`; run the build after stopping it. After any build, restart dev: `rm -rf apps/web/.next`, then `next dev` |

All 14 test file SHA-256 values match `tests.md` v2 (none edited by IMPLEMENTATION). `live-access-token.spec.ts` and
the exact-write specs listed in plan Impact pass unchanged.

## Notes for review

- Cookie `Secure` follows `NODE_ENV === 'production'` (spec), unlike the always-`Secure` session cookie.
- `use-unverified-banner.ts` imports `useErrorToast` and `useSessionEndedRedirect` by direct path.
- Not run: `pnpm build` (dev server on :3000, see Green run).
