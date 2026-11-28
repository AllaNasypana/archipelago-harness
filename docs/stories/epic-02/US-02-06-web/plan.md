---
artifact_type: implementation_plan
story: US-02-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T21:40:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-02/US-02-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-06-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-06-web/spec.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-06-web/spec-review.md, version: 2 }
---

# US-02-06-web — Plan

## Approach

A layout-only correction. The page column moves from the Details segment up to a new
`projects/layout.tsx`, so Details, its `not-found.tsx`, Create and the future list share one
class string (pattern 09). `ProjectPageHeader` gets an optional `subtitle`, is exported, and the
Create page uses it instead of its own `h1` block, which gives the back link. The divider classes
leave the shared form's actions container. Nothing else changes: no key, hook, schema, request or
BFF. Simplest because it reuses the delivered header, link utility and card, and adds no class,
component or string (spec "New: none").

## Changes

Order: components, then route (web-patterns §8).

| #   | File (create / modify)                                               | What and why                                                                                                                                                                                                                                                                                                                                                                                                    | AC         |
| --- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1   | `features/projects/components/project-page-header.tsx` (modify)      | Role: presentational component. Add optional prop `subtitle?: string`. Wrap the `h1` in `<div className="min-w-0">` as the header's second item; render `<p className="page-subtitle">` after the `h1` inside that wrapper only when `subtitle` is given. No other change.                                                                                                                                      | AC-2       |
| 2   | `features/projects/index.ts` (modify)                                | Role: feature public API. Add `export { ProjectPageHeader } from './components/project-page-header';` (alphabetical, after `ProjectNotFound`).                                                                                                                                                                                                                                                                  | AC-2       |
| 3   | `features/projects/components/create-project-form.tsx` (modify)      | Role: form (no surface). Actions div line 27: remove `border-t border-border pt-6`; keep `flex flex-col-reverse gap-3 sm:flex-row sm:justify-end`. Cancel stays first in DOM.                                                                                                                                                                                                                                   | AC-3, AC-4 |
| 4   | `app/[locale]/(protected)/projects/layout.tsx` (create)              | Role: route layout. `export default function ProjectsLayout({ children }: LayoutProps<'/[locale]/projects'>)` returns `<div className="mx-auto flex w-full max-w-6xl flex-col gap-6">{children}</div>`. Keeps the one-line comment: wraps the segment's pages and `not-found.tsx`.                                                                                                                              | AC-1, AC-4 |
| 5   | `app/[locale]/(protected)/projects/[id]/layout.tsx` (delete)         | Its only content moved to #4; one home for the class string. Details and its `not-found.tsx` keep the same column.                                                                                                                                                                                                                                                                                              | AC-1, AC-4 |
| 6   | `app/[locale]/(protected)/projects/create/page.tsx` (modify)         | Role: route page. Keep `generateMetadata` and `resolveLocale(params)`. Return a fragment: `<ProjectPageHeader backHref={`/${locale}/projects`} backLabel={messages.appShell.nav.projects} title={text.heading} subtitle={text.subtitle} />`, then `<div className="card w-full max-w-3xl p-6 sm:p-8"><CreateProjectForm /></div>`. Import both from `@/features/projects`. Drop the inline column and `h1`/`p`. | AC-1, AC-2 |
| 7   | `features/projects/components/project-page-header.spec.tsx` (create) | Role: component spec (see matrix).                                                                                                                                                                                                                                                                                                                                                                              | AC-2       |
| 8   | `features/projects/components/create-project-form.spec.tsx` (modify) | One added test for AC-3; existing tests untouched.                                                                                                                                                                                                                                                                                                                                                              | AC-3       |
| 9   | `app/[locale]/(protected)/projects/create/page.spec.tsx` (create)    | Role: page spec, tree walk after `dashboard/page.spec.tsx` (see matrix).                                                                                                                                                                                                                                                                                                                                        | AC-2       |

## Impact

- `ProjectPageHeader` callers (`ProjectDetails`, `ProjectNotFound`, project load error) pass no
  `subtitle`; the only visual change is a block `div` around the `h1`. Their specs do not
  depend on the `h1` parent and stay unchanged.
- `CreateProjectForm` also serves Edit (US-02-04-web) and the EPIC-06 onboarding step (D-01-09,
  R5): they inherit the divider removal. Existing form, hook, schema, request and util specs
  stay green unchanged.
- Deleting `[id]/layout.tsx` moves Details and `not-found.tsx` under the parent layout: same
  `max-w-6xl` column (pattern 06). Create previously `max-w-3xl` centered; now left-aligned.
- No en/uk key, BFF handler, api-client or session change. Pattern 06 wording ("segment
  `layout.tsx`" becomes "nearest segment `layout.tsx` that covers them") is promoted at
  HUMAN_ACCEPTANCE, not here (spec Open points).

## Migration

None.

## Decisions

- Segment layout `projects/layout.tsx` instead of inline or `create/layout.tsx`: one home for the
  column, also covers the future list and edit pages (R7). Typed with `LayoutProps` (generated
  by `next typegen`, which `typecheck` runs); the layout receives `children` and is a Server
  Component. Cited: `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/layout.md`.
- Reuse `ProjectPageHeader` with an optional `subtitle` rather than a second header: Edit reuses
  it later, no new component.
- Back label from `appShell.nav.projects` (R1); no new key.
- AC-3 uses one structural `border-t` assertion, the accepted ADR-001 exception (C1).
- No library, ADR or Next.js flag beyond the layout convention above.

## AC → test matrix

Specs import `ProjectPageHeader` and `CreateProjectForm` from `@/features/projects` and match
element types on those references (spec-review F5).

| AC   | Test level       | Test file                                                   | Cases                                                                                                                                                                                                                                                                                             |
| ---- | ---------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-2 | component        | `features/projects/components/project-page-header.spec.tsx` | `it.each(en, uk)`: link role + name "Projects"/"Проєкти" with `href` `/<locale>/projects`; link precedes `h1` (`compareDocumentPosition`); with `subtitle`: `p.page-subtitle` in the same wrapper as the `h1`; without: no `p`; badge children still render inside `h1`                           |
| AC-2 | page (tree walk) | `app/[locale]/(protected)/projects/create/page.spec.tsx`    | `it.each(en, uk)`: one `ProjectPageHeader` with `backLabel`, `backHref` `/<locale>/projects`, `title`, `subtitle`; card `div` (`card w-full max-w-3xl p-6 sm:p-8`) wraps `CreateProjectForm` and follows the header; no element has the column class; unknown locale → `notFound`; metadata title |
| AC-3 | component        | `features/projects/components/create-project-form.spec.tsx` | Cancel link's parent has no `border-t` class; Cancel precedes the submit button in DOM order                                                                                                                                                                                                      |
| AC-4 | regression       | existing create, Details, NotFound, LoadError specs         | unchanged and green; manual at acceptance: `/en/projects/<missing id>` shows NotFound in the same column                                                                                                                                                                                          |
| AC-1 | manual           | none (recorded in `tests.md`)                               | `/en/projects/create` at 1440 px or wider beside `/en/projects/<id>` and mockup 02 Default: same left edge, card at most `max-w-3xl`, left-aligned. Evidence: screenshots                                                                                                                         |
| AC-5 | manual           | none (recorded in `tests.md`)                               | 360 px, `/en/projects/create`: no horizontal page scroll. Evidence: screenshot                                                                                                                                                                                                                    |

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then `pnpm --filter @archipelago/web lint`,
  `typecheck` (runs `next typegen` for `LayoutProps<'/[locale]/projects'>`), `test`.
- `pnpm --filter @archipelago/web build` (route tree after deleting `[id]/layout.tsx`).
- `pnpm format:check`.
- Grep: the class string `max-w-6xl flex-col gap-6` appears once under `app/**/projects/`.
