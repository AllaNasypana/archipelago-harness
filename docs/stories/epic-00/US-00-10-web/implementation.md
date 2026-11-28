---
artifact_type: implementation_report
story: US-00-10-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-27T21:12:48Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-10-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-10-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-10-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-10-web/tests.md, version: 1 }
---

# US-00-10-web — Implementation

## Changes

Paths under `apps/web/`. All stubs of `tests.md` → Stubs are filled.

| File | Change | AC |
| --- | --- | --- |
| `src/features/i18n/messages/{en,uk}.json` | namespace `errorPage` (5 keys, between `notFound` and `auth`) | AC-5 |
| `src/features/i18n/utils/locale.ts` | `localeFromPathname` (first segment `isLocale`, else default) | AC-3 |
| `src/lib/utils/reload-page.ts` | `window.location.reload()` | AC-3 |
| `src/hooks/use-url-locale.ts` | `localeFromPathname(usePathname())` | AC-3 |
| `src/hooks/use-page-retry.ts` | `useTransition`; ignores a call while pending | AC-2 |
| `src/components/layout/page-error-page.tsx` | in-shell block; `Button isLoading keepFocus`; `RefreshCw` only when idle; dashboard `ButtonLink outline` | AC-1, 2, 5 |
| `src/components/layout/app-error-page.tsx` | provider-free `AuthFrame` + bare block + plain `<button>` | AC-3, 5 |
| `src/components/layout/app-error-boundary.tsx` | `useI18n` → `AppErrorPage`, reload | AC-3 |
| `src/components/layout/global-error-document.tsx` | owns `<html>`/`<body>`; `useUrlLocale` + `getMessages` | AC-3 |
| `src/app/[locale]/(protected)/error.tsx` | `.page-column` + `PageErrorPage` | AC-1, 2 |
| `src/app/[locale]/error.tsx`, `src/app/global-error.tsx` | compose the above; `global-error` imports `./fonts`, `./globals.css` | AC-3 |
| `docs/patterns/06-suspense.md` | "Errors" bullet: the three boundaries replace "none exists today" | — |

`error` is never read, rendered or logged (AC-4); `grep console.` over the new non-spec files finds nothing.

## Deviations from the plan

- Route files `[locale]/error.tsx` and `global-error.tsx` are typed `ComponentType<{ error: unknown; retry: () => void }>` (arrow, default export), not a function with declared props: the specs pass `error`, so typecheck needs the prop, and an unused `_props` parameter would add lint warnings. `(protected)/error.tsx` is a function taking `{ retry }`.
- D2: `useTransition` is used (no fallback flag). With the unit stubs it holds and clears; the real `retry()` is proven only by the manual check.
- D3: `usePathname` is used (no `window.location` fallback); inside `global-error` it is proven only by the manual check.

## Green run

| Command | Result |
| --- | --- |
| `pnpm --filter @archipelago/web test` | exit 0; 257 files, 3808 passed, 0 failed |
| `pnpm --filter @archipelago/web lint` | exit 0; 0 errors, 2 warnings (existing, in projects feature) |
| `pnpm --filter @archipelago/web typecheck` | exit 0 |
| `pnpm --filter @archipelago/web build` | exit 0 |
| `pnpm format:check` | exit 0 |

jsdom prints "Not implemented: navigation" in some specs that click the real `reloadPage`; it is noise, not a failure.

## Test repairs

- `src/hooks/use-page-retry.spec.ts`: moved the "idle again once the retry settles" case before the never-settling case. Technical: React entangles async transitions in one module instance, so the never-settling transition from the earlier case kept `isPending` true in the next; the case passes alone. No expectation, count or case changed.

## Notes for review

- Manual check (`tests.md`) stays `not met`: needs `next build && next start` in a browser; not made.
- Promotion at HUMAN_ACCEPTANCE (spec Open points): pattern 13 row and the `apps/web/AGENTS.md` tree.
