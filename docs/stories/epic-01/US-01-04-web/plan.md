---
artifact_type: implementation_plan
story: US-01-04-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-15T20:45:28Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-01/US-01-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-04-web/spec.md, version: 3 }
  - { path: docs/stories/epic-01/US-01-04-web/spec-review.md, version: 3 }
  - { path: docs/stories/epic-01/decisions.md, version: 20 }
  - { path: docs/stories/epic-01/US-01-04-api/spec.md, version: 1 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: c441c2a4be01 }
---

# US-01-04-web — Implementation plan

## For HUMAN_PLAN_APPROVAL: backslashes in AC-4 (spec-review F9)

AC-4 lists "uses `\`" as a reject. The spec also keeps `internalReturnPath` unchanged, and that
helper **accepts** `/en\goals` (URL parsing folds it to `/en/goals`). The approved AC is what
TEST_FIRST and REVIEW test against, so the plan honours it literally:

- **Option A (planned):** `recoveryDestination` rejects any raw `\` anywhere in `returnTo` (path
  or query) **before** calling `internalReturnPath`. This is one more "on any reject → Dashboard"
  step; `internalReturnPath` and its US-01-15-web callers stay unchanged.
  - Why it is safe for real users: every `returnTo` the app produces is already normalised.
    `/api/session/clear` and `useSessionEndedRedirect` pass it through `internalReturnPath`, whose
    result comes from `new URL(...).pathname`, which turns `\` in the path into `/`. Only a raw `\`
    in a query (`?q=a\b`), which no current page uses, or a hand-crafted link reaches the check.
    Such a link then opens Dashboard.
- **Option B (alternative):** accept the folded form as US-01-15-web's helper does (`/en\goals` →
  `/en/goals`), rejecting only `/\host` and `\` dot-segment escapes. This **narrows AC-4's
  wording through the tests**. Choose B only by changing AC-4 (reject → SPECIFICATION).

Pinned backslash and dot-segment vectors (current locale `en`):

| `returnTo`                | Option A (planned) | Option B          | Why                                             |
| ------------------------- | ------------------ | ----------------- | ----------------------------------------------- |
| `/en\goals`               | `/en/dashboard`    | `/en/goals`       | raw `\` (F9)                                    |
| `/en/goals?q=a\b`         | `/en/dashboard`    | `/en/goals?q=a\b` | A checks the whole value, query included        |
| `/\evil.example`          | `/en/dashboard`    | `/en/dashboard`   | protocol-relative (helper rejects too)          |
| `/en/..\..\/evil.com`     | `/en/dashboard`    | `/en/dashboard`   | `\` dot-segment escape (helper rejects too)     |
| `/en/../uk/goals`         | `/en/goals`        | `/en/goals`       | dot segments resolve back under a locale: valid |
| `/en/../goals`            | `/en/dashboard`    | `/en/dashboard`   | dot segments leave the locale                   |
| `/en/%2e%2e/%2E%2E/goals` | `/en/dashboard`    | `/en/dashboard`   | encoded dot segments leave the locale           |

`/en/../uk/goals` is accepted because AC-4 rejects dot segments only when they "leave the
locale"; flag it if the human reads AC-4 more strictly.

## Approach

Add `/<locale>/session-expired` as a Server Component under `(auth)`. Its static shell is the icon
tile and `h1`. A Client Component in `<Suspense>` unwraps the `searchParams` promise with `use()`
and parses it with a Zod schema (`.catch`). It shows the reason text and the **Log in with Email**
button, which reveals the existing `SignInForm` in a new `recovery` mode. In that mode the only
behavioural differences are focus on Email at mount, a hidden register line, and the success
destination `recoveryDestination(returnTo, locale)`. That pure util reuses `internalReturnPath`,
`isAuthPath` and `swapLocale`. `/session-expired` joins `PUBLIC_PATHS` and `AUTH_PATHS`, so
`redirectBySession` handles AC-6 unchanged. No BFF route, NestJS call, migration or library is
added. This reuses one form and one validator and adds only one util, one schema, one hook and one
component.

## Changes

Order: types → constants → schemas/utils → hooks → components → messages → public API → route.
Client files (`'use client'` and the hooks/utils they import) import feature files by **direct
relative path**, never `@/features/auth`: its `index.ts` re-exports server-only modules
(web-patterns §7, last bullets).

| #   | File (create / modify)                                                        | What and why                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | AC         |
| --- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1   | `apps/web/src/features/auth/types.ts` (modify)                                | Add `SignInRecovery = { returnTo: string \| undefined }` (used by the form component and its hook, §8 "Types live in `types.ts`"). No query type: the hook infers it from the schema.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | AC-3       |
| 2   | `apps/web/src/features/auth/constants.ts` (modify)                            | `PUBLIC_PATHS = ['/', '/login', '/register', '/session-expired']`, `AUTH_PATHS = ['/login', '/register', '/session-expired']` (C4, D-01-26).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | AC-6, AC-4 |
| 3   | `apps/web/src/features/auth/schemas/session-expired-query-schema.ts` (create) | Exactly the spec's schema: `reason: z.enum(['expired', 'replaced']).catch('expired')`, `returnTo: z.string().optional().catch(undefined)`. A missing, unknown or repeated (array) value falls back (web-patterns §4: `.catch`, never `as`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | AC-1       |
| 4   | `apps/web/src/features/i18n/index.ts` (modify)                                | Export the existing `swapLocale` from `./utils/locale` (no copy).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | AC-3       |
| 5   | `apps/web/src/features/auth/utils/recovery-destination.ts` (create)           | `recoveryDestination(returnTo: string \| undefined, locale: Locale): string`. Steps, each "reject → `/${locale}/dashboard`": (a) absent or contains `\` (option A); (b) `internalReturnPath(returnTo)` is `null`; (c) split the result at the first `?` into pathname and search; (d) redirect chain: the locale-stripped pathname (`/en` → `/`), without one trailing `/` unless it is `/`, satisfies `isAuthPath` (from `./session-paths`, no new list), or `new URLSearchParams(search).has('returnTo')`; (e) return `swapLocale(pathname, locale) + search`. Imports `internalReturnPath` and `isAuthPath` by relative path and `swapLocale` / `Locale` from `@/features/i18n`. No directive and no React, so it is safe in the client bundle. | AC-3, AC-4 |
| 6   | `apps/web/src/features/auth/hooks/use-session-recovery.ts` (create)           | `'use client'`. `useSessionRecovery(query)`: `use(query)` → `sessionExpiredQuerySchema.parse(...)`; `useState` `isFormOpen`; `openForm()`. Returns `{ reason, returnTo, isFormOpen, openForm }`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | AC-1, AC-2 |
| 7   | `apps/web/src/features/auth/hooks/use-sign-in-form.ts` (modify)               | Signature `useSignInForm({ recovery }: { recovery?: SignInRecovery } = {})`. On success: `router.replace` goes to `recoveryDestination(recovery.returnTo, locale)` when `recovery` is set, else to `/${locale}/dashboard` as today; `locale` is the `useI18n()` value of the render that runs the handler. With `recovery` set, a mount-only effect calls `form.setFocus('email')` once (A1). Without the option every line of today's behaviour is unchanged; the hook never reads search params (LOGIN-02). `returnTo` is validated before `router.replace` because the router executes untrusted URLs such as `javascript:` (`03-api-reference/04-functions/use-router.md`, "Good to know").                                                    | AC-3, AC-2 |
| 8   | `apps/web/src/features/auth/components/sign-in-form.tsx` (modify)             | `SignInFormProps = { recovery?: SignInRecovery }`; passes it to `useSignInForm({ recovery })`; renders the "Don't have an account? Create one" `<p>` only when `recovery` is undefined. Forgot Password? stays.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | AC-2       |
| 9   | `apps/web/src/features/auth/components/session-recovery.tsx` (create)         | `'use client'`. `SessionRecoveryProps = { query: Promise<Record<string, string \| string[] \| undefined>> }`. One hook call (`useSessionRecovery`) plus `useI18n()`. Renders `<p className="page-subtitle text-center">` with `auth.sessionExpired[reason]`, then either `<Button className="w-full" onClick={openForm}>` **Log in with Email** or `<SignInForm recovery={{ returnTo }} />` (imported from `./sign-in-form`).                                                                                                                                                                                                                                                                                                                      | AC-1, AC-2 |
| 10  | `apps/web/src/features/i18n/messages/en.json` (modify)                        | Add `auth.sessionExpired.{pageTitle, heading, expired, replaced, logInWithEmail}` with the spec's `en` texts.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | AC-1, AC-2 |
| 11  | `apps/web/src/features/i18n/messages/uk.json` (modify)                        | The same keys with the `uk` texts confirmed at HUMAN_SPEC_APPROVAL (A2).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | AC-1, AC-2 |
| 12  | `apps/web/src/features/auth/index.ts` (modify)                                | Export `SessionRecovery` (used by the page).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | AC-1       |
| 13  | `apps/web/src/app/[locale]/(auth)/session-expired/page.tsx` (create)          | Server Component. `generateMetadata` → `auth.sessionExpired.pageTitle` (`03-api-reference/04-functions/generate-metadata.md`). Body: `<div className="text-center">` with the icon tile (`mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-primary-soft text-primary`, lucide `Lock` `size-8`, `aria-hidden`) and `<h1 className="page-title">`; then `<Suspense fallback={null}><SessionRecovery query={searchParams} /></Suspense>`. Awaits only `params` (via `resolveLocale`); passes the `searchParams` promise unawaited (`03-api-reference/03-file-conventions/page.md` "searchParams", `01-getting-started/08-caching.md` "Working with runtime APIs"). No `loading.tsx`, no `instant` export.                        | AC-1, AC-2 |

Not changed: `internal-return-path.ts`, `redirect-by-session.ts`, `session-paths.ts`, `proxy.ts`,
`login/page.tsx`, BFF route handlers, `lib/*`, styles (the tile classes are one-off, web-patterns
§9 last row).

## Impact

- **Login (LOGIN-02, D-01-26):** `SignInForm` without `recovery` must behave exactly as today:
  Dashboard on success, register line shown, no focus effect. Every existing
  `sign-in-form.spec.tsx` / `use-sign-in-form.spec.tsx` test must stay green, unmodified.
- **`AUTH_PATHS` gains `/session-expired`:** a request carrying the session cookie is sent to
  Dashboard with the query dropped. Every route into Session Expired deletes the cookie first,
  checked in code:
  - `GET /api/session/clear` runs `endSession()` (row delete + `clearSessionCookie`) before the
    307 to Session Expired;
  - `useSessionEndedRedirect` runs after a BFF `401` built by `sessionFailureResponse`, which runs
    `endSession()` first (web-patterns §7), so the `Set-Cookie` deletion precedes
    `location.replace`.
    No finding. A future route that redirects to Session Expired without ending the session would
    bounce to Dashboard. Keep this in mind for US-01-11-web.
- **`PUBLIC_PATHS` gains `/session-expired`:** a cookieless request now renders the page instead
  of going to Login. That is the intent (C4).
- **`recoveryDestination` vs Login with `returnTo`:** after this story `returnTo` is honoured
  only on Session Expired. Login ignores it, and a regression test pins that (AC-3).
- `swapLocale` becomes part of the `features/i18n` public API; `useLocaleToggle` keeps importing
  it by relative path.
- Existing `session-paths.spec.ts` rows stay valid; new rows are added.

## Migration

None. No `bff` schema change, no `app` change.

## Decisions

| Topic                        | Choice                                                                                                              | Source                                                                                                                                                                                                                            |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reading `searchParams`       | Promise from the page prop → Client Component → `use()`, inside `<Suspense fallback={null}>`; not `useSearchParams` | `03-api-reference/03-file-conventions/page.md` ("searchParams", `use(searchParams)` example); `01-getting-started/08-caching.md` "Working with runtime APIs"; `03-api-reference/04-functions/use-search-params.md` "Good to know" |
| Navigation after sign-in     | `router.replace` with a pre-validated internal path                                                                 | `03-api-reference/04-functions/use-router.md` (untrusted-URL warning)                                                                                                                                                             |
| Metadata                     | `generateMetadata`, as Login                                                                                        | `03-api-reference/04-functions/generate-metadata.md`                                                                                                                                                                              |
| Backslash in `returnTo` (F9) | Option A: raw `\` anywhere → Dashboard, in `recoveryDestination` only                                               | AC-4 (approved wording); **human to confirm at HUMAN_PLAN_APPROVAL**                                                                                                                                                              |
| Icon                         | `lucide-react` `Lock` (already a dependency, 1.72.0)                                                                | spec Design                                                                                                                                                                                                                       |
| Form seam                    | Optional `recovery` object prop on `SignInForm` / option on `useSignInForm`; no second form                         | spec Components; AGENTS.md §5 (no speculative abstraction)                                                                                                                                                                        |
| Validation vectors           | None: no new mirrored Zod / `class-validator` rule (sign-in schema reused unchanged), so ADR-004 needs no set       | ADR-004; spec Form                                                                                                                                                                                                                |

No new library and no project-wide convention. The promotions at HUMAN_ACCEPTANCE (web-patterns
§2, §7/§11) are listed in the spec's Open points.

## AC → test matrix

All levels from ADR-001. Paths are under `apps/web/src/`. In existing spec files, existing `it`
blocks and assertions stay unchanged; "extend" adds new `it` blocks, and only the shared mocks and
helpers named below (`replace` in `use-sign-in-form.spec.tsx`, `usePathname` and the
`renderToggle` URL in `locale-toggle.spec.tsx`) may be hoisted or parameterized.

| AC   | Test level | Test file                                                          | Cases (incl. boundaries)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ---- | ---------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | unit       | `features/auth/schemas/session-expired-query-schema.spec.ts` (new) | `reason`: `expired` → expired; `replaced` → replaced; missing → expired; `other` → expired; `['replaced','replaced']` → expired; `''` → expired. `returnTo`: string kept; array → undefined; missing → undefined.                                                                                                                                                                                                                                                                                                                             |
| AC-1 | component  | `features/auth/components/session-recovery.spec.tsx` (new)         | Render with a resolved `query` promise (inside `<Suspense>`, `findBy*`). en + uk: `expired`, `replaced`, missing and unknown `reason` show the right paragraph text.                                                                                                                                                                                                                                                                                                                                                                          |
| AC-1 | component  | `features/i18n/components/locale-toggle.spec.tsx` (extend)         | With pathname `/en/session-expired` and `window.location.search` `?reason=replaced&returnTo=%2Fen%2Fgoals`, choosing УКР pushes `/uk/session-expired?reason=replaced&returnTo=%2Fen%2Fgoals`. The `usePathname` mock becomes a variable (the existing tests keep `/en/login`).                                                                                                                                                                                                                                                                |
| AC-1 | unit       | `features/i18n/utils/messages.spec.ts` (existing parity test)      | New `auth.sessionExpired.*` keys exist in `en` and `uk`; no new test needed, it runs as is.                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| AC-1 | page       | `app/[locale]/(auth)/session-expired/page.spec.tsx` (new)          | `generateMetadata` en `Session Expired · Archipelago`, uk `Сесію завершено · Archipelago`; `h1` text en/uk; `notFound()` for `fr`. Element-tree style as `login/page.spec.tsx` (mock `SessionRecovery`).                                                                                                                                                                                                                                                                                                                                      |
| AC-2 | page       | `app/[locale]/(auth)/session-expired/page.spec.tsx` (new)          | The `Lock` element has `aria-hidden` and precedes the `h1`; both sit outside the `Suspense` element; `Suspense` has `fallback={null}` and renders `SessionRecovery` with `query` = the page's `searchParams` promise (same reference, unawaited).                                                                                                                                                                                                                                                                                             |
| AC-2 | component  | `features/auth/components/session-recovery.spec.tsx` (new)         | Initially: exactly one button, **Log in with Email** (en) / `Увійти через електронну пошту` (uk); no link at all (no Dashboard, no register); no "Google" text. Click (and keyboard Enter) → button gone; Email, Password, Sign In, Forgot Password? link present; **Email has focus**; no "Create one" link.                                                                                                                                                                                                                                 |
| AC-2 | component  | `features/auth/components/sign-in-form.spec.tsx` (extend)          | `<SignInForm recovery={{ returnTo: undefined }} />` hides the "Don't have an account?" line and keeps Forgot Password?; `<SignInForm />` still shows it and does **not** move focus to Email.                                                                                                                                                                                                                                                                                                                                                 |
| AC-3 | unit       | `features/auth/utils/recovery-destination.spec.ts` (new)           | Accept: `/uk/goals?x=1` on `en` → `/en/goals?x=1`; `/en/goals?x=1` on `uk` → `/uk/goals?x=1`; `/en/dashboard` on `en` → `/en/dashboard`; bare locale `/uk` → `/en`; `/uk?x=1` → `/en?x=1`; `/en/` → `/en/`; `/en/../uk/goals` → `/en/goals`.                                                                                                                                                                                                                                                                                                  |
| AC-3 | hook       | `features/auth/hooks/use-sign-in-form.spec.tsx` (extend)           | Hoist the `replace` mock (`const replace = vi.fn()` + `useRouter: () => ({ replace })`, as `sign-in-form.spec.tsx`), otherwise the destination cannot be asserted. 204 with `{ recovery: { returnTo: '/uk/goals?x=1' } }` under locale `en` → `replace('/en/goals?x=1')`; `{ recovery: { returnTo: undefined } }` → `replace('/en/dashboard')`; no option → `replace('/en/dashboard')` (Login regression).                                                                                                                                    |
| AC-3 | component  | `features/auth/components/session-recovery.spec.tsx` (new)         | End-to-end in the component: `query` `{ returnTo: '/uk/goals?x=1' }` rendered under `en`, reveal, fill, 204 → `replace('/en/goals?x=1')`.                                                                                                                                                                                                                                                                                                                                                                                                     |
| AC-3 | page       | `app/[locale]/(auth)/login/page.spec.tsx` (extend)                 | The `SignInForm` element has no `recovery` prop, and `LoginPage` is called with params only (it never reads `searchParams`).                                                                                                                                                                                                                                                                                                                                                                                                                  |
| AC-4 | unit       | `features/auth/utils/recovery-destination.spec.ts` (new)           | Each → `/en/dashboard` on `en` (and one → `/uk/dashboard` on `uk`): `undefined`; `''`; `https://evil.example`; `//evil.example`; `/\evil.example`; `/en\goals` (A); `/en/goals?q=a\b` (A); `/en/x\n`; `/en/\u0000`; `/en/../goals`; `/en/%2e%2e/%2E%2E/goals`; `/en/..\..\/evil.com`; `/dashboard`; `/fr/goals`; `/en/login`; `/en/register`; `/en/session-expired`; `/en/login/`; `/en/session-expired/`; `/uk/login?x=1`; `/en/x/../login`; `/en/goals?returnTo=/en/x`; `/en/goals?a=1&returnTo=x`; `/en/goals?return%54o=x` (decoded key). |
| AC-4 | component  | `features/auth/components/session-recovery.spec.tsx` (new)         | `query` `{ returnTo: '//evil.example' }`, successful sign-in → `replace('/en/dashboard')`.                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| AC-5 | component  | `features/auth/components/session-recovery.spec.tsx` (new)         | Recovery mode: pending fetch → button "Signing In…" and disabled; a second Enter + click sends one request; after a 204 the button stays loading.                                                                                                                                                                                                                                                                                                                                                                                             |
| AC-5 | hook       | `features/auth/hooks/use-sign-in-form.spec.tsx` (extend)           | With `recovery` set, two synchronous `onSubmit()` in one tick → one `fetch`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| AC-5 | (existing) | `features/auth/components/sign-in-form.spec.tsx`                   | Field errors, `invalid_credentials` / unexpected toast, `429` toast + countdown: **covered by the existing tests, not repeated**. Reason (AGENTS.md §8.7): recovery mode reuses the same hook paths; only the success branch and the mount focus differ, and those are tested above.                                                                                                                                                                                                                                                          |
| AC-6 | unit       | `features/auth/utils/session-paths.spec.ts` (extend)               | `isPublicPath('/session-expired')` true; `isAuthPath('/session-expired')` true; `/session-expired/x` false for both.                                                                                                                                                                                                                                                                                                                                                                                                                          |
| AC-6 | unit       | `features/auth/utils/redirect-by-session.spec.ts` (extend)         | `/en/session-expired?reason=replaced&returnTo=%2Fen%2Fgoals` with cookie → 307 to `http://localhost:3000/en/dashboard` (empty search); same without cookie → pass-through (`x-middleware-next: 1`), no redirect; `/uk/session-expired` with cookie → `/uk/dashboard`.                                                                                                                                                                                                                                                                         |

Test setup notes for TEST_FIRST:

- `session-recovery.spec.tsx` needs `I18nProvider`, `QueryClientProvider`, `<Toaster />`, a hoisted
  `replace` mock for `next/navigation`, `fetch` stubbed, and the `sonner` cleanup from web-patterns
  §12. It renders `SessionRecovery` (relative import), not the page.
- The focus-on-Email check lives in the component specs, not under `renderHook` (no input is
  registered there, so `setFocus` has no visible effect).
- `recovery-destination.spec.ts` uses `it.each` tables. Only the F9 and backslash-escape vectors
  use a literal backslash, written `'\\'` in TS. `/en/x\n` and `/en/\u0000` are a real LF and a real
  NUL (`'/en/x\n'`, `'/en/\u0000'` in TS), so they test the control-character rule, not the `\`
  check.

## Checks

REVIEW runs, from the repository root:

1. `pnpm --filter @archipelago/web prisma:generate` (before typecheck, test and build).
2. `pnpm --filter @archipelago/web lint`
3. `pnpm --filter @archipelago/web typecheck`
4. `pnpm --filter @archipelago/web test`
5. `pnpm --filter @archipelago/web build`: required. With `cacheComponents: true`, reading
   `searchParams` outside `<Suspense>` fails only at prerender, and Vitest does not catch it.
6. `npx prettier --check docs/stories/epic-01/US-01-04-web/plan.md`

No `test:int` is needed: no BFF route, session or DB code changes. Run it only if a `lib/` or
`app/api` file ends up in the diff.
