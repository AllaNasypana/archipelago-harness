---
artifact_type: plan
story: US-01-02-web
layer: web
version: 1
status: APPROVED
risk: normal
updated_at: 2026-11-15T09:30:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-01/US-01-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-02-web/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-02-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 16 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 02fa901579cf }
---

# US-01-02-web — Implementation plan

## Approach

Add a static Server Component page `/<locale>/welcome` in a new `(onboarding)` route group whose
layout wraps `AuthLayout` (as `(auth)/layout.tsx`) and sets `instant = false`. The page copies the
`dashboard/page.tsx` shape: `resolveLocale`, `await requireAccount(locale)` (result unused), then
static markup from the new `auth.welcome` messages. Skip for Now is a link, so `buttonVariants`
moves to a directive-free `button-variants.ts` (a Server Component cannot call a function from a
`'use client'` module) and a thin `ButtonLink` reuses it. One small UI-only `WelcomeFeature` row
component is added to `features/auth`. No BFF, api-client, session, proxy or schema change; the
proxy and nav code are only covered by new tests. This is the smallest way to keep the button
style in one home (web-patterns §9) while honouring C4.

## Changes

Order follows web-patterns §8 (types → utils/schemas → actions → hooks → components → route → BFF).
No types, schemas, actions, hooks or BFF files are needed.

| #   | File (create / modify)                                           | What and why                                                                                                                                                                                                                  | AC                  |
| --- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| 1   | modify `src/features/i18n/messages/en.json`                      | Add `auth.welcome` (`pageTitle`, `heading`, `subtitle`, `features.{projects,goals,focus}.{title,description}`, `skip`) with the spec's en texts. `Messages` type follows the en file.                                          | AC-1, AC-6          |
| 2   | modify `src/features/i18n/messages/uk.json`                      | Same keys, uk texts from the spec table (same key set; parity test).                                                                                                                                                          | AC-6                |
| 3   | create `src/components/ui/button-variants.ts`                    | Move `buttonVariants` (cva, unchanged classes/variants) out of `button.tsx`; no `'use client'`. Role: shared style home (§9).                                                                                                | AC-2, AC-6          |
| 4   | modify `src/components/ui/button.tsx`                            | Import `buttonVariants` from `./button-variants`; behavior and markup unchanged. `button.spec.tsx` stays untouched and must pass.                                                                                           | AC-6 (no regress.)  |
| 5   | create `src/components/ui/button-link.tsx`                       | `ButtonLink`: `next/link` with `cn(buttonVariants({ variant, size }), className)`; props `ComponentProps<typeof Link> & VariantProps<typeof buttonVariants>`; no `isLoading`; no directive (works in Server Components).      | AC-2, AC-6          |
| 6   | create `src/features/auth/components/welcome-feature.tsx`        | `WelcomeFeature` `<li>`: icon tile (`aria-hidden` lucide icon, `size-5`), title, description; `WelcomeFeatureProps` beside it (`icon: LucideIcon`, `title`, `description`). UI only, no data.                                | AC-1, AC-6          |
| 7   | modify `src/features/auth/index.ts`                              | Export `WelcomeFeature` (the page in `app/` needs it).                                                                                                                                                                        | AC-1                |
| 8   | create `src/app/[locale]/(onboarding)/layout.tsx`                | `export const instant = false` (comment: `requireAccount` in the page reads the session cookie outside `<Suspense>`, as `(protected)`) and `<AuthLayout>{children}</AuthLayout>`. No `<Suspense>`, no `loading.tsx` (§6).      | AC-1, AC-5          |
| 9   | create `src/app/[locale]/(onboarding)/welcome/page.tsx`          | `generateMetadata` (`auth.welcome.pageTitle`); page: `resolveLocale`, `await requireAccount(locale)`, `div.text-center` with `h1.page-title` + `p.page-subtitle`, `<ul>` of 3 `WelcomeFeature` (`Target`, `TrendingUp`, `CalendarCheck`), `div` flex with `<ButtonLink href={`/${locale}/dashboard`} variant="outline">`. Composition only (§8). | AC-1…AC-6           |

Generated files: none touched. Promotion candidates for HUMAN_ACCEPTANCE (not edited here): web-patterns §6 `(onboarding)` `instant = false`; §9 "links styled as buttons use `ButtonLink`"; §10 title suffix.

## Impact

- `button.tsx` loses the in-file `buttonVariants`; it is not exported today, so only the move
  matters. All existing `Button` users and `button.spec.tsx` must behave identically.
- `proxy.ts`, `redirect-by-session`, `session-paths`, `require-account`, `nav-items.ts`,
  `ProfileMenu`, sign-in redirect: unchanged; gain regression tests only. `/welcome` stays outside
  `PUBLIC_PATHS` and `AUTH_PATHS`.
- `messages.spec.ts` parity test automatically covers the new keys.
- No BFF route, no `lib/api` call, no new dependency (`lucide-react` 1.72.0 already has the three
  icons, `next/link` and `class-variance-authority` already used).
- Must not change: nothing links to `/welcome` (AC-4); no verification status read (AC-3).

## Migration

None (no Prisma/`bff` schema change).

## Decisions

| Decision | Choice and why | Guide |
| --- | --- | --- |
| `instant` on `(onboarding)/layout.tsx` (spec-review F3) | Decide up front: `export const instant = false`, same reason and form as `(protected)/layout.tsx`: the page reads the session cookie via `requireAccount` with no `<Suspense>` above it (web-patterns §6), so default static-shell validation would flag it. Confirm with `pnpm --filter @archipelago/web build`; if the build shows it is not needed, keep it anyway only if build passes with it (cheap, consistent). | `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/02-route-segment-config/instant.md` |
| Route group `(onboarding)` | Separate group: outside `(auth)` (proxy bounces signed-in users from `AUTH_PATHS`), outside `(protected)` (sidebar). Groups add no URL segment and give no access control; the page's `requireAccount` and the proxy do. | `.../03-file-conventions/route-groups.md` |
| Page title | `generateMetadata` with plain "Welcome" / «Ласкаво просимо» as C3 recorded (F1: owner may add " · Archipelago" at acceptance; one key per language). | `.../03-file-conventions/01-metadata` |
| Proxy | No code change; protected-path behavior already covers `/welcome`. | `.../03-getting-started/16-proxy.md` (as cited in spec) |
| `ButtonLink` + `button-variants.ts` | Small `components/ui` primitive instead of styling a `Link` inline: keeps one home for the button style (§9); not an ADR matter (F2). `Button` is `'use client'` and cannot export a function to a Server Component. | — |

No new library, no architectural change; no ADR needed.

## AC → test matrix

Page tests follow `dashboard/page.spec.tsx` (call the async page, walk the element tree; mock
`@/features/auth` with `importActual` so `WelcomeFeature` stays real, `requireAccount` mocked; and
`render()` the resolved tree where roles are asserted). `ButtonLink` rendered under Testing Library.

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1 | component | `src/app/[locale]/(onboarding)/welcome/page.spec.tsx` | en and uk: exactly one `h1` with the heading, `p.page-subtitle` with the subtitle, 3 `li`, one link (role `link`), no `button`, no `nav`/`aside`, no "Go to Dashboard" text; heading/subtitle classes `page-title`/`page-subtitle`; titles/descriptions equal the spec table; `generateMetadata` title en "Welcome", uk «Ласкаво просимо»; unknown locale → `notFound()` |
| AC-1 | unit | `src/app/[locale]/(onboarding)/layout.spec.tsx` | composes `AuthLayout` around children (as `(auth)/layout.spec.tsx`); module exports `instant === false` |
| AC-1, AC-6 | component | `src/features/auth/components/welcome-feature.spec.tsx` | renders `li` with title and description; icon svg has `aria-hidden="true"`; icon tile classes |
| AC-2 | component | `welcome/page.spec.tsx` | link `href` is `/en/dashboard` and `/uk/dashboard` and label "Skip for Now" / «Пропустити поки що»; no `form`; no `button`; only `requireAccount` is mocked/called (no fetch: `fetch` spy not called) |
| AC-2, AC-6 | component | `src/components/ui/button-link.spec.tsx` (new) | renders `a` with `href`; default and `outline` variant classes equal `buttonVariants` output; has `focus-ring`; merges `className`; forwards props (`aria-label`) |
| AC-6 | unit | `src/components/ui/button.spec.tsx` (unchanged) | existing cases pass untouched after the move (F2); optional `button-variants.spec.ts` not needed |
| AC-3 | component | `welcome/page.spec.tsx` | primary: with `requireAccount` resolving an account and `null`, render has no `role="status"`/`alert`, no banner or "verify" text in en/uk; secondary: page source does not import a verification source (static) |
| AC-4 | unit | `src/components/layout/nav-items.spec.ts` (new) | no `navItems[].path` contains `welcome` |
| AC-4 | component | `src/components/layout/profile-menu.spec.tsx` (add case) | no link/menu item `href` contains `/welcome` |
| AC-4 | component | `src/features/auth/components/sign-in-form.spec.tsx` (existing) | existing `/en/dashboard`, `/uk/dashboard` cases keep passing; no `/welcome` expectation added |
| AC-4 | component | `welcome/page.spec.tsx` | direct render calls no mutation (only `requireAccount`), Skip link still `/<locale>/dashboard` |
| AC-5 | unit | `welcome/page.spec.tsx` | `requireAccount` awaited once with the route locale (en, uk); rejection (redirect) propagates and nothing renders; `null` account (other failure) still renders the `h1`; no markup before `requireAccount` resolves |
| AC-5 | unit | `src/proxy.spec.ts` (add cases) | `/en/welcome` without session cookie → redirect `/en/login`; with cookie → passes; signed-in is NOT redirected to dashboard; `/uk/welcome` same |
| AC-5 | unit | `src/features/auth/utils/session-paths.spec.ts` (add rows) | `isAuthPath('/welcome')` false, `isPublicPath('/welcome')` false |
| AC-5 | unit | `src/features/auth/utils/require-account.spec.ts` (existing) | `session_invalid`/no credentials → `/api/session/clear?locale=…` already covered; keep green, no change |
| AC-6 | unit | `src/features/i18n/utils/messages.spec.ts` (existing) | en/uk key parity covers `auth.welcome`; add no new case unless parity is not generic |
| AC-6 | component | `welcome/page.spec.tsx` | en and uk strings equal the spec table; decorative icons `aria-hidden`; DOM order of focusable elements inside the page: Skip link is the only one (toggle precedes it in `AuthLayout`); link has `focus-ring` class |
| AC-6 | manual (not automated) | `pnpm --filter @archipelago/web build` + browser at 360 px | no horizontal scroll, ring visible; reported by REVIEW, jsdom cannot assert layout |

## Checks

Beyond the baseline (`pnpm lint`, `pnpm typecheck`, `pnpm test` for `@archipelago/web`):

- `pnpm --filter @archipelago/web prisma:generate` before typecheck/test/build.
- `pnpm --filter @archipelago/web build` — confirms `/[locale]/welcome` prerenders under Cache
  Components with `instant = false` on `(onboarding)/layout.tsx` (F3); report the result.
- `pnpm --filter @archipelago/web test -- button.spec button-link.spec` to show `button.spec.tsx`
  unchanged and green (F2).
- `git diff --stat` shows `button.spec.tsx` unmodified.
- Manual at 360 px for horizontal scroll and Tab order (language toggle → Skip for Now).
