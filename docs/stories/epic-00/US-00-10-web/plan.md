---
artifact_type: implementation_plan
story: US-00-10-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-27T21:10:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-10-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-10-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-10-web/spec-review.md, version: 2 }
---

# US-00-10-web — Plan

## Approach

Three thin `'use client'` route files compose three layout components: `PageErrorPage` (in shell,
`Button` + retry transition), `AppErrorPage` (provider-free, plain `<button>`, strings as props)
and `GlobalErrorDocument` (owns `<html>`/`<body>`, URL locale). They reuse `PageStateBlock`,
`AuthFrame`, `LogoMark`, `ButtonLink`, `buttonVariants`; no new style, token or dependency. `error`
is never read, so nothing is logged or leaked (A3, NFR-004, ADR-007). Simplest because it mirrors
`NotFoundPage` and `global-not-found.tsx` and adds one hook, one util and one i18n helper. Strings,
icons, classes and markup details are in spec "Components", "Strings", "UI states"; not repeated.

## Changes

Order: i18n → utils → hooks → components → routes → docs. Props types sit beside their component.

| #   | File (under `apps/web/`)                                 | What and why                                                            | AC         |
| --- | -------------------------------------------------------- | ----------------------------------------------------------------------- | ---------- |
| 1   | `src/features/i18n/messages/en.json`, `uk.json` (modify) | namespace `errorPage`: `title pageTitle pageText appText tryAgain`      | AC-5       |
| 2   | `src/features/i18n/utils/locale.ts` (modify)             | `localeFromPathname(pathname: string \| null): Locale` (D-02-21)        | AC-3       |
| 3   | `src/features/i18n/index.ts` (modify)                    | export `localeFromPathname`                                             | AC-3       |
| 4   | `src/lib/utils/reload-page.ts`                           | `reloadPage(): void` → `window.location.reload()`; passed by reference  | AC-3       |
| 5   | `src/hooks/use-url-locale.ts`                            | `useUrlLocale(): Locale` → `localeFromPathname(usePathname())`          | AC-3       |
| 6   | `src/hooks/use-page-retry.ts`                            | `usePageRetry(retry): { isPending, handleRetry }`, guard (D2)           | AC-2       |
| 7   | `src/components/layout/page-error-page.tsx`              | `PageErrorPage({ retry }: PageErrorPageProps)` — spec row 1             | AC-1, 2, 5 |
| 8   | `src/components/layout/app-error-page.tsx`               | `AppErrorPage({ appName, messages, onTryAgain }: AppErrorPageProps)`    | AC-3, 5    |
| 9   | `src/components/layout/app-error-boundary.tsx`           | `AppErrorBoundary()`: `useI18n()` → `AppErrorPage`, `onTryAgain` reload | AC-3       |
| 10  | `src/components/layout/global-error-document.tsx`        | `GlobalErrorDocument({ className }: GlobalErrorDocumentProps)`          | AC-3       |
| 11  | `src/app/[locale]/(protected)/error.tsx`                 | `ProtectedError({ retry })` → `.page-column` + `PageErrorPage`          | AC-1, 2    |
| 12  | `src/app/[locale]/error.tsx`                             | `LocaleError()` → `<AppErrorBoundary />`                                | AC-3       |
| 13  | `src/app/global-error.tsx`                               | imports `./fonts`, `./globals.css`; → `GlobalErrorDocument className`   | AC-3       |
| 14  | `docs/patterns/06-suspense.md` (modify)                  | "Errors": replace "none exists today" with the three boundaries         | —          |
| 15  | one `*.spec.ts(x)` beside each new file                  | per the matrix                                                          | all        |

Notes on rows:

- 7: `<title>`, `PageStateBlock` (`CircleAlert`, `bg-muted text-destructive`, no `code`), actions
  `Button isLoading={isPending} keepFocus onClick={handleRetry}` with `RefreshCw` only when not
  pending, then `ButtonLink variant="outline"` to `/${locale}/dashboard` (`notFound.goToDashboard`).
  Hooks: `usePageRetry`, `useI18n`.
- 8: `<title>`, `AuthFrame` (`LogoMark`, no toggle), `PageStateBlock bare`, one
  `<button type="button" className={buttonVariants()}>` with `RefreshCw`. No hooks, no `Button`,
  no provider.
- 9: `appName={messages.common.appName}`, `messages={messages.errorPage}`, `onTryAgain={reloadPage}`.
- 10: `useUrlLocale()`, `getMessages(locale)`; `<html lang className>` + `<body className="min-h-full flex flex-col">` + `AppErrorPage` (`reloadPage`). Sole owner of `<html>`/`<body>`.
- 11–13: declare only the props they use (`retry`), never read `error`, export no `instant` or
  `metadata`. 13: `className={`${fontVariables} h-full`}`.
- 14: pattern 13 row and the `apps/web/AGENTS.md` tree are promoted at HUMAN_ACCEPTANCE, not here.

## Impact

- No existing component, route, gate or spec changes. `messages.spec.ts` parity now covers
  `errorPage`; `session-gating.spec.ts` scans `page`/`layout` only, so no `INSTANT_ALLOWED` entry.
- Everything under `(protected)` (incl. `[...rest]`, `projects/`, `account/`, `dashboard/`) now
  falls into the in-shell boundary instead of Next's default screen; expected read failures stay
  values (R8), so no current flow changes.
- `(protected)/error.tsx` sits above `projects/layout.tsx`, hence its own `.page-column`.
  `[locale]/error.tsx` also catches `(protected)/layout.tsx` and the other groups' pages.

## Migration

None (no Prisma, no BFF schema).

## Decisions

Docs in `apps/web/node_modules/next/dist/docs/01-app/`:

- **D1 Boundaries and props.** `03-api-reference/03-file-conventions/error.md`: props
  `{ error: unknown; retry: () => void }` (`retry` stable since v16.3.0; `reset` unused); `error.js`
  does not wrap the layout of its own segment, so the shell stays and `[locale]/error.tsx` catches
  `(protected)/layout.tsx`; `global-error` replaces the root layout, needs its own
  `<html>`/`<body>`, cannot export `metadata` → React `<title>`. Nesting: `01-getting-started/10-error-handling.md`
  "Nested error boundaries". Its sample `console.error(error)` is not used (A3). The two no-shell
  boundaries reload the document, so their `retry` is not needed and is ignored.
- **D2 Pending (A1, F8).** `useTransition`: `retry()` is the framework's re-fetch; its transition is
  entangled with ours, so `isPending` holds until the re-render settles and clears by itself on
  success or failure. The unit stub cannot be the real `retry`: it starts an async transition that
  never settles (`startTransition(async () => { await new Promise(() => {}) })`). Manual step (a)
  proves the real behavior. Contingency only if (a) shows the spinner missing or stuck: a local
  `useState` flag set on call with the same guard; it clears when a re-thrown error remounts
  `PageErrorPage`. The implementor records which was used in `implementation.md`.
- **D3 Locale in `global-error`.** `usePathname` (`04-functions/use-pathname.md`) returns
  `string | null`; `null`, an unknown segment or `/` give `en`, so absence degrades safely. Whether
  it has a value inside `global-error` is checked by the manual `[locale]/layout.tsx` step.
  Contingency: `window.location.pathname` in `useMountEffect` (`en` first), same signature.
- **D4 No logging, no effect on `error`** (A3, ADR-007, AGENTS.md §7).
- **D5 Reload.** `utils/` helper allowed by pattern 13 (F7); a reference, not a hook, so each
  component has at most one non-context hook (§8).
- No new library, ADR or dependency.

## AC → test matrix

Specs sit beside the file; queries by role and name (ADR-001). Static-markup specs follow
`global-not-found.spec.tsx` (`vi.mock('next/font/google')`, `vi.mock('next/navigation')` for
`usePathname`). AC-4 stub: `Object.assign(new Error('<message text>'), { digest: '<digest text>' })`.

| AC      | Level     | Test file (under `apps/web/src/`)                  | Cases                                                                                                     |
| ------- | --------- | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| AC-1, 5 | component | `components/layout/page-error-page.spec.tsx`       | heading, sentence, Try again, link href `/en/dashboard`, no code, Tab order, `uk` render                  |
| AC-2    | component | same                                               | never-settling stub: click → `aria-busy`, `aria-disabled`, no `.lucide-refresh-cw`, one call, focus kept  |
| AC-2    | component | same                                               | second click and Enter add no call; Go to Dashboard enabled; idle has icon, no `aria-busy`                |
| AC-2    | unit      | `hooks/use-page-retry.spec.ts`                     | idle false; pending after call; second call ignored; settling stub → false, next call goes through        |
| AC-3, 5 | component | `components/layout/app-error-page.spec.tsx`        | no provider: logo, h1, sentence, one button, no toggle/nav/aside; click calls `onTryAgain`; `uk` messages |
| AC-3    | component | `components/layout/app-error-boundary.spec.tsx`    | en and uk in `I18nProvider`; click calls mocked `reloadPage`                                              |
| AC-3    | component | `components/layout/global-error-document.spec.tsx` | `/uk/x` → `lang=uk` + uk text; `/en/x`, `/xx/x`, `/`, `null` → en; `className` on `<html>`; one button    |
| AC-3    | unit      | `hooks/use-url-locale.spec.ts`                     | mocked `usePathname`: `/uk/a`, `/fr/a`, `null`                                                            |
| AC-3    | unit      | `features/i18n/utils/locale.spec.ts` (extend)      | `/uk`, `/uk/projects`, `/en/x`, `/xx/x`, `/`, `''`, `null`, `/UK/x` (→ en), `//uk`                        |
| AC-3    | unit      | `lib/utils/reload-page.spec.ts`                    | stubbed `window.location.reload` called once                                                              |
| AC-1, 4 | component | `app/[locale]/(protected)/error.spec.tsx`          | in provider: inside `.page-column`, both actions; message/digest absent; `console.error` not called       |
| AC-3, 4 | component | `app/[locale]/error.spec.tsx`                      | uk provider: `appText`, one button, no dashboard link; message/digest absent; no `console.error`          |
| AC-3, 4 | component | `app/global-error.spec.tsx`                        | static markup: `lang` follows path, font class present; message/digest absent; no `console.error`         |
| AC-4    | existing  | project gate specs (unchanged)                     | `ProjectListError` / `ProjectLoadError` still render (R8); run only                                       |
| AC-5    | unit      | `features/i18n/utils/messages.spec.ts` (exists)    | `errorPage` en/uk parity; no edit                                                                         |
| AC-1–5  | manual    | `tests.md` row                                     | see below                                                                                                 |

Manual (not met until made; evidence: screenshots; restore the code afterwards): on
`next build && next start`, throw in a protected page (shell and sidebar item kept), in
`(protected)/layout.tsx`, in an `(auth)` page and in `[locale]/layout.tsx` (en and uk URLs); AC-2
(a) persistent throw → pending, block returns, button enabled; (b) first-render-only throw → page
shows; Tab/Enter path; 360 px no horizontal scroll. Non-blocking for review; the human makes it at
HUMAN_ACCEPTANCE.

## Checks

Beyond the baseline (`pnpm lint`, `typecheck`, `test`, `format:check` after
`pnpm --filter @archipelago/web prisma:generate`):

- `pnpm --filter @archipelago/web build` (route files and `global-error` compile).
- `grep -rn "console\." apps/web/src/app/global-error.tsx "apps/web/src/app/[locale]/error.tsx" "apps/web/src/app/[locale]/(protected)/error.tsx" apps/web/src/components/layout/*error*` finds nothing (AC-4).
