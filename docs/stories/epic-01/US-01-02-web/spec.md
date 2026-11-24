---
artifact_type: specification
story: US-01-02-web
layer: web
version: 1
status: APPROVED
risk: normal
updated_at: 2026-11-15T08:30:00Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-01/US-01-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-02-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 16 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 02fa901579cf }
---

# US-01-02-web — Welcome screen

## Summary

A signed-in user who has just registered (or signed up with Google) lands on a static Welcome page
at `/<locale>/welcome`: centered layout without sidebar, a heading, a subtitle, three feature rows
and one action, **Skip for Now**, which opens Dashboard. No API call, no stored onboarding state
(D-01-23); the page is only _offered_ by the registration and Google new-account redirects, which
other stories add.

## Acceptance criteria

- **AC-1** Given a signed-in user opens `/<locale>/welcome`, then the page renders in the centered
  layout (`AuthLayout`: logo card, language toggle) with no sidebar and no "Go to Dashboard"
  button, showing one `h1`, the subtitle, three feature rows and **Skip for Now** as the only
  action, in the locale of the URL. _(ONB-01, ONB-AC-04 partly: Create First Project is EPIC-06,
  UI-AC-06, UI-AC-07 partly, UI-05, D-01-01, C2)_
- **AC-2** Given the Welcome page, when the user activates **Skip for Now**, then the browser
  navigates to `/<locale>/dashboard` (same locale) and nothing is created or sent: the control is a
  link, not a form or button, and the page makes no BFF call. _(ONB-AC-06, ONB-AC-19, ONB-AC-20,
  C4)_
- **AC-3** Given an Unverified user, then Welcome and Skip for Now behave exactly as for a verified
  one: the page reads no verification status, shows no verification banner, and nothing changes
  the status. _(ONB-AC-05, ONB-AC-23, ONB-AC-29, C4)_
- **AC-4** Given a user who has left Welcome, then nothing re-offers it: no navigation item, menu,
  link or sign-in redirect in the app points to `/welcome` (normal sign-in still opens Dashboard);
  and a direct visit to the URL still renders the page, creates nothing, and Skip opens Dashboard.
  _(ONB-07, D11, D-01-23, C1)_
- **AC-5** Given no session cookie, then a request to `/<locale>/welcome` is redirected to
  `/<locale>/login` by the proxy; given a session cookie that NestJS refuses with `session_invalid`
  (or with no stored credentials), then the page redirects to `/api/session/clear?locale=<locale>`;
  given any other account-read failure, then the page still renders. A signed-in request to
  `/welcome` is **not** redirected to Dashboard by the proxy. _(D-01-13, C4, web-patterns §2, §11)_
- **AC-6** Given the page in `en` or `uk`, then every string comes from the message files (C3
  texts), both files have the same keys, decorative icons are hidden from assistive technology, the
  keyboard order is language toggle → Skip for Now, Skip for Now shows the focus ring, and the
  layout has no horizontal scroll at 360 px. _(NFR-005 via D-01-19…22, BRD D9, C3, D-01-18)_

## Out of scope

- **Create First Project** button and the guided steps (EPIC-06, D-01-01); the redirects that open
  Welcome (US-01-03-web, US-01-11-web); Dashboard content (EPIC-07, D-01-02).
- The lighthouse illustration (decorative, no asset; C2).
- Any stored onboarding state, BFF or API change (C1, D-01-23).

## Design — web

### Route

| Item      | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Path      | `/<locale>/welcome` (D-01-13) → `src/app/[locale]/(onboarding)/welcome/page.tsx`                                                                                                                                                                                                                                                                                                                                                                                   |
| Group     | New `(onboarding)` route group with `layout.tsx` composing `AuthLayout` around `children` (same shape as `(auth)/layout.tsx`). Outside `(auth)` because the proxy sends signed-in users away from `AUTH_PATHS`; outside `(protected)` because that layout has the sidebar. The EPIC-06 step pages join this group. Route groups add no URL segment, and do not give access control (`03-file-conventions/route-groups.md`; `apps/web/AGENTS.md` "Web rules"). |
| Rendering | Server Component page, no Client leaf except the existing `AuthLayout` parts. `await params` via `resolveLocale`, then `await requireAccount(locale)` (result unused: the page shows no account data), exactly like `dashboard/page.tsx`. No `loading.tsx` and no `<Suspense>` around `children` in the group layout, so the `requireAccount` redirect verdict precedes any paint (web-patterns §6, same reason as `(protected)`).                                  |
| Metadata  | `generateMetadata` returns `{ title: messages.auth.welcome.pageTitle }` (`03-file-conventions/01-metadata`; pattern of `login/page.tsx`).                                                                                                                                                                                                                                                                                                                           |
| Redirects | None added. `proxy.ts` / `redirectBySession` already treat `/welcome` as protected (not in `PUBLIC_PATHS`, not in `AUTH_PATHS`): no cookie → login, cookie → pass (`03-getting-started/16-proxy.md`; web-patterns §2). No code change, only tests.                                                                                                                                                                                                                 |

Plan note: confirm with `pnpm --filter @archipelago/web build` that the page prerenders correctly
under Cache Components like `dashboard/page.tsx` (it reads request data through `requireAccount`);
if the build asks for it, the group layout takes the same `instant = false` treatment as
`(protected)/layout.tsx`, nothing else changes.

### Components

```text
src/app/[locale]/(onboarding)/
├── layout.tsx                       # <AuthLayout>{children}</AuthLayout>
└── welcome/page.tsx                 # composition: heading, subtitle, 3 × WelcomeFeature, ButtonLink
src/components/ui/
├── button-variants.ts               # buttonVariants (cva) moved out of button.tsx, no 'use client'
├── button.tsx                       # imports buttonVariants; behavior unchanged
└── button-link.tsx                  # <ButtonLink href variant> = next/link + buttonVariants
src/features/auth/components/
└── welcome-feature.tsx              # one feature row (UI only)
```

- `page.tsx` (web-patterns §8: composition only, static markup with message texts): `<div
className="text-center">` with `h1.page-title` and `p.page-subtitle` (as `login/page.tsx`), then
  `<ul>` of three `WelcomeFeature` (`icon`, `title`, `description` props), then
  `<ButtonLink href={`/${locale}/dashboard`} variant="outline">{welcome.skip}</ButtonLink>` in a
  `div` flex container, the slot Create First Project joins in EPIC-06.
- `WelcomeFeature` (`<li>`): icon tile `flex size-10 shrink-0 items-center justify-center
rounded-md bg-primary-soft text-primary` with the lucide icon `aria-hidden="true"
className="size-5"`, then title (`text-sm font-semibold text-foreground`) and description
  (`text-sm text-muted-foreground`). Props type `WelcomeFeatureProps` beside the component. Not
  exported from `features/auth/index.ts` unless `page.tsx` needs it: it does (the page is in
  `app/`), so add `WelcomeFeature` to the feature's `index.ts`.
- Icons (mockup rows, lucide 1.72.0 verified present): `Target` (projects), `TrendingUp` (goals),
  `CalendarCheck` (weekly focus).
- `ButtonLink` exists because Skip for Now is navigation (C4), and the button style has one home in
  `components/ui` (web-patterns §9). `buttonVariants` moves to a directive-free file because a
  Server Component cannot call a function exported from a `'use client'` module. `ButtonLink`
  props: `ComponentProps<typeof Link> & VariantProps<typeof buttonVariants>`; className
  `cn(buttonVariants({ variant, size }), className)`. No `isLoading` (it is a link).
- Reused: `AuthLayout`, `Logo`, `LocaleToggle`, `.page-title`, `.page-subtitle`, `.card`,
  `focus-ring`, `outline` variant (border, `bg-card`, `shadow-sm`).

### Form

None. No inputs, no Zod schema, no submit. Skip for Now is a link (AC-2).

### UI states

| State                  | Shows                                                                                                                                                               |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loaded                 | Heading, subtitle, three rows, Skip for Now (enabled).                                                                                                              |
| Loading                | None: no data load; no `loading.tsx` (web-patterns §6).                                                                                                             |
| Empty                  | Not applicable.                                                                                                                                                     |
| Error (account read)   | Account read failing other than `session_invalid` changes nothing: the page renders (web-patterns §11). `session_invalid` redirects to `/api/session/clear`.        |
| Success                | Navigation to Dashboard; no confirmation, no toast.                                                                                                                 |
| Disabled               | None.                                                                                                                                                               |

### Design

- Source: `onboarding-journey.png` panel 1, content area only, without the lighthouse
  illustration and without the 👋 emoji (C2, C3). `workspace-welcome-screen.png` is superseded (no
  sidebar, no "Go to Dashboard"; design README, UI-AC-06, C11); `sign-in-welcome.png` is not a
  reference (it is the sign-in page).
- Single action is `outline` (mockup: Skip for Now is the outline button), not the orange fill;
  Create First Project's `default` button is not drawn (D-01-01).
- Layout: the existing `AuthLayout` card (`max-w-md`) with logo; content centered text for heading
  and subtitle, rows left-aligned. Where the mockup shows a left illustration and a wide card, the
  centered layout wins (UI-AC-06).
- Colors: no new token or class. Icon tile is `--primary` on `--primary-soft` (accent on soft fill
  is `#c2410c`, D-01-21; pair already asserted by `theme.spec.ts`). Orange is never used as text
  elsewhere here.

### Strings

New namespace `auth.welcome` in `messages/en.json` and `messages/uk.json` (C3; uk terms per
D-01-18, no plural forms):

| Key                           | en                                                                                                   | uk                                                                                                                       |
| ----------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `pageTitle`                   | Welcome                                                                                              | Ласкаво просимо                                                                                                          |
| `heading`                     | Welcome to Archipelago                                                                               | Вітаємо в Archipelago                                                                                                    |
| `subtitle`                    | A simple space to focus on what truly matters, make progress, and keep your long-term goals in view. | Простий простір, щоб зосередитися на справді важливому, рухатися вперед і не втрачати з поля зору довгострокові цілі.    |
| `features.projects.title`     | Turn your priorities into projects                                                                   | Перетворіть пріоритети на проєкти                                                                                        |
| `features.projects.description` | Choose what really matters right now.                                                              | Оберіть, що справді важливо зараз.                                                                                       |
| `features.goals.title`        | Set meaningful goals                                                                                 | Ставте змістовні цілі                                                                                                    |
| `features.goals.description`  | Break big ambitions into clear steps.                                                                | Розбийте великі амбіції на зрозумілі кроки.                                                                              |
| `features.focus.title`        | Keep a weekly focus                                                                                  | Тримайте тижневий фокус                                                                                                  |
| `features.focus.description`  | Stay aligned and make consistent progress.                                                           | Залишайтеся узгодженими та рухайтеся стабільно.                                                                          |
| `skip`                        | Skip for Now                                                                                         | Пропустити поки що                                                                                                       |

`pageTitle` is the plain "Welcome" / «Ласкаво просимо» as C3 records it. Other pages append
" · Archipelago"; this is an inconsistency for the owner to confirm (Open points).
The existing messages parity test covers the new keys.

### BFF and data

- No route handler, no api-client call, no new `lib/api` adapter, no session effect. The only
  server read is the existing `requireAccount(locale)` (`features/auth/utils/require-account.ts`,
  `GET` account via `lib/api/get-account.ts`), unchanged.
- API errors: only through `requireAccount` (see AC-5, UI states); no error toast on this page.
- Nothing in the app links to `/welcome` (AC-4): `nav-items.ts`, `ProfileMenu`, sign-in redirect
  stay unchanged; a test asserts they do not contain a `/welcome` target.

### Accessibility

- One `h1`; rows are a `<ul>` of `<li>`; icons `aria-hidden`; no information by color alone.
- Keyboard order: language toggle → Skip for Now (the single tab stop in the card); `Enter` follows
  the link. Focus ring is the shared `focus-ring` (`#c2410c`, D-01-22) from `buttonVariants`.
- `<html lang>` and `generateMetadata` follow the route locale (web-patterns §10).
- 360 px (BRD D9): card is `w-full max-w-md` with the page's 16 px gutter; text wraps, no fixed
  widths; no horizontal scroll.

### Tests (for planning; names the checks, plan assigns them)

| AC   | Check                                                                                                                                                                            |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | page render en/uk: one `h1`, subtitle, three `li`, one link, no `button`, no `nav`/sidebar; `(onboarding)/layout` composes `AuthLayout`                                          |
| AC-2 | link `href` is `/en/dashboard` and `/uk/dashboard`; no `form`; no fetch/`lib/api` call beyond the mocked `requireAccount`                                                       |
| AC-3 | page imports no verification source; render has no banner/status text                                                                                                           |
| AC-4 | nav items and profile menu contain no `/welcome` target; existing sign-in test keeps asserting Dashboard; direct render creates nothing (no mutation calls)                      |
| AC-5 | `requireAccount` called with the locale; proxy: `/en/welcome` without cookie → `/en/login`, with cookie → pass; `isAuthPath('/welcome')` and `isPublicPath('/welcome')` false      |
| AC-6 | messages parity and text equality with the table; icons `aria-hidden`; `ButtonLink` and `Button` spec (variants unchanged after the `buttonVariants` move); link has `focus-ring` |

## Open points

- `pageTitle` has no " · Archipelago" suffix, as C3 recorded it; other pages use it. Kept per the
  approved clarification; the owner may align it at acceptance (one key per language).
- `ButtonLink` and the `buttonVariants` extraction add a small `components/ui` change. It is the
  smallest way to keep the button style in one home while Skip stays a link (C4); the plan should
  keep `button.spec.tsx` green unchanged.
- Whether the `(onboarding)` layout needs `instant = false` is settled by the build (Route note).
