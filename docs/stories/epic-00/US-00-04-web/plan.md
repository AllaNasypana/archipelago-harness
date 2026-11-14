---
artifact_type: implementation_plan
story: US-00-04-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-14T20:21:05Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-04-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-04-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 12 }
  - { path: docs/stories/epic-01/US-01-13-api/spec.md, version: 1 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e9c4b124a4ff }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: d62ca60c074a }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 7eb57fc0e3ef }
---

# US-00-04-web — Implementation plan

All paths are relative to `apps/web/` unless they start with `docs/` or `packages/`. Next.js
docs are cited relative to `apps/web/node_modules/next/dist/docs/01-app/`.

## Approach

- **Shell.** A new `(protected)/layout.tsx` composes a generic `components/layout/AppShell`.
  It passes three things in as props: the sidebar cookie value, the `setSidebarCookie` Server
  Function, and a `<Suspense>`-wrapped `ShellProfile`. `components/layout` therefore never
  imports a feature other than `@/features/i18n` (spec Placement).
- **Account read.** One new authenticated adapter, `lib/api/get-account.ts`, follows the
  `sign-in.ts` shape. `features/auth`'s `requireAccount` wraps it in React `cache`, and both the
  dashboard page and `ShellProfile` call it, so a request makes one NestJS call and both get the
  same verdict.
- **Clear route.** `GET /api/session/clear` gets one extra branch: a valid BFF row whose
  credential NestJS refuses with `session_invalid` is ended. This prevents the redirect loop
  (ADR-010 "BFF").
- **Primitives.** The drawer and the collapsed-sidebar tooltips use Radix-based shadcn
  primitives, hand-written into `components/ui`. The profile panel is a hand-built disclosure,
  because there is no menu semantics yet.
- **Import cycle.** This story would create a module cycle through `features/auth/index.ts`. To
  break it, `SESSION_COOKIE` moves into `lib/auth`. See Impact, I-1.
- **Why this is the simplest way.** Each piece follows a pattern that already exists:
  `sign-in.ts`, `setLocaleCookie`, `requireSession`, and the `(auth)` layout. There is no new
  provider, store or abstraction.

## Changes

Order: types/constants → utils → adapter → actions → hooks → primitives → components → route →
BFF (web-patterns §8).

| #   | File (create / modify)                                         | What and why                                                                                                                                                                                                                                                                                                                                                 | AC              |
| --- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------- |
| 1   | `src/lib/auth/constants.ts` (modify)                           | Add `export const SESSION_COOKIE = '__Host-session'`, moved here from `features/auth/constants.ts`. This breaks the cycle described in Impact, I-1, and the BFF session cookie belongs to `lib/auth`.                                                                                                                                                       | — (I-1)         |
| 2   | `src/lib/auth/session.ts`, `src/lib/auth/session-cookie.ts` (modify) | Import `SESSION_COOKIE` from `./constants` instead of `@/features/auth`. After this change `lib/auth` imports no feature. No behavior change.                                                                                                                                                                                                         | — (I-1)         |
| 3   | `src/features/auth/constants.ts`, `utils/redirect-by-session.ts`, `index.ts` (modify) | Remove `SESSION_COOKIE` from `constants.ts` and from the `index.ts` export list. Nothing else imports it from there. `redirect-by-session.ts` imports it from `@/lib/auth/constants` instead, because a feature may depend on `lib`. `index.ts` adds `requireAccount` and `ShellProfile` (rows 9, 21).                                                    | — (I-1), AC-6   |
| 4   | `src/features/i18n/messages/en.json`, `uk.json` (modify)       | Add the `appShell.*` and `dashboard.*` keys exactly as in the spec's Strings table. The three `uk` accessible names (`nav.label`, `closeMenu`, `profile`) were confirmed at the spec gate (F3).                                                                                                                                                              | AC-1…AC-5, AC-7 |
| 5   | `src/components/layout/nav-items.ts` (create)                  | Constant array in D17 order: `{ key, path, icon, group: 'main' \| 'workspace' }` for dashboard, projects, goals, contributions, weekly-focus, reflection, then settings and account. Icons as the spec's Components list gives them.                                                                                                                        | AC-2            |
| 6   | `src/lib/utils/initials.ts` (create)                           | `initialsOf(fullName, locale: string): string` per C6. The locale is a plain `string`, so `lib` imports no feature. It trims, splits on whitespace, takes the first code point of the first and last words (`Array.from`, so surrogate pairs stay whole), and calls `toLocaleUpperCase(locale)`. It returns `''` for an empty input.                                                                                              | AC-1            |
| 7   | `src/lib/utils/active-path.ts` (create)                        | `isActivePath(pathname, locale, path)` is true when the pathname is exactly `/<locale><path>` or starts with `/<locale><path>/`.                                                                                                                                                                                                                             | AC-2            |
| 8   | `src/lib/api/get-account.ts` (create)                          | `getAccount(): Promise<Result<{ fullName: string }>>`, exactly as the spec's BFF and data section describes. It starts with `import 'server-only'`, reads `getSessionCredentials()` and returns `session_invalid` when that is `null`, then sends a GET with `Bearer` and `cache: 'no-store'`, with no `X-Client-Ip`. Any status other than 200 goes through `apiFailure(…, { expected: [[401, 'session_invalid']], fields: [] })`. A 200 body is checked for a string `fullName`. The whole call sits in one `try` that returns `unexpectedFailure`. It uses type-only `GetAccountData` and `AccountResponseDto`. | AC-6, AC-7      |
| 9   | `src/features/auth/utils/require-account.ts` (create)          | `const readAccount = cache(getAccount)` (React). `requireAccount(locale)` returns `{ fullName }` when the result is `ok`, calls `redirect('/api/session/clear?locale=<locale>')` when `error.code === 'session_invalid'`, and returns `null` for anything else. The redirect stays outside `cache`.                                                          | AC-6, AC-7      |
| 10  | `src/features/app-shell/constants.ts` (create)                 | `SIDEBAR_COOKIE = 'sidebar_collapsed'` and `SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 365`. The i18n constant of the same value is not exported, and a second feature must not import another feature's internals.                                                                                                                                           | AC-2            |
| 11  | `src/features/app-shell/utils/sidebar-cookie.ts` (create)      | `parseSidebarCollapsed(value: string \| undefined): boolean`. Only `'1'` gives `true`.                                                                                                                                                                                                                                                                       | AC-2            |
| 12  | `src/features/app-shell/utils/read-sidebar-collapsed.ts` (create) | `readSidebarCollapsed()` returns `parseSidebarCollapsed((await cookies()).get(SIDEBAR_COOKIE)?.value)`. It is a server helper (§8 utils, like `resolveLocale`).                                                                                                                                                                                       | AC-2            |
| 13  | `src/features/app-shell/actions/set-sidebar-cookie.ts` (create) | `'use server'`. `setSidebarCookie(collapsed: unknown)` ignores anything that is not a boolean, and otherwise sets `sidebar_collapsed` to `1` or `0` with `path=/`, `sameSite: 'lax'`, `secure` taken from `NODE_ENV` and a one-year `maxAge`. It is not HttpOnly. It mirrors `setLocaleCookie`.                                                             | AC-2            |
| 14  | `src/features/app-shell/index.ts` (create)                     | Exports `readSidebarCollapsed` and `setSidebarCookie`.                                                                                                                                                                                                                                                                                                       | AC-2            |
| 15  | `src/hooks/use-sidebar-collapse.ts` (create)                   | `useSidebarCollapse(initial, persist)` returns `{ isCollapsed, toggle }`. `toggle` sets the new state first, then calls `persist(next)` and swallows a rejection (same idea as `useLocaleToggle`).                                                                                                                                                         | AC-2            |
| 16  | `src/hooks/use-nav-items.ts` (create)                          | `useNavItems(locale, labels)`, where `labels = messages.appShell.nav` is passed in by the component, so `src/hooks` imports no feature (spec Placement). It reads `usePathname()` and returns the `nav-items` list as `{ key, href: '/<locale><path>', label, icon, group, isActive }`. With it, `SidebarNav` is `useI18n()` (a context hook) plus one hook call plus `map` (§8: derived values live in a hook). This file is added to the spec's list for that reason.                                                                     | AC-2            |
| 17  | `src/hooks/use-nav-drawer.ts` (create)                         | `{ isOpen, setIsOpen, close }`. The Radix Dialog handles Escape, the focus trap and focus return (row 19). "Following a link closes it" is done by `SidebarNav`'s `onNavigate` → `close`. That also covers a click on the current page's link, where the pathname does not change.                                                                       | AC-3            |
| 18  | `src/hooks/use-profile-menu.ts` (create)                       | `useProfileMenu(fullName, locale)`: the component passes `useI18n().locale` in, so the hook imports no feature. Returns `{ isOpen, toggle, panelId, buttonRef, rootRef, handleKeyDown, initials }`. ArrowDown opens. Escape closes and focuses the button. A `pointerdown` listener on `document` closes the panel on a click outside `rootRef`, and is added only while the panel is open. `initials` is `initialsOf(fullName, locale)`.                                       | AC-1, AC-4, AC-7 |
| 19  | `src/components/ui/sheet.tsx` (create)                         | A shadcn-style Sheet built on `@radix-ui/react-dialog`: Root, Trigger, Content (left side, with overlay), Title, Close. It is hand-written in the style of `button.tsx`, with no `components.json` and no `shadcn init`. The Close button comes after the children in the DOM, so the first link gets focus first. Radix gives `role="dialog"`, `aria-modal`, the focus trap, Escape, the outside click, focus return, and `aria-hidden` plus pointer blocking on everything outside. | AC-3            |
| 20  | `src/components/ui/tooltip.tsx` (create)                       | A shadcn-style Tooltip on `@radix-ui/react-tooltip`: Provider, Root, Trigger, Content. It opens on hover and on keyboard focus, and Escape dismisses it (WCAG 1.4.13).                                                                                                                                                                                        | AC-2            |
| 21  | `src/features/auth/components/shell-profile.tsx` (create)      | An async Server Component: `account = await requireAccount(locale)`, then `<ProfileMenu fullName={account?.fullName ?? null} />`.                                                                                                                                                                                                                           | AC-1, AC-6, AC-7 |
| 22  | `src/components/layout/sidebar-nav.tsx` (create)               | Client. Props: `isCollapsed?`, `onNavigate?`. Calls `useI18n()` and `useNavItems(locale, messages.appShell.nav)`. Renders a main list, then a Workspace list labelled by its heading (`sr-only` when collapsed). Each `next/link` gets `aria-current="page"` and `bg-primary-soft text-primary font-medium` when active. When collapsed, the label is `sr-only` and the link sits inside a Tooltip with the label text. The item classes live only here (§9). | AC-2, AC-3      |
| 23  | `src/components/layout/app-sidebar.tsx` (create)               | Client, shown at `md` and up (`hidden md:flex`). Props: `collapsed`, `onCollapsedChange`. Calls `useSidebarCollapse(collapsed, onCollapsedChange)`. Renders a `<nav aria-label={appShell.nav.label}>` with a `TooltipProvider`, `SidebarNav`, and a Collapse/Expand `Button variant="ghost"` using ChevronsLeft or ChevronsRight. The button has `aria-expanded={!isCollapsed}` and `aria-controls` pointing at the nav. | AC-2            |
| 24  | `src/components/layout/nav-drawer.tsx` (create)                | Client, shown below `md` (`md:hidden`). The Menu `Button size="icon"` is the Sheet trigger and gets `aria-expanded` from Radix. The Sheet has an `sr-only` Title "Menu" (its name), `aria-describedby={undefined}`, a `<nav aria-label>` containing `<SidebarNav onNavigate={close} />` always expanded, and a Close button named `appShell.closeMenu`.            | AC-3            |
| 25  | `src/components/layout/profile-menu.tsx` (create)              | Client. Prop: `fullName: string \| null`. Calls `useI18n()` and `useProfileMenu(fullName, locale)`. A disclosure `button` with `aria-expanded` and `aria-controls`, and a plain-text panel, as the spec's UI states describe: avatar (`aria-hidden`) with name text `sr-only md:not-sr-only` and ChevronDown (`hidden md:block`); neutral CircleUser with the accessible name "Profile"; the panel with or without avatar and name. An empty `initials` value shows CircleUser. | AC-1, AC-4, AC-7 |
| 26  | `src/components/layout/app-header.tsx` (create)                | Server. Props: `profile: ReactNode`. Renders `<header className="bg-card border-b">` containing `NavDrawer`, `Logo`, then on the right `LocaleToggle`, a divider (`hidden md:block`) and `{profile}`. Below `md` the gap is `gap-1`.                                                                                                                         | AC-1, AC-3      |
| 27  | `src/components/layout/app-shell.tsx` (create)                 | Server. Props: `collapsed`, `onCollapsedChange`, `profile`, `children`. Renders `AppHeader`, then a row of `AppSidebar` and `<main className="min-w-0 flex-1 bg-background …">{children}</main>`. `children` is not wrapped.                                                                                                                                  | AC-1…AC-3, AC-6 |
| 28  | `src/app/[locale]/(protected)/layout.tsx` (create; delete `.gitkeep`) | `export const instant = false`. Then `await resolveLocale(params)` and `await readSidebarCollapsed()`, and returns `<AppShell collapsed onCollapsedChange={setSidebarCookie} profile={<Suspense fallback={<ProfileMenu fullName={null} />}><ShellProfile locale={locale} /></Suspense>}>{children}</AppShell>`. There is no auth check. No `loading.tsx` is added. | AC-2, AC-6      |
| 29  | `src/app/[locale]/(protected)/dashboard/page.tsx` (create)     | `await requireAccount(locale)` comes first. Then an `h1.page-title` and a `p.page-subtitle` from `getMessages(locale).dashboard`, and a `generateMetadata` that sets `dashboard.pageTitle`, in the pattern of `(auth)/login/page.tsx`.                                                                                                                       | AC-5, AC-6      |
| 30  | `src/app/api/session/clear/route.ts` (modify)                  | `const account = (await getSession()) ? await getAccount() : null`. If `account && (account.ok || account.error.code !== 'session_invalid')` → 307 `/dashboard`. Otherwise `endSession()` → 307 `/login`. The handler calls `getAccount` directly, because `cache` does nothing in a Route Handler. The doc comment is updated.                                                                    | AC-6, AC-7      |
| 31  | `package.json`, `pnpm-lock.yaml` (modify)                      | `pnpm --filter @archipelago/web add -E @radix-ui/react-dialog @radix-ui/react-tooltip` pins the exact version pnpm resolves. The implementor records that version and confirms the React 19.3 peer range in `implementation.md`. No version is chosen here.                                                                                                | AC-2, AC-3      |
| 32  | `src/test/setup.ts` (modify, only if needed)                   | A minimal `ResizeObserver` stub, but only if the Radix Tooltip or Popper fails in jsdom without one. TEST_FIRST decides when it runs the tests.                                                                                                                                                                                                             | AC-2            |

Not changed: `proxy.ts`, `PUBLIC_PATHS`, `[locale]/layout.tsx`, `LocaleToggle`, `Logo`,
`Button`, `next.config.ts`, `lib/api/errors.ts`, the Prisma schema, `packages/api-client` (its
`GetAccountData` and `AccountResponseDto` are already generated and built into `dist`).

## Impact

- **I-1 Import cycle (resolved by rows 1–3).**
  - Today `lib/auth/session.ts` and `session-cookie.ts` import `SESSION_COOKIE` from
    `@/features/auth`.
  - Adding `requireAccount` to that index would create the cycle `features/auth/index` →
    `require-account` → `lib/api/get-account` → `lib/auth/session` → `features/auth/index`.
    AGENTS.md §6 does not allow it.
  - Moving the constant into `lib/auth` gives one direction: features → lib.
  - Tests that import `SESSION_COOKIE` from `@/features/auth`: none (grep). Tests that use the
    literal `'__Host-session'` keep working.
- **I-2 Proxy import graph.**
  - `proxy.ts` imports `@/features/auth`, so its module graph now reaches `get-account` and
    `lib/auth/session` (Prisma, `pg`). The same index already brings in `SignInForm` today.
  - At runtime nothing changes:
    - `getPrisma()` is lazy (`lib/db/prisma.ts`), and the proxy calls only `redirectBySession`;
    - the proxy runs on Node.js (`03-api-reference/03-file-conventions/proxy.md`, "Runtime");
    - `server-only` resolves to an empty module on the server
      (`next/dist/build/create-compiler-aliases.js`).
  - The web-patterns §2 rule "no database" is about behavior, and it holds.
  - `pnpm build` confirms the proxy still bundles.
- **I-3 `GET /api/session/clear`.**
  - A valid row now costs one NestJS call.
  - Unchanged: no row, an expired row or a malformed cookie still go to `/login`; a valid row
    that NestJS accepts, or any non-`session_invalid` failure, still goes to `/dashboard` and
    nothing is deleted.
  - Changed: a valid row together with `session_invalid` → the row is deleted, the cookie is
    cleared, and the user goes to `/login`.
  - Existing int-spec cases whose meaning changes (spec, BFF and data):
    - "redirects a valid session to the dashboard and deletes nothing" → `fetch` is stubbed to a
      NestJS 200;
    - the `valid=true` row of "returns an empty body and no credential…" → `fetch` is stubbed to
      a 200.
  - Without stubs both cases would pass by accident, because `fetch` would reject →
    `unexpected` → dashboard.
- **I-4 Rule text this story deliberately departs from (promote at HUMAN_ACCEPTANCE, spec Open
  points).** REVIEW must not fail these against the current wording:
  - web-patterns §11: "`GET /api/session/clear` … never ends a valid session". It now ends a
    valid row whose credential NestJS refuses.
  - web-patterns §11: "A protected page's Server Component calls `requireSession(locale)`". The
    dashboard calls `requireAccount(locale)`. `requireSession` stays in `lib/auth/session.ts`,
    unused by pages but still tested, and removing it is out of scope.
  - web-patterns §6: "Each route segment gets `loading.tsx`… so the shell streams first". AC-6
    forbids `loading.tsx` and `<Suspense>` around `children` in `(protected)`.
  - web-patterns §6: "do not `await` the session at the top of a layout". The layout awaits only
    the sidebar cookie, never the session.
- **I-5 `features/auth/index.ts`** gains server-only exports (`requireAccount`, `ShellProfile`).
  `app/[locale]/(auth)/login/page.tsx` and `app/api/auth/sign-in/route.ts` import the same
  index and are unaffected.
- **Behavior that must not change:**
  - the sign-in flow and its tests;
  - the proxy redirects (`proxy.spec.ts` stays green unchanged);
  - the `__Host-session` cookie attributes;
  - the locale toggle;
  - `server-only.spec.ts`, which now also scans `get-account.ts` and the changed
    `lib/auth/constants.ts`, both starting with `import 'server-only'`.

## Migration

None. There is no Prisma change in `bff`, and the sidebar preference is a cookie.

## Decisions

| #   | Decision                                     | Choice and why                                                                                                                                                                                                                                                                                                                                                                                                                       |
| --- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1  | Drawer primitive                             | **Radix Dialog, as a shadcn `Sheet` in `components/ui`.** A focus trap, a modal background, Escape and focus return are each a source of bugs when hand-built. jsdom has no `HTMLDialogElement.prototype.showModal` (checked: `undefined`), so a native `<dialog>` could not be tested (ADR-001). shadcn/ui is in the approved stack (AGENTS.md §2), and web-patterns §3 already expects a `components/ui` dialog primitive with "focus trap, `Esc` and focus return", which is its second use. No ADR is needed. |
| P2  | Tooltip primitive                            | **Radix Tooltip, as a shadcn `tooltip.tsx`.** It shows on hover and on keyboard focus, and it is dismissible with Escape and hoverable (WCAG 2.2 1.4.13, which a CSS-only tooltip fails). The accessible name stays the link's `sr-only` label (spec Accessibility). If Radix adds an `aria-describedby` that repeats the name, that is acceptable. It is not an AC.                                                         |
| P3  | Profile panel                                | **Hand-built disclosure** (`use-profile-menu`). Radix DropdownMenu forces `role="menu"`, which the spec rules out. Radix Popover moves focus into the content, and the spec keeps focus on the button. With plain text and no focusable items, the disclosure is a few lines.                                                                                                                                                         |
| P4  | New dependencies                             | `@radix-ui/react-dialog` and `@radix-ui/react-tooltip`, as separate packages rather than the `radix-ui` meta-package, which is a smaller footprint. Each is pinned to the exact version pnpm resolves (`-E`), like every other web dependency. No version is guessed here (AGENTS.md §2).                                                                                                                                              |
| P5  | `instant = false` on `(protected)/layout.tsx` | It lets the layout read the cookie outside `<Suspense>` with Cache Components, so the sidebar renders server-side with no flash (C2). It is the highest `false` in the tree, so it covers the page's blocking `requireAccount`. Docs: `03-api-reference/03-file-conventions/02-route-segment-config/instant.md` ("Disabling instant", "Disabling static shell validation"), `03-api-reference/04-functions/cookies.md` ("Good to know"), `02-guides/building.md`. |
| P6  | Account read dedup                           | React `cache(getAccount)`, never `use cache` or `use cache: private` (apps/web AGENTS.md, private SSR data). Docs: `01-getting-started/06-fetching-data.md` ("Reusing data with `React.cache`"), `02-guides/authentication.md` ("Good to know": no effect in Route Handlers or Server Actions, hence row 30 calls `getAccount` directly).                                                                                 |
| P7  | Server Function as a prop                    | `setSidebarCookie` is passed from the layout through `AppShell` to `AppSidebar` as `onCollapsedChange`, so `components/layout` and `src/hooks` import no feature. Doc: `01-getting-started/07-mutating-data.md` ("Passing actions as props"). After the action sets the cookie, Next.js may refresh the route (`03-api-reference/04-functions/cookies.md`, "Understanding Cookie Behavior in Server Functions"). The new layout prop equals the local state, so nothing flips. |
| P8  | Redirect from render                         | `redirect()` in the page and in `ShellProfile` goes to the Route Handler, because Server Components cannot delete cookies. With nothing streamed it is a 307; otherwise it is a client-side redirect (`03-api-reference/04-functions/redirect.md`). It stays outside every `try`.                                                                                                                                                    |
| P9  | Prefetching (`partialPrefetching: true`)     | Sidebar `Link`s keep the default `prefetch`. Prefetching includes static, cached and session (`cookies()`) content "until it reaches an uncached read", and leaves uncached work out (`02-guides/optimizing-prefetching.md`, "Include session data in the shell"; `02-guides/adopting-partial-prefetching.md`). The page's first read, the BFF session lookup and the `no-store` NestJS fetch inside `requireAccount`, is uncached. So a prefetch is not expected to reach the redirect or sign anyone out. This is not unit-testable; manual check (2b) observes it. No `prefetch={true}`. |
| P10 | Active item and links                        | `usePathname()` in `useNavItems` (`03-api-reference/04-functions/use-pathname.md`), because the layout does not re-render on navigation. Links use `next/link` (`03-api-reference/02-components/link.md`) with the locale prefix (web-patterns §10).                                                                                                                                                                                  |
| P11 | `fetch` options                              | `cache: 'no-store'` (`03-api-reference/04-functions/fetch.md`). No timeout (see Open points, F10).                                                                                                                                                                                                                                                                                                                                  |

No decision here is architectural or project-wide beyond what the spec lists for promotion. No
ADR is required.

## AC → test matrix

All unit and component tests run with `pnpm --filter @archipelago/web test`. The `int` rows run
with `test:int`. Mocks: `next/headers` with `fakeCookies`, `next/navigation`
(`usePathname`, `redirect` throwing `NEXT_REDIRECT`), and `fetch` with `vi.stubGlobal` (web-patterns §12).

| AC                  | Level         | Test file                                                       | Cases (incl. boundaries)                                                                                                                                                                                                                                                                                                                        |
| ------------------- | ------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1                | unit          | `src/lib/utils/initials.spec.ts`                                | «Олена Петренко» → «ОП»; "Ada Lovelace" → "AL"; one word → one letter; three words → first and last; leading, trailing and multiple spaces; emoji or surrogate pair as the first character stays whole; `uk` vs `en` uppercasing of a locale-sensitive letter (e.g. `i`); `''` and whitespace only → `''`.                                    |
| AC-1, AC-4, AC-7    | component     | `src/components/layout/profile-menu.spec.tsx`                   | Name known: the button's accessible name is the Full Name, the initials are `aria-hidden`, the name span has `sr-only md:not-sr-only` (class only, because jsdom cannot see breakpoints). Opening by click, Enter, Space and ArrowDown sets `aria-expanded="true"`, the panel (`aria-controls`) shows the avatar, the name and "Personal Workspace". Focus stays on the button. Escape, an outside `pointerdown` and a second click close it, and focus is on the button. The panel has no button, link or menuitem. `fullName={null}`: accessible name "Profile" / «Профіль», no initials, the panel shows only "Personal Workspace" / «Особистий робочий простір». A name whose initials are `''` shows CircleUser. |
| AC-1, AC-6, AC-7    | component     | `src/features/auth/components/shell-profile.spec.tsx`           | `requireAccount` mocked: `{ fullName }` → the element is `ProfileMenu` with that `fullName`; `null` → `fullName: null`; a redirect throw propagates.                                                                                                                                                                                                  |
| AC-1, AC-3          | component     | `src/components/layout/app-header.spec.tsx`                     | Renders a `banner` with the Logo text, the `Language` group with EN / УКР, the `profile` slot node and the Menu button. In `uk` the Menu button is named «Меню».                                                                                                                                                                                          |
| AC-1, AC-2, AC-6    | component     | `src/components/layout/app-shell.spec.tsx`                      | Landmarks `banner`, `navigation` ("Main navigation") and `main`. `children` renders inside `main`. `collapsed` and `onCollapsedChange` reach the sidebar (collapsed → Expand control).                                                                                                                                                         |
| AC-2                | unit          | `src/lib/utils/active-path.spec.ts`                             | Exact match; a sub-path `/en/goals/1`; a prefix that is not a segment (`/en/goalsx`) → false; other locale → false; `/en` → false.                                                                                                                                                                                                       |
| AC-2                | component     | `src/components/layout/sidebar-nav.spec.tsx`                    | Link order and names: Dashboard … Reflection, then the "Workspace" list (labelled by its heading) with Settings and Account. Every `href` is `/<locale>/…` per C1. `usePathname` `/en/dashboard` → only Dashboard has `aria-current="page"`; `/en/goals/x` → Goals. `uk` labels per D-01-18. Collapsed: names are kept, the heading is `sr-only`, and focusing a link shows a `tooltip` with its label that Escape hides. `onNavigate` is called on a link click. |
| AC-2                | component     | `src/components/layout/app-sidebar.spec.tsx`                    | `collapsed=false`: a Collapse button with `aria-expanded="true"`. Clicking it shows Expand, the labels become `sr-only`, and `onCollapsedChange(true)` is called once. Clicking again restores the labels and calls `(false)`. `collapsed=true` initially renders Expand, with no flip before an interaction (server state used directly). A rejected `onCollapsedChange` leaves the new state. |
| AC-2                | unit (hook)   | `src/hooks/use-sidebar-collapse.spec.ts`                        | `renderHook`: the initial value is used; `toggle` flips the state before `persist` resolves and calls `persist` with the new value; a rejected `persist` neither throws nor reverts.                                                                                                                                                                   |
| AC-2                | unit          | `src/features/app-shell/utils/sidebar-cookie.spec.ts`           | `'1'` → true; `'0'`, `undefined`, `''`, `'true'`, `' 1'` → false.                                                                                                                                                                                                                                                                                     |
| AC-2                | unit          | `src/features/app-shell/utils/read-sidebar-collapsed.spec.ts`   | `fakeCookies({ sidebar_collapsed: '1' })` → true; no cookie → false.                                                                                                                                                                                                                                                                         |
| AC-2                | unit          | `src/features/app-shell/actions/set-sidebar-cookie.spec.ts`     | `true` → `('sidebar_collapsed', '1', { path: '/', sameSite: 'lax', maxAge: 31_536_000, secure: per NODE_ENV })` and not `httpOnly`; `false` → `'0'`; `'1'`, `1`, `null`, `undefined` and `{}` → nothing set (pattern of `set-locale-cookie.spec.ts`).                                                                                      |
| AC-2, AC-6          | component     | `src/app/[locale]/(protected)/layout.spec.tsx`                  | `instant === false`. The layout returns `AppShell` with `collapsed` from the mocked `readSidebarCollapsed` and `onCollapsedChange === setSidebarCookie`. `children` is the direct child of `AppShell`, with no `Suspense` around it. `profile` is a `Suspense` whose fallback is `ProfileMenu` with `fullName: null` and whose child is `ShellProfile` with the locale. An unknown locale → `notFound`. |
| AC-3                | component     | `src/components/layout/nav-drawer.spec.tsx`                     | The Menu button has `aria-expanded="false"`. Clicking it opens a `dialog` named "Menu" (`aria-modal="true"`), focus is on the first link (Dashboard), and Tab from the last control wraps inside the dialog. Each of these closes the drawer and returns focus to Menu: Escape, the "Close menu" button, a click on the overlay, a click on a link. No Collapse control in the drawer. Its `uk` names are «Меню» and «Закрити меню». |
| AC-4                | (see AC-1 row) | `profile-menu.spec.tsx`                                        | —                                                                                                                                                                                                                                                                                                                                               |
| AC-5                | component     | `src/app/[locale]/(protected)/dashboard/page.spec.tsx`          | With `requireAccount` mocked to `{ fullName }`: in `en` the `h1` is "Dashboard" and the `p` is "Your alignment overview will appear here."; in `uk` the `h1` is "Дашборд" and the `p` is «Тут з'явиться огляд вашої відповідності.». Nothing else renders. `generateMetadata` → "Dashboard · Archipelago" / "Дашборд · Archipelago". An unknown locale → `notFound`. |
| AC-5 (strings)      | unit          | `src/features/i18n/utils/messages.spec.ts` (existing)           | The parity test passes with the new `appShell` and `dashboard` keys. No edit is expected.                                                                                                                                                                                                                                                       |
| AC-6                | component     | `dashboard/page.spec.tsx`                                       | `requireAccount` throws `NEXT_REDIRECT` → the page rejects with it, and `requireAccount` was awaited before any element was created (no `h1`). `requireAccount` is called with the route locale.                                                                                                                                              |
| AC-6, AC-7          | unit          | `src/features/auth/utils/require-account.spec.ts`               | `getAccount` mocked: `ok` → `{ fullName }`; `session_invalid` → `redirect('/api/session/clear?locale=uk')`; `401` with another code, `500 unexpected` → `null`, no redirect. Dedup by `cache` is not tested: `cache` does not memoize outside an RSC render (spec), and manual check (2) covers it.                                         |
| AC-6, AC-7          | unit          | `src/lib/api/get-account.spec.ts`                               | No credentials → `session_invalid` and `fetch` not called. A 200 `{ fullName, email, emailVerified }` → `{ ok: true, data: { fullName } }` only. The call is a GET to `${API_BASE_URL}/api/v1/account` with `Authorization: Bearer <access>`, `cache: 'no-store'`, no `X-Client-Ip`, no cookie and no body. 200 with a missing, non-string or `null` `fullName`, a non-JSON body → `unexpected`. 401 `session_invalid` → `{ status: 401, code: 'session_invalid' }`. 401 `invalid_credentials`, 403, 500 → `unexpected`. `fetch` rejects (network, timeout) → `unexpected`, no throw. On the 500 and the rejection paths `fetch` is called exactly once (no retry, AC-7). `console` is never called. |
| AC-6, AC-7          | route handler (int) | `src/app/api/session/clear/route.int-spec.ts` (modify)    | Existing: a valid row + NestJS 200 (stubbed) → `/dashboard`, nothing deleted. **New:** a valid row + `401 { code: 'session_invalid' }` → row deleted, cookie cleared, `/en/login`; the stub is asserted to have received `Authorization: Bearer ACCESS-secret` at `/api/v1/account`. **New:** a valid row + 500, and a valid row + `fetch` rejecting → `/dashboard`, nothing deleted (no loop, C4). Expired or unknown rows → `/login` with `fetch` not called. The secrets test is extended to the `session_invalid` branch, so the response and cookie writes contain no token or hash. |
| AC-6, AC-7          | unit (existing) | `src/lib/auth/server-only.spec.ts`                            | It automatically covers `lib/api/get-account.ts`.                                                                                                                                                                                                                                                                                            |

**Hooks and primitives without their own spec (ADR-001 item 2).** `use-profile-menu`,
`use-nav-drawer` and `use-nav-items`, and `components/ui/sheet.tsx` and `tooltip.tsx`, are
driven by DOM events, focus and the router. They are tested through their only consumers
(`profile-menu`, `nav-drawer`, `sidebar-nav` and `app-sidebar`), by role and accessible name.
`use-sidebar-collapse` has logic of its own and gets a `renderHook` spec.

**ACs or parts of ACs that cannot be tested in jsdom** (AGENTS.md §8.7: stated reason, plus a
manual check REVIEW runs):

| AC part                                                        | Why not automated                                                                                                                            | Manual check |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| AC-1 / AC-3: name hidden below `md`, no horizontal scroll at 360 px | jsdom has no layout or media queries. The class contract is unit-tested.                                                                      | (1)          |
| AC-2: "on reload the opposite state never paints first"        | It needs a real SSR response and paint. The layout passing the cookie value straight into the server-rendered shell is unit-tested.        | (3)          |
| AC-6: "nothing from `(protected)` paints" on a hard load and on a client navigation | It needs a real Next.js server, streaming and router. ADR-001 adds Playwright only with a full journey story. The page awaiting first and the no-`Suspense` structure are unit-tested. | (2a), (2b)   |
| AC-6 and AC-7: one NestJS call per request (`cache`)           | `cache` is a no-op outside an RSC render.                                                                                                     | (2a) server log of API hits, or a devtools count |

## Checks

Beyond the baseline (`pnpm lint`, `pnpm typecheck`, `pnpm test`):

1. `pnpm --filter @archipelago/web prisma:generate` before typecheck, test and build.
2. `pnpm --filter @archipelago/web build`. This is required because Cache Components
   prerender and blocking-route errors (P5) and the proxy bundle (I-2) only appear here.
3. `pnpm db:up`, then `pnpm --filter @archipelago/web test:int` for the changed `clear`
   int-spec (I-3).
4. Grep for cycles and boundaries:
   - `grep -rn "@/features" src/lib` returns nothing;
   - `grep -rn "@/features" src/hooks` returns nothing;
   - `grep -rn "@/features/" src/components/layout` returns only `@/features/i18n`.
5. `package.json`: both Radix packages are pinned exact, and `pnpm install` shows no React peer
   warning for them.
6. Manual checks. REVIEW runs them against `pnpm dev`, or better `pnpm build && pnpm start`,
   with NestJS and `db:up` running, and reports each result:
   - **(1) 360 px.** In devtools at 360 × 740, on `/en/dashboard` and `/uk/dashboard`, with the
     drawer closed and open: no horizontal page scroll, and the header shows Menu, Logo, the
     toggle and the avatar. If the header overflows, report it. Shrinking the wordmark is a human
     design decision (spec Design).
   - **(2a) Hard load into a refused session.** Use a valid `bff.session` row whose access token
     is expired (wait 15 min, or set a short TTL on the local api). Load `/en/dashboard`.
     Expected: it ends on `/en/login`, the `__Host-session` cookie and the row are gone, and the
     header, the sidebar and the "Dashboard" heading never paint. Record whether the first
     response is a 307 or a client-side redirect.
   - **(2b) Client navigation into a refused session (review F9).** Navigate on the client
     into `(protected)` from outside it, for example from `/en/login` after sign-in into a
     session that is then refused (spec manual check 2). Expected: the same outcome, with no
     frame of the shell. A navigation inside the shell does not exercise F9, because the
     `(protected)` layout is already painted there. Also observe that hovering or prefetching the sidebar
     links does not sign the user out (P9). **A painted shell is an AC-6 failure that sends the
     story back.** It is not a note to accept (see Open points).
   - **(3) Collapse persistence.** Collapse, then reload: the first paint is collapsed, with no
     expanded flash. Navigate between Dashboard and the 404 links and back: the state is kept.

## Open points

- **F10: timeout of NestJS calls.** This is undecided, and the human left it open at the spec
  gate with no value chosen. This plan sets none. Because the page awaits the account read, a
  hung NestJS call stalls the whole page and not only the profile button. A `fetch` that
  rejects, including the platform's own connect timeout, maps to `unexpected`, which gives AC-7.
  If a timeout is wanted, it is a project-wide `lib/api` convention for a human decision (and
  promotion), not a per-story number.
- **F9 contingency.** If (2b) shows the shell painting before the redirect, the likely fix
  is to decide the session verdict above the shell, in the layout. That contradicts web-patterns
  §2 and §6 ("no auth checks in `layout.tsx`") and needs a human decision. It is not an
  improvised change in IMPLEMENTATION.
- **F8 (spec owner, process).** spec.md v2 has no **Feedback addressed** section. This plan
  cannot edit the spec. The review's F1–F7 table is the mapping for this round. Add the section
  at the next spec revision.
- **Promote at HUMAN_ACCEPTANCE** (from the spec's Open points, plus I-1):
  - web-patterns §11: the new `clear` rule and the authenticated adapter shape;
  - web-patterns §11: `requireAccount` replaces `requireSession` on protected pages;
  - web-patterns §6: no `loading.tsx` or `Suspense` around `children` in `(protected)` while
    AC-6 holds;
  - web-patterns §6: `instant = false` on `(protected)/layout.tsx`;
  - web-patterns §8: layout-only hooks live in `src/hooks`, and a layout component receives a
    feature's Server Function as a prop;
  - web-patterns §8: `lib` never imports a feature (I-1);
  - the `features/app-shell` feature;
  - the `components/ui` Sheet and Tooltip primitives (Radix), as the dialog primitive that §3
    refers to.
- **`requireSession`** is left in place and is no longer used by pages. Removing it, or keeping
  it for later use, is a decision for a later story.
