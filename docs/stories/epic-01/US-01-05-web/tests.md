---
artifact_type: test_report
story: US-01-05-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-11-18T13:30:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-01/US-01-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-05-web/spec.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-05-web/plan.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-05-api/spec.md, version: 1 }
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
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 2f4ec3030619 }
feedback:
  - at: 2026-11-18T15:40:00Z
    from: REVIEW
    key: plan_gap
    artifacts:
      - { path: docs/stories/epic-01/US-01-05-web/plan.md, version: 2 }
    blocking_issues:
      - "F1/F2: plan v2 keeps useMutation (D8); pending-state assertions must wait, one test must pin the mutation; app-shell-messages.spec.ts must be tracked."
  - at: 2026-11-18T13:22:09Z
    from: IMPLEMENTATION
    key: test_gap
    artifacts:
      - { path: docs/stories/epic-01/US-01-05-web/implementation.md, version: 1 }
    blocking_issues:
      - "log-out-button.spec.tsx 'keeps exactly one toast after a second failure' asserts the DOM holds one toast right after dismissal; sonner removes the dismissed <li> only after its ~200 ms exit animation."
---

# US-01-05-web — Tests

## Feedback addressed

| Finding (IMPLEMENTATION v1, `test_gap`) | Change |
| --------------------------------------- | ------ |
| "keeps exactly one toast after a second failure" checks the DOM before sonner removes the dismissed `<li>` | The final DOM assertion is now wrapped in `waitFor`, so it waits for the exit animation to remove the dismissed toast. Intent kept (AC-5: one toast per failed attempt): `toast.getToasts()` must be 1 **and** the region must end with exactly one `UNEXPECTED` text. Mutation check: with the hook's `dismissErrorToast` line removed, the test fails (`expected [...] to have a length of 1 but got 2`); hook restored byte-identical (SHA-256 checked). No other test changed. |

## Plan v2 changes (v3)

| Plan v2 item | Change |
| ------------ | ------ |
| D8 / F2: pending state flips one macrotask after the click | `use-log-out.spec.tsx`: the `isPending === true` assertions in "stays pending after signed out and sends nothing more" and "sends one request for two synchronous calls" are wrapped in `waitFor`. `log-out-button.spec.tsx`: `aria-disabled` / `aria-busy` in "is aria-disabled and busy..." and `aria-disabled` in "stays aria-disabled after a 204..." are wrapped in `waitFor`. Focus, label, no-native-`disabled`, fetch-count, toast and navigation assertions unchanged. |
| D8: pin `useMutation` | New `use-log-out.spec.tsx` case "runs the request as a TanStack mutation (AC-5)": `renderLogOut` also returns its `QueryClient`; while `fetch` is pending, `client.isMutating()` is awaited to be `1`. Red: the `useState` hook leaves it at `0`. |
| F4 | `src/features/i18n/utils/app-shell-messages.spec.ts` (modified, AC-1): `logOut` in the en and uk `appShell` key expectations. Edit already in the working tree; unit. Hashed below. |

All paths are relative to `apps/web/`. Unit specs: `pnpm --filter @archipelago/web test`.
Integration specs: `pnpm --filter @archipelago/web test:int` (local PostgreSQL, `archipelago_bff_test`).
Network boundary only is mocked (`fetch`, `next/headers`, `BroadcastChannel`, `window.location`,
the error-toast module in the hook spec). No shared validation vectors (plan: Log out has no field; ADR-004 n/a).

## Tests

| AC | Test file | Test name (abridged) | Level |
| -- | --------- | -------------------- | ----- |
| AC-1 | `src/components/layout/profile-menu.spec.tsx` (modified) | slot is the only interactive item; header, divider, slot order; Tab reaches the slot; Escape from the slot; slot renders with `fullName = null` | component |
| AC-1 | `src/features/auth/components/log-out-button.spec.tsx` | name en/uk, hidden icon, `type=button`; destructive / underline / focus-ring, no `hover:bg-*`; Enter and Space activate with one fetch | component |
| AC-1 | `src/features/auth/components/shell-profile.spec.tsx` (modified) | `logOut` element of type `LogOutButton` on the account path and the `null` path | unit |
| AC-1 | `src/app/[locale]/(protected)/layout.spec.tsx` (modified) | Suspense fallback `ProfileMenu` has `fullName` null and a `LogOutButton` | unit |
| AC-1, AC-7 | `src/styles/theme.spec.ts` (modified) | pair `foreground` / `success-soft` >= 4.5 (see Green on entry) | unit |
| AC-2 | `src/app/api/auth/sign-out/route.int-spec.ts` | 204 empty body, row deleted, cookie cleared with every attribute, one NestJS call with `{ refreshToken }`; request body ignored; no credential in the response | route handler (int) |
| AC-2 | `src/lib/api/sign-out.spec.ts` | URL, method, content type, exact body, no `Authorization` / `X-Client-Ip` / cookie, `no-store`, abort signal, resolves `undefined` | unit |
| AC-2 | `src/lib/auth/session.spec.ts` (modified) | `signOutSession` deletes by SHA-256 of the cookie, returns the token, clears the cookie; no row returns `null` and clears | unit |
| AC-2 | `src/features/auth/hooks/use-log-out.spec.tsx` | one POST `/api/auth/sign-out`; order post, close, replace; en and uk targets; no `BroadcastChannel` still replaces | unit (hook) |
| AC-2 | `src/features/auth/utils/signed-out-path.spec.ts` | en and uk paths | unit |
| AC-3 | `src/lib/auth/session.int-spec.ts` (modified) | logout waits for an in-flight renewal and returns the rotated token (`REFRESH-NEW`), 0 rows, cookie cleared; a late renewal returns `null` without calling `renew`; `getLiveAccessToken` gives `session_expired` without calling the api; lapsed row deleted and its token returned; no cookie / unknown hash returns `null` | integration |
| AC-4 | `src/app/api/auth/sign-out/route.int-spec.ts` | `it.each` NestJS 400, 500, timeout, network error give 204 + 0 rows + cookie cleared; no cookie / malformed cookie give 204, no api call, other rows kept; repository failure gives 500 `{ code: 'unexpected' }`, cookie cleared, no api call; foreign / missing Origin give 403 `origin_not_allowed`, row kept, no `Set-Cookie`, no api call | route handler (int) |
| AC-4 | `src/lib/api/sign-out.spec.ts` | network error, abort, 500, 400 resolve; one call, no retry | unit |
| AC-4 | `src/lib/auth/session.spec.ts` (modified) | no cookie / malformed cookie: no repository call, `null`, cookie cleared; repository rejection clears the cookie and re-throws the same error | unit |
| AC-4 | `src/features/auth/hooks/use-log-out.spec.tsx` | 500, 503, 599 are signed out (no toast); 200, 400, 401, 403, 499 and a rejected fetch are failures | unit (hook) |
| AC-5 | `src/features/auth/components/log-out-button.spec.tsx` | pending: `aria-disabled`, `aria-busy`, no native `disabled`, label kept, focus kept; second click and Enter send one fetch; stays disabled after 204; five failure shapes give one toast, no replace, button released, focus kept; second failure keeps one toast; unmount dismisses | component |
| AC-5 | `src/features/auth/hooks/use-log-out.spec.tsx` | `isPending` stays true after signed out and nothing more is sent; two synchronous calls send one fetch; lock released after a failure; earlier toast dismissed; uk text; unmount dismisses | unit (hook) |
| AC-6 | `src/features/auth/hooks/use-signed-out-listener.spec.tsx` | opens `archipelago-session`; `'signed-out'` replaces in en / uk; `'other'`, `{}`, `null` ignored; unmount closes; no `BroadcastChannel` is safe | unit (hook) |
| AC-6 | `src/app/[locale]/(protected)/layout.spec.tsx` (modified) | `SignedOutListener` precedes the children inside `AppShell`; not inside the profile Suspense | unit |
| AC-6 | `src/app/[locale]/(onboarding)/layout.spec.tsx` (modified) | `AuthLayout` contains `SignedOutListener` before the page child | unit |
| AC-6 | `src/app/[locale]/(auth)/layout.spec.tsx` (modified) | regression guard: no `SignedOutListener` in the `(auth)` tree | unit |
| AC-7 | `src/features/auth/schemas/login-query-schema.spec.ts` | `'1'` accepted; absent, `'0'`, `'true'`, `''`, `' 1'`, `['1','1']` give `undefined`; other keys stripped | unit |
| AC-7 | `src/features/auth/components/signed-out-notice.spec.tsx` | `role=status` with en / uk text and hidden icon; `bg-success-soft text-foreground`, no `text-success`; nothing for absent, `'0'`, repeated, unrelated key | component |
| AC-7 | `src/app/[locale]/(auth)/login/page.spec.tsx` (modified) | `SignedOutNotice` in `<Suspense fallback={null}>` with the unawaited `searchParams` promise; placed after the subtitle and before `SignInForm`; `SignInForm` has no `recovery` prop even with `returnTo` | unit |
| (matrix, no new file) | `messages.spec.ts`, `server-only.spec.ts`, `use-session-ended-redirect.spec.tsx`, `app/api/session/clear/route.int-spec.ts` | existing tests, unchanged, per the plan matrix | unit / int |

Edits to existing tests (none deleted): `profile-menu.spec.tsx` passes a stub `logOut` slot to every
render, replaces "has no other items in the panel" with the slot-is-the-only-button test (plan
Impact), and the two AC-7 "shows only <text> in the panel" cases now expect `<text>Log out`
because the stub slot adds its label. The other modified specs follow the plan Impact table.

## Stubs

Created only so the tests compile and import. Each throws `Error('not implemented')` on use.
IMPLEMENTATION replaces them with the planned code (plan rows 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14).

| File | Stub |
| ---- | ---- |
| `src/features/auth/utils/signed-out-path.ts` | `signedOutPath(locale)` |
| `src/features/auth/schemas/login-query-schema.ts` | `loginQuerySchema.parse()` (plain object, no Zod yet; IMPLEMENTATION makes it the Zod schema) |
| `src/features/auth/hooks/use-log-out.ts`, `use-signed-out-listener.ts`, `use-signed-out-notice.ts` | hooks |
| `src/features/auth/components/log-out-button.tsx`, `signed-out-listener.tsx`, `signed-out-notice.tsx` | components (`SignedOutNoticeProps` exported) |
| `src/lib/api/sign-out.ts` | `signOut(refreshToken)` (starts with `import 'server-only'`) |
| `src/app/api/auth/sign-out/route.ts` | `POST` |
| `src/lib/db/session-repository.ts` (appended) | `deleteLockedSession(hash)` |
| `src/lib/auth/session.ts` (appended) | `signOutSession()` |

Not stubbed (the tests do not depend on them, they fail on the missing behavior): the `appShell.logOut`
and `auth.signIn.signedOut` i18n keys, the `ProfileMenu` `logOut` prop, the `features/auth/index.ts`
exports, and the `SIGNED_OUT_*` constants (tests use the literals `archipelago-session` and `signed-out`).
Because the `ProfileMenu` prop and the `index.ts` exports are absent, `pnpm typecheck` is red until
IMPLEMENTATION; that is expected. The stubs also give 4 `no-unused-vars` lint warnings (0 errors).

## Re-entry run (v3)

`pnpm exec vitest run` (apps/web): exit 1. Test Files 1 failed, 86 passed; Tests 1 failed, 975 passed (976).
The only red test: `use-log-out.spec.tsx` "runs the request as a TanStack mutation (AC-5)":
`expected 0 to be 1` on `client.isMutating()` (the current hook uses `useState`, not `useMutation`). The
other changed tests pass with the current hook (see Green on entry). `test:int` not re-run (no int-spec changed).

## Re-entry run (v2)

`pnpm --filter @archipelago/web test` (from `apps/web`: `pnpm test`): Test Files 87 passed; Tests 975 passed.
The fixed test passed in 4 runs of `log-out-button.spec.tsx` (15/15 each). No test is red: the behaviour
the finding names already exists (see Green on entry). `test:int` not re-run (no int-spec changed).

## Red run (v1)

Prerequisite: `pnpm --filter @archipelago/web prisma:generate` (ok); `archipelago-postgres-1` running.

`pnpm --filter @archipelago/web test` (from `apps/web`: `pnpm test`): exit 1.
Test Files 13 failed, 74 passed. Tests 84 failed, 891 passed. All 84 failures are in files of this story
(no pre-existing test failed). Failures by file:

| File | Failed | Reason |
| ---- | ------ | ------ |
| `log-out-button.spec.tsx` | 15 | stub throws on render (`not implemented`) |
| `use-log-out.spec.tsx` | 18 | stub hook throws |
| `use-signed-out-listener.spec.tsx` | 8 | stub hook throws |
| `signed-out-notice.spec.tsx` | 7 | stub component throws |
| `login-query-schema.spec.ts` | 9 | stub `parse` throws |
| `signed-out-path.spec.ts` | 2 | stub throws |
| `sign-out.spec.ts` | 5 | stub rejects (`promise rejected "Error: not implemented" instead of resolving`) |
| `session.spec.ts` | 5 | `signOutSession` stub throws / does not clear the cookie |
| `profile-menu.spec.tsx` | 7 | no `logOut` slot rendered (`Unable to find ... "Log out"`, wrong panel text, `Tab` goes nowhere) |
| `shell-profile.spec.tsx` | 2 | `ProfileMenu` props lack `logOut` |
| `(protected)/layout.spec.tsx` | 2 | children are not `[SignedOutListener, child]`; fallback has no `logOut` |
| `(onboarding)/layout.spec.tsx` | 2 | no `SignedOutListener` in `AuthLayout` |
| `(auth)/login/page.spec.tsx` | 2 | no `Suspense` / `SignedOutNotice` in the page |

`pnpm --filter @archipelago/web test:int` (from `apps/web`: `pnpm test:int`): exit 1.
Test Files 2 failed, 3 passed. Tests 18 failed, 96 passed. The 12 `route.int-spec.ts` tests fail with
`not implemented` (stub `POST`). The 6 new `session.int-spec.ts` tests fail: 5 with `not implemented`
(stub `signOutSession`), and "waits for an in-flight renewal" fails on `settled === false` because the
stub rejects at once. The lock is released in a `finally`, so this failure cannot leave the
transaction open (an earlier draft without it hung the other renewal tests). All 25 pre-existing
`session.int-spec.ts` tests pass.

## Green on entry

Re-entry v3: the `waitFor`-wrapped pending-state assertions in `use-log-out.spec.tsx` (2) and `log-out-button.spec.tsx` (2) pass on entry: they assert the same values the `useState` hook already satisfies, and they only become timing-tolerant for the `useMutation` switch. `app-shell-messages.spec.ts` passes on entry: the `logOut` keys already exist in en.json and uk.json.

Re-entry v2: `log-out-button.spec.tsx` "keeps exactly one toast after a second failure" (AC-5) passes on
entry because `use-log-out.ts` already dismisses the previous toast at the start of each attempt; the
defect was in the test's timing only.

v1: passing before implementation, each for a stated reason (none is a red test):

| Test | Reason |
| ---- | ------ |
| `theme.spec.ts` pair `foreground` / `success-soft` >= 4.5 (AC-1, AC-7) | The tokens already exist in `theme.css`; the plan row 21 only adds the assertion. It guards the notice colors. |
| `(auth)/layout.spec.tsx` no `SignedOutListener` (AC-6) | Regression guard, named as such in the plan matrix. |
| `login/page.spec.tsx` "renders SignInForm without a recovery prop" (AC-7) | Existing behavior that must not change (Login keeps no `recovery`). |
| `(protected)/layout.spec.tsx` "keeps SignedOutListener outside the profile Suspense" (AC-6) | Negative guard: also true while the listener is absent. The positive placement is asserted by "returns AppShell with the children after SignedOutListener", which is red. |
| `shell-profile.spec.tsx` "lets a redirect propagate" and every other unchanged existing test | Unchanged behavior. |

Not covered by a new test (explicit): the AC-6 fallback when the message is lost (`session_missing` →
`/<locale>/login`) is covered by the existing `use-session-ended-redirect.spec.tsx` and
`session/clear/route.int-spec.ts` (plan matrix). The real two-tab behavior and the focus of a pending
button in a real browser are the plan's manual check, not unit-testable in jsdom.

## Test file hashes

SHA-256 re-recorded after the v3 re-entry run (IMPLEMENTATION must not edit these). Changed since v2: `log-out-button.spec.tsx`, `use-log-out.spec.tsx`; added: `app-shell-messages.spec.ts`.

| Test file | SHA-256 |
| --------- | ------- |
| `src/app/[locale]/(auth)/layout.spec.tsx` | `cb8308f26c19ab4dc784b7206372358a76bfe785ee1f26781314caadd0008b75` |
| `src/app/[locale]/(auth)/login/page.spec.tsx` | `4bb7967c4217163110fd124b4fde21f17202a65725521f47dab35fb805f17452` |
| `src/app/[locale]/(onboarding)/layout.spec.tsx` | `46c997a568ac8facce96ad213cbde7521d5686edfcef6472217c3439e5e9bc93` |
| `src/app/[locale]/(protected)/layout.spec.tsx` | `3f4500846c4855cc543a6dca85e1818a2441d3bee1fa29a00a8d9f565e9c4ac0` |
| `src/components/layout/profile-menu.spec.tsx` | `53bfd3542d262deceea988e431add96797bbcbdb9ce3acf2c79fafe4cf1c1e8e` |
| `src/features/auth/components/shell-profile.spec.tsx` | `8704a84af1884e2c9f185e1e4cd0977db9b2b9f040bf7c8b39f15b048e91a085` |
| `src/lib/auth/session.int-spec.ts` | `d9d8aac51de5df7175c060331f51952591114366e37d89f0dc52fba7f114e604` |
| `src/lib/auth/session.spec.ts` | `78d5a5add522faabc74011dd2a599922968037274f03a62001acad6bbf1fe400` |
| `src/styles/theme.spec.ts` | `474c95b2a88845ed68ef96f210f8e3f828af3d9b80f7dfaa27c958342669020f` |
| `src/app/api/auth/sign-out/route.int-spec.ts` | `b11ca6e564cf3c069edfd3b56f55a0497708ca01a5969857626a4215769ced7d` |
| `src/features/auth/components/log-out-button.spec.tsx` | `bd153517b515bfe4d7df21934aa81544393bd93f409da17a3833536b903f840d` |
| `src/features/auth/components/signed-out-notice.spec.tsx` | `71d00aa277d49ff1c79f68a8517b0e9ea9237574f73c426d38dc5fc664533ca1` |
| `src/features/auth/hooks/use-log-out.spec.tsx` | `dec0dd3804dc4d89f50ab1577e8e09bb4496610c87b5cdd53489ae6beb28bdd7` |
| `src/features/auth/hooks/use-signed-out-listener.spec.tsx` | `28169a5596573c3720898b1960f91ac6d87b07d9a5ef345c18dbe0c94f6bf658` |
| `src/features/auth/schemas/login-query-schema.spec.ts` | `87aa03afbd3440c19103f3f2811e6f4b6f8d2cbf52d4b803e07bca703b2afef7` |
| `src/features/auth/utils/signed-out-path.spec.ts` | `c1ee9f3afcf6b693baf3ddac028730ed1c98f65a4810514da84355dbd9902e2a` |
| `src/lib/api/sign-out.spec.ts` | `22ef5443927ce59622020e9a7873ed6024c880a0e3301dd7e041e5fbf0570268` |
| `src/features/i18n/utils/app-shell-messages.spec.ts` | `2cd4fbb78cef31e9fa45d1c65854149b7f0957d72d3acddca798ceaab0d00814` |
