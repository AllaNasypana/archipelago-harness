---
artifact_type: implementation_report
story: US-00-09-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-27T16:23:14Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-09-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-09-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-09-web/spec.md, version: 4 }
  - { path: docs/stories/epic-00/US-00-09-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-09-web/tests.md, version: 1 }
---

# US-00-09-web — Implementation

Paths under `apps/web/src/`.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `components/ui/state-block.tsx`, `.spec.tsx` | Moved from `features/projects/components` (plain `mv`, content unchanged); 5 importers now use `@/components/ui/state-block` | AC-6 |
| `components/ui/page-state-block.tsx` | Filled stub: h1 `tabIndex=-1`, optional `code`, `bare`, sizing actions wrapper | AC-1,3,5 |
| `components/layout/logo-mark.tsx` | Filled stub: server-safe SVG + name | AC-3 |
| `components/layout/logo.tsx` | Renders `LogoMark` with i18n name | AC-6 |
| `components/layout/auth-frame.tsx` | Filled stub; toggle row only when `toggle` given | AC-3,5 |
| `components/layout/auth-layout.tsx` | Uses `AuthFrame`; DOM unchanged | AC-6 |
| `components/layout/not-found-page.tsx` | Filled stub: `PageStateBlock` + `ButtonLink` to `/${locale}/dashboard` | AC-1,4 |
| `features/i18n/messages/en.json`, `uk.json` | Added `notFound.pageTitle`, `text`, `goToDashboard` | AC-4 |
| `app/global-not-found.tsx` | `AuthFrame` + `LogoMark` + bare block, link to `/en`; title uses `notFound.pageTitle` | AC-3,4 |
| `app/[locale]/(protected)/[...rest]/layout.tsx` | New: page column | AC-1 |
| `app/[locale]/(protected)/[...rest]/page.tsx` | Stub replaced: `notFound()`; `generateMetadata` with `PageProps` | AC-1,4 |
| `app/[locale]/(protected)/[...rest]/not-found.tsx` | Renders `NotFoundPage` | AC-1 |

| `styles/components.css` | Added `.state-block`, `.state-block .status-icon > svg`, `.page-column` | AC-1,5,6 |
| `components/ui/state-block.tsx`, `page-state-block.tsx` | Root `state-block px-6`, icon without `size-7`, sentence `page-subtitle` | AC-5,6 |
| `[...rest]/layout.tsx`, `projects/layout.tsx` | Use `page-column` | AC-1,6 |
| `[...rest]/page.tsx` | Added `export const instant = false` (always throws; dev overlay fix) | AC-1 |

All stubs from `tests.md` are removed. No library, route handler or api-client change.

## Deviations from the plan

- None in design. `NotFoundPage` uses the existing `notFound.title` for the h1 (spec "Strings": reused unchanged).

## Green run

| Command | Result |
| --- | --- |
| `pnpm --filter @archipelago/web test` | exit 0; 221 files, 3183 passed, 0 failed |
| `pnpm --filter @archipelago/web typecheck` | exit 0 |
| `pnpm --filter @archipelago/web lint` | exit 0; 0 errors, 1 warning (existing `priority-field.tsx`, not touched) |
| `pnpm --filter @archipelago/web build` | exit 0; `/[locale]/[...rest]` built (en, uk) as partial prerender with `instant = false` |
| `pnpm exec prettier --check apps/web/src` | clean |

Manual checks M1-M4 (tests.md): not made (no browser). The tab title of an unknown URL in
`next dev` (plan Decisions: generateMetadata vs `<title>` fallback) is still unverified; `next build`
accepted `generateMetadata`.

## Test repairs

| File | What changed | Why technical |
| --- | --- | --- |
| `styles/theme.spec.ts` (existing, not a TEST_FIRST file) | The two "accent-bright in the logo" checks read `components/layout/logo-mark.tsx` instead of `logo.tsx` (and the allowed-users list names it) | The SVG markup moved to `LogoMark` (plan #3-4); the expectation (accent-bright used only in the logo, not primary) is unchanged. Path only. |

## Notes for review

- `LogoMark`/`AuthFrame` carry no `'use client'`; `global-not-found` renders with no provider.
- Prettier reformatted the repaired `theme.spec.ts` line wrap only.
- Catch-all layout uses `LayoutProps<'/[locale]/[...rest]'>`; typegen accepts it (typecheck green).
