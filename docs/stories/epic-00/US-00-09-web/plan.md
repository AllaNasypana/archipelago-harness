---
artifact_type: implementation_plan
story: US-00-09-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-27T16:30:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-09-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-09-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-09-web/spec.md, version: 4 }
  - { path: docs/stories/epic-00/US-00-09-web/spec-review.md, version: 4 }
---

# US-00-09-web — Plan

## Approach

A catch-all `[...rest]` under `(protected)` calls `notFound()`; its `not-found.tsx` renders a client
`NotFoundPage` (one `useI18n()`), so the shell stays and the sidebar follows the URL with no change
to `isActivePath` (AC-1, D-02-19). The block is a server-safe `PageStateBlock` (props, no hook), so
`global-not-found.tsx` reuses it inside a new server-safe `AuthFrame` (extracted from `AuthLayout`)
without a provider (AC-3). `StateBlock` moves to `components/ui`; two repeated utility sets become
classes (pattern 09). No proxy, BFF, api-client or data change.

**Working tree at planning:** an earlier round (spec v3) left uncommitted files: `[...rest]/*`,
`auth-frame`, `logo-mark`, `not-found-page`, `page-state-block`, `ui/state-block` (+ specs), the
`global-not-found` rewrite, `logo`/`auth-layout` edits, five `projects` importers, `active-path.spec`,
`theme.spec`, the `notFound.*` keys. Missing against spec v4: `instant = false`, the two classes in
`components.css`, the `projects/layout.tsx` class, the `session-gating` allow-list. Each stage
reconciles the rows below with the tree; a "keep" row needs only a check.

## Changes

Order: strings → styles → components → route (web-patterns §8; roles per pattern 08).

| # | File (create / modify) | What and why | AC |
|---|---|---|---|
| 1 | `src/features/i18n/messages/en.json`, `uk.json` (modify) | Add `notFound.pageTitle`, `notFound.text`, `notFound.goToDashboard` (spec "Strings"); keep parity | 1, 4 |
| 2 | `src/styles/components.css` (modify) | `@layer components`: `.state-block` = `flex flex-col items-center text-center` (no padding); `.state-block .status-icon > svg` = `size-7`; `.page-column` = `mx-auto flex w-full max-w-6xl flex-col gap-6`. `px-6`/`py-*` stay in JSX: utilities beat `.card` `p-5` (spec-review F8) | 1, 5, 6 |
| 3 | `src/components/ui/state-block.tsx` + `.spec.tsx` (move from `features/projects/components/`) | Same props/DOM; root `cn('state-block px-6', inline ? 'py-8' : 'card py-12')`, icon without `size-7`, sentence `page-subtitle max-w-sm`; spec unchanged; old files deleted | 6 |
| 4 | `project-list-empty`, `project-list-error`, `project-details`, `project-load-error`, `project-not-found` in `features/projects/components/` (modify) | Import `@/components/ui/state-block`; nothing else | 6 |
| 5 | `src/components/ui/page-state-block.tsx` + spec (create) | `PageStateBlock(props: PageStateBlockProps)`, props and markup per spec "Components"; root `cn('state-block px-6', bare ? 'py-2' : 'card py-12')`; no hook, no `'use client'` | 1, 3, 5 |
| 6 | `src/components/layout/logo-mark.tsx` + spec (create) | `LogoMark({ name }: { name: string })`: current SVG + name, server-safe | 3 |
| 7 | `src/components/layout/logo.tsx` (modify) | Stays client; renders `LogoMark` with `common.appName` | 3 |
| 8 | `src/components/layout/auth-frame.tsx` + spec (create) | `AuthFrame({ logo, toggle?, children }: AuthFrameProps)` per spec; toggle row only when given | 3, 5 |
| 9 | `src/components/layout/auth-layout.tsx` (modify) | Renders `AuthFrame` with `LocaleToggle` and `Logo`; DOM unchanged | 3 |
| 10 | `src/components/layout/not-found-page.tsx` + spec (create) | `'use client'`; `NotFoundPage()`: `PageStateBlock` (`SearchX`, tone `bg-muted text-muted-foreground`, `404`, `notFound.*`), plain `ButtonLink` to `/${locale}/dashboard` | 1, 4 |
| 11 | `src/app/global-not-found.tsx` (modify) | `AuthFrame` (no toggle) + `LogoMark` + `PageStateBlock bare`, `getMessages(defaultLocale)`, link to `/en`; `metadata.title = notFound.pageTitle`; no hook | 3, 4 |
| 12 | `src/app/[locale]/(protected)/[...rest]/layout.tsx` (modify) | `<div className="page-column">` | 1 |
| 13 | `src/app/[locale]/(protected)/projects/layout.tsx` (modify) | Copied class string → `page-column`; nothing else | 6 |
| 14 | `.../[...rest]/page.tsx` (modify) | Add `export const instant = false` with a one-line reason; keep `generateMetadata` and the unconditional `notFound()`; not `async`, no `params` read, no `<Suspense>`, no `requireAccount` | 1, 4 |
| 15 | `.../[...rest]/not-found.tsx` (keep) | Returns `<NotFoundPage />` | 1 |
| 16 | `src/app/[locale]/session-gating.spec.ts` (modify) | `INSTANT_ALLOWED` becomes the two files (see matrix) | 1 |
| 17 | `src/lib/utils/active-path.spec.ts`, `src/styles/theme.spec.ts` (keep) | Unknown-URL vectors; logo path moved to `logo-mark.tsx` | 1, 3 |

## Impact

- Unchanged behavior: Project list/details/load-error/not-found (class refactor only, AC-6);
  `isActivePath`, `use-nav-items`, `proxy.ts`, `(protected)/layout.tsx`, `projects/[id]`; `AuthLayout`
  DOM and `Logo` output. Auth status icons keep `size-8` (the `size-7` rule is scoped).
- Tests touched: `state-block.spec.tsx` (moved), `theme.spec.ts`, `session-gating.spec.ts`.
- Status `404` before streaming, `200` + `noindex` after; accepted (pattern 06).
- **Promote at HUMAN_ACCEPTANCE (F11):** pattern 06 "Signed-in pages": only a page that always calls
  `notFound()` exports `instant = false`; the layout's `false` already disables the static-shell
  check, the page-level one affects dev validation only.

## Migration

None.

## Decisions

No new library (`SearchX` from `lucide-react`), no ADR. Docs under `apps/web/node_modules/next/dist/docs/01-app/`:

| Topic | Choice | Doc |
|---|---|---|
| Route | `[...rest]` with layout, page, not-found; no `generateStaticParams` | `03-api-reference/03-file-conventions/dynamic-routes.md` "Catch-all Segments" |
| In-shell not-found | `not-found.tsx`, no props; `404` before streaming | `.../not-found.md` |
| No-locale page | `global-not-found.tsx` (skips layouts, own `<html>`); `experimental.globalNotFound` already on | `.../not-found.md` |
| Title | Page `generateMetadata`, as `projects/[id]/page.tsx` (page `generateMetadata` + segment `not-found.tsx`). Only if manual check (1) shows the title lost: `<title>` from `NotFoundPage` (spec Open points) | `03-api-reference/04-functions/generate-metadata.md` |
| `instant = false` | On the page: dev validates every page (`validationLevel: 'warning'`); `false` opts out | `.../02-route-segment-config/instant.md` "Disabling instant" |
| `next build` | `(protected)/layout.tsx` `false` already disables the static-shell check; a page that only calls `notFound()` is expected to build; REVIEW runs the build as proof | `instant.md` "Disabling static shell validation" |
| Styles | `.state-block`, `.page-column`: each used by 2 files | pattern 09 |
| `global-not-found` test (F6) | `renderToStaticMarkup(<GlobalNotFound />)` parsed with `DOMParser` (as the existing spec; `next/font/google` mocked): the `<html>` root survives; assert `lang`, h1, `main .card`, link, no toggle; `metadata.title` | ADR-001, pattern 12 |

## AC → test matrix

| AC | Level | Test file | Cases |
|---|---|---|---|
| 1 | component | `components/layout/not-found-page.spec.tsx` | h1 "Page not found"; `404`; sentence; link "Go to Dashboard" `/en/dashboard`, `/uk/dashboard` |
| 1 | unit | `lib/utils/active-path.spec.ts` | `/en/unknown-page` → none active; `/en/goals` → Goals only |
| 1 | unit | `app/[locale]/(protected)/[...rest]/page.spec.tsx` | page throws not-found without params; `not-found.tsx` returns `NotFoundPage`; `instant === false` |
| 1 | unit (fs) | `app/[locale]/session-gating.spec.ts` | allow-list = `(protected)/layout.tsx` + `(protected)/[...rest]/page.tsx`; another gated file with `instant` fails; both keep it; no `requireAccount` in the page |
| 1 | manual | `tests.md` (1), (4) | (1) signed in `/en|uk/unknown-page`, 360 px + desktop: shell stays, no item active, `/en/goals` → Goals, Tab reaches link. (4) `next dev`: no dev overlay error or badge (F10). Evidence: screenshots |
| 2 | unit | `proxy.spec.ts` | `/en/unknown-page`, `/uk/unknown-page` no cookie → 307 `/<locale>/login` (add only if absent) |
| 2 | manual | `tests.md` (3) | signed out `/en/unknown-page`, `/en/foo.bar` → Login, no user data |
| 3 | component | `app/global-not-found.spec.tsx` | no provider, no throw; `404`; h1; sentence; link `/en`; no language group |
| 3 | component | `components/layout/auth-frame.spec.tsx`, `logo-mark.spec.tsx`; existing `logo.spec`, `auth-layout.spec` | toggle omitted/given; logo + children in one card; name rendered; unchanged specs green |
| 3 | manual | `tests.md` (2) | `/en.x/y` at 360 px: no shell, no toggle, link `/en`, tab title |
| 4 | unit | `features/i18n/messages/messages.spec.ts` (existing) | en/uk parity |
| 4 | component | `not-found-page.spec.tsx`, `global-not-found.spec.tsx`, `[...rest]/page.spec.tsx` | uk text and action; `metadata.title` en; `generateMetadata` en and uk; unknown locale → not-found |
| 5 | component | `components/ui/page-state-block.spec.tsx` | h1 `tabindex="-1"`; `bare` no `card`; default has `card`; actions wrapper `*:w-full`, `sm:*:w-auto`; icon `aria-hidden`; no `code` → no code line |
| 5 | manual | `tests.md` (1), (2) | 360 px: no horizontal scroll in either frame; full-width action; visible focus |
| 6 | component | `components/ui/state-block.spec.tsx` (moved) + existing projects specs, `projects/create/page.spec.tsx`, `styles/theme.spec.ts` | unchanged and green; manual (1) also looks at a Projects empty or error block (F9) |

TEST_FIRST: tests of earlier-round files exist; add only missing cases (`instant`, allow-list,
`page-state-block` class asserts, `proxy.spec` vectors). A test that already passes is recorded so.

## Checks

Baseline plus: `pnpm --filter @archipelago/web prisma:generate`, then `pnpm --filter @archipelago/web build`
(a page that only calls `notFound()` builds under `cacheComponents`); `pnpm --filter @archipelago/web test`
(session-gating, page-state-block, not-found, auth-frame specs). Manual checks (1)–(4) go first under
"For the human" as **Before accepting**.
