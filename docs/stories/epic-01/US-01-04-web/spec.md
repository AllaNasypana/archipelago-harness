---
artifact_type: specification
story: US-01-04-web
layer: web
version: 3
status: APPROVED
risk: high
updated_at: 2026-11-15T20:40:00Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-01/US-01-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-04-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 20 }
  - { path: docs/stories/epic-01/US-01-04-api/spec.md, version: 1 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: c441c2a4be01 }
feedback:
  - {
      at: 2026-11-15T19:46:10Z,
      from: SPEC_REVIEW,
      key: changes_required,
      path: docs/stories/epic-01/US-01-04-web/spec-review.md,
      version: 1,
    }
  - {
      at: 2026-11-15T20:32:06Z,
      from: HUMAN_SPEC_APPROVAL,
      comment: 'Fix F7 (keep the query on locale swap, add the test) and F8 (rewrite the use-sign-in-form.ts row without escaped backticks, prettier-clean). Redirect-chain definition confirmed. uk texts OK',
    }
---

# US-01-04-web — Session Expired and recovery

## Summary

Adds the `/<locale>/session-expired` page that US-01-15-web already redirects to. It explains why
the session ended (`reason=expired|replaced`) and offers only **Log in with Email**. That button
reveals the existing sign-in form on the same card. A successful sign-in there opens the validated
`returnTo` in the current locale, or Dashboard. `/login` is unchanged and always opens Dashboard
(LOGIN-02, D-01-26).

## Acceptance criteria

- **AC-1** Given `/<locale>/session-expired?reason=expired`, or a missing, unknown or repeated
  `reason`, then the card shows the title "Session Expired" and the inactivity / 30-day text. Given
  `reason=replaced`, it shows the "signed in on another device" text. Both render in `en` and `uk`.
  The EN / УКР toggle keeps `reason` and `returnTo` in the URL.
  _(story AC-1, SES-AC-09, SES-AC-11, UI-03, FR-003, C3, Q7)_
- **AC-2** Given Session Expired, then the only action is the **Log in with Email** button. The
  page has no link to Dashboard or another protected page, no "Secure return flow" box and no
  Google button. Pressing the button hides it, reveals the Email and Password fields, the Sign In
  button and "Forgot Password?" (no "Create one" line), and moves focus to Email.
  _(story AC-2, SES-04, C1, Q5, A1)_
- **AC-3** Given the revealed form and valid credentials, when the sign-in succeeds, then the page
  navigates (`router.replace`) to `recoveryDestination(returnTo, currentLocale)`: a valid internal
  `returnTo` with its locale segment replaced by the current locale (e.g. `returnTo=/uk/goals?x=1`
  on `/en/session-expired` → `/en/goals?x=1`; the query is kept also for a bare-locale target,
  `returnTo=/uk?x=1` → `/en?x=1`), else `/<locale>/dashboard`. Given
  `/<locale>/login?returnTo=/<locale>/goals`, a successful Login still opens `/<locale>/dashboard`.
  _(story AC-3, SES-AC-10, LOGIN-02, UF-03, C2, D-01-26)_
- **AC-4** Given a `returnTo` that is absent, external (`https://evil.example`), protocol-relative
  (`//evil.example`, `/\evil.example`), uses `\`, contains control characters, has dot segments
  (also encoded `%2e%2e` / `%2E%2E`) that leave the locale, has no supported locale, or is a
  redirect chain (its path is an auth page — `/login`, `/register`, `/session-expired`, also with a
  trailing slash such as `/en/login/` — or it carries its own `returnTo` parameter), then a successful sign-in opens `/<locale>/dashboard`.
  _(story AC-4, SES-AC-10, epic §6.4)_
- **AC-5** Given the revealed form, when it is submitted, then the button shows loading
  ("Signing In…") from submit until the route changes, and two submits in one tick send one
  request. Field errors appear under fields; `invalid_credentials` and unexpected failures are a
  dismissible error toast; a `429` shows the toast and the countdown on the disabled button — all
  exactly as on Login. _(story AC-5, UI-03, UI-AC-04, D-01-20, Q6)_
- **AC-6** Given a request to `/<locale>/session-expired` without a session cookie, then the page
  renders (it is public). Given one with a session cookie, then the proxy redirects (307) to
  `/<locale>/dashboard` and drops the query. _(C4, D-01-26)_

## Out of scope

- Continue with Google and the "or" divider on Session Expired (US-01-11-web; ADR-002 is Proposed).
- Any change to `/login` behavior (LOGIN-02); only a regression test is added (AC-3).
- Cross-tab notification (epic §7.7); separate texts for idle vs 30-day expiry (D-01-24).
- Producing `reason` / `returnTo` (US-01-15-web, done) and any api change.
- A pre-check that the user may still open `returnTo`: the target page's NestJS calls authorize it
  (C2, AGENTS.md §3.2).

## Design — web

### Route

| Item     | Choice                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Path     | `app/[locale]/(auth)/session-expired/page.tsx` → `/<locale>/session-expired` (D-01-13). Under the `(auth)` layout: `AuthLayout` with the EN / УКР toggle, no sidebar (D-01-05, UI-AC-06).                                                                                                                                                                                                                                                                                                                                                                                                      |
| Page     | Server Component. `generateMetadata` → `auth.sessionExpired.pageTitle` (as Login; `03-api-reference/04-functions/generate-metadata.md`). Body, in this order (mockups: icon above the title): a static `<div className="text-center">` with the icon tile (lucide `Lock`, see Design) and then `<h1 className="page-title">` "Session Expired"; then `<Suspense fallback={null}><SessionRecovery query={searchParams} /></Suspense>` (reason paragraph, then the action). Tile and heading do not depend on `reason`, so both are in the static shell. The page does not `await searchParams`. |
| Query    | `searchParams` is a request-time API; with `cacheComponents` its reader sits inside `<Suspense>` (`01-getting-started/08-caching.md` "Working with runtime APIs"). The promise is passed to a Client Component and unwrapped with `use()` (`03-api-reference/03-file-conventions/page.md` "searchParams"; `03-api-reference/04-functions/use-search-params.md` "Good to know", last item), so the reason text is in the request-time server HTML. Not `useSearchParams` (it would be client-rendered under prerendering).                                                                      |
| Fallback | `null`: the static icon tile + `h1` are the shell; no reason text in the fallback, so `replaced` never flashes the `expired` copy.                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Proxy    | `PUBLIC_PATHS = ['/', '/login', '/register', '/session-expired']`, `AUTH_PATHS = ['/login', '/register', '/session-expired']` (`features/auth/constants.ts`, C4). `redirectBySession` is unchanged (web-patterns §2).                                                                                                                                                                                                                                                                                                                                                                          |
| Segment  | No `instant` export, no `loading.tsx`: the page has a static shell.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

### Components (`features/auth`, web-patterns §8)

| File                                            | Role       | Content                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ----------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/session-recovery.tsx` (new)         | UI, client | `SessionRecoveryProps = { query: Promise<Record<string, string \| string[] \| undefined>> }`. Calls `useSessionRecovery(query)`; renders the reason paragraph (`<p className="page-subtitle text-center">`), then either the **Log in with Email** `Button` (full width) or `<SignInForm recovery={{ returnTo }} />`.                                                                                                                                                                                                                                                                   |
| `hooks/use-session-recovery.ts` (new)           | hook       | `use(query)` → `sessionExpiredQuerySchema.parse(...)`; `isFormOpen` state; `openForm()`. Returns `{ reason, returnTo, isFormOpen, openForm }`.                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `schemas/session-expired-query-schema.ts` (new) | Zod        | `z.object({ reason: z.enum(['expired','replaced']).catch('expired'), returnTo: z.string().optional().catch(undefined) })`. An array value fails its field and falls back (web-patterns §4: `.catch`, never `as`).                                                                                                                                                                                                                                                                                                                                                                       |
| `utils/recovery-destination.ts` (new)           | util       | `recoveryDestination(returnTo: string \| undefined, locale: Locale): string`: `internalReturnPath(returnTo ?? null)` → split the result at the first `?` into pathname and search → reject a redirect chain (locale-stripped pathname, without one trailing `/`, in `AUTH_PATHS`, or the search has `returnTo`) → `swapLocale(pathname, locale) + search` (locale swapped on the pathname only, search appended afterwards, as `use-locale-toggle.ts` does) → on any reject, the Dashboard path of the current locale. `internalReturnPath` itself is unchanged (US-01-15-web callers). |
| `components/sign-in-form.tsx` (change)          | UI         | `SignInFormProps = { recovery?: { returnTo: string \| undefined } }`. Passes `recovery` to `useSignInForm`; hides the "Don't have an account? Create one" line when `recovery` is set.                                                                                                                                                                                                                                                                                                                                                                                                  |
| `hooks/use-sign-in-form.ts` (change)            | hook       | Accepts `{ recovery?: { returnTo: string \| undefined } }`. On success, `router.replace` goes to `recoveryDestination(recovery.returnTo, locale)` in recovery mode, else to the Dashboard path of the current locale (`/<locale>/dashboard`, as today); `locale` comes from `useI18n()` at success time. Recovery mode calls `form.setFocus('email')` once on mount (A1). Without the option, behavior is exactly today's.                                                                                                                                                              |
| `index.ts` (change)                             | public API | Export `SessionRecovery`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `features/i18n/index.ts` (change)               | public API | Export the existing `swapLocale` (no copy).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

Seam for the form: `SignInForm` takes an optional `recovery?: { returnTo: string | undefined }`
prop (an object, because `returnTo` itself may be absent on Session Expired). Login renders
`<SignInForm />` and never reads `searchParams` (LOGIN-02). The register line is hidden in recovery
mode: C1 lists the form "with Forgot password?" and mockup panel 3 shows only that link.

Reused primitives: `Button` (`isLoading`), `Field`, `Input`, `PasswordInput`, `error-toast`,
`useRetryCountdown`, the sign-in schema and failure/toast utils — all unchanged.

### Form

- Fields, Zod schema and messages: the existing `signInSchema` (US-01-01-web; api rules of
  US-01-01-api `SignInRequestDto`). No new mirrored rule, so no new vector set (ADR-004).
- Submit: same BFF call, guard, loading, toast and countdown as Login (web-patterns §7, §10a,
  D-01-20); only the success destination differs (C2).

### UI states

| State           | Shows                                                                                                           |
| --------------- | --------------------------------------------------------------------------------------------------------------- |
| Initial         | Top to bottom: icon tile, title, reason text, **Log in with Email** button.                                     |
| Form revealed   | Button gone; Email (focused), Password, Sign In, Forgot Password? link (`/<locale>/forgot-password`, as Login). |
| Submitting      | Sign In button loading "Signing In…", disabled; stays loading after success until the route changes.            |
| Field errors    | Text under the field, `aria-invalid`; cleared on edit.                                                          |
| Error toast     | `invalid_credentials` / unexpected: destructive toast, password reset and focused.                              |
| Rate limited    | Warning toast; "Sign In (Ns)" countdown on the disabled button.                                                 |
| Locale switched | URL `/<other>/session-expired?<same query>`; typed values are not kept (web-patterns §10).                      |
| Success         | Navigation to `recoveryDestination(...)`.                                                                       |

No empty or loading state of its own (the Suspense fallback is `null`).

### Design

- Mockups: `session-management-flow.png` panels 1–3 (content only) and the Session Expired panel
  (3) of `google-sign-in-screens.png`.
- Corrections applied: no "Go to Dashboard" (SES-04); no "Secure return flow" box (C3); button
  label **Log in with Email** (design README); "another device" text for `replaced` (UI-03);
  Google button and "or" divider later (US-01-11-web); submit label stays the existing
  "Sign In" / "Signing In…" instead of the drawn "Log In" / "Logging In…" (one form, one set of
  keys); app shell / toggle from `AuthLayout`, labelled EN / УКР.
- Icon: one lucide `Lock` for both reasons (reference board panel 3), `aria-hidden`.
- Order (both boards): icon tile → title → reason → action. Tile and title are the page's static
  shell, reason and action come from `SessionRecovery` (Route).
- Icon tile: 64 px circle as on the reference board panel 3 (the flow board's rounded square is
  not used): `mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-primary-soft
text-primary`, icon `size-8`. Used in this page only, so the classes stay in `page.tsx`
  (web-patterns §9, last row); `WelcomeFeature` (`size-10 rounded-md`) is not touched and no shared
  class is added. Icon colour on `bg-primary-soft` is `text-primary` (`#c2410c`), never
  `accent-bright` (D-01-21).
- Card layout: centred `text-center` heading block (`page-title`, `page-subtitle` for the reason),
  as Login. No new tokens.

### Strings (`features/i18n/messages`; `uk` texts confirmed at HUMAN_SPEC_APPROVAL, A2)

| Key                                  | `en`                                                                                            | `uk`                                                                                                      |
| ------------------------------------ | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `auth.sessionExpired.pageTitle`      | Session Expired · Archipelago                                                                   | Сесію завершено · Archipelago                                                                             |
| `auth.sessionExpired.heading`        | Session Expired                                                                                 | Сесію завершено                                                                                           |
| `auth.sessionExpired.expired`        | Your session has ended due to inactivity or the 30-day limit. Please sign in again to continue. | Вашу сесію завершено через неактивність або досягнення 30-денного ліміту. Увійдіть знову, щоб продовжити. |
| `auth.sessionExpired.replaced`       | Your session is no longer valid because you signed in on another device.                        | Ваша сесія більше не дійсна, бо ви увійшли на іншому пристрої.                                            |
| `auth.sessionExpired.logInWithEmail` | Log in with Email                                                                               | Увійти через електронну пошту                                                                             |

Reused unchanged: `auth.signIn.email`, `password`, `submit`, `submitting`, `submitWaiting`,
`forgotPassword`, `rateLimitedTitle`, `rateLimitedWaitUnknown`, `errors.*`. Parity test covers the
new keys.

### BFF and data

- `POST /api/auth/sign-in` (existing, US-01-01-web): `204` creates the session; it revokes the
  previous NestJS session (SES-01, ADR-010). Errors mapped by `code` as on Login (web-patterns §7);
  a `401 invalid_credentials` is an ordinary failure, not "session ended".
- No new route handler and no new NestJS call. The api contract of US-01-04-api is not touched;
  `reason` comes from `/api/session/clear` / `useSessionEndedRedirect` (US-01-15-web, D-01-25).
- `returnTo` is never sent to the BFF; it is only a client navigation target, validated at success.

### Accessibility

- Keyboard: Tab reaches the toggle, then **Log in with Email**; Enter reveals the form and focus
  moves to Email; Tab order Email → Password → Show/Hide → Sign In → Forgot Password?.
- One `h1`; reason as a paragraph (not colour-coded); icon `aria-hidden`.
- Labels and errors via `Field`; toasts in the polite region, never take focus (§7).
- 360 px: the `AuthLayout` card is full width with `px-4`; button and form full width, no
  horizontal scroll (NFR-005 / BRD D9 as on Login).

### Tests (ADR-001; levels for the planner)

| Level     | Target                                                           | Covers                                                                                                                                                                                                            |
| --------- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| unit      | `recovery-destination.spec.ts`                                   | AC-3, AC-4 vectors: valid path + query, locale swap both ways, bare-locale target keeps its query (`/uk?x=1` → `/en?x=1`), every reject case listed in AC-4 incl. `/en/login/` and `/en/session-expired/`, absent |
| unit      | `session-expired-query-schema.spec.ts`                           | AC-1: `expired`, `replaced`, missing, unknown, array `reason`; `returnTo` string / array / missing                                                                                                                |
| hook      | `use-sign-in-form.spec.tsx` (extend)                             | AC-3: recovery success → destination with current locale; no option → Dashboard; focus Email in recovery                                                                                                          |
| component | `session-recovery.spec.tsx`                                      | AC-1 texts per reason, AC-2 only one action, reveal + focus, no register / dashboard link; AC-5 loading                                                                                                           |
| component | `sign-in-form.spec.tsx` (extend)                                 | register line hidden only in recovery mode                                                                                                                                                                        |
| unit      | `redirect-by-session.spec.ts` / `session-paths.spec.ts` (extend) | AC-6                                                                                                                                                                                                              |
| page      | `session-expired/page.spec.tsx`, `login/page.spec.tsx` (extend)  | metadata; icon tile (`Lock`, `aria-hidden`) precedes the `h1`, both outside Suspense; Login renders `SignInForm` without `recovery` (AC-3)                                                                        |
| component | `locale-toggle.spec.tsx` (extend)                                | AC-1: toggle keeps `?reason=…&returnTo=…`                                                                                                                                                                         |
| unit      | messages parity (existing)                                       | new keys in `en` and `uk`                                                                                                                                                                                         |

## Open points

- **Redirect chain definition (AC-4) — confirmed** by the human at HUMAN_SPEC_APPROVAL
  (2026-11-15): "target is an auth page or carries its own `returnTo`" (epic §6.4 does not define
  it). Such targets would otherwise bounce through the proxy (AUTH_PATHS → Dashboard) anyway.
- **`uk` texts (A2) — confirmed** by the human at HUMAN_SPEC_APPROVAL (2026-11-15).
- **Promote at HUMAN_ACCEPTANCE:** web-patterns §2 lists `PUBLIC_PATHS` / `AUTH_PATHS` with
  `/session-expired`; §11/§7 note "Session Recovery sign-in =
  `SignInForm recovery`, `recoveryDestination`; Login never reads `returnTo`" (D-01-26).
- US-01-11-web adds Continue with Google above an "or" divider on this card and must carry the same
  `returnTo` through its flow (D-01-26).

## Spec checklist trace (clarification)

| Checklist item                                                          | Where                                        |
| ----------------------------------------------------------------------- | -------------------------------------------- |
| Route, metadata, `reason` / `returnTo`; PUBLIC/AUTH paths + proxy tests | Route; AC-1, AC-6; Tests                     |
| UI states incl. 429, 360 px, focus                                      | UI states; Accessibility; AC-2, AC-5         |
| Success destination + vectors                                           | `recovery-destination.ts`; AC-3, AC-4; Tests |
| Reuse of sign-in form without changing Login                            | Components "Seam for the form"; AC-3         |
| `en` + `uk` keys, reuse of sign-in keys                                 | Strings                                      |
| Toggle keeps the query                                                  | AC-1; UI states; Tests                       |
| Mockup panels and corrections                                           | Design                                       |
