---
artifact_type: implementation_plan
story: US-00-07-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T12:26:20Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-07-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-07-web/spec-review.md, version: 1 }
---

# US-00-07-web — Implementation plan

## Approach

The three pages become pure composition: `await resolveLocale(params)`, static message markup, and
one `<Suspense>` holding a server gate that awaits `requireAccount(locale)` (spec → Components).
The verdict logic (`requireAccount`, `/api/session/clear`, proxy) is reused unchanged, already
tested; only *where* the read sits moves. Two small gates and one fallback join
`UnverifiedBannerGate` in `features/auth/components`. `instant = false` disappears from the pages and the
`(onboarding)` layout and stays only on `(protected)/layout.tsx` (sidebar cookie, AC-4). Structural
glob specs lock the rule for later Projects pages (D-02-05).

## Changes

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `src/features/auth/components/session-gate.tsx` (create) | `SessionGate({ locale }: { locale: Locale }): Promise<null>` — awaits `requireAccount(locale)` (import from `../utils/require-account`), returns `null`; exists only for the redirect | 1, 2, 5 |
| 2 | `src/features/auth/components/account-email-gate.tsx` (create) | `AccountEmailGate({ locale }: { locale: Locale }): Promise<ReactElement>` — awaits `requireAccount(locale)`, returns `<AccountEmail locale account />` (incl. `null`) | 1, 2, 5 |
| 3 | `src/features/auth/components/account-email-fallback.tsx` (create) | `AccountEmailFallback({ locale }: { locale: Locale })` — `section.card` with `aria-busy="true"`, one-off Tailwind min height (§9), sr-only `<p role="status">` with `common.loading` (Decision D3); no heading, no id, nothing focusable | 7 |
| 4 | `src/features/auth/index.ts` (modify) | Export `SessionGate`, `AccountEmailGate`, `AccountEmailFallback`; **remove** `AccountEmail` (no importer outside the feature after #6, §8 "exports only what other modules use"); `requireAccount` stays (spec) | 1 |
| 5 | `src/app/[locale]/(protected)/dashboard/page.tsx` (modify) | Drop `instant`, its comment, the `requireAccount` import and await; render h1/subtitle as today + `<Suspense fallback={null}><UnverifiedBannerGate locale /></Suspense>` | 1, 2, 5, 7 |
| 6 | `src/app/[locale]/(protected)/account/page.tsx` (modify) | Same removals; h1/subtitle + `<Suspense fallback={<AccountEmailFallback locale />}><AccountEmailGate locale /></Suspense>` | 1, 2, 5, 7 |
| 7 | `src/app/[locale]/(onboarding)/welcome/page.tsx` (modify) | Same removals; static content unchanged + `<Suspense fallback={null}><SessionGate locale /></Suspense>` (last child) | 1, 2, 5 |
| 8 | `src/app/[locale]/(onboarding)/layout.tsx` (modify) | Remove `instant = false` and its comment (C4) | 1 |
| 9 | `apps/web/docs/patterns/06-suspense.md` (modify) | Replace L5–16 and L17–22 with the spec → Pattern texts rows (≤5 lines per rule, cite US-00-07-web, D-02-05) | 1, 2 |
| 10 | `apps/web/docs/patterns/11-bff-session.md` (modify) | Reword L24–27 opening per spec → Pattern texts; rest of the bullet kept | 2, 6 |

Unchanged: spec → Components "Unchanged", `proxy.ts`, `/api/session/clear`; no new message keys.

## Impact

- **Behavior kept:** ended session → `/api/session/clear?locale&returnTo` → Session Expired
  (D-01-25); `null` → page renders (AC-5); one NestJS read per request render via React `cache`
  (R3); sidebar state with no flash (AC-4); `ACCOUNT_EMAIL_HEADING_ID` focus after `409`.
- **Behavior changed (accepted, C1):** first document load with an ended session streams the shell
  + static frame, then a meta-tag redirect instead of an HTTP 307. Dashboard banner and Account card
  stream in after the frame.
- **Build:** without `(onboarding)`'s `false`, Welcome's static shell is validated again.
  Checked: `AuthLayout` (`LocaleToggle` → `usePathname`, as on `(auth)` pages) and
  `SignedOutListener` (effect only) read no request data; the only runtime read is inside
  `<Suspense>`. `pnpm build` proves it.
- **Tests rewritten** (rule change D-01-37/D-02-05, not hiding a defect): the list in spec →
  Tests "Replaced assertions". Additionally the page specs and the `(onboarding)` layout spec drop
  their `instant` named import (a named import of a removed export fails typecheck); the "no
  instant" proof moves to the glob spec (#T1). The Welcome spec mocks `SessionGate: () => null`
  in its `@/features/auth` mock (RTL cannot render an async Server Component); the Account spec
  mocks `AccountEmailGate`/`AccountEmailFallback` instead of `AccountEmail`.
- `(protected)/layout.spec.tsx` stays as is (titles citing US-00-04-web AC-6 may be re-pointed to
  D-02-05; assertions unchanged).

## Migration

None.

## Decisions

| # | Decision | Why / source |
| --- | --- | --- |
| D1 | No `loading.tsx`; the page's static frame is the instant UI, gates in `<Suspense>` | `02-guides/authentication-with-cache-components.md` Step 2 (session read behind a boundary; rest prerenders) |
| D2 | `instant = false` kept only on `(protected)/layout.tsx` | `03-api-reference/03-file-conventions/02-route-segment-config/instant.md` "Disabling instant", "Disabling static shell validation"; `02-guides/instant-navigation.md` "Opting out" (sibling pages still validated) |
| D3 | Spec-review F2: **`role="status"`** on the sr-only `common.loading` text (option A), plus `aria-busy` on the card | Matches the repo precedent `VerifyEmailFallback`; testable with `getByRole('status')` |
| D4 | Redirect thrown inside the gate is a streamed meta-tag redirect on first load | `03-api-reference/04-functions/redirect.md` (streaming context) |
| D5 | React `cache` kept, no `'use cache'` / `'use cache: private'` | C3; §11; `instant-navigation.md` "Opting out" (private cache would hold the account ≥5 min) |
| D6 | No new dependency; no Playwright | C2, ADR-001 Decision 3 |

No new project-wide convention or ADR.

## AC → test matrix

Cases already listed in spec → "Tests (for PLANNING)" apply; rows add only what the plan settles.

| AC | Test level | Test file | Cases |
| --- | --- | --- | --- |
| AC-1 | unit (page) | `src/app/[locale]/(protected)/dashboard/page.spec.tsx` | resolves while `requireAccount` never settles; `requireAccount` 0 calls; `Suspense` (fallback `null`) wraps one `UnverifiedBannerGate {locale}` after the subtitle; en/uk h1 + subtitle |
| AC-1, AC-7 | unit (page) | `src/app/[locale]/(protected)/account/page.spec.tsx` | resolves while pending; `Suspense` with `AccountEmailFallback {locale}` fallback wraps one `AccountEmailGate {locale}`; h1 `tabIndex -1` en/uk |
| AC-1, AC-5 | component (page) | `src/app/[locale]/(onboarding)/welcome/page.spec.tsx` | existing render cases kept; `Suspense` (fallback `null`) wraps `SessionGate {locale}`; resolves while pending; source imports no `requireAccount` and no `verif` |
| AC-1, AC-6 | unit (structural) | `src/app/[locale]/session-gating.spec.ts` (create, `// @vitest-environment node`, precedent `features/server-entries.spec.ts`) | #T1: under `(protected)/**` and `(onboarding)/**` no `page.tsx`/`layout.tsx` exports `instant` (`export const instant` or `export { … instant … }`) except `(protected)/layout.tsx`; scan finds ≥4 files; no `page.tsx` there imports `requireAccount`; no `'use cache'` directive (incl. `'use cache: private'`) under `app/[locale]`, `features/auth`, `lib/api`, `lib/auth`; matcher self-tests (accepts both export forms and both directives) |
| AC-1 | unit | `src/app/[locale]/(onboarding)/layout.spec.tsx` | existing composition cases; `instant` test removed (covered by #T1) |
| AC-2, AC-5 | unit | `src/features/auth/components/session-gate.spec.tsx` (create) | en/uk → `requireAccount` once with locale; Account → `null`; `null` → `null`; `NEXT_REDIRECT` propagates |
| AC-2, AC-5 | unit | `src/features/auth/components/account-email-gate.spec.tsx` (create) | en/uk → element `AccountEmail` with `{ locale, account }`; `null` pass-through; `NEXT_REDIRECT` propagates, nothing returned |
| AC-7 | component | `src/features/auth/components/account-email-fallback.spec.tsx` (create) | en/uk: `section.card` with `aria-busy="true"`; `getByRole('status')` text `Loading…`/`Завантаження…`; no heading, no `ACCOUNT_EMAIL_HEADING_ID`; nothing focusable |
| AC-2 | unit / int (existing) | `require-account.spec.ts`, `unverified-banner-gate.spec.tsx`, `app/api/session/clear/route.int-spec.ts` | unchanged, must stay green |
| AC-3 | unit (existing) | `src/features/auth/utils/redirect-by-session.spec.ts` | unchanged |
| AC-4 | unit (existing) | `src/app/[locale]/(protected)/layout.spec.tsx`, `read-sidebar-collapsed.spec.ts` | `instant === false` and sidebar cases kept |
| AC-6 | unit (existing) | `src/features/auth/utils/require-account.spec.ts` | React `cache`, one read |
| AC-1, AC-2 | manual (dev) | recorded in `implementation.md` | Navigation Inspector (`instant.md` "Inspecting loading states"): Dashboard ↔ Account frame before verdict; Welcome → Dashboard waits only for layout; ended-session first load ends on Session Expired with `reason`+`returnTo`; Account Resend → `409` → focus on Email heading, no fallback flash |

## Checks

Beyond the baseline, REVIEW runs (from repo root):

1. `pnpm --filter @archipelago/web prisma:generate`
2. `pnpm --filter @archipelago/web lint`, `typecheck`, `test`
3. `pnpm --filter @archipelago/web build` — proves Welcome's static shell (Impact → Build)
4. `pnpm format:check`
5. `pnpm db:up` then `pnpm --filter @archipelago/web test:int` (session-clear regression)
6. Confirm the Navigation Inspector record in `implementation.md` (four observations)
