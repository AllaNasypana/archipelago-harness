---
artifact_type: test_report
story: US-00-04-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-14T21:10:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-04-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-04-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-13-api/spec.md, version: 1 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: d62ca60c074a }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 7eb57fc0e3ef }
---

# US-00-04-web — Tests (TEST_FIRST)

Paths are relative to `apps/web/`. No validation rule is mirrored between Zod and
`class-validator` in this story, so no ADR-004 vector set is used.

## Tests

| AC | Test file | Test names (summary) | Level |
| --- | --- | --- | --- |
| AC-1 | `src/lib/utils/initials.spec.ts` | first letters of first and last word (Cyrillic, Latin, 3 words), one word, whitespace variants, surrogate pairs kept whole, locale uppercasing (`tr` vs `en`), empty input | unit |
| AC-1, AC-4, AC-7 | `src/components/layout/profile-menu.spec.tsx` | accessible name = Full Name, `aria-hidden` initials, `sr-only md:not-sr-only` name; open by click / Enter / Space / ArrowDown with focus kept; Escape, outside click, second click close; no other items, no `role=menu`; CircleUser for empty initials; neutral "Profile" / «Профіль», panel shows only Personal Workspace | component |
| AC-1, AC-6, AC-7 | `src/features/auth/components/shell-profile.spec.tsx` | `ProfileMenu` gets `fullName` / `null`; redirect propagates | component |
| AC-1, AC-3 | `src/components/layout/app-header.spec.tsx` | banner, logo, EN / УКР, profile slot, order; Menu button "Menu" / «Меню», `aria-expanded=false`, `md:hidden` | component |
| AC-1, AC-2, AC-3, AC-6 | `src/components/layout/app-shell.spec.tsx` | landmarks, children in `main`, `min-w-0`, `collapsed` and `onCollapsedChange` reach the sidebar | component |
| AC-2 | `src/lib/utils/active-path.spec.ts` | exact, sub-path, non-segment prefix, other locale, `/en`, no locale | unit |
| AC-2, AC-3 | `src/components/layout/sidebar-nav.spec.tsx` | D17 order and names (en, uk), hrefs with locale, Workspace list, `aria-current` and active style, sub-path, `onNavigate` | component |
| AC-2, AC-3 | `src/components/layout/app-sidebar.spec.tsx` | `hidden md:flex`, Collapse after last link with `aria-expanded` / `aria-controls`, collapse and expand with `onCollapsedChange`, initial collapsed state, rejected persist, tooltip on focus / hover / Escape, none when expanded | component |
| AC-2 | `src/hooks/use-sidebar-collapse.spec.ts` | initial value, toggle before persist resolves, rejected and throwing persist | hook |
| AC-2 | `src/features/app-shell/utils/sidebar-cookie.spec.ts` | `'1'` true; everything else false | unit |
| AC-2 | `src/features/app-shell/utils/read-sidebar-collapsed.spec.ts` | cookie `1` / `0` / garbage / missing | unit |
| AC-2 | `src/features/app-shell/actions/set-sidebar-cookie.spec.ts` | `1` / `0`, `path`, `sameSite`, `maxAge`, not HttpOnly, Secure per `NODE_ENV`, non-boolean ignored | unit |
| AC-2, AC-6 | `src/app/[locale]/(protected)/layout.spec.tsx` | `instant === false`, `collapsed` from the cookie, `onCollapsedChange === setSidebarCookie`, children direct child of `AppShell`, `Suspense` only around `ShellProfile` with a neutral `ProfileMenu` fallback, unknown locale → `notFound` | component |
| AC-3 | `src/components/layout/nav-drawer.spec.tsx` | closed state, `md:hidden`, modal dialog "Menu" with the same nav always expanded, no Collapse, focus on first link, Tab / Shift+Tab stay inside, page behind hidden, Escape / Close menu / backdrop / link / current link close and return focus, reopen, uk names | component |
| AC-4 | `src/components/layout/profile-menu.spec.tsx` | see AC-1 row | component |
| AC-5 | `src/app/[locale]/(protected)/dashboard/page.spec.tsx` | `h1` and one `p` in en / uk, classes, tab title, unknown locale → `notFound` | component |
| AC-5 (strings) | `src/features/i18n/utils/app-shell-messages.spec.ts` | every `appShell.*` and `dashboard.*` text in en and uk equals the spec table | unit |
| AC-6 | `src/app/[locale]/(protected)/dashboard/page.spec.tsx` | `requireAccount` awaited with the route locale before any markup, redirect propagates and no `h1` | component |
| AC-6, AC-7 | `src/features/auth/utils/require-account.spec.ts` | ok → `{ fullName }`; `session_invalid` → `redirect('/api/session/clear?locale=…')`; other failures → `null`; mapped by code, not status | unit |
| AC-6, AC-7 | `src/lib/api/get-account.spec.ts` | no credentials → `session_invalid`, no fetch; GET, Bearer, `no-store`, no client ip / cookie / body, no refresh token; 200 → `{ fullName }` only; bad 200 bodies; 401 `session_invalid`; other 401 / 403 / 404 / 500 / 503 → `unexpected`; reject → `unexpected`, one call, no retry; nothing logged | unit |
| AC-6, AC-7 | `src/app/api/session/clear/route.int-spec.ts` (modified) | valid row + NestJS 200 → dashboard; valid row + `401 session_invalid` → row deleted, cookie cleared, `/login` (en, uk); Bearer `ACCESS-secret` at `/api/v1/account`; 500 / other 401 / 503 / network error → dashboard, nothing deleted; expired / unknown / no cookie → login, `fetch` not called; secrets test extended to the refused branch | integration |
| AC-6, AC-7 | `src/lib/auth/server-only.spec.ts` (existing, not edited) | scans `lib/api/get-account.ts` automatically (the stub starts with `import 'server-only'`) | unit |

Manual checks (1), (2a), (2b), (3) of plan.md stay with REVIEW (jsdom has no layout, streaming or router).

### Deviations from the plan matrix

- **Collapsed-state tooltips** are tested in `app-sidebar.spec.tsx`, not `sidebar-nav.spec.tsx`.
  The plan gives the `TooltipProvider` to `AppSidebar`, so `SidebarNav` collapsed cannot render alone
  without exposing that Radix detail. `sidebar-nav.spec.tsx` covers the expanded list only.
- **Backdrop click** in `nav-drawer.spec.tsx` is a click on `document.body` with `pointerEventsCheck: 0`
  (outside the dialog content). It does not target the overlay element, so it does not depend on its markup.
- **`aria-modal="true"`** is asserted because spec Accessibility lists it. Radix Dialog may not set
  it by itself, in which case IMPLEMENTATION adds the attribute to the Sheet content.
- `src/test/setup.ts` gets a `ResizeObserver` stub (plan row 32). Radix is not installed yet
  (plan row 31), so the need could not be measured. Radix Tooltip (Popper) is known to call
  `ResizeObserver`, which jsdom lacks. IMPLEMENTATION may not change the file. If the stub proves
  needless or insufficient, send it back as `test_gap`.
- Tests that read `messages.appShell` types are avoided: texts are literals, because `Messages`
  is derived from `en.json` and the keys do not exist yet.

## Stubs

Created only so the tests compile. Each throws `not implemented` (or returns a deliberately wrong
value) and is removed or filled by IMPLEMENTATION.

| File | Stub |
| --- | --- |
| `src/lib/utils/initials.ts` | `initialsOf` |
| `src/lib/utils/active-path.ts` | `isActivePath` |
| `src/lib/api/get-account.ts` | `getAccount` (starts with `import 'server-only'`) |
| `src/features/auth/utils/require-account.ts` | `requireAccount` |
| `src/features/auth/components/shell-profile.tsx` | `ShellProfile` |
| `src/features/auth/index.ts` | **modified**: exports `ShellProfile`, `requireAccount` (the real change of plan rows 3, 9, 21) |
| `src/features/app-shell/index.ts`, `utils/sidebar-cookie.ts`, `utils/read-sidebar-collapsed.ts`, `actions/set-sidebar-cookie.ts` | `parseSidebarCollapsed`, `readSidebarCollapsed`, `setSidebarCookie` |
| `src/hooks/use-sidebar-collapse.ts` | `useSidebarCollapse` |
| `src/components/layout/profile-menu.tsx`, `sidebar-nav.tsx`, `app-sidebar.tsx`, `nav-drawer.tsx`, `app-header.tsx`, `app-shell.tsx` | the six components, with the planned prop types |
| `src/app/[locale]/(protected)/layout.tsx` | default export throws; `export const instant: boolean = true` is deliberately wrong (must become `false`) |
| `src/app/[locale]/(protected)/dashboard/page.tsx` | `generateMetadata` and default export |
| `src/app/[locale]/(protected)/.gitkeep` | deleted (plan row 28) |

Not stubbed, not needed by any test: `nav-items.ts`, `use-nav-items`, `use-nav-drawer`,
`use-profile-menu`, `components/ui/sheet.tsx`, `tooltip.tsx`, `features/app-shell/constants.ts`.
The `clear` route is unchanged: its int-spec tests fail on behavior.

`pnpm exec tsc --noEmit` (apps/web) is clean with the stubs.

## Red run

Environment: `pnpm --filter @archipelago/web prisma:generate`, `pnpm db:up` (containers already
running), `apps/web/.env` present.

**Unit and component:** `pnpm exec vitest run` in `apps/web`, exit 1.
`Test Files 18 failed | 42 passed (60)`, `Tests 182 failed | 418 passed (600)`.
All 18 failing files are new; every test in them fails (no new unit or component test passes).
The 42 passing files are the existing ones, unchanged and green.

| File | Failed | Reason |
| --- | --- | --- |
| `lib/utils/initials.spec.ts` | 20 | `Error: not implemented` (stub) |
| `lib/utils/active-path.spec.ts` | 11 | `not implemented` |
| `lib/api/get-account.spec.ts` | 22 | `not implemented` |
| `features/auth/utils/require-account.spec.ts` | 7 | `not implemented` / expected redirect not thrown |
| `features/auth/components/shell-profile.spec.tsx` | 3 | `not implemented` |
| `features/app-shell/utils/sidebar-cookie.spec.ts` | 9 | `not implemented` |
| `features/app-shell/utils/read-sidebar-collapsed.spec.ts` | 5 | `not implemented` |
| `features/app-shell/actions/set-sidebar-cookie.spec.ts` | 15 | `not implemented` |
| `hooks/use-sidebar-collapse.spec.ts` | 6 | `not implemented` |
| `components/layout/profile-menu.spec.tsx` | 19 | `not implemented` |
| `components/layout/sidebar-nav.spec.tsx` | 9 | `not implemented` |
| `components/layout/app-sidebar.spec.tsx` | 10 | `not implemented` |
| `components/layout/nav-drawer.spec.tsx` | 14 | `not implemented` |
| `components/layout/app-header.spec.tsx` | 5 | `not implemented` |
| `components/layout/app-shell.spec.tsx` | 5 | `not implemented` |
| `app/[locale]/(protected)/layout.spec.tsx` | 9 | `not implemented`; `instant` is `true` (expected `false`) |
| `app/[locale]/(protected)/dashboard/page.spec.tsx` | 11 | `not implemented` |
| `features/i18n/utils/app-shell-messages.spec.ts` | 2 | `expected undefined to deeply equal { nav: … }` (keys missing from en.json / uk.json) |

No failure is an import, syntax, resolution or setup error.

**Integration:** `pnpm --filter @archipelago/web test:int`, exit 1.
`Test Files 1 failed | 2 passed (3)`, `Tests 3 failed | 65 passed (68)`.

| Test | Reason |
| --- | --- |
| `ends a valid row whose credential NestJS refuses with session_invalid (AC-6)` | got `/en/dashboard`, expected `/en/login` (handler never asks NestJS) |
| `asks NestJS for the account with the stored access token as Bearer (AC-6)` | `fetch` called 0 times, expected 1 |
| `redirects to /uk/login when it ends the session of ?locale=uk (AC-6)` | got `/uk/dashboard`, expected `/uk/login` |

## Green on entry

Not a re-entry, but these new int-spec cases guard behavior that the story must **not** change, so
they pass against today's handler (it never calls NestJS and a rejecting or stubbed `fetch` is
unused). They fail if IMPLEMENTATION breaks the unchanged branches (loop prevention, C4):

- `keeps a valid session and goes to the dashboard when NestJS answers … (AC-7)` ×4 (a 500, another
  401 code, a 503 without a body, a network error).
- `does not call NestJS for … and goes to login (AC-6)` ×3 (expired row, unknown cookie, no cookie).
- `redirects a valid session NestJS accepts to the dashboard and deletes nothing`, and the extended
  secrets test for a valid, refused and stale session (the refused case passes today because it
  redirects to the dashboard with no secrets in the output; it keeps guarding the new branch).

## Test file hashes

Recorded after the red run (`shasum -a 256`). IMPLEMENTATION must not edit these files.

| Test file | SHA-256 |
| --- | --- |
| `src/lib/utils/initials.spec.ts` | `5a8a73cae04f9d1f733287def25307f91766164b71d3b5f4986d741b23762f50` |
| `src/lib/utils/active-path.spec.ts` | `772b8619ba0a5eab3391d5d4e08282841447932987388399541374c8ff8ed59e` |
| `src/lib/api/get-account.spec.ts` | `0531e9155b7b1b2284a8ee5a101483d3bea8cac6cc4e00583951aa7350309821` |
| `src/features/auth/utils/require-account.spec.ts` | `bbfd0a61d0a19f1ba4e0b2559744cd64882608da3d277928b1dae511fb0ae9d0` |
| `src/features/auth/components/shell-profile.spec.tsx` | `d3dabf6621aabd0c7b1b37a628b78da9d6fbfcdec0e08ce7df46507e673f266f` |
| `src/features/app-shell/utils/sidebar-cookie.spec.ts` | `32c1868ddb3ed1b2d406fcecd3dce87054eba830e70a2dafd19c32c9fcb785f4` |
| `src/features/app-shell/utils/read-sidebar-collapsed.spec.ts` | `d7a19758bf8d40b80d82a81260e5c3c85193d98d96b8e7cbef847f171aa511db` |
| `src/features/app-shell/actions/set-sidebar-cookie.spec.ts` | `03d8b30ce52bd5a48a644b1010c7a4585dcb85e8fb21658126a4962097180bb9` |
| `src/hooks/use-sidebar-collapse.spec.ts` | `1961ae59107fe64d3a91d47c5dc22bc1358b21d165c7daeadb8aad7ad9d7638a` |
| `src/components/layout/profile-menu.spec.tsx` | `a95204d7a21b92c0444070436fb2eb8f1a69d980557b3703f72fdacf9552e6cf` |
| `src/components/layout/sidebar-nav.spec.tsx` | `08067f2ae0752d6385a15a803e157d429626dcb63dfd5cf775bff5e3c9721718` |
| `src/components/layout/app-sidebar.spec.tsx` | `ed970218e61db6b32e6990b516479f92973eeea984fe9f5d5b6c41ba3ea63b04` |
| `src/components/layout/nav-drawer.spec.tsx` | `212ce0ad12eaf72b75595f5ae0576af4d32ac84ee08d92fac36ffb113a649fb6` |
| `src/components/layout/app-header.spec.tsx` | `a8b4e50b19332b0ba9dca371debd6d2fa75e10d259f88ff8df55d6797be5f935` |
| `src/components/layout/app-shell.spec.tsx` | `820496bca10f15661f31cf1230b38e53348a43bc19dfb1609ec1fee8d07b88d4` |
| `src/app/[locale]/(protected)/layout.spec.tsx` | `61224d8df4fe4f01d5a780062a388469c97b1b40e3a14793254653c05064822a` |
| `src/app/[locale]/(protected)/dashboard/page.spec.tsx` | `83f0a67b3eacac5e41508aafe8a96a313ba24f3f5412e453f96129879da2072c` |
| `src/features/i18n/utils/app-shell-messages.spec.ts` | `26c8a6edbd05b9587c9f1f184072052fff5f59655645dfad28c882a20c195693` |
| `src/app/api/session/clear/route.int-spec.ts` | `16d806757e1218b0497061ab10a7431cd10ca2c3aee6808dd7e18f3a67228b1a` |
| `src/test/setup.ts` | `9f227edb59b68f373f26e054b46628697c52564c997b5c7edb6f012019ace726` |
