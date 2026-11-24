---
artifact_type: implementation_report
story: US-01-05-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-11-18T13:45:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-01/US-01-05-web/spec.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-05-web/plan.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-05-web/tests.md, version: 3 }
---

# US-01-05-web — Implementation

Result: `PASS`. Re-entry v3 on plan v2 / tests v3 (REVIEW `plan_gap` F1, F2). Only plan rows 2a and 9 changed in this run; no other file was touched.

## Changes

Paths relative to `apps/web/`. Plan row numbers in brackets.

| File | Change | AC |
| ---- | ------ | -- |
| `src/features/i18n/messages/en.json`, `uk.json` | `appShell.logOut`, `auth.signIn.signedOut` [1] | AC-1, AC-7 |
| `src/features/i18n/utils/app-shell-messages.spec.ts` | Existing exact-match spec gets `logOut` in en/uk (not a TEST_FIRST file) | AC-1 |
| `src/features/auth/constants.ts` | `SIGNED_OUT_CHANNEL`, `SIGNED_OUT_MESSAGE` [2] | AC-2, AC-6 |
| `src/features/auth/utils/signed-out-path.ts` | stub replaced [3] | AC-2, AC-6 |
| `src/features/auth/schemas/login-query-schema.ts` | Zod schema, stub replaced [4] | AC-7 |
| `src/lib/db/session-repository.ts` | `deleteLockedSession` [5] | AC-2, AC-3 |
| `src/lib/auth/session.ts` | `signOutSession` [6] | AC-2, AC-3, AC-4 |
| `src/lib/api/sign-out.ts` | `void` fail-closed adapter [7] | AC-2, AC-4 |
| `src/app/api/auth/sign-out/route.ts` | `POST` with `withSameOrigin` [8] | AC-2, AC-4 |
| `src/features/auth/types.ts` | `LogOutOutcome` moved here, next to `SignInOutcome` [2a, v3, F1] | AC-2, AC-4, AC-5 |
| `src/features/auth/hooks/use-log-out.ts` | `useMutation({ mutationFn: postSignOut })` + `isLocked` ref; `isPending = mutation.isPending \|\| mutation.data === 'signed-out'`; no `useState`; type-only import of `LogOutOutcome` [9, v3, F2/D8] | AC-2, AC-4, AC-5 |
| `src/features/auth/hooks/use-signed-out-listener.ts`, `use-signed-out-notice.ts` | [10, 11] | AC-6, AC-7 |
| `src/features/auth/components/log-out-button.tsx`, `signed-out-listener.tsx`, `signed-out-notice.tsx` | [12-14] | AC-1, AC-5, AC-6, AC-7 |
| `src/components/layout/profile-menu.tsx` | `logOut` slot after a divider [15] | AC-1 |
| `src/features/auth/components/shell-profile.tsx`, `src/features/auth/index.ts` | pass `LogOutButton`; exports [16, 17] | AC-1, AC-6, AC-7 |
| `src/app/[locale]/(protected)/layout.tsx`, `(onboarding)/layout.tsx`, `(auth)/login/page.tsx` | listener, fallback slot, notice in Suspense [18-20] | AC-1, AC-6, AC-7 |

All stubs from `tests.md` are replaced. Row 21 (`theme.spec.ts`) was already done by TEST_FIRST.

## Deviations from the plan

- None for plan v2. (v1/v2 deviation, `useState` instead of `useMutation`, is removed: the hook now follows D8.)
- `app-shell-messages.spec.ts` is now listed in `tests.md` v3 (F4) and hash-checked.

## Green run

From `apps/web` (re-run on plan v2 / tests v3):

- `pnpm lint` exit 0; `pnpm typecheck` exit 0.
- `pnpm test`: exit 0. Test Files 87 passed; Tests 976 passed.
- `pnpm test:int`: exit 0. Test Files 5 passed; Tests 114 passed (sign-out route int-spec and the AC-3 lock tests included).
- `pnpm build`: exit 0 (`/api/auth/sign-out` listed).
- All 18 test files in `tests.md` v3 match their recorded SHA-256 (`shasum -a 256 -c`, 0 mismatches).
- Local PostgreSQL was up.

## Resolved test_gap

Earlier (v2) re-entry: v1 reported `log-out-button.spec.tsx` > "keeps exactly one toast after a second failure" as wrong
(sonner removes the dismissed `<li>` after its exit animation). TEST_FIRST wrapped the DOM assertion
in `waitFor` (tests.md v2); it now passes against the unchanged hook.

## Notes for review

- D3: `aria-disabled` + `aria-busy` + synchronous ref lock; no native `disabled`.
- `signOut` returns `void` on purpose (C7); promote candidate per plan.
- Manual browser check (focus while pending, two tabs landing on their own locale login) was not run.
- `prettier --check` still reports 16 pre-existing files outside this story (generated Prisma and untouched specs); not changed.
