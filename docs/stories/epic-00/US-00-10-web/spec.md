---
artifact_type: specification
story: US-00-10-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-27T21:01:29Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-00/US-00-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-10-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-10-web/clarification.md, version: 1 }
feedback:
  - { at: 2026-11-27T21:00:49Z, from: SPEC_REVIEW, key: changes_required }
---

# US-00-10-web — Show an Error page for unexpected failures

## Summary

Three Next.js error boundaries turn a thrown render error into a calm System pages 03 block with
**Try again** and no error detail. A failing page inside the shell keeps the shell (Page error);
a failing shell layout, a page outside the shell or the root layout shows the no-shell App error
in the URL's locale. Expected read failures are unchanged.

## Acceptance criteria

- **AC-1** Given a page under `(protected)` throws while rendering, then the shell (header, sidebar
  with the item that follows the URL) stays and the content is a block with the status icon, h1
  "Something went wrong", one sentence, **Try again** (`default`) and **Go to Dashboard**
  (`outline`), and no code. _(story AC-1; FR-045, D-02-19, C1)_
- **AC-2** Given I press Try again on the Page error, then the button shows the pending state
  (spinner, `aria-busy="true"`, focus kept, no second submit) while `retry()` runs; when the
  re-render succeeds the page replaces the block; when it throws again the block returns and the
  button is enabled. _(story AC-2; A1, R6)_
- **AC-3** Given `(protected)/layout.tsx`, a page of `(auth)`/`(public)`/`(onboarding)`, or
  `[locale]/layout.tsx` throws, then a page without the shell (logo and card of the auth frame, no
  language toggle) shows h1, one sentence and **Try again** only; pressing it reloads the
  document. The text follows the first URL segment when it is a supported locale, else `en`.
  _(story AC-3; C1, D-02-21, D-02-19, A2)_
- **AC-4** Given either page, then no `error.message`, `digest`, code or stack is rendered, the
  caught error is not logged on the client, and a read that fails in an expected way still shows
  the Error state block of its own page (`ProjectListError`, `ProjectLoadError`), not this page.
  _(story AC-4; NFR-004, ADR-007, PRJ-AC-015, A3)_
- **AC-5** Given either page, then every string exists in `en` and `uk`, there is no horizontal
  scroll at 360 px, and the buttons and the link are keyboard-operable with visible focus; the
  status is conveyed by icon and text, not by colour alone. _(story AC-5; BR-032, FR-044, NFR-005,
  NFR-006, D9)_

## Out of scope

- Client-side error logging or reporting (A3); would first need the web log format of ADR-007.
- Per-segment `error.tsx` below `(protected)` (Q2 option c); the `error.tsx` also catches
  everything under `[...rest]`, `projects/`, `account/`, `dashboard/`.
- Changes to expected read-failure handling (`lib/api` results, gates). AC-4 second half is already
  true; existing gate specs prove it (context R8).
- A `reset()` path (A1): only `retry()` is used.
- The pattern 13 row and the promotion of the other conventions: HUMAN_ACCEPTANCE (Open points).
- Context Sources: NFR-007 (orange is not an error colour) is met by the drawn tone
  `bg-muted text-destructive`; the ADR-001 Server Component e2e note does not apply: the three
  route files are `'use client'` and have their own specs (Tests AC-4).

## Design — web

### Route

Next.js 16.4.5; guide `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/error.md`
(props `error`, `retry`; `error.js` wraps nested layouts and pages, not the layout of its own
segment; `global-error` defines `<html>`/`<body>` and cannot export `metadata`, use React `<title>`).

- `app/[locale]/(protected)/error.tsx` — any page, `loading` or nested layout under `(protected)`; the shell stays (layout above) · `PageErrorPage` in `.page-column`
- `app/[locale]/error.tsx` — `(protected)/layout.tsx` and pages of `(auth)`, `(public)`, `(onboarding)`; provider on · `AppErrorPage` with `useI18n` strings
- `app/global-error.tsx` — `[locale]/layout.tsx` itself; replaces it, so no provider, no `[locale]` params · own `<html lang>`/`<body>` + `AppErrorPage`, locale from URL

- Each file is `'use client'`, default-exports a component with props
  `{ error: unknown; retry: () => void }` (`error` is never read: declare it only if the Next type
  requires it; no `reset`). None exports `instant` or `metadata`. `session-gating.spec.ts` scans
  `page`/`layout` only, so these files need no entry in `INSTANT_ALLOWED`.
- PLANNING verifies in `01-app/01-getting-started/10-error-handling.md` the nesting above, and
  that `retry` in a `global-error`/`[locale]/error` is not needed (both reload).
- `global-error.tsx` imports `./fonts` (`fontVariables`) and `./globals.css` (as
  `global-not-found.tsx` does) and renders only
  `<GlobalErrorDocument className={`${fontVariables} h-full`} />`. `GlobalErrorDocument` is the
  single owner of the `<html>`/`<body>` markup; the font class comes in as a prop, so
  `components/layout` never imports `@/app/*`. No provider, no `Button`.
- Locale for `global-error`: `localeFromPathname(usePathname())` (first segment `isLocale`, else
  `defaultLocale`; D-02-21), used for `<html lang>` and the texts. PLANNING checks that
  `usePathname` returns a value inside `global-error`; if not, `useUrlLocale` reads
  `window.location.pathname` in `useMountEffect` with `en` as the first render.
- The sidebar item follows the URL unchanged (`isActivePath`, D-02-19); no code change.

### Components

No feature folder (foundation work). Roles per web-patterns §8.

| File                                                     | Role                                                                                                                                                                                                                                                                                                                                                                                                                               |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/layout/page-error-page.tsx` (`'use client'`) | `PageErrorPage({ retry })` — `<title>`, `PageStateBlock` (`icon={CircleAlert}`, `tone="bg-muted text-destructive"`, no `code`, `title`, `text`), actions: `Button isLoading={isPending} keepFocus onClick={handleRetry}`, children `RefreshCw` (only when not pending: the spinner replaces it, mockup 03) + `tryAgain`; `ButtonLink variant="outline"` to `/${locale}/dashboard`; one hook call `usePageRetry(retry)` + `useI18n` |
| `components/layout/app-error-page.tsx` (`'use client'`)  | `AppErrorPage({ appName, messages, onTryAgain })`, `messages: Messages['errorPage']` — `<title>`, `AuthFrame` (`logo={<LogoMark name={appName} />}`, no `toggle`), `PageStateBlock bare` (same icon and tone, no `code`), one plain `<button type="button" className={buttonVariants()}>` with `RefreshCw` + `tryAgain`. No `useI18n`, no `Button`: it must render without a provider. Props type `AppErrorPageProps` beside it    |
| `hooks/use-page-retry.ts` (`src/hooks`)                  | `usePageRetry(retry): { isPending, handleRetry }` — `useTransition`; `handleRetry` returns while `isPending` (`keepFocus` only sets `aria-disabled`; §9a: the handler ignores the click), else `startTransition(() => retry())`. Fallback if no `isPending` (A1): a local flag set on call, cleared on boundary re-render, same guard                                                                                              |
| `lib/utils/reload-page.ts`                               | `reloadPage()` — `window.location.reload()` (pattern 13 row, A2); passed as `onTryAgain={reloadPage}` (a function reference, no hook); tests mock the module                                                                                                                                                                                                                                                                       |
| `hooks/use-url-locale.ts` (`src/hooks`)                  | `useUrlLocale(): Locale` — `localeFromPathname(usePathname())` (or the fallback in Route); imports `@/features/i18n` index only, allowed for `src/hooks`                                                                                                                                                                                                                                                                           |
| `features/i18n/utils/locale.ts`                          | add `localeFromPathname(pathname: string \| null): Locale`; export from `features/i18n/index.ts`; extend `locale.spec.ts`                                                                                                                                                                                                                                                                                                          |

- `app/[locale]/(protected)/error.tsx`:
  `<div className="page-column"><PageErrorPage retry={retry} /></div>` (the boundary sits above
  `projects/layout.tsx`, which supplies the column elsewhere). No page header above the block
  (D-02-19).
- `app/[locale]/error.tsx` renders `<AppErrorBoundary />`
  (`components/layout/app-error-boundary.tsx`, `'use client'`; a route file holds no hooks, §8):
  context hook `useI18n()` only; renders `AppErrorPage` with `appName={messages.common.appName}`,
  `messages={messages.errorPage}`, `onTryAgain={reloadPage}`.
- `app/global-error.tsx`: see Route. `components/layout/global-error-document.tsx`
  (`'use client'`), `GlobalErrorDocument({ className })`: one hook `useUrlLocale()`, then
  `getMessages(locale)`; renders `<html lang={locale} className={className}>` +
  `<body className="min-h-full flex flex-col">` + `AppErrorPage … onTryAgain={reloadPage}`.
- Reused: `PageStateBlock`, `AuthFrame`, `LogoMark`, `Button`, `ButtonLink`, `buttonVariants`,
  `.page-column`, `getMessages`, `useI18n`, `useMountEffect`.

### Form

None.

### UI states

- Page error — Shell + block: icon, h1 (`tabIndex=-1`, no focus move), `pageText`, Try again (`RefreshCw`), Go to Dashboard `outline`; actions full width below `sm`
- Retrying — Try again: spinner replaces `RefreshCw` (not both), `aria-busy="true"`, `aria-disabled="true"`, sr-only `common.loading`; click, Enter or Space again does nothing (hook guard); Go to Dashboard enabled
- Retry fails — The block returns, Try again enabled (AC-2)
- Retry works — The page content replaces the block
- App error — `AuthFrame` card under the logo, no toggle: icon, h1, `appText`, Try again only (reloads); no pending state (the document unloads)

No empty, loading or success state of its own. No server-side state is read.

### Design

- Mockup `docs/design/mockups/system-pages/03-error.html`: panels Page error, Retrying, App error;
  README rows "One block, two frames", "Shell or not", "Actions", "Error is not the load-error
  state" (D-02-19 confirmed). Comparison: `01-not-found.html`.
- Tone `bg-muted text-destructive`, icon `CircleAlert`, button icon `RefreshCw`: as drawn. All
  classes exist (`state-block`, `status-icon`, `card`, `page-title`, `page-subtitle`,
  `page-column`); no new token, class or style (§9).
- Document title: React `<title>` "Something went wrong · Archipelago" (`errorPage.pageTitle`,
  " · " separator, D-02-19) rendered in all three components.
- D-02-21 scopes D-02-19's "English" to a URL with no usable locale; here the URL locale wins.

### Strings

New namespace `errorPage` in `features/i18n/messages/en.json` and `uk.json` (parity test
`messages.spec.ts`). Go to Dashboard reuses `notFound.goToDashboard`.

- `errorPage.title` — Something went wrong · Щось пішло не так
- `errorPage.pageTitle` — Something went wrong · Archipelago · Щось пішло не так · Archipelago
- `errorPage.pageText` — We couldn't load this page. Try again, or come back in a moment. · Не вдалося завантажити цю сторінку. Спробуйте ще раз або поверніться за хвилину.
- `errorPage.appText` — We couldn't load Archipelago. Try again in a moment. · Не вдалося завантажити Archipelago. Спробуйте ще раз за хвилину.
- `errorPage.tryAgain` — Try again · Спробувати ще раз

`notFound.goToDashboard` already has en "Go to Dashboard" and uk "Перейти до дашборду" (as the mockup).

### BFF and data

No route handler, api-client call or session effect. `retry()` re-fetches the segment through the
Next.js router; `window.location.reload()` re-runs `proxy.ts` and the layouts (session
revalidated by the existing flow). Nothing from `error` is read, rendered, sent or logged
(A3, AGENTS.md §7): no `console.*`, no `useEffect` on `error`.

### Accessibility

- Try again and Go to Dashboard are a `<button>` and a link: Tab order is Try again, then Go to
  Dashboard; Enter/Space activate; focus ring from `buttonVariants` (§9a).
- Pending uses `aria-disabled` (`keepFocus`), so focus stays on the button; `aria-busy` and the
  sr-only loading text announce it.
- h1 is `tabIndex=-1` with no programmatic focus move (D-02-19). The error icon is `aria-hidden`;
  the title and sentence carry the meaning.
- 360 px: one column, full-width actions below `sm`, `AuthFrame` `max-w-md` with `px-4`; no
  horizontal scroll (NFR-006, D9).

## Tests (ADR-001, pattern 12)

- AC-1 — `page-error-page.spec.tsx`: role heading, text, button "Try again", link "Go to Dashboard" with href `/<locale>/dashboard`, no code text; `uk` render
- AC-2 — `page-error-page.spec.tsx` with a `retry` that never settles: click → `aria-busy`, `aria-disabled`, no `RefreshCw` icon, `retry` called once; a second click and Enter add no call; `use-page-retry.spec.ts` (`renderHook`): pending after the call, second call ignored
- AC-3 — `app-error-page.spec.tsx`: renders without provider (static markup), no toggle, one button, click calls `onTryAgain`; `global-error-document.spec.tsx` (static markup, `usePathname` mocked): `/uk/...` → `uk` text and `lang`, `/xx/...` and `/` → `en`, `className` on `<html>`; `app-error-boundary.spec.tsx`: click calls the mocked `reloadPage`; `locale.spec.ts` for `localeFromPathname`
- AC-4 — specs of the three route-file default exports, `(protected)/error.spec.tsx`, `[locale]/error.spec.tsx` (in the i18n provider) and `global-error.spec.tsx` (static markup, fonts mocked as in `global-not-found.spec.tsx`), each given `error = Object.assign(new Error('<message text>'), { digest: '<digest text>' })` and a `retry` stub: neither text in the output, `console.error` spy not called; existing gate specs unchanged
- AC-5 — `messages.spec.ts` parity; component specs by role/name (not class); manual check below
- Manual — `next build && next start` (the dev overlay hides boundaries): throw in a protected page, in `(protected)/layout.tsx`, in an `(auth)` page and in `[locale]/layout.tsx`; confirm shell kept, App error frame, `uk`/`en`, keyboard path and 360 px. AC-2 outcomes: (a) a throw that persists → Try again pending, then the block returns with the button enabled; (b) a throw only on the first render (module-level flag) → Try again shows the page. Evidence: screenshots; restore the code afterwards

## Open points

- PLANNING checks (A1): `useTransition` yields `isPending` with `retry()`; `usePathname` inside
  `global-error`; `01-app/01-getting-started/10-error-handling.md` nesting.
- Same change (story Notes): the web-patterns §6 line "no `error.tsx` exists today" in
  `apps/web/docs/patterns/06-suspense.md` is updated to the three boundaries; the plan lists it
  under Changes.
- At HUMAN_ACCEPTANCE promote: pattern 13 row (`window.location.reload()`: the root layout
  failed; a full document load re-runs the proxy and layout) and the `apps/web/AGENTS.md`
  structure tree (`error.tsx`, `global-error.tsx`).

## Feedback addressed

- F1 — `usePageRetry` ignores a call while pending (both the transition and the fallback flag); hook row, UI state Retrying and the AC-2 tests (second click and Enter) say so.
- F2 — one owner: `global-error.tsx` imports fonts/css and passes `className`; `GlobalErrorDocument` alone renders `<html>`/`<body>`. `useReloadPage` removed: both components pass `reloadPage` by reference, so each has one non-context hook at most.
- F3 — AC-4 targets the three route-file default exports, rendered with an `Error` carrying message and digest.
- F4 — `RefreshCw` is dropped while pending; asserted in AC-2.
- F5 — both retry outcomes are manual steps.
- F6 — Out of scope reworded; the route files have specs.
