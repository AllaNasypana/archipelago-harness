---
artifact_type: context
story: US-00-10-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-27T20:52:02Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-10-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 9092b42b4d98 }
  - { path: apps/web/AGENTS.md, commit: 5e4fe4e1f4bc }
  - { path: apps/web/docs/web-patterns.md, commit: 5e4fe4e1f4bc }
  - { path: docs/architecture/module-map.md, commit: f0b42627d429 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/05-context.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 936415262dc6 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 5e4fe4e1f4bc }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 7b1eab8a29ae }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 7b1eab8a29ae }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 59e668675e37 }
---

# US-00-10-web — Context

## Story in one line

Add the Next.js error boundaries so a thrown (unexpected) render error shows the System pages 03
Error block — in the shell for a page, in the no-shell frame for a failure of the shell or root
layout — with Try again, no error detail, `en`/`uk` text; expected read failures keep their own
Error state block.

## Sources

### docs/design/README.md

#### System pages — table row 03

> | 03 | [03-error.html](mockups/system-pages/03-error.html) | an unexpected error is thrown while rendering | Page error, Retrying, App error |

#### System pages — status

> Drawn on
> 2026-11-27; **owner review pending**, so every decision below is a **PROPOSAL** until the story's
> clarification confirms it.

#### System pages — One block, two frames

> - **One block, two frames.** A page-level state is a status icon, the code (`404`, `403`; none
>   on Error), the `h1.page-title`, one sentence and at most two actions. Inside the app shell it
>   is a `.card` in the page column; without the shell it sits in the `AuthLayout` card under the
>   logo.

#### System pages — Shell or not

> - **Shell or not.** A signed-in user keeps the app shell on Not Found, Access Denied and a page
>   Error. The frame without the shell is only for a URL with no usable locale (English, no
>   toggle) and for an error of the shell itself.

#### System pages — Actions

> - **Actions.** Not Found and Access Denied: **Go to Dashboard** (primary). Page Error: **Try
>   again** (primary) and Go to Dashboard (`outline`). App Error: Try again only.

#### System pages — Error is not the load-error state

> - **Error is not the load-error state.** A read that fails in an expected way stays the Error
>   state block of its page (Foundations → Messages). Screen 03 is for a thrown error only and
>   shows no error text, code or stack.

#### Foundations — Page column

> - **Page column.** Page content is `mx-auto flex w-full max-w-6xl flex-col gap-6`, so the title
>   starts at the same left edge on every page.

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;

#### Foundations — Messages

> a banner reports a lasting
> state of the page; a state block (icon, title, text, optional action) replaces the content for
> Empty, load Error, and skeleton rows for Loading.

#### Foundations — Mobile

> - **Mobile.** One column below `sm`; no horizontal page scroll at 360 px (NFR-006).

#### App shell — Auth pages

> - Auth pages and Welcome/onboarding have no sidebar (EPIC-01 UI-AC-06).

### docs/stories/epic-02/decisions.md

#### D-02-19

> - **Decision:** The system-pages PROPOSALs of mockup 01 are confirmed as drawn and bind every
>   system page (Not Found, Access Denied, Error): one page-level block (status icon, code line,
>   `h1.page-title` with `tabIndex={-1}` and no programmatic focus move, one sentence, at most two
>   actions) is a `components/ui` component that takes its strings and actions as props (separate
>   from `StateBlock`); in the shell it is a `.card` in the page column with no page header above;
>   without the shell it sits in the `AuthLayout`-style card under the logo, English, no language
>   toggle. On a system page the sidebar item follows the URL (`isActivePath` unchanged): no item is
>   active only when the URL is under no sidebar destination. Document titles use " · ".

#### D-02-19 — Affects

> - **Affects:** US-00-09-web, US-00-10-web, US-00-11-web

#### D-02-05

> - **Decision:** Every NestJS read of a page under `(protected)` or `(onboarding)` runs inside a
>   `<Suspense>` boundary; a `session_*` failure takes the same redirect as `requireAccount`

#### D-02-21

> - **Decision:** The App error (a failure of the shell or the root layout) shows its text in the
>   locale of the URL when the first path segment is a supported locale, else in `en`; still no
>   language toggle. D-02-19's "English" in the frame without the shell applies only to a URL with
>   no usable locale (Not Found under a missing or unknown locale).

### docs/product/archipelago-business-requirements.md

#### FR-045 — description

> - **Description:** Authenticated app shell (reference mockups: `docs/design/mockups/general/alignment-dashboard*.png`): a top header with the logo, the EN / УКР language toggle and the profile menu; a collapsible left sidebar with the main destinations Dashboard, Projects, Goals, Contributions, Weekly Focus, Reflection, and a separate **Workspace** group with Settings and Account. Auth pages and Welcome use a centered layout without sidebar.

#### FR-044

> - **Acceptance criteria:** Before first launch, navigation, forms, validation, errors, analytics, Weekly Focus and Reflection are complete in en and uk; en default; layouts don't clip in either language.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### NFR-004

> - **Requirement:** Passwords, tokens (including Google codes and ID tokens), session IDs and reflection text never appear in logs or analytics.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 360 px width; no screen has horizontal page scroll at 360 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### D9

> - **Decision:** D9 — Responsive web only (no native app). Release gate: Login, Add Contribution, Dashboard and Reflection fully usable at 360 px width; all other screens must have no horizontal page scroll. No separate mobile mockups required. Affects NFR-006.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-AC-015

> - **PRJ-AC-015:** Empty, loading and server-error states are displayed appropriately.

### docs/product/Archipelago_PRD_v1.2.md

#### Principle — errors and retry

> - Provide understandable errors and safe retry behavior without leaking private information.

### docs/adr/ADR-007-logging-format.md

#### Decision — never logged

> - **Never logged** (AGENTS.md §7, NFR-004): passwords, access / refresh tokens, session
>   identifiers, verification / reset tokens, links containing them, OAuth codes and ID tokens,
>   email addresses, names, email bodies, Reflection text, request bodies.

#### Decision — scope

> - Scope: `apps/api`. `apps/web` follows the same never-logged list; its format is decided when the
>   BFF first logs.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — components

> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;

#### Consequences — Server Components

> - Server Components that only compose data are covered by e2e, not by unit tests.

No other ADR binds the story: it adds no endpoint, ID, date, pagination, name or mutation
(ADR-002, 004–006, 008–019 do not apply).

## Existing code

Paths under `apps/web/src/`.

| What                                                                                                                                                                                                                                       | Where                                                                                       | Use                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `PageStateBlock` (icon, tone, `code?`, title, text, `actions?`, `bare?`; h1 `tabIndex=-1`; actions wrapper sizes children)                                                                                                                 | `components/ui/page-state-block.tsx`                                                        | reuse, no `code` for Error (README "One block")                                  |
| `AuthFrame` (`logo`, `toggle?`), server-safe                                                                                                                                                                                               | `components/layout/auth-frame.tsx`                                                          | the no-shell frame; omit `toggle`                                                |
| `LogoMark({ name })`, server-safe; `Logo` needs `useI18n`                                                                                                                                                                                  | `components/layout/logo-mark.tsx`, `logo.tsx`                                               | `LogoMark` where no provider exists                                              |
| `NotFoundPage` (`'use client'`, `useI18n`, `ButtonLink` to `/${locale}/dashboard`)                                                                                                                                                         | `components/layout/not-found-page.tsx`                                                      | sibling precedent for the in-shell Error page                                    |
| `global-not-found.tsx`: own `<html lang>`, `fontVariables`, `./globals.css`, `getMessages(defaultLocale)`, no provider                                                                                                                     | `app/global-not-found.tsx`                                                                  | precedent for `global-error.tsx`                                                 |
| `.page-column` class; `[...rest]/layout.tsx`, `projects/layout.tsx` wrap pages in it                                                                                                                                                       | `styles/components.css`                                                                     | an in-shell boundary above those layouts needs its own column                    |
| `(protected)/layout.tsx` renders `AppShell` (sidebar active item from the pathname)                                                                                                                                                        | `app/[locale]/(protected)/layout.tsx`                                                       | an `error.tsx` in `(protected)` does not wrap this layout, so the shell stays    |
| `[locale]/layout.tsx`: `<html lang>`, `I18nProvider`, `QueryProvider`, `Toaster`                                                                                                                                                           | `app/[locale]/layout.tsx`                                                                   | `global-error` replaces it: no provider there                                    |
| `Button` (`isLoading` → spinner, `aria-busy`, sr-only `common.loading`; `keepFocus` → `aria-disabled`); calls `useI18n`                                                                                                                    | `components/ui/button.tsx`                                                                  | Try again in the shell; not usable in `global-error` (throws without provider)   |
| `ButtonLink` (`variant`), `buttonVariants`                                                                                                                                                                                                 | `components/ui/button-link.tsx`, `button-variants.ts`                                       | Go to Dashboard `outline`; `buttonVariants` for a plain button in `global-error` |
| `getMessages`, `isLocale`, `defaultLocale`, `useI18n` (client-safe exports)                                                                                                                                                                | `features/i18n/index.ts`                                                                    | strings; locale from the URL if Q1 says so                                       |
| Messages `en.json` / `uk.json`, parity test `messages.spec.ts`                                                                                                                                                                             | `features/i18n/messages/`, `utils/messages.spec.ts`                                         | new keys in both files                                                           |
| `INSTANT_ALLOWED`, scans `page`/`layout` files only                                                                                                                                                                                        | `app/[locale]/session-gating.spec.ts`                                                       | `error.tsx` is not scanned; must not export `instant`                            |
| Expected read failures are values: every `lib/api` read catches and returns a result; gates render `ProjectListError` / `ProjectLoadError`                                                                                                 | `lib/api/*.ts`, `features/projects/components/project-list-gate.tsx`                        | AC-4 second half is already true; existing gate specs prove it                   |
| What throws today (would now reach the boundary): env/config checks (`lib/db/database-config.ts`, `lib/utils/parse-origin.ts`, `lib/auth/google-config.ts`), `lib/db/google-flow-repository.ts` rethrow, `useI18n` outside provider        | listed files                                                                                | the realistic sources of AC-1/AC-3                                               |
| Next.js docs: `error.md` (`retry`, `reset`, `global-error` own `<html>`/`<body>`, no `metadata`, use React `<title>`; error.js does not wrap the layout of its own segment), `01-getting-started/10-error-handling.md` (nested boundaries) | `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/error.md` | Next 16.4.5; read before naming an API                                           |

## Answered by the repository

| #   | Question                                      | Answer                                                                                                                                                                                                                                                                             | Source                                           |
| --- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| R1  | Does the shell stay on a page error?          | Yes, if the boundary sits at or below `(protected)`: `error.js` "does **not** wrap the `layout.js` … above it in the same segment"                                                                                                                                                 | `error.md`; `(protected)/layout.tsx`             |
| R2  | Which block and frame?                        | `PageStateBlock` (no `code`) and `AuthFrame` without `toggle` + `LogoMark`                                                                                                                                                                                                         | D-02-19; US-00-09-web                            |
| R3  | Focus on the h1?                              | `tabIndex={-1}`, no programmatic focus move                                                                                                                                                                                                                                        | D-02-19                                          |
| R4  | Sidebar active item?                          | Follows the URL, unchanged (`isActivePath`)                                                                                                                                                                                                                                        | D-02-19                                          |
| R5  | Document title separator                      | " · " (e.g. "Something went wrong · Archipelago"); `error.tsx`/`global-error` cannot export `metadata`, so a React `<title>`                                                                                                                                                       | D-02-19; `error.md`                              |
| R6  | Pending look of Try again                     | `Button isLoading` (+ `keepFocus` keeps focus with `aria-disabled`), as the mockup draws `aria-disabled` + `aria-busy` + spinner                                                                                                                                                   | `button.tsx`; mockup "Retrying"                  |
| R7  | Show `error.message` / `digest`?              | Never; in production Server Component errors arrive with a generic message + digest only, but the page shows neither                                                                                                                                                               | README "Error is not…"; `error.md`; AGENTS.md §7 |
| R8  | Do expected read failures reach the boundary? | No: `lib/api` reads catch and return values; gates render their Error state                                                                                                                                                                                                        | pattern 06 "Errors"; `lib/api/*`                 |
| R9  | `global-error` styles and fonts               | Import `globals.css` and `fontVariables` itself, own `<html lang>`/`<body>`                                                                                                                                                                                                        | `error.md`; `global-not-found.tsx`               |
| R10 | Error colour                                  | Tone `bg-muted text-destructive` as drawn; not orange                                                                                                                                                                                                                              | NFR-007; mockup 03                               |
| R11 | Copy (proposal)                               | Page: "Something went wrong" / "We couldn't load this page. Try again, or come back in a moment." · App: "We couldn't load Archipelago. Try again in a moment." · "Try again" / "Спробувати ще раз" · "Go to Dashboard" reuses `notFound.goToDashboard`; uk texts as in the mockup | `03-error.html`                                  |
| R12 | Tests                                         | Component specs by role (ADR-001); `messages.spec.ts` parity; the dev overlay hides `error.tsx`, so the visual manual check runs on `next build && next start`                                                                                                                     | ADR-001; pattern 12                              |

## Questions for the human

### Q1 [design/copy] — blocking

- **Question:** In the App error frame (no shell), is the text English or the locale of the URL?
  D-02-19 says the no-shell frame is "English, no language toggle"; story AC-3 and mockup 03
  say "its text follows the locale of the URL". README "Shell or not" ties "English" to the
  no-usable-locale URL.
- **Why it matters:** with the URL locale, `global-error` must derive it from the pathname
  (it gets no `params` and no provider); D-02-19's wording needs a scope note.
- **Recommended:** the URL locale when the first segment `isLocale`, else `en`; record that
  D-02-19's "English" applies to the no-locale URL only. Whether `usePathname` works inside
  `global-error` is a PLANNING check (fallback: `window.location.pathname` in an effect).

### Q2 [navigation/scope] — blocking

- **Question:** Where do the boundaries go? `error.md`: an `error.js` wraps the nested layouts
  below it but not the layout of its own segment.
  - (a) `(protected)/error.tsx` + `app/global-error.tsx`: a failing shell, root layout, or any
    `(auth)`/`(public)`/`(onboarding)` page shows the App error document (`global-error`).
  - (b) **Recommended:** (a) + `[locale]/error.tsx` (no shell, `AuthFrame`): catches a failing
    `(protected)/layout.tsx` and the other groups' pages, inside `[locale]/layout.tsx`, so it has
    the provider and the URL locale; `global-error` only for `[locale]/layout.tsx` itself.
  - (c) One `error.tsx` per segment (`projects/`, `dashboard/`, …).
- **Why it matters:** decides which files exist, which frame the auth/onboarding pages get, and
  whether Q1 matters beyond the root layout. The in-shell boundary sits above `projects/layout.tsx`,
  so it wraps its block in `.page-column` itself. PLANNING verifies the hierarchy in
  `10-error-handling.md`.
- **Recommended:** (b); "App error" copy and Try again-reloads in both no-shell boundaries.

### Q3 [states] — non-blocking

- **Question:** Try again on the page error: `startTransition(() => retry())` with
  `Button isLoading keepFocus`; if the retry throws again, the block returns. Accept?
- **Why it matters:** AC-2 needs a testable pending state; `retry` returns `void` (`error.md`).
  PLANNING verifies that the transition yields `isPending` (else a local pending flag until the
  boundary re-renders). `reset()` is not used (`error.md`: "In most cases, you should use
  `retry()`").
- **Recommended:** yes.

### Q4 [navigation] — non-blocking

- **Question:** App error Try again = `window.location.reload()` (AC-3). It is not in the pattern
  13 table; add a row ("the root layout failed: a full document load re-runs the proxy and layout")
  at acceptance?
- **Why it matters:** pattern 13 allows a `window` API only for listed needs; the call lives in a
  hook (pattern 08).
- **Recommended:** yes, reload; promote the row.

### Q5 [bff/security] — non-blocking

- **Question:** Log the caught error on the client (Next's sample `console.error(error)`)?
- **Why it matters:** ADR-007: the web log format "is decided when the BFF first logs"; a client
  log is new logging, and a thrown message may echo data (AGENTS.md §7).
- **Recommended:** no logging; Next already logs Server Component errors on the server with the
  digest.

### Q6 [copy] — non-blocking

- **Question:** Strings and keys as R11, in a new `errorPage` namespace (`title`, `pageTitle`
  "Something went wrong · Archipelago" / "Щось пішло не так · Archipelago", `pageText`, `appText`,
  `tryAgain`), reusing `notFound.goToDashboard`? Icons `CircleAlert` (status) and `RefreshCw`
  (Try again) as drawn?
- **Why it matters:** fixes the parity keys and the spec's copy table.
- **Recommended:** yes.

## Needs an ADR

None, provided the story adds no logging (Q5). Client-side logging would first need the web
log format ADR-007 defers.

## Drift

- `D-02-19 ("English, no language toggle") vs story AC-3 / mockup 03 ("follows the locale of the
URL")` — D-02-19 is the decided source; Q1 asks to scope it to the no-locale URL.

## Promote (at HUMAN_ACCEPTANCE)

- Pattern 06 "Errors and missing resources": replace "none exists today" with the boundaries built
  (story Notes).
- Pattern 13: the `window.location.reload()` row (Q4).

## Mockups (web)

- `docs/design/mockups/system-pages/03-error.html` — states **Page error** (in shell, `/projects`
  active, block with Try again + Go to Dashboard `outline`, full width below `sm`), **Retrying**
  (Try again with spinner, `aria-disabled`, `aria-busy`), **App error** (no shell, `AuthFrame`
  card + logo, no toggle, Try again only). Shared render helpers: `system-pages.js`.
- `docs/design/mockups/system-pages/01-not-found.html` — the built block and frame for comparison.
