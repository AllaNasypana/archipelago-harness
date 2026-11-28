---
artifact_type: specification
story: US-00-09-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-11-27T16:16:57Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-00/US-00-09-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-09-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-09-web/clarification.md, version: 1 }
feedback:
  - { at: 2026-11-27T15:37:37Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-11-27T15:53:30Z, from: REVIEW, key: specification_gap }
  - {
      at: 2026-11-27T16:16:11Z,
      from: HUMAN_SPEC_APPROVAL,
      comment: 'Dev overlay error on /en/<unknown>: could not validate instant (404 from notFound() in [...rest]/page.tsx). Add export const instant = false to [...rest]/page.tsx; extend INSTANT_ALLOWED in session-gating.spec.ts; promote pattern 06 Signed-in pages; replace the Open point; manual check that /en/unknown-page shows no dev overlay error.',
    }
---

# US-00-09-web — Show a Not Found page for unknown URLs

## Feedback addressed

- **Human comment (dev overlay error):** `[...rest]/page.tsx` exports `instant = false` (Route);
  `session-gating.spec.ts` allows it (Tests, AC-1); pattern 06 update listed under Promote; the
  Open point on the blocking-route warning is replaced; manual check (4) added.

## Summary

A signed-in user who opens a localized URL that matches no route keeps the app shell and sees a
page-level Not Found block with a way back to the Dashboard. A URL with no usable locale shows
the same block in the auth frame without the shell. The story adds the reusable page-level block
and the no-shell frame (design README "One block, two frames") and moves `StateBlock` to
`components/ui`.

## Acceptance criteria

- **AC-1** Given I am signed in, when I open `/<locale>/unknown-page` (any localized URL that
  matches no route), then the app shell stays and the content is the page block: status icon,
  `404`, h1 "Page not found", one sentence and **Go to Dashboard** (primary) linking to
  `/<locale>/dashboard`. No sidebar item is active when the URL is under no sidebar destination
  (`/<locale>/unknown-page`); the matching item is active under one (`/<locale>/goals` → Goals).
  `isActivePath` is unchanged. _(System pages 01 "Unknown page", FR-045, D-02-19)_
- **AC-2** Given I am not signed in, when I open the same kind of URL, then I am sent to Login
  and never see the in-shell page. No proxy change. A valid-locale path with a dot
  (`/en/foo.bar`) skips the proxy: it may briefly paint the shell and block (no user data)
  before `ShellProfile` → `requireAccount` redirects to Login (pattern 06). _(System pages 01 note, D-01-10, R1)_
- **AC-3** Given a URL with no usable locale that reaches the app (e.g. `/en.x/y`: the matcher
  skips it, `resolveLocale` calls `notFound()`), then `global-not-found.tsx` renders in the
  `AuthLayout` frame without shell and without `LocaleToggle`: logo, `404`, "Page not found", one
  sentence and **Go to home page** to `/en`, English, no `I18nProvider`. _(System pages 01 "No
  locale", D-02-19, pattern 10)_
- **AC-4** Given the in-shell page, then title, sentence and action exist in `en` and `uk`, and
  the document title is "Page not found · Archipelago" / "Сторінку не знайдено · Archipelago".
  The no-locale page's document title is "Page not found · Archipelago" (was " — ").
  _(BR-032, FR-044, C1)_
- **AC-5** Given a 360 px viewport, then neither frame scrolls horizontally; the actions are full
  width below `sm`; the h1 has `tabIndex={-1}` (no programmatic focus move); the action is
  keyboard-operable with the shared visible focus ring. _(NFR-006, NFR-005, D9, D-02-19)_
- **AC-6** Given `StateBlock` moved to `components/ui`, then List Empty, List Error, Details, load
  error and Project not-found render exactly as before. _(story Notes; R5)_

## Out of scope

- A "not found" override of the sidebar's active item (clarification Q1).
- Programmatic focus on the h1 (Q5).
- Proxy rules; the Project (resource) not-found page beyond its `StateBlock` import (R5).
- Access Denied and Error pages, and the `403`/`500` variants: US-00-10-web, US-00-11-web reuse
  the block built here.
- Locale-aware formatting, a language toggle on the no-locale page (no locale is known).
- BRD/epic quotes bearing on other stories (e.g. FR-045 header content, D28): the shell is
  unchanged.

## Design — web

### Route

- **Catch-all:** `app/[locale]/(protected)/[...rest]/` with `layout.tsx`, `page.tsx`,
  `not-found.tsx` (precedent: `projects/layout.tsx` + `projects/[id]/not-found.tsx`). Catch-all:
  `03-file-conventions/dynamic-routes.md` "Catch-all Segments". Public URL has no `(protected)`
  (epic §4).
- **`layout.tsx`:** `<div className="page-column">` (pattern 06: shared column in the nearest
  segment layout); comment line as in `projects/layout.tsx`. `projects/layout.tsx` switches its
  copied string to `.page-column` too (pattern 09).
- **`page.tsx`:** not `async`, reads no `params` for rendering (no `generateStaticParams`,
  pattern 06); calls `notFound()` unconditionally. Exports `generateMetadata({ params })`: awaits
  `resolveLocale(params)`, returns `{ title: getMessages(locale).notFound.pageTitle }`.
  Exports `instant = false`: dev validates every page (`validationLevel` `'warning'` default) and
  cannot validate one that always throws; `false` opts the segment out (`02-route-segment-config/instant.md`
  "Configuring validation defaults"). It adds no `<Suspense>`, so the `404` status stays.
- **`not-found.tsx`:** server file, no props (`not-found.md` "Props"); renders `<NotFoundPage />`.
  Status `404` before streaming, `200` + `noindex` after; accepted (pattern 06).
- **No locale:** the proxy 307s a non-locale first segment (`/xx/foo`) to `/<cookie or en>/xx/foo`
  (`proxy.ts`, patterns 02, 10), which lands in this catch-all or Login. Only a path the matcher
  skips (a dot, `/en.x/y`) reaches `[locale]/layout.tsx` → `resolveLocale` → `notFound()` →
  `global-not-found.tsx` (AC-3).
- **Signed-out:** the proxy redirects (no cookie); an ended session, or a dotted path the proxy
  skips, is redirected by `ShellProfile` → `requireAccount` (R1, AC-2). The page awaits no session
  and reads no NestJS data (R8); no `<Suspense>` of its own, no `loading.tsx`.
- **Shell files:** `(protected)/layout.tsx` (its `instant`), `projects/**` unchanged (except
  `StateBlock` imports and the `projects/layout.tsx` class).

Docs read: `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/not-found.md` (global-not-found skips layouts; no props; metadata only on root files), `.../dynamic-routes.md`, `.../04-functions/generate-metadata.md`.

### Components

- **`components/ui/state-block.tsx` + `.spec.tsx`:** moved; the spec is unchanged. The component
  keeps props and DOM; only classes change: root `cn('state-block', inline ? 'py-8' : 'card py-12')`,
  icon without `size-7`, sentence `page-subtitle max-w-sm`. The five importers
  in `features/projects/components` (`project-list-empty`, `project-list-error`,
  `project-details`, `project-load-error`, `project-not-found`) import
  `@/components/ui/state-block` instead of `./state-block`.
- **`components/ui/page-state-block.tsx` (+ spec):** presentational, server-safe, no `useI18n`.
  `PageStateBlockProps`: `icon: LucideIcon`, `tone: string`, `code?: string`, `title: string`,
  `text: string`, `actions?: ReactNode` (≤ 2 by convention), `bare?: boolean` (no `.card`,
  tighter padding: inside another card). Markup below.
- **`components/layout/auth-frame.tsx` (+ spec):** presentational, server-safe:
  `AuthFrameProps { logo: ReactNode; toggle?: ReactNode; children }`. Outer
  `min-h-dvh bg-background px-4 py-6`; toggle row (`mx-auto flex w-full max-w-md justify-end`)
  only when `toggle` is given; `<main className="mx-auto w-full max-w-md pt-8">` with the
  `.card flex w-full flex-col gap-6` holding the centered `logo` and `children`.
- **`components/layout/auth-layout.tsx`:** becomes
  `<AuthFrame toggle={<LocaleToggle />} logo={<Logo />}>`; rendered DOM unchanged (spec stays green).
- **`components/layout/logo-mark.tsx` (+ spec):** server-safe `LogoMark({ name: string })` holds
  the current SVG + name markup. `logo.tsx` stays `'use client'` and renders
  `<LogoMark name={messages.common.appName} />`; `logo.spec.tsx` stays green.
- **`components/layout/not-found-page.tsx` (+ spec):** `'use client'`; one `useI18n()`; renders
  `PageStateBlock` with `SearchX`, tone `bg-muted text-muted-foreground`, code `404`,
  `notFound.title`, `notFound.text`, and a plain `ButtonLink` (default variant) to
  `/${locale}/dashboard` labelled `notFound.goToDashboard`. Lives here: needs the provider, serves
  one route.
- **`app/global-not-found.tsx`:** `AuthFrame` (no `toggle`) + `LogoMark name={common.appName}` +
  `PageStateBlock bare` with `notFound.*` from `getMessages(defaultLocale)` and a plain
  `ButtonLink` to `/${defaultLocale}` labelled `notFound.backHome`.
  `metadata.title = notFound.pageTitle`. Keeps own `<html lang="en">`, fonts, `globals.css`; no hook.

`PageStateBlock` markup (mockup `system-pages.js` `pageState`): root
`cn('state-block', bare ? 'py-2' : 'card py-12')`; `<span className={cn('status-icon', tone)}>`
with the icon `aria-hidden` (size from `.state-block`); `code` as
`<p className="numeric text-sm font-medium text-muted-foreground">`;
`<h1 className="page-title mt-1" tabIndex={-1}>`; sentence `page-subtitle mt-2 max-w-sm`; actions
wrapper `mt-6 flex w-full flex-col gap-3 *:w-full sm:w-auto sm:flex-row sm:justify-center sm:*:w-auto`,
which sizes its children, so callers pass plain `ButtonLink`s (pattern 09: one home). No raw style.

**New classes** (`styles/components.css`, `@layer components`, pattern 09: a set used twice):

| Class                             | Holds                                                                                                     | Used by                                       |
| --------------------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `.state-block`                    | `flex flex-col items-center px-6 text-center`; no padding (stays a JSX utility so it beats `.card` `p-5`) | `StateBlock`, `PageStateBlock`                |
| `.state-block .status-icon > svg` | `size-7` (scoped: auth pages keep their `size-8` icons; `.status-icon` itself unchanged)                  | both blocks                                   |
| `.page-column`                    | `mx-auto flex w-full max-w-6xl flex-col gap-6` (design README "Page column")                              | `[...rest]/layout.tsx`, `projects/layout.tsx` |

### Form

None.

### UI states

| State                         | Shows                                                                                        |
| ----------------------------- | -------------------------------------------------------------------------------------------- |
| Loading                       | None of its own: the shell frame is static and the block has no data (R8)                    |
| Unknown page (signed in)      | AC-1: shell + card in the page column; no page header above the card (mockup "Unknown page") |
| No locale                     | AC-3: frame card + bare block; no shell, no toggle                                           |
| Empty / error / disabled / ok | Not applicable                                                                               |
| Under a sidebar destination   | Same block; e.g. `/goals` → the Goals item is active (AC-1)                                  |

### Design

- Mockup `docs/design/mockups/system-pages/01-not-found.html`: states Unknown page and No locale
  as drawn (D-02-19); Resource (Project not-found) unchanged.
- README corrections applied: "One block, two frames", "Shell or not", "Actions" (one primary
  `default` action), Foundations "Page column", "Mobile".
- App shell only from `general/` (D17); not touched. Epic text overrides nothing. New tokens:
  none; new classes: `.state-block`, `.page-column` (Components). Reused: `.card`, `.status-icon`,
  `.page-title`, `.page-subtitle`, `.numeric`.

### Strings

New keys in **both** `messages/en.json` and `uk.json` (parity test, pattern 10); `notFound.title`
and `notFound.backHome` are reused unchanged.

| Key                      | en                                                            | uk                                                     |
| ------------------------ | ------------------------------------------------------------- | ------------------------------------------------------ |
| `notFound.pageTitle`     | Page not found · Archipelago                                  | Сторінку не знайдено · Archipelago                     |
| `notFound.text`          | The page you are looking for doesn't exist or has been moved. | Сторінки, яку ви шукаєте, не існує або її перемістили. |
| `notFound.goToDashboard` | Go to Dashboard                                               | Перейти до дашборду                                    |

`404` is a literal passed as `code`, not a key. The no-locale frame uses `en` only
(`getMessages(defaultLocale)`).

### BFF and data

None: no route handler, no api-client call, no session read by the page. Session effects are the
existing shell's (R1).

### Accessibility

- One `h1` per page (`tabIndex={-1}`), icon `aria-hidden`; `404` and the title carry the status
  as text, not color alone (NFR-005).
- The action is a link (`ButtonLink`), reachable by Tab, shared focus ring (pattern 09a).
- 360 px: block and frame have no horizontal scroll; actions stack full width below `sm`
  (NFR-006, D9).

## Tests (ADR-001, pattern 12)

- **AC-1:** `not-found-page.spec.tsx`: h1 "Page not found" (by role), `404`, sentence, link "Go
  to Dashboard" with `href` `/en/dashboard` and `/uk/dashboard`. `active-path.spec.ts` /
  `use-nav-items` spec: `/en/unknown-page` → none active, `/en/goals` → Goals only.
  `[...rest]/page.spec.tsx`: calling the page throws the Next not-found error.
  `session-gating.spec.ts`: the `instant` allow-list holds `(protected)/layout.tsx` and
  `(protected)/[...rest]/page.tsx`; any other gated file exporting `instant` fails; both keep it.
- **AC-2:** `proxy.spec.ts`: an unknown localized path with no session cookie redirects to
  `/<locale>/login` (add the vector only if absent; no proxy code change). In-shell absence and
  the dotted path: manual check.
- **AC-3:** `global-not-found.spec.tsx`: renders without a provider (no throw); `404`, h1,
  sentence, link "Go to home page" `href="/en"`; no language group (toggle absent).
  `auth-frame.spec.tsx`: `toggle` omitted → no toggle row; given → rendered.
- **AC-4:** `messages.spec.ts` parity (existing); `not-found-page.spec.tsx` in `uk`;
  `global-not-found.spec.tsx` `metadata.title`; `[...rest]/page.spec.tsx` `generateMetadata` for
  `en` and `uk`.
- **AC-5:** `page-state-block.spec.tsx`: h1 has `tabindex="-1"`, `bare` has no `card` surface,
  the actions wrapper carries `*:w-full` and `sm:*:w-auto`. Manual check below.
- **AC-6:** moved `state-block.spec.tsx` unchanged (it asserts no root classes); projects
  component specs and `projects/create/page.spec.tsx` stay green (imports, classes only); `logo.spec.tsx`, `auth-layout.spec.tsx` stay green.

**Manual checks** (recorded in `tests.md`, not met until made): (1) signed in, open
`/en/unknown-page` and `/uk/unknown-page` at 360 px and desktop: shell stays, no sidebar item
active, no horizontal scroll, Tab reaches **Go to Dashboard**, document title matches AC-4;
`/en/goals` highlights Goals. (2) Open `/en.x/y` at 360 px: frame without shell, no toggle, link
goes to `/en`, tab title per AC-4. (3) Signed out, open `/en/unknown-page` and `/en/foo.bar`:
both end on Login, no user data shown. (4) `next dev`, signed in, open `/en/unknown-page`: no
dev overlay error or issue badge. Evidence: screenshots and the tab title.

## Open points

- Document title in the shell: `not-found.md` documents metadata only for root `not-found` and
  `global-not-found`. Precedent first: `projects/[id]` (page `generateMetadata` + `not-found.tsx`)
  — PLANNING checks which title it shows on its not-found render, then verifies the catch-all in
  `next dev` / `next build`. If the page title does not win, render
  `<title>{messages.notFound.pageTitle}</title>` from `NotFoundPage` (React 19 hoists it) and drop
  `generateMetadata`; the AC-4 outcome is the same. Same check for `robots` `noindex`.
- `[...rest]/page.tsx` has no `generateStaticParams`: PLANNING confirms `next build` accepts a
  page that only calls `notFound()` under `cacheComponents`.
- **Promote** (HUMAN_ACCEPTANCE): pattern 06 "Signed-in pages" — `(protected)/layout.tsx` is no
  longer the only file exporting `instant`; `[...rest]/page.tsx` does too (`false`, a page that
  always calls `notFound()`), both on the `session-gating.spec.ts` allow-list.
- `proxy.spec.ts` may already cover AC-2; PLANNING decides whether a vector is added.
