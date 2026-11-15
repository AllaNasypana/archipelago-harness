---
artifact_type: tests
story: US-01-04-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-15T21:55:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-01/US-01-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-04-web/spec.md, version: 3 }
  - { path: docs/stories/epic-01/US-01-04-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-04-api/spec.md, version: 1 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: c441c2a4be01 }
feedback:
  - {
      at: 2026-11-15T20:52:35Z,
      from: IMPLEMENTATION,
      key: test_gap,
      path: docs/stories/epic-01/US-01-04-web/implementation.md,
      version: 1,
    }
---

# US-01-04-web — Tests

Paths are under `apps/web/src/`.

## Feedback addressed

| Finding (implementation.md v1, `test_gap`)                                                                                                               | Change                                                                                                                                                                                                                                                                                                                                                               |
| -------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `session-recovery.spec.tsx`, all 17 tests: sync `render()` with `use(Promise.resolve())` under `Suspense` never resumes in React 19, `findBy*` times out | Verified: on entry all 17 time out and React warns "A component suspended inside an `act` scope, but the `act` call was not awaited". `renderRecovery` is now `async` and wraps `render(...)` in `await act(async () => { … })`; every call site awaits it. Setup only: no assertion, query, input or vector changed. Other test files untouched (hashes identical). |

## Tests

| AC         | Test file                                                    | Test name (describe)                                                                                                         | Level      |
| ---------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- | ---------- |
| AC-1       | `features/auth/schemas/session-expired-query-schema.spec.ts` | `reason` and `returnTo` tables with `.catch` fallbacks                                                                       | unit       |
| AC-1       | `features/auth/components/session-recovery.spec.tsx`         | reason text, en + uk, expired / replaced / missing / unknown / repeated                                                      | component  |
| AC-1       | `features/i18n/components/locale-toggle.spec.tsx`            | keeps reason and returnTo when switching on Session Expired                                                                  | component  |
| AC-1       | `features/i18n/utils/messages.spec.ts` (existing)            | en/uk key parity, runs as is                                                                                                 | unit       |
| AC-1, AC-2 | `app/[locale]/(auth)/session-expired/page.spec.tsx`          | h1, tab title en/uk, `notFound()`; Lock aria-hidden before h1 outside Suspense; null fallback; same `searchParams` reference | page       |
| AC-2       | `features/auth/components/session-recovery.spec.tsx`         | one button, no link, no Google (en/uk); reveal by click and Enter; Email focused; no register line                           | component  |
| AC-2       | `features/auth/components/sign-in-form.spec.tsx`             | SignInForm recovery prop (hides register line, focus; without prop unchanged)                                                | component  |
| AC-3       | `features/auth/utils/recovery-destination.spec.ts`           | accepts an internal path (locale swap both ways, bare locale, `/en/../uk/goals`)                                             | unit       |
| AC-3, AC-4 | `features/auth/hooks/use-sign-in-form.spec.tsx`              | recovery mode: destination after 204 (valid, absent, rejected, no option), no navigation on failure                          | hook       |
| AC-3, AC-4 | `features/auth/components/session-recovery.spec.tsx`         | returnTo `/uk/goals?x=1` → `/en/goals?x=1`; `//evil.example` → `/en/dashboard`                                               | component  |
| AC-3       | `app/[locale]/(auth)/login/page.spec.tsx`                    | SignInForm without `recovery`, `searchParams` never read                                                                     | page       |
| AC-4       | `features/auth/utils/recovery-destination.spec.ts`           | 24 reject vectors → Dashboard (incl. option A backslash rows) and `uk` locale                                                | unit       |
| AC-5       | `features/auth/components/session-recovery.spec.tsx`         | Signing In… disabled, one request for Enter + click; stays loading after 204                                                 | component  |
| AC-5       | `features/auth/hooks/use-sign-in-form.spec.tsx`              | two synchronous submits in recovery mode → one fetch                                                                         | hook       |
| AC-5       | existing `sign-in-form.spec.tsx`                             | field errors, toasts, 429 countdown: covered by existing tests (plan row, AGENTS.md §8.7)                                    | (existing) |
| AC-6       | `features/auth/utils/session-paths.spec.ts`                  | `/session-expired` public and auth, `/session-expired/x` neither                                                             | unit       |
| AC-6       | `features/auth/utils/redirect-by-session.spec.ts`            | cookie → 307 Dashboard, query dropped, uk locale; no cookie → pass-through                                                   | unit       |

Existing tests are untouched. In `use-sign-in-form.spec.tsx` the `replace` mock is hoisted
(`const replace = vi.fn()`, reset in the first `beforeEach`); in `locale-toggle.spec.tsx` the
`usePathname` mock became a variable and `renderToggle` takes an optional URL, as the plan allows.

## Stubs

Created or changed only so tests compile; IMPLEMENTATION fills or replaces them.

| File                                                    | Stub                                                              |
| ------------------------------------------------------- | ----------------------------------------------------------------- |
| `features/auth/types.ts`                                | adds the final `SignInRecovery` type                              |
| `features/auth/hooks/use-sign-in-form.ts`               | accepts `{ recovery?: SignInRecovery }`, ignores it               |
| `features/auth/components/sign-in-form.tsx`             | accepts a `recovery` prop, passes it on, no behaviour change      |
| `features/auth/schemas/session-expired-query-schema.ts` | right shape, no `.catch` fallbacks                                |
| `features/auth/utils/recovery-destination.ts`           | throws `not implemented`                                          |
| `features/auth/hooks/use-session-recovery.ts`           | throws `not implemented`                                          |
| `features/auth/components/session-recovery.tsx`         | `SessionRecovery` throws `not implemented`                        |
| `app/[locale]/(auth)/session-expired/page.tsx`          | `generateMetadata` and the default export throw `not implemented` |

Not stubbed: `auth.sessionExpired.*` messages, `PUBLIC_PATHS` / `AUTH_PATHS`, the `SessionRecovery`
export from `features/auth/index.ts`, the `swapLocale` export. No test imports them in a way that
needs a stub (tests use literal en/uk texts; the page spec mocks the component file path).

## Red run

`pnpm --filter @archipelago/web test` (from `apps/web`: `pnpm test`): exit code 1,
8 files failed, 72 passed; 69 tests failed, 826 passed. `typecheck` passes; `lint` has 0 errors
(unused-parameter warnings from the stubs only).

| Failing file                                 | Reason                                                              |
| -------------------------------------------- | ------------------------------------------------------------------- |
| `session-expired-query-schema.spec.ts`       | ZodError: no `.catch` fallback for missing / unknown / array values |
| `recovery-destination.spec.ts` (all 31 rows) | `not implemented`                                                   |
| `session-paths.spec.ts`                      | `/session-expired` is not public / auth yet                         |
| `redirect-by-session.spec.ts` (3 new)        | cookie request not redirected; cookieless request sent to Login     |
| `use-sign-in-form.spec.tsx` (1 new)          | `replace` called with `/en/dashboard`, not the `returnTo` path      |
| `sign-in-form.spec.tsx` (1 new)              | register line still shown in recovery                               |
| `session-recovery.spec.tsx` (all 17)         | `not implemented`                                                   |
| `session-expired/page.spec.tsx` (all)        | `not implemented`                                                   |

## Red run — re-entry (v2)

`pnpm --filter @archipelago/web test` (from `apps/web`: `pnpm test`): exit 0, 80 files, 895 tests
passed. `pnpm typecheck`: exit 0. `eslint` on the changed spec: exit 0. Before the fix,
`vitest run session-recovery.spec.tsx`: 17 failed (timeouts in `findByRole`). No behaviour is still
missing, so no test is red on this re-entry; see Green on entry.

## Green on entry

Re-entry v2: all 17 tests of `features/auth/components/session-recovery.spec.tsx` (AC-1, AC-2,
AC-3, AC-4, AC-5 rows) pass on entry because IMPLEMENTATION already delivered `SessionRecovery`;
they failed only from the test-setup defect fixed above.

v1 regression pins; they pass now because the behaviour they protect exists and must stay.

| Test                                                                               | Reason                                                           |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `use-sign-in-form.spec.tsx`: absent / rejected returnTo, no option, failed sign-in | today's code always goes to `/en/dashboard` or does not navigate |
| `use-sign-in-form.spec.tsx`: recovery two synchronous submits                      | the existing submit lock already applies                         |
| `sign-in-form.spec.tsx`: without `recovery` register line shown, no Email focus    | Login behaviour (LOGIN-02)                                       |
| `locale-toggle.spec.tsx`: Session Expired query kept                               | the toggle is path-generic; pins that it stays so                |
| `login/page.spec.tsx`: no `recovery` prop, `searchParams` unread                   | Login page today                                                 |

## Test file hashes

| Test file                                                    | SHA-256                                                          |
| ------------------------------------------------------------ | ---------------------------------------------------------------- |
| `features/auth/schemas/session-expired-query-schema.spec.ts` | 1590c21a073cc6ca53802fb85dc48a66a0a6f7eb30d9fd2dddb70e55d19b71e2 |
| `features/auth/utils/recovery-destination.spec.ts`           | 9b96414db46df59c1a9393af7218fd765cf23866fae4a43c237e295830de53d0 |
| `features/auth/utils/session-paths.spec.ts`                  | a9d5e3274a77e666a4afb00509bf1658dd6b176f222fef5078995a938f2fe51f |
| `features/auth/utils/redirect-by-session.spec.ts`            | e8586d7dc8ad0342abe38e135255420b6e6110e98bfe939a9eec74739041fa06 |
| `features/auth/hooks/use-sign-in-form.spec.tsx`              | 08d8475208a5f8c98d2bb8e88912e378a563642ad3f16ec009fa42fca8b01806 |
| `features/auth/components/sign-in-form.spec.tsx`             | 8d6db5ec92799e59c2ec00bc51f82a0d36357de2307c3b896acc263666885bc9 |
| `features/auth/components/session-recovery.spec.tsx`         | 9acb669b30e99c3c189d78e3f68dde0ea625dd5cfbe21b6760beed17d0a38ec1 |
| `features/i18n/components/locale-toggle.spec.tsx`            | e3aab963f3f2cd88d446bc328204b0278316258d122c904f0a33bc3a04e72d5b |
| `app/[locale]/(auth)/login/page.spec.tsx`                    | 654804593639c5750d2b50bfee77378d7fb0f3a8301458a5b2a304c7b0ed7be7 |
| `app/[locale]/(auth)/session-expired/page.spec.tsx`          | 9a80e934640d9aee096de4fe07dcba9960e6342f7b8ba84d2a26190b58c5d124 |
