---
artifact_type: context
story: US-00-09-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-27T15:14:23Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-09-web/story.md, version: 3 }
rules:
  - { path: AGENTS.md, commit: 9092b42b4d98 }
  - { path: apps/web/AGENTS.md, commit: 5e4fe4e1f4bc }
  - { path: apps/web/docs/web-patterns.md, commit: 5e4fe4e1f4bc }
  - { path: docs/architecture/module-map.md, commit: f0b42627d429 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/02-proxy.md, commit: 71854e74160a }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 9c7498dfc71b }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 5e4fe4e1f4bc }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 5e4fe4e1f4bc }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 4d99e96722d2 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 876a4643c716 }
feedback:
  - { at: 2026-11-27T15:13:51Z, from: CONTEXT, key: REWORK }
---

# US-00-09-web — Context

## Feedback addressed

- REWORK, ADR-001 "Decision 1–2" not verbatim (it skipped item 1's sub-bullets): split into two
  contiguous passages, **Decision 1** (item 1) and **Decision 2** (item 2 and its first three
  bullets), re-copied from the ADR. Meaning unchanged.

## Story in one line

A signed-in user who opens a localized URL that matches no route gets a page-level Not Found
block **inside the app shell** (icon, `404`, h1, one sentence, Go to Dashboard), instead of
today's bare English `global-not-found.tsx`; the no-locale 404 is restyled to the auth-layout
frame without the shell. The story builds the shared page-level block and the no-shell frame
(design README "One block, two frames") that US-00-10-web and US-00-11-web reuse, and moves
`StateBlock` to `components/ui`. Every design decision is a **PROPOSAL** until CLARIFICATION.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-044

> - **Acceptance criteria:** Before first launch, navigation, forms, validation, errors, analytics, Weekly Focus and Reflection are complete in en and uk; en default; layouts don't clip in either language.

#### FR-045 — Description

> - **Description:** Authenticated app shell (reference mockups: `docs/design/mockups/general/alignment-dashboard*.png`): a top header with the logo, the EN / УКР language toggle and the profile menu; a collapsible left sidebar with the main destinations Dashboard, Projects, Goals, Contributions, Weekly Focus, Reflection, and a separate **Workspace** group with Settings and Account. Auth pages and Welcome use a centered layout without sidebar.

#### FR-045 — AC (sidebar, logo)

> - Given a signed-in user, then the sidebar shows the six main destinations in this order, followed by the Workspace group (Settings, Account), and a Collapse control.
> - Given a signed-in user clicks the logo or product name in the header, then the Dashboard opens (D28).

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 360 px width; no screen has horizontal page scroll at 360 px.

#### D9

> - **Decision:** D9 — Responsive web only (no native app). Release gate: Login, Add Contribution, Dashboard and Reflection fully usable at 360 px width; all other screens must have no horizontal page scroll. No separate mobile mockups required. Affects NFR-006.

### docs/epics/EPIC-02_Projects_Management.md

#### §4 — locale prefix

> URLs in this epic are written without the locale prefix: every UI route lives under `/<locale>/` (`/en/projects`, `/uk/projects`; `apps/web/docs/web-patterns.md` §10, D-01-10). The Next.js `(protected)` route group is not part of the public URL.

### docs/stories/epic-01/decisions.md

#### D-01-10

> - **Decision:** Promoted to the project patterns: `apps/web/docs/web-patterns.md` §10 "Localization" is the rule every web story follows (locale segment on every UI route; links, redirects and `returnTo` keep it; BFF handlers under `app/api` are not localized).

#### D-01-13

> - **Decision:** Under the locale prefix (D-01-10): sign-in `/<locale>/login`, registration `/<locale>/register`, in-app landing `/<locale>/dashboard`.

### docs/adr/ADR-001-web-testing.md

#### Decision 1

> 1. **Vitest + Testing Library** for unit, hook and component tests in `apps/web`.

#### Decision 2

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;

#### Consequences — Server Components

> - Server Components that only compose data are covered by e2e, not by unit tests.

### docs/design/README.md

#### System pages — status

> Drawn on 2026-11-27; **owner review pending**, so every decision below is a **PROPOSAL** until the story's clarification confirms it.

#### System pages — table row 01

> | 01 | [01-not-found.html](mockups/system-pages/01-not-found.html) | a URL matches no route; a resource does not exist | Unknown page, Resource (as built), No locale |

#### System pages — One block, two frames

> - **One block, two frames.** A page-level state is a status icon, the code (`404`, `403`; none on Error), the `h1.page-title`, one sentence and at most two actions. Inside the app shell it is a `.card` in the page column; without the shell it sits in the `AuthLayout` card under the logo.

#### System pages — Shell or not

> - **Shell or not.** A signed-in user keeps the app shell on Not Found, Access Denied and a page Error. The frame without the shell is only for a URL with no usable locale (English, no toggle) and for an error of the shell itself.

#### System pages — Actions

> - **Actions.** Not Found and Access Denied: **Go to Dashboard** (primary). Page Error: **Try again** (primary) and Go to Dashboard (`outline`). App Error: Try again only.

#### Foundations — Page column

> - **Page column.** Page content is `mx-auto flex w-full max-w-6xl flex-col gap-6`, so the title starts at the same left edge on every page.

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`; icon actions in a table row are `ghost` `icon` links with an accessible name.

#### Foundations — Messages

> a state block (icon, title, text, optional action) replaces the content for Empty, load Error, and skeleton rows for Loading.

#### Foundations — Mobile

> - **Mobile.** One column below `sm`; no horizontal page scroll at 360 px (NFR-006).

#### App shell — Header

> - **Header:** logo (left), which links to the Dashboard for a signed-in user (BRD FR-045, D28); language toggle and profile button (avatar initials + full name + chevron) on the right.

## Existing code

| What                                                                                                                                                                   | Where                                                                                      | Use                                                                                                                                                                                                                        |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `StateBlock` (icon, tone, `h2.section-title` title, text, one optional action, `inline` variant) + spec                                                                | `apps/web/src/features/projects/components/state-block.tsx`, `state-block.spec.tsx`        | Move to `components/ui` with its spec; importers to update: `project-list-empty.tsx`, `project-list-error.tsx`, `project-details.tsx`, `project-load-error.tsx`, `project-not-found.tsx` (story Notes). No behavior change |
| `global-not-found.tsx` (own `<html>`, `en`, `metadata.title = "<notFound.title> — <appName>"`, h1 + link to `/en`)                                                     | `apps/web/src/app/global-not-found.tsx`; `experimental.globalNotFound` in `next.config.ts` | The AC-3 frame to restyle. Renders **outside** `[locale]/layout.tsx`: no `I18nProvider`, so nothing there may call `useI18n()`                                                                                             |
| `AuthLayout` (toggle row, logo, `.card max-w-md`)                                                                                                                      | `apps/web/src/components/layout/auth-layout.tsx`                                           | AC-3 frame source. It renders `LocaleToggle` and `Logo`, both `useI18n()` clients → not usable as is inside `global-not-found`; the no-shell frame must take strings as props / omit the toggle                            |
| `Logo` (`'use client'`, reads `messages.common.appName` via `useI18n`)                                                                                                 | `apps/web/src/components/layout/logo.tsx`                                                  | Same constraint as above                                                                                                                                                                                                   |
| `(protected)/layout.tsx` (AppShell, `instant = false`, `ShellProfile` in `<Suspense>`)                                                                                 | `apps/web/src/app/[locale]/(protected)/layout.tsx`                                         | The shell the in-shell page renders in; `ShellProfile` → `requireAccount` redirects an ended session (pattern 06, 11)                                                                                                      |
| Segment page column + `not-found.tsx` precedent                                                                                                                        | `app/[locale]/(protected)/projects/layout.tsx`, `projects/[id]/not-found.tsx`              | Shape for a `not-found.tsx` inside the shell (pattern 06 "Errors and missing resources"); must stay unchanged (AC: Resource state as built)                                                                                |
| `ButtonLink` (Link + `buttonVariants`)                                                                                                                                 | `apps/web/src/components/ui/button-link.tsx`                                               | The Go to Dashboard / Go to home page actions                                                                                                                                                                              |
| `.status-icon`, `.page-title`, `.card`, `.numeric`                                                                                                                     | `apps/web/src/styles/components.css`                                                       | Classes the mockup block uses; no new raw styles (pattern 09)                                                                                                                                                              |
| `isActivePath(pathname, locale, path)` (prefix match) used by `useNavItems`                                                                                            | `apps/web/src/lib/utils/active-path.ts`, `src/hooks/use-nav-items.ts`                      | Decides the active sidebar item; see Q1                                                                                                                                                                                    |
| `notFound.title` ("Page not found" / "Сторінку не знайдено"), `notFound.backHome` ("Go to home page" / "На головну")                                                   | `apps/web/src/features/i18n/messages/en.json`, `uk.json`                                   | Reuse; new keys for code/sentence/Go to Dashboard/document title go into both files (pattern 10)                                                                                                                           |
| `resolveLocale(params)` → `notFound()` on an unknown locale                                                                                                            | `apps/web/src/features/i18n/utils/resolve-locale.ts`                                       | Ends in `global-not-found.tsx` (pattern 10 table)                                                                                                                                                                          |
| `proxy.ts` matcher `/((?!api\|_next\|.*\\..*).*)`; non-locale path → 307 to `/<cookie locale or en>/…`                                                                 | `apps/web/src/proxy.ts`                                                                    | No proxy change in scope (story Notes)                                                                                                                                                                                     |
| Mockup helpers `pageState` (h1 `page-title` with `tabindex=-1`, `numeric` code line, actions row `flex-col` full width below `sm`), `frame` (no-shell card), `inShell` | `docs/design/mockups/system-pages/system-pages.js`                                         | Layout reference for the block and the frame                                                                                                                                                                               |

**Next.js facts later stages must design around** (docs under `apps/web/node_modules/next/dist/docs/01-app/`):

- `03-api-reference/03-file-conventions/not-found.md`: `global-not-found.js` handles every URL
  that matches no route and **skips rendering** of layouts. Today `/<locale>/unknown-page` with a
  valid locale therefore lands in `global-not-found.tsx`, outside the shell. AC-1 needs an
  in-tree route that matches the unknown path under `(protected)` and calls `notFound()`, plus a
  `not-found.tsx` there (catch-all segments: `03-file-conventions/dynamic-routes.md` "Catch-all
  Segments"). The route shape is for SPECIFICATION/PLANNING; a catch-all has no
  `generateStaticParams`, so its `params` follow pattern 06 (`params` and `searchParams`).
- `not-found.tsx` takes no props; whether it can export metadata, or the localized document
  title (AC-4) must come from the catch-all page's `generateMetadata` (which may await `params`,
  pattern 06; `notFound()` is allowed inside `generateMetadata`:
  `04-functions/generate-metadata.md`), is to be checked by PLANNING.
- Status: before streaming starts the response is `404`, after it `200` + `noindex`
  (`not-found.md`); pattern 06 accepts `200` + `noindex` for the in-shell case.

## Answered by the repository

| #   | Question                                                       | Answer                                                                                                                                                                                                                                                             | Source                                            |
| --- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- |
| R1  | AC-2: does a signed-out visitor reach the in-shell page?       | No. An unknown path is in neither `PUBLIC_PATHS` nor `AUTH_PATHS`, so the proxy redirects a request with no session cookie to `/<locale>/login`; a present but ended session is redirected by `ShellProfile` → `requireAccount` (Session Expired). No proxy change | pattern 02, pattern 06, `(protected)/layout.tsx`  |
| R2  | Where does the Dashboard action lead?                          | `/<locale>/dashboard`, keeping the current prefix                                                                                                                                                                                                                  | D-01-13, D-01-10, pattern 10                      |
| R3  | Which frame is used when no locale is known?                   | `global-not-found.tsx`, rendered in `en`, link to `/en`; it stays the only no-locale 404                                                                                                                                                                           | pattern 10 table, design README "Shell or not"    |
| R4  | Are "Page not found" and "Go to home page" already translated? | Yes, `notFound.title`, `notFound.backHome` in `en` and `uk`                                                                                                                                                                                                        | `messages/*.json`                                 |
| R5  | Does the Project not-found page change?                        | No: state "Resource" is as built; only the `StateBlock` import path changes                                                                                                                                                                                        | story UI line, design README row 01               |
| R6  | One primary action, focus and states of the button?            | One `default` action; states and focus ring from the shared variants                                                                                                                                                                                               | Foundations Actions, pattern 09a                  |
| R7  | Testing level                                                  | Vitest + Testing Library for the block, the frame and the not-found components (by role/name); pure Server Components that only compose are not unit-tested; the 360 px / no-scroll check is a manual check                                                        | ADR-001, pattern 12, stage-contract Manual checks |
| R8  | Does the page read data or need a `<Suspense>` gate?           | It reads no NestJS data; only the shell's profile reads the session (already in `<Suspense>`). No `loading.tsx` under `(protected)`                                                                                                                                | pattern 06, D-02-05                               |

## Questions for the human

### Q1 [navigation] — blocking

- **Question:** AC-1 says "no sidebar item active". The sidebar links to Goals, Contributions,
  Weekly Focus, Reflection and Settings, which have no route yet, and `isActivePath` matches by
  prefix. So `/<locale>/goals` (a sidebar click) or `/<locale>/projects/a/b` shows Not Found with
  Goals / Projects highlighted. Should a Not Found URL under a sidebar destination keep that item
  active, or should no item ever be active on Not Found?
- **Why it matters:** decides whether the sidebar needs a "not found" override (state passed
  from the page into the shell) or no change at all; and AC-1's test vectors.
- **Recommended:** the item follows the URL (no change to `isActivePath`): the user clicked it
  and sees where they are; AC-1 then reads "no item active **when the URL is under no sidebar
  destination**" (e.g. `/<locale>/unknown-page`).

### Q2 [design] — blocking

- **Question:** Confirm the mockup PROPOSALs for screen 01: (a) in shell — a `.card` in the page
  column with status icon (`search-x`, muted tone), `404` code line, `h1.page-title`, one
  sentence, **Go to Dashboard** (primary), with no page header above the card; (b) no locale —
  the `AuthLayout` card with the logo, no toggle, the same block without its own surface, and
  **Go to home page** to `/en`.
- **Why it matters:** the block and frame are reused by US-00-10-web and US-00-11-web; changing
  them later reworks three stories.
- **Recommended:** accept as drawn (design README "One block, two frames", "Shell or not",
  "Actions").

### Q3 [copy] — blocking

- **Question:** Confirm the strings: sentence `en` "The page you are looking for doesn't exist
  or has been moved." / `uk` "Сторінки, яку ви шукаєте, не існує або її перемістили."; action
  `en` "Go to Dashboard" / `uk` "Перейти до дашборду"; document title "Page not found ·
  Archipelago" / "Сторінку не знайдено · Archipelago". Today `global-not-found.tsx` uses
  " — " while every other page title uses " · ".
- **Why it matters:** AC-4 tests both locales and the document title.
- **Recommended:** the mockup texts, and " · " in both frames for consistency with the other
  page titles.

### Q4 [design] — non-blocking

- **Question:** Is the page-level block a new `components/ui` component next to the moved
  `StateBlock` (h1, code, up to two actions, strings as props), or a variant of `StateBlock`?
- **Why it matters:** `StateBlock` is a section-level block (`h2.section-title`, one action);
  the page block has an h1, a code line and a two-action row; and it must render without
  `I18nProvider` in `global-not-found.tsx`.
- **Recommended:** a separate component taking strings and actions as props, as the mockup
  separates `pageState` from `ui.stateBlock`; `StateBlock` moves unchanged.

### Q5 [a11y] — non-blocking

- **Question:** On a client navigation to an unknown URL, should focus move to the block's h1
  (the mockup gives it `tabindex=-1`), as the Dashboard heading allows?
- **Why it matters:** AC-5 keyboard operability and a test of focus.
- **Recommended:** keep `tabIndex={-1}` on the h1 like the Dashboard page and do not move focus
  programmatically in this story (no existing pattern does it).

## Needs an ADR

None.

## Drift

None. Note: the no-locale frame is reachable in practice only for URLs the proxy matcher skips
(a dot in the path) or an unknown first segment that bypasses the proxy, because the proxy
redirects every page path without a locale to `/<cookie locale or en>/…` (pattern 02, 10).

## Mockups (web)

- `docs/design/mockups/system-pages/01-not-found.html` — states **Unknown page** (in shell, AC-1,
  AC-4, AC-5), **No locale** (no shell, AC-3, AC-5); **Resource** shows the built Project
  not-found and does not change.
- `docs/design/mockups/system-pages/system-pages.js` — `pageState`, `inShell`, `frame` markup.
- `docs/design/mockups/foundations/index.html` — page column, `.card`, actions.
