---
artifact_type: implementation_plan
story: US-03-04-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-03T16:39:01Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-03/US-03-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-04-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-web/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-04-web/spec-review.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-04-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-03T16:39:01Z, from: REVIEW, key: specification_gap }
---

# US-03-04-web — Implementation plan

All paths are under `apps/web/src/` unless stated. Spec section names refer to `spec.md`.

## Approach

`/goals` is a server-gated list like Projects List (ADR-019, pattern 06): `page.tsx` renders `PageHeader` and two Suspense parts sharing one `cache`d read (`requireGoals`). The read is a new `lib/api/list-goals.ts` modeled on `list-projects.ts`, mapping items with the existing `isGoalBody`. The table reuses `PriorityBadge`, `GoalStatusBadge`, `formatPercent`, `StateBlock`, `useRetryLoad`. The data-table utilities the two tables share move once into `styles/components.css` (pattern 09) and the Projects table switches to them. No BFF route, no TanStack Query, no new dependency.

## Changes

Paths under `apps/web/src/`; spec section names refer to `spec.md` (v3). Order: read → util → styles/ui → components → route → messages.

1. create `lib/api/list-goals.ts` — `'server-only'`; `listGoals(): Promise<Result<Goal[]>>`. `GET /api/v1/goals` (`satisfies ListGoalsData['url']`); no filter params: first request has no query, later ones only `cursor` (F8); follows `nextCursor`, repeated cursor → `unexpectedFailure`; items via `isGoalBody`; `no-store`, `API_TIMEOUT_MS`; expected `401 session_invalid`/`session_expired`; never throws _(AC 1,5,6)_
2. create `features/goals/utils/require-goals.ts` — `'server-only'`; `requireGoals(locale: Locale): Promise<Goal[] | null>` over `cache(listGoals)`; failure → `redirectIfSessionEnded(locale, code)`, then `null` (as `require-projects.ts`) _(AC 5,6)_
3. modify `styles/components.css` — After `.card`: `.data-table-card`, `.data-table`, `.data-table-head` (+ `> th`), `.data-table-row`, `.data-table-skeleton-row`, `.data-table-meta`, `.data-table-actions` (R1) per spec → Shared table classes, plus `.data-table-tags` = `flex flex-wrap items-center gap-x-2 gap-y-1` (F9: Projects Name cell layout, reused by the Goals Project cell). After `.progress-bar`: `.progress-bar-sm`; update its comment _(AC 1,3,4)_
4. modify `components/ui/progress-bar.tsx` — `ProgressBar({ value, size?: 'default' | 'sm', className? })`; `'sm'` adds `progress-bar-sm`; `cn()` merge; stays `aria-hidden` _(AC 3)_
5. modify `features/projects/components/project-table-frame.tsx` — Copied utilities → `card data-table-card`, `data-table`, `data-table-head`; drop per-`th` `py-2.5 font-medium` _(AC F1)_
6. modify `features/projects/components/project-table.tsx` — Body `tr` → `group data-table-row`; name/badge span → `data-table-tags`; muted `p` → `data-table-meta sm:hidden`; row-actions `span` → `data-table-actions` (R1); Edit link and `?from=list` unchanged (F12) _(AC F1)_
7. modify `features/projects/components/project-table-fallback.tsx` — Skeleton `tr` → `data-table-skeleton-row` _(AC F1)_
8. create `features/goals/components/goal-table-frame.tsx` — `GoalTableFrame({ columns, busy, children })`, `columns: Record<'name'|'project'|'priority'|'status'|'progress'|'actions', string>`; card, table named by `PAGE_TITLE_ID`, header classes per spec → Table _(AC 2,3)_
9. create `features/goals/components/goal-table.tsx` — `GoalTable({ locale, goals }: { locale: Locale; goals: Goal[] })`; rows, cells and muted line per spec → Table; Name `th scope="row"` link to `/${locale}/goals/${id}`; View `ButtonLink` (`Eye`) in `span.data-table-actions` (R1); archived-Project badge + "(archived)"; `formatPercent`; no whole-row link _(AC 1-4)_
10. create `features/goals/components/goal-table-fallback.tsx` — `'use client'`; `GoalTableFallback()`; frame `busy`, 3 skeleton rows (widths per spec, same hide classes as cells), `role="status"` `sr-only` `common.loading` _(AC 5)_
11. create `features/goals/components/goal-list-empty.tsx` — `GoalListEmpty({ locale })`; `StateBlock` (`Target`, `bg-primary-soft text-primary`), `goals.list.empty.*`, Create Goal `ButtonLink` _(AC 4)_
12. create `features/goals/components/goal-list-error.tsx` — `'use client'`; `GoalListError()`; `StateBlock` (`CircleAlert`, `bg-muted text-destructive`), title `goals.list.loadError.title`, text reused from `goals.details.loadError.text` (F10), outline `Button` + `useRetryLoad`, label `goals.details.loadError.retry` _(AC 5)_
13. create `features/goals/components/goal-list-gate.tsx` — `async GoalListGate({ locale }): Promise<ReactElement>`: `null` → error, `[]` → empty, else table _(AC 1,4,5,6)_
14. create `features/goals/components/goal-list-create-action.tsx` — `async GoalListCreateAction({ locale }): Promise<ReactElement | null>`; `null` on `[]`, else Create Goal `ButtonLink` (`Plus`, `w-full sm:w-auto`), also on a failed read _(AC 1,4)_
15. modify `features/goals/index.ts` — Export `GoalListCreateAction`, `GoalListGate`, `GoalTableFallback` _(AC 1)_
16. create `app/[locale]/(protected)/goals/page.tsx` — `generateMetadata` → `goals.list.pageTitle`; page: `PageHeader` (`actions` in `<Suspense fallback={null}>`) + `<Suspense fallback={<GoalTableFallback/>}><GoalListGate/>`; imports `@/features/goals` only; no `loading.tsx`, no `searchParams` _(AC 1,5)_
17. modify `features/i18n/messages/en.json`, `uk.json` — `goals.list.*` per spec → Strings, without `loadError.text` (F10); same keys in both _(AC 1-5)_

## Impact

- Projects table renders the same; only classes change (rows 5-7). `project-table.spec.tsx` and `project-table-fallback.spec.tsx` swap assertions of the copied utilities for the shared classes and stay green.
- `ProgressBar` default output unchanged; `goal-progress.tsx` and its specs stay green.
- `goals/layout.tsx`, `proxy.ts`, sidebar and `packages/api-client` untouched.
- F8: "no query" means no filter params. F9: `.data-table-tags` is one class beyond the spec's list (set appears twice, pattern 09). F10: no duplicated `loadError.text`.
- R1: `.data-table-actions` (`flex justify-end gap-1`) replaces the copied row-actions set in both tables; no new file.
- At acceptance, promote the `data-table-*` classes into `apps/web/docs/patterns/09-styles.md`.

## Migration

None (no Prisma, no `bff` change).

## Decisions

- Page file and `PageProps<'/[locale]/goals'>`: as `projects/page.tsx`; guide `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md`.
- Server gate, no `loading.tsx`, one Suspense per read: ADR-019, pattern 06.
- One read for header action and gate: `React.cache(listGoals)`, as `requireProjects`.
- Table sharing by CSS classes, not a shared component: cells differ (pattern 09).
- Retry: `useRetryLoad` (`router.refresh()`), no toast, no auto retry (pattern 07).
- No library added; no ADR needed.

## AC → test matrix

Vitest + Testing Library (ADR-001); `// @vitest-environment node` for `lib/api` specs. No shared vectors (no mirrored rule).

- **AC 1,5,6** · unit · `lib/api/list-goals.spec.ts` — token failure, no fetch; one page; pages in order, 2nd request only `?cursor=`; first request no query; repeated cursor; `401` both codes mapped; other non-200; malformed item / body / `nextCursor`; fetch throws; `no-store`, bearer, GET; no console
- **AC 5,6** · unit · `features/goals/utils/require-goals.spec.ts` — data; both session codes call `redirectIfSessionEnded(locale, code)`; other failure `null`; two calls, one read
- **AC 1-4** · component · `features/goals/components/goal-table.spec.tsx` — table named by page title; six `th scope="col"`; Name `th scope="row"` link `/en/goals/<id>`; View name + href; API order kept; no row link; Tab order Name → View; hide classes per column (`sm`/`lg`/`xl`); muted line `xl:hidden`, parts `lg:hidden`/`sm:hidden`; Actions header always, View `hidden sm:inline-flex`; bar before value in one flex row, `hidden lg:block`; `data-table-*` on frame, rows, muted line, actions span; archived Project badge and "(archived)", else none; percent `en` vs `uk`; 0 % and 100 %
- **AC 1,4,5** · component · `features/goals/components/goal-list-gate.spec.tsx` — mocked `requireGoals`: Goals → table; `[]` → empty; `null` → error
- **AC 1,4** · component · `features/goals/components/goal-list-create-action.spec.tsx` — link `/en/goals/create`, `/uk/...`; `[]` → nothing; `null` → link
- **AC 4** · component · `features/goals/components/goal-list-empty.spec.tsx` — title, text, Create Goal link per locale
- **AC 5** · component · `features/goals/components/goal-list-error.spec.tsx` — title/text; Try again calls `router.refresh()`; spinner while pending; no toast
- **AC 5** · component · `features/goals/components/goal-table-fallback.spec.tsx` — `aria-busy`; 3 `data-table-skeleton-row`; hide classes mirror cells; `role="status"` loading text
- **AC 3** · component · `components/ui/progress-bar.spec.tsx` (modify) — `size="sm"` adds `progress-bar-sm`, default not; `className` merged; `aria-hidden`
- **AC 1,5** · component · `app/[locale]/(protected)/goals/page.spec.tsx` — metadata per locale; heading, subtitle; action and gate in own Suspense with fallbacks; `en`/`uk` `goals.list` key parity
- **AC F1** · component · `features/projects/components/project-table.spec.tsx`, `project-table-fallback.spec.tsx` (modify) — shared classes asserted where copied utilities were, incl. `.data-table-actions` on the row-actions span
- **AC 2,3** · manual · none: US-03-13-ops (D-03-02) — 320 px layout and Tab pass in Chrome, Safari, Firefox; jsdom cannot measure layout

## Checks

Beyond baseline (`pnpm lint`, `typecheck`, `test`, `format:check`, `build` for web, after `prisma:generate`):

- `pnpm --filter @archipelago/web test -- project-table progress-bar goals` (touched specs stay green).
- `pnpm --filter @archipelago/web build`: `/goals` compiles dynamic; `@apply` in `components.css` resolves.
- grep Projects and Goals table files for removed utilities (`overflow-hidden p-0`, `border-border bg-muted`, `flex justify-end gap-1`).

## Feedback addressed

- **REVIEW R1 (specification_gap)**: steps 3, 6, 9 add `.data-table-actions` for both tables; tests assert it; Impact notes it. Spec v3 F8-F10, F12 already folded in (steps 1, 3, 12, 6).
