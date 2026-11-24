---
artifact_type: specification
story: US-00-04-web
layer: web
version: 2
status: APPROVED
risk: high
updated_at: 2026-11-14T20:30:00Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-00/US-00-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-04-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 12 }
  - { path: docs/stories/epic-01/US-01-13-api/spec.md, version: 1 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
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
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 7eb57fc0e3ef }
feedback:
  - {
      at: 2026-11-14T20:05:23Z,
      from: SPEC_REVIEW,
      key: changes_required,
      path: docs/stories/epic-00/US-00-04-web/spec-review.md,
      version: 1,
    }
---

# US-00-04-web — App shell

## Summary

Every authenticated page gets one shell. The header holds the logo, EN / УКР and a profile button
with the signed-in user's initials and Full Name. The D17 sidebar can be collapsed and remembers
that choice, and below `md` it becomes a drawer. `/<locale>/dashboard` shows a placeholder. The
story adds the first authenticated `lib/api` call, `GET /api/v1/account`, which sends the stored
access token. A protected page waits for that read before it renders, so a `session_invalid`
answer signs the user out before any app content is shown. To make that work, the BFF's
`/api/session/clear` handler must also end a session that NestJS has already refused. Without
that change the redirect loops (ADR-010).

## Acceptance criteria

Story AC → spec AC: AC-1 → AC-1; AC-2 → AC-2, AC-3; AC-3 → AC-4; AC-4 → AC-5; AC-5 → AC-6, AC-7.

- **AC-1** Given a signed-in user on `/<locale>/dashboard`, when the account read succeeds, then:
  - the header shows the logo, the EN / УКР toggle and a profile button;
  - the button shows the initials (C6) and the Full Name from `GET /api/v1/account`;
  - the Full Name is the button's accessible name, and the initials are `aria-hidden`;
  - below `md` the name text is visually hidden, but it stays the accessible name.

  _(FR-045, D17, A4, C6)_
- **AC-2** Given the sidebar at `md` and above:
  - it lists Dashboard, Projects, Goals, Contributions, Weekly Focus and Reflection, then a
    Workspace group with Settings and Account, then the Collapse control at the bottom;
  - each item is a link to `/<locale>/dashboard`, `/projects`, `/goals`, `/contributions`,
    `/weekly-focus`, `/reflection`, `/settings` or `/account`;
  - the item for the current path has `aria-current="page"` and is styled as active;
  - activating Collapse shows only the icons, each with an accessible name and a tooltip on hover
    and on keyboard focus;
  - the control then reads Expand, and activating it restores the labels;
  - the choice persists through client navigation and through reload, and on reload the server
    renders the stored state directly: the opposite state never paints first.

  _(FR-045, D17, D-01-18, C1, C2)_
- **AC-3** Given a viewport narrower than `md`:
  - the sidebar is not shown, and the header has a Menu button (`aria-expanded`);
  - Menu opens the same navigation as an overlay drawer, with focus moved into it and kept there;
  - Escape, the drawer's close button, a backdrop click or following a link closes it, and
    focus returns to the Menu button;
  - at 360 px no page scrolls horizontally.

  _(NFR-005, NFR-006 / D9, C3)_
- **AC-4** Given the profile button, when it is activated by mouse or by keyboard (Enter, Space,
  ArrowDown), then a panel opens with the initials avatar (`aria-hidden`), the Full Name and "Personal
  Workspace" / «Особистий робочий простір», as in the mockup, and the button has `aria-expanded="true"`. Escape, a click outside or activating the
  button again closes the panel, and focus is on the button. The panel has no other items. _(FR-045, D-01-07, Q9, NFR-005)_
- **AC-5** Given `/<locale>/dashboard`, then inside the shell an `h1` "Dashboard" / "Дашборд"
  renders, then one line: "Your alignment overview will appear here." / "Тут з'явиться огляд вашої
  відповідності.". Nothing else renders, and the page title is "Dashboard · Archipelago" /
  "Дашборд · Archipelago". _(D-01-02, C5)_
- **AC-6** Given a signed-in user opens a protected page (a full page load, or a client
  navigation), when the account read answers `session_invalid`, then:
  - no app content is shown: neither the shell (header, sidebar) nor the page content paints
    before the redirect, because the page awaits the account verdict before it renders and
    nothing in `(protected)` lets the layout stream ahead of the page;
  - the user is sent to `/api/session/clear?locale=<locale>`;
  - that handler deletes the BFF session row and cookie and redirects to `/<locale>/login`;
  - this happens even when the BFF row is still within its own lifetime (an expired 15-minute
    access token, A1, or a session replaced by a newer sign-in), so there is no redirect loop;
  - having no stored credentials counts as `session_invalid`.

  _(story AC-5, SES-04, ADR-010 "BFF", web-patterns §7, §11, C4 Q7)_
- **AC-7** Given the account read fails for any other reason (network error, timeout, a 5xx, any
  status or code other than `401 session_invalid`, or a 200 body without a string `fullName`),
  then:
  - the shell and page render, and the profile button shows a generic person icon with the
    accessible name "Profile" / «Профіль» and no name;
  - its panel shows only "Personal Workspace" (no avatar, no name);
  - the BFF session is kept, there is no automatic retry, and nothing is logged.

  _(C4, ADR-007, AGENTS.md §7)_

## Out of scope

- Log out item (US-01-05-web); Account Settings, Security, Email and Preferences items (EPIC-09).
- Session renewal on an expired access token (US-01-15-web) and the Session Expired page
  (US-01-04-web). Until then, an expired access token signs the user out (A1).
- Unverified banner (US-01-07-web), Dashboard content (EPIC-07), pages behind the other sidebar
  links (they show the 404, C1).
- Restyling `LocaleToggle` to the mockup's pill look. It is reused unchanged (web-patterns §10).
- Refreshing the profile button on client navigation. The layout does not re-render on
  navigation (web-patterns §2), so the name shown stays the one read on the layout's first
  render. Each protected page still reads the account once per navigation through
  `requireAccount` (AC-6), which is what signs a refused session out.

## Design — web

### Route

| Path / file                                        | Kind                         | Content                                                                                                                                                                                                                                                                                       |
| -------------------------------------------------- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/[locale]/(protected)/layout.tsx` (new; replaces `.gitkeep`) | Server Component | `export const instant = false`. Then `await resolveLocale(params)`, `await readSidebarCollapsed()` (`@/features/app-shell`), and `<AppShell collapsed onCollapsedChange={setSidebarCookie} profile={<Suspense fallback={<ProfileMenu fullName={null} />}><ShellProfile locale /></Suspense>}>{children}</AppShell>`. `children` is not wrapped in `<Suspense>`. There is no session or auth check here (web-patterns §2, §6). |
| `app/[locale]/(protected)/dashboard/page.tsx` (new) | Server Component             | `await requireAccount(locale)` from `@/features/auth` (replaces `requireSession`, see **Protection**), then `h1.page-title` plus `p.page-subtitle` from `getMessages(locale).dashboard`. `generateMetadata` → `dashboard.pageTitle` (pattern of `(auth)/login/page.tsx`).                     |
| `app/api/session/clear/route.ts` (changed)         | Route Handler (GET)          | See **BFF and data**.                                                                                                                                                                                                                                                                         |

- **Cache Components.** `next.config.ts` has `cacheComponents: true`. A `cookies()` read outside
  `<Suspense>` is a prerender error unless the segment sets `export const instant = false`
  ("[block] … allow a blocking route": `02-guides/building.md`, "Find blocking work";
  `03-api-reference/03-file-conventions/02-route-segment-config/instant.md`, "Disabling instant";
  `03-api-reference/04-functions/cookies.md`, "Good to know").
  - The collapse cookie is read at the top of the layout, under `instant = false`. That is what
    lets the server render the stored state without a flash (C2).
  - It is a request cookie read with no network or database I/O, so blocking on it costs
    nothing measurable.
  - The session-dependent profile part still streams in its own `<Suspense>`
    (`02-guides/authentication-with-cache-components.md`, Step 2; web-patterns §6).
  - The page's `requireAccount` blocks under the same `instant = false`: the highest `false` in
    the tree covers the page (`instant.md`).
- **No app content before the verdict (AC-6).** The page awaits `requireAccount(locale)` before
  it returns any markup. No `loading.tsx` and no `<Suspense>` wraps `children` in
  `(protected)/layout.tsx` or `[locale]/layout.tsx`, so the layout's header and sidebar sit in
  the same unsuspended tree as the page and cannot be sent before it resolves. Only the profile
  part has its own `<Suspense>`, and it is inside that tree. A future `loading.tsx` in
  `(protected)` would let the shell paint before the verdict and is not allowed while AC-6
  holds.
  - On a hard load the redirect is sent either as a 307 or, if Next.js has already started the
    response, as a client-side redirect (`redirect.md`). Either way nothing from `(protected)`
    has painted. Manual check (2) records which one happens.
  - On a client navigation the router keeps the current screen until the new payload arrives,
    and that payload is the redirect.
- **One account read per request.** The page and `ShellProfile` both call `requireAccount`.
  The NestJS call inside it is wrapped in React `cache`, which deduplicates within one render
  pass and is scoped to the request (`01-getting-started/06-fetching-data.md`, "Reusing data
  with `React.cache`"; `02-guides/authentication.md`, "Good to know"). It is not `use cache`
  or `use cache: private`: private account data is never put in a Next.js cache (apps/web
  AGENTS.md).
- **Redirect target.** Both the page and the profile part redirect to a Route Handler, as
  `requireSession` does today (web-patterns §11), because Server Components cannot delete
  cookies. They share one `getAccount` result, so they never disagree. Manual check (2)
  confirms that the redirect ends on `/login` with the cookie gone.
- **Active item.** The layout does not re-render on navigation, so the active item comes from
  `usePathname()` in a Client Component (`03-api-reference/04-functions/use-pathname.md`).
  Links use `next/link` (`03-api-reference/02-components/link.md`). Every href keeps the locale
  prefix (web-patterns §10).
- **Protection.** `proxy.ts` already sends a request without a session cookie on these paths to
  `/<locale>/login`, because they are not in `PUBLIC_PATHS` (web-patterns §2). Nothing changes
  there.
  - The page calls `requireAccount(locale)` instead of `requireSession(locale)` (the
    clarification's Spec checklist names `requireSession`). `requireAccount` covers it: with no
    valid BFF row `getSessionCredentials()` returns `null`, `getAccount` answers
    `session_invalid` without calling NestJS, and the page redirects to the same
    `/api/session/clear?locale=<locale>`. Calling both would read the BFF row twice for the
    same verdict.
- Missing pages (`/projects` …) render the existing 404 (C1). No `not-found.tsx` is added.

### Components (web-patterns §8)

`components/layout` stays a generic layer. It imports only `@/features/i18n` (web-patterns §8)
and does no data access. Account loading lives in `features/auth`, and the sidebar preference in
`features/app-shell`. `(protected)/layout.tsx` composes both through their `index.ts` and passes
their results into `AppShell` as props.

```text
components/layout/
├── app-shell.tsx          # Server: header + sidebar + <main>; props collapsed, onCollapsedChange, profile (ReactNode), children
├── app-header.tsx         # Server: Menu button (below md), Logo, LocaleToggle, divider, {profile}
├── app-sidebar.tsx        # Client: <nav aria-label> at md+, Workspace group, Collapse/Expand control; props collapsed, onCollapsedChange
├── sidebar-nav.tsx        # Client: the item list, shared by sidebar and drawer; aria-current via usePathname
├── nav-drawer.tsx         # Client: Menu button + overlay drawer (role="dialog", aria-modal) below md
├── profile-menu.tsx       # Client: disclosure button + panel; prop fullName: string | null
└── nav-items.ts           # constants: key, path, lucide icon, group ('main' | 'workspace')
hooks/                     # src/hooks (precedent: use-password-visibility for components/ui)
├── use-sidebar-collapse.ts  # (initial, persist) → state; toggle sets state, then calls persist
├── use-nav-drawer.ts        # open state, close on pathname change, Escape, focus return
└── use-profile-menu.ts      # open state, Escape / outside click, focus return
lib/utils/
├── initials.ts            # initialsOf(fullName, locale): C6, pure
└── active-path.ts         # isActivePath(pathname, locale, path): exact or path + '/' prefix, pure
features/app-shell/        # new feature: the remembered sidebar state (C2)
├── index.ts               # readSidebarCollapsed, setSidebarCookie
├── constants.ts           # SIDEBAR_COOKIE, SIDEBAR_COOKIE_MAX_AGE
├── utils/sidebar-cookie.ts       # parseSidebarCollapsed(value): pure; '1' → true, else false
├── utils/read-sidebar-collapsed.ts # server: cookies() → parseSidebarCollapsed (the layout's one helper call)
└── actions/set-sidebar-cookie.ts # 'use server': setSidebarCookie(collapsed: unknown)
features/auth/
├── components/shell-profile.tsx  # async Server: account = await requireAccount(locale); <ProfileMenu fullName={account?.fullName ?? null} />
└── utils/require-account.ts      # server: cached getAccount() → { fullName } | null, or redirect(clear) on session_invalid
lib/api/get-account.ts            # the authenticated adapter (BFF and data)
```

- Reused: `Logo`, `LocaleToggle`, `Button` (`variant="ghost"`, `size="icon"` for Menu, close and
  Collapse), `cn()`, and the `lucide-react` icons.
- Icons follow the mockup: House, Layers, Target, Calendar, AlarmClockCheck, RefreshCw,
  Settings, User; ChevronsLeft / ChevronsRight for Collapse; ChevronDown on the profile button;
  Menu / X for the drawer; CircleUser for the neutral profile.
- **Placement (review F4).**
  - Hooks used only by `components/layout` go to `src/hooks`, as `use-password-visibility`
    does for `components/ui`. `components/layout` is not a feature, so it has no `hooks/`
    folder of its own (web-patterns §8).
  - The sidebar cookie's read and write belong to a new `features/app-shell`, because a
    Server Function and a `cookies()` reader are not generic layout code and are not i18n.
  - `components/layout` never imports `features/app-shell`. `(protected)/layout.tsx` passes the
    Server Function down as the `onCollapsedChange` prop, which a Server Component may hand to a
    Client Component, and `useSidebarCollapse` receives it as `persist`. No hook in `src/hooks`
    imports a feature.
  - `features/auth/index.ts` adds `requireAccount` and `ShellProfile`.
- The planner may merge small files within §8. It may not move data access into
  `components/layout`, and it may not make `components/layout` import any feature except
  `@/features/i18n`.
- **Primitives.** No dropdown, sheet or tooltip primitive exists yet. The behavior is specified
  here. PLANNING decides between hand-built components and shadcn/ui (Radix) ones (dependency
  rule, AGENTS.md §5). Whatever it picks must meet AC-2…AC-4.
- **Profile panel pattern.** The panel has no actionable items yet, so `role="menu"` would be
  invalid ARIA. It is a disclosure instead:
  - a `button` with `aria-expanded` and `aria-controls`, and a panel holding plain text;
  - opening it leaves focus on the button, because nothing in the panel is focusable;
  - US-01-05-web adds Log out as a `button` inside the panel. At that point it may switch to the
    menu-button pattern.

### Form

None.

### UI states

| Part           | State                                   | Shows                                                                                       |
| -------------- | --------------------------------------- | ------------------------------------------------------------------------------------------- |
| Profile button | loading (Suspense fallback)             | the neutral button (`fullName={null}`)                                                      |
| Profile button | loaded                                  | initials avatar + Full Name (name text `sr-only md:not-sr-only`) + ChevronDown (AC-1)       |
| Profile button | other failure (C4)                      | neutral: CircleUser icon, accessible name "Profile", no name (AC-7)                         |
| Page and shell | `session_invalid`                       | nothing from `(protected)` paints; redirect to `clear` (AC-6)                               |
| Profile panel  | open, name known                        | initials avatar (`aria-hidden`, same as the button) + Full Name + "Personal Workspace" (AC-4) |
| Profile panel  | open, name unknown (C4)                 | "Personal Workspace" only (AC-7)                                                            |
| Sidebar        | expanded (default, no cookie)           | icon + label per item, "Workspace" heading, Collapse                                        |
| Sidebar        | collapsed                               | icons only, with `sr-only` labels and tooltips. The Workspace group keeps its place with no visible heading, and the control reads Expand |
| Sidebar        | below `md`                              | hidden; Menu button in the header; drawer always expanded with no Collapse control          |
| Nav item       | current                                 | `bg-primary-soft text-primary font-medium` + `aria-current="page"` (not color alone)        |

Initials edge case: if `initialsOf` returns `''`, the avatar shows the CircleUser icon. This
cannot happen with today's data, because `fullName` is `NOT NULL` and backfilled from a
non-empty local part.

### Design

- **Mockups.** `general/alignment-dashboard.png` and `general/alignment-dashboard-profile-menu.png`
  are the only valid shell (design README, D17). Their page content is ignored.
- **Corrections applied.**
  - The toggle reads EN / УКР (A4) and is the existing `LocaleToggle`.
  - The profile panel holds the name and "Personal Workspace" only. Account Settings, Security,
    Email and Preferences are not built (D-01-07); Log out comes with US-01-05-web.
  - `--primary` is `#c2410c` (D-01-14), and the theme is light only (NFR-007).
- **Header.**
  - The header is white (`bg-card`) with a bottom border.
  - Left side: the Logo.
  - Right side: `LocaleToggle`, a vertical divider (`border-border`), then the profile button.
  - Avatar: a round `bg-primary-soft text-accent-foreground` circle with the initials, matching
    the mockup's soft-orange avatar.
  - Profile panel: as in `alignment-dashboard-profile-menu.png`, the same avatar sits left of the
    Full Name, with "Personal Workspace" under the name in `text-muted-foreground`. The avatar
    is `aria-hidden` and appears only when the name is known.
- **Sidebar.** White, with a right border. The active item has a `primary-soft` background, as
  in the mockup. The "Workspace" group heading is small `text-muted-foreground` text. Collapse
  sits at the bottom with ChevronsLeft.
- **Header at 360 px.** 360 px minus `px-4` leaves 328 px of content.
  - Below `md` the header shows Menu (`size-9`), Logo, `LocaleToggle` and an avatar-only
    profile button (`size-8`).
  - The divider and the ChevronDown are hidden below `md`, and the right-side items use `gap-1`.
  - Estimated width: 36 + 4 + about 160 (logo) + 4 + about 82 (toggle) + 4 + 32 ≈ 322 px.
  - If the measured header still overflows, shrinking or hiding the "Archipelago" wordmark is a
    design decision for the human. It is not made in code.
- **Main.** `bg-background` with page padding. `min-w-0` on the main column prevents horizontal
  overflow at 360 px.
- **Tokens and classes.** Only existing ones are used: `bg-card`, `bg-background`,
  `bg-primary-soft`, `text-primary`, `text-muted-foreground`, `border-border`, `focus-ring`,
  `.page-title`, `.page-subtitle`. No new token. If the same utility set shows up twice, for
  example the nav-item classes in the sidebar and the drawer, it lives once in `sidebar-nav.tsx`,
  which both use (web-patterns §9).

### Strings (`messages/en.json`, `messages/uk.json`; parity test)

| Key                                | en                                          | uk                                           | Source            |
| ---------------------------------- | ------------------------------------------- | -------------------------------------------- | ----------------- |
| `appShell.nav.dashboard`           | Dashboard                                   | Дашборд                                      | D-01-18, C5       |
| `appShell.nav.projects`            | Projects                                    | Проєкти                                      | D-01-18           |
| `appShell.nav.goals`               | Goals                                       | Цілі                                         | D-01-18           |
| `appShell.nav.contributions`       | Contributions                               | Внески                                       | D-01-18           |
| `appShell.nav.weeklyFocus`         | Weekly Focus                                | Тижневий фокус                               | D-01-18           |
| `appShell.nav.reflection`          | Reflection                                  | Рефлексія                                    | D-01-18           |
| `appShell.nav.workspace`           | Workspace                                   | Робочий простір                              | D-01-18           |
| `appShell.nav.settings`            | Settings                                    | Налаштування                                 | D-01-18           |
| `appShell.nav.account`             | Account                                     | Акаунт                                       | D-01-18           |
| `appShell.nav.label`               | Main navigation                             | Основна навігація                            | **new**           |
| `appShell.collapse`                | Collapse                                    | Згорнути                                     | D-01-18           |
| `appShell.expand`                  | Expand                                      | Розгорнути                                   | D-01-18           |
| `appShell.menu`                    | Menu                                        | Меню                                         | D-01-18           |
| `appShell.closeMenu`               | Close menu                                  | Закрити меню                                 | **new**           |
| `appShell.profile`                 | Profile                                     | Профіль                                      | **new**           |
| `appShell.personalWorkspace`       | Personal Workspace                          | Особистий робочий простір                    | D-01-18           |
| `dashboard.pageTitle`              | Dashboard · Archipelago                     | Дашборд · Archipelago                        | C5 + title pattern |
| `dashboard.heading`                | Dashboard                                   | Дашборд                                      | C5                |
| `dashboard.placeholder`            | Your alignment overview will appear here.   | Тут з'явиться огляд вашої відповідності.     | C5                |

The rows marked **new** are accessible names only. No decision fixed them: a nav landmark label,
the drawer's close button and the neutral profile button's name. Their `uk` text is proposed here
for the human to confirm at the spec gate. They are not D-01-18 terms.

### BFF and data

**`lib/api/get-account.ts`** (server-only) is a new adapter that follows the layout of
`sign-in.ts` (web-patterns §7, §11):

```ts
export async function getAccount(): Promise<Result<{ fullName: string }>>;
```

- Credentials come only from `getSessionCredentials()`. A `null` result returns
  `{ ok: false, status: 401, error: { code: 'session_invalid' } }` without calling NestJS.
- The request is `fetch(\`${parseApiBaseUrl(process.env)}/api/v1/account\`)`:
  - path typed with `satisfies GetAccountData['url']`;
  - `method: 'GET'`;
  - header `Authorization: Bearer <accessToken>`;
  - `cache: 'no-store'` (`03-api-reference/04-functions/fetch.md`).
- No `X-Client-Ip` is sent, because the endpoint is not rate-limited (D-01-16 lists only the
  rate-limited ones).
- Imports from `@archipelago/api-client` are type-only (`GetAccountData`,
  `AccountResponseDto`), and the generated client is not called (§7).
- For a status other than 200, the adapter calls
  `apiFailure(response, { expected: [[401, 'session_invalid']], fields: [] })`. Every other
  answer becomes `unexpected`.
- A 200 body is checked to have a string `fullName`, otherwise the result is `unexpectedFailure`.
  Only `{ fullName }` is returned. `email` and `emailVerified` stay unused until
  US-01-07/08-web.
- The adapter never throws, never retries and never logs (ADR-007: BFF logging is undecided;
  AGENTS.md §7). The token never leaves the server, and only `fullName` reaches a Client
  Component as a prop (web-patterns §5).
- The account is never put in `use cache` or any shared cache (apps/web AGENTS.md: private SSR
  data).

**`features/auth/utils/require-account.ts`** (server-only) is the one account guard for protected
pages and the shell:

```ts
const readAccount = cache(getAccount); // React cache: once per request render (Route, above)
export async function requireAccount(locale: Locale): Promise<{ fullName: string } | null>;
```

| `readAccount()` result                       | `requireAccount`                                               |
| -------------------------------------------- | -------------------------------------------------------------- |
| `ok`                                         | `{ fullName }`                                                 |
| `error.code === 'session_invalid'`           | `redirect(\`/api/session/clear?locale=${locale}\`)` (AC-6)      |
| anything else                                | `null` → page renders, neutral profile button (AC-7)           |

- Failures are mapped by `code`, never by status (web-patterns §7).
- Only the never-throwing `getAccount` is cached. `redirect` stays outside `cache`, in the
  uncached guard, so every caller takes the same branch from one shared result.
- The `clear` Route Handler calls `getAccount` directly. It is not in a render pass, so `cache`
  would do nothing there (`02-guides/authentication.md`, "Good to know").

**`GET /api/session/clear` (changed).** Today a BFF row that is still valid is sent to
`/dashboard`. NestJS can refuse that row's credential (ADR-010: access token expired, newer
sign-in, revoked), and then the shell → clear → dashboard → shell cycle repeats forever. New
behavior:

| BFF row (`getSession()`) | `getAccount()`                 | Handler                                               |
| ------------------------ | ------------------------------ | ----------------------------------------------------- |
| none, expired, malformed | (not called)                   | `endSession()` → 307 `/<locale>/login` (unchanged)    |
| valid                    | `session_invalid`              | `endSession()` → 307 `/<locale>/login` (**new**)      |
| valid                    | ok, or any other failure       | 307 `/<locale>/dashboard`, nothing deleted (unchanged) |

- ADR-010's "BFF" bullet is the authority: "on `401 session_invalid` the BFF ends its local
  session (`GET /api/session/clear`)". A session NestJS refuses is already "signed out" in the
  sense of web-patterns §11, so the GET still never ends a session that NestJS accepts.
- There is no `?reason=` flag. A GET that ended a session on a query flag would let any site
  sign the user out.
- The C4 path never redirects to `clear`, so a NestJS outage cannot loop. The worst case is one
  bounce to `/dashboard`, which renders the neutral button.
- The existing int-spec "redirects a valid session to the dashboard and deletes nothing" keeps its
  meaning with `fetch` stubbed to a NestJS 200. This is not a weakened test. A new int case
  covers "valid row + NestJS `401 session_invalid` → row deleted, cookie cleared, `/login`".
- No other `app/api` handler changes. `withSameOrigin` does not apply, because this is a GET.

**Sidebar cookie (C2).**

- Name: `sidebar_collapsed`, values `1` | `0`, `path=/`, `maxAge` 1 year (same as
  `LOCALE_COOKIE_MAX_AGE`), `sameSite: 'lax'`, and
  `secure: process.env.NODE_ENV === 'production'`. It is not HttpOnly, because it is a harmless
  UI preference with no session meaning.
- The layout reads it once through `readSidebarCollapsed()`, and a missing or unknown value
  means expanded.
- The cookie is written by the Server Function `setSidebarCookie(collapsed: unknown)` in
  `features/app-shell/actions`, which mirrors `setLocaleCookie`: it ignores any value that is
  not a boolean.
  - apps/web AGENTS.md requires cookie mutations to happen only in server response contexts.
  - web-patterns §11 allows Server Actions for harmless UI preferences.
  - It reaches the sidebar as the `onCollapsedChange` prop (Components, Placement).
- `use-sidebar-collapse` changes local state first, so the sidebar reacts at once, and then
  calls `persist` (the action).
  - A failed action loses only the remembered value, as with the locale toggle.
  - The action may make Next.js refresh the route
    (`03-api-reference/04-functions/cookies.md`, "Understanding Cookie Behavior in Server
    Functions"). The refreshed layout then receives the same value it already shows, so nothing
    flips.
  - The cost is one extra account read per toggle (one per refresh, deduplicated by `cache`),
    which is acceptable at MVP scale.

**Session effects.** Reading the account changes no session state. Only `clear` deletes, and only
in the case described above.

### Accessibility

- **Landmarks.** The page has a `header`, a `nav` labelled `appShell.nav.label` (the same label
  in the drawer), and a `main`. The Workspace group is a labelled list (`aria-labelledby` its
  heading). When the sidebar is collapsed, that heading is `sr-only`.
- **Keyboard path.** Tab order: Menu (below `md`) → toggle → profile button → sidebar items in
  D17 order → Collapse → main content. Every control shows `focus-ring` (NFR-005).
- **Profile disclosure (AC-4).** Enter, Space or ArrowDown opens it. Escape closes it and focus
  stays on or returns to the button. A click outside closes it.
- **Drawer (AC-3).** It is `role="dialog"` with `aria-modal="true"` and `aria-label` =
  `appShell.menu`:
  - focus moves to the first link, Tab cycles inside the drawer, and the page behind is inert;
  - Escape, the close button (`appShell.closeMenu`), a backdrop click or a pathname change
    closes it;
  - focus then returns to the Menu button.
- **Collapsed sidebar.** Each link keeps its accessible name through an `sr-only` label. A
  tooltip shows the same text on hover and on focus. The control's name switches between
  Collapse and Expand, with `aria-expanded` on the sidebar control.
- **Not color alone.** The current item has `aria-current="page"` and `font-medium` in addition
  to its color.
- **Initials.** They are `aria-hidden`, and the Full Name (or "Profile") is the accessible name
  (C6).
- **360 px (NFR-006, D9).** The Dashboard must be fully usable with no horizontal page scroll.
  The header at 360 px holds Menu, Logo, toggle and the initials avatar. Check this manually in
  devtools at 360 × 740 on `/en/dashboard` and `/uk/dashboard`, with the drawer open and closed.
  jsdom cannot measure layout.

## Open points

- **Promote at HUMAN_ACCEPTANCE (AGENTS.md §8).**
  - web-patterns §11: change "`GET /api/session/clear` … never ends a valid session" to "…
    ends the BFF session only when it is already expired or NestJS answers `session_invalid` for
    its credential". Add the `getAccount` probe.
  - web-patterns §7 / §11: the authenticated adapter shape (`getSessionCredentials`, Bearer,
    `cache: 'no-store'`, missing credentials = `session_invalid`).
  - web-patterns §11: a protected page calls `requireAccount(locale)` (from `@/features/auth`)
    before rendering, instead of `requireSession(locale)`; the account read is deduplicated per
    request with React `cache`; no `loading.tsx` or `<Suspense>` around `children` in
    `(protected)` (AC-6).
  - web-patterns §6: `(protected)/layout.tsx` uses `instant = false` for the collapse cookie.
  - web-patterns §8: hooks used only by `components/layout` live in `src/hooks`; a layout
    component receives a feature's Server Function as a prop instead of importing the feature.
  - The new `features/app-shell` feature (sidebar cookie read and `setSidebarCookie`), and the
    UI-preference action next to `setLocaleCookie` in §10.
- **New `uk` strings.** `appShell.nav.label` «Основна навігація», `appShell.closeMenu` «Закрити
  меню» and `appShell.profile` «Профіль» are proposals. The human confirms them at
  HUMAN_SPEC_APPROVAL. They are accessible names, not navigation terms.
- **Timeout of NestJS calls (undecided, AGENTS.md §5).** No `lib/api` adapter sets a timeout
  today (`sign-in.ts` has none). Because the page now awaits the account read, a NestJS call
  that hangs stalls the whole page, not only the profile button. AC-7's "timeout" covers a
  `fetch` that rejects (for example the platform's own connect timeout), which the adapter
  maps to `unexpected`. This spec does not invent a timeout value. If the human wants one, it is
  a project-wide `lib/api` convention to decide (and promote), not a per-story number.
- **US-01-15-web.** When renewal arrives, the `clear` probe and `requireAccount` must try renewal
  before treating `session_invalid` as final. Until then A1 holds: an expired access token
  (15 min) signs the user out on the next shell load.
- **Manual checks (named for REVIEW).**
  - (1) 360 px as described under Accessibility.
  - (2) With a valid BFF row whose access token has expired, a hard load of `/en/dashboard`
    ends on `/en/login`. The `__Host-session` cookie is gone and the `bff.session` row is
    deleted. Neither the header, the sidebar nor the "Dashboard" heading paints on the way
    (record whether the first response is a 307 or a client-side redirect). The same holds for
    a client navigation from `/en/login` after sign-in into a refused session. This proves AC-6
    end to end; REVIEW runs it and reports the result (review F5).
  - (3) Reloading after Collapse shows the collapsed sidebar on first paint.
- **Primitives and dependencies.** PLANNING chooses between hand-built components and shadcn/ui
  (Radix) for the disclosure, the drawer (focus trap, inert background) and the tooltip, and
  records any new dependency.
- **Tests (suggested levels, ADR-001).**
  - unit: `initialsOf` (Cyrillic «Олена Петренко» → «ОП», one word, extra spaces, an emoji or
    surrogate pair as the first character, `uk` vs `en` uppercasing) and `isActivePath`;
  - `get-account` with stubbed `fetch`: 200, 200 with a bad body, 401 `session_invalid`,
    401 with another code, 500, throw, and no credentials;
  - `requireAccount` with `getAccount` mocked: `{ fullName }`, `null` for another failure, and
    `redirect('/api/session/clear?locale=uk')` on `session_invalid`. Dedup by React `cache` is
    not unit-tested: `cache` does not memoize outside an RSC render pass;
  - page: with `requireAccount` redirecting, the redirect propagates and no `h1` is rendered;
  - `setSidebarCookie` (pattern of `set-locale-cookie.spec.ts`) and `parseSidebarCollapsed`;
  - components (Testing Library): header, sidebar order, links, `aria-current`, the Collapse
    toggle writing the cookie, the drawer's keyboard and focus behavior, the profile disclosure's
    keyboard behavior, and the neutral variant;
  - page: placeholder text in `en` and `uk`;
  - int-spec for the `clear` route. Stub `fetch` explicitly in both valid-row cases: a NestJS
    200 for "→ dashboard", and `401 { code: 'session_invalid' }` for "→ login". In the new case,
    assert the `Authorization: Bearer` header, because a missing `API_BASE_URL` would also give
    `unexpected` → dashboard without ever reaching NestJS;
  - parity test for the new keys.
