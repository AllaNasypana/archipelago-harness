---
artifact_type: implementation_plan
story: US-02-02-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-27T09:50:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-02/US-02-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-02-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-02-web/spec.md, version: 4 }
  - { path: docs/stories/epic-02/US-02-02-web/spec-review.md, version: 4 }
  - { path: docs/stories/epic-02/US-02-02-api/spec.md, version: 2 }
---

# US-02-02-web — Plan

## Approach

The list is read on the server (spec C1): `projects/page.tsx` renders header, filter row and list gate, each behind its own `<Suspense>`, with `searchParams` passed unawaited (D-02-05, pattern §6). A new adapter `lib/api/list-projects.ts` (model `get-project.ts`) follows `nextCursor` and returns one `Result<Project[]>`; `requireProjects` wraps it in React `cache`, so the gate and the header Create action share one call per render. Pills are `Link`s; one Zod schema (`.catch('active')`) parses both the gate input and, via `searchParamsRecord`, the client hook. No BFF route, no TanStack query, no api-client change. Reuse: `StateBlock`, `PriorityBadge`, `ButtonLink`, `useRetryProjectLoad`; only `ProjectPageHeader` is widened.

## Changes

Paths under `apps/web/src/`. Order: types → utils/schemas → adapter → hooks → components → route → messages → docs.

| #   | File (create / modify)                                           | What and why                                                                                                                                          | AC         |
| --- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1   | features/projects/constants.ts (modify)                          | `PROJECT_STATUS_FILTERS = ['active','archived','all'] as const` (D-02-15)                                                                             | AC-2       |
| 2   | features/projects/types.ts (modify)                              | `ProjectStatusFilter` type                                                                                                                            | AC-2       |
| 3   | features/projects/schemas/project-list-filter-schema.ts (create) | `projectListFilterSchema` (spec Components)                                                                                                           | AC-2       |
| 4   | lib/utils/search-params-record.ts (create)                       | `searchParamsRecord(params: URLSearchParams): Record<string, string \| string[]>`; repeated key → array                                               | AC-2       |
| 5   | features/projects/utils/project-list-href.ts (create)            | `projectListHref(locale: Locale, status: ProjectStatusFilter): string`                                                                                | AC-2       |
| 6   | lib/api/get-project.ts (modify)                                  | export `isProjectBody` only                                                                                                                           | AC-1, AC-5 |
| 7   | lib/api/list-projects.ts (create)                                | `listProjects(status: ProjectStatusFilter): Promise<Result<Project[]>>`, `server-only`; behavior per spec "BFF and data"                              | AC-1, AC-5, AC-6 |
| 8   | features/projects/utils/require-projects.ts (create)             | `requireProjects(locale: Locale, status: ProjectStatusFilter): Promise<Project[] \| null>`; `cache(listProjects)`; model `require-project.ts`         | AC-4, AC-5 |
| 9   | features/projects/hooks/use-project-status-filter.ts (create)    | `useProjectStatusFilter(): { status; pills: { value; href; selected }[] }`                                                                            | AC-2       |
| 10  | features/projects/components/project-page-header.tsx (modify)    | optional `backHref`/`backLabel` (link only when given), new `actions?: ReactNode` slot; other callers unchanged                                       | AC-1, AC-7 |
| 11  | features/projects/components/project-status-filter.tsx (create)  | Client `ProjectStatusFilter()`: `<nav>` of pill `Link`s, `aria-current="page"`                                                                        | AC-2, AC-3 |
| 12  | features/projects/components/project-status-filter-fallback.tsx (create) | `ProjectStatusFilterFallback()`: 3 skeleton pills                                                                                             | AC-5       |
| 13  | features/projects/components/project-table.tsx (create)          | `ProjectTable({ locale, projects, showArchivedBadge }: ProjectTableProps)`                                                                            | AC-1, AC-3, AC-7 |
| 14  | features/projects/components/project-table-fallback.tsx (create) | Client; frame + 3 skeleton rows, `aria-busy`, sr-only status                                                                                          | AC-5       |
| 15  | features/projects/components/project-list-empty.tsx (create)     | Server `ProjectListEmpty({ locale, status })`; per-status block                                                                                       | AC-4       |
| 16  | features/projects/components/project-list-error.tsx (create)     | Client `ProjectListError()`; Try again via `useRetryProjectLoad`                                                                                      | AC-5       |
| 17  | features/projects/components/project-list-gate.tsx (create)      | async Server `ProjectListGate({ locale, searchParams })`; `showArchivedBadge` only for All                                                            | AC-1…AC-5  |
| 18  | features/projects/components/project-list-create-action.tsx (create) | async Server, same props; Create unless empty Active/All; shown on `null`                                                                         | AC-1, AC-4 |
| 19  | features/projects/index.ts (modify)                              | export the gate, create action, filter, both fallbacks                                                                                                | all        |
| 20  | app/[locale]/(protected)/projects/page.tsx (create)              | async page; awaits `params` only; `generateMetadata`; three `<Suspense>` per spec Route                                                               | all        |
| 21  | features/i18n/messages/en.json, uk.json (modify)                 | `projects.list.*` keys (spec Strings)                                                                                                                 | AC-7       |
| 22  | apps/web/docs/patterns/04-url-filters.md, row in docs/web-patterns.md (modify) | spec "Docs changed by this story"; ≤5 new lines                                                                                         | AC-2       |

## Impact

- `ProjectPageHeader` callers (create, details, load error, not found) render unchanged; their specs must still pass.
- `get-project.ts` gains one `export`; behavior unchanged.
- Existing links to `/<locale>/projects` now land on a page (AC-6 via `no-store` per visit).
- Untouched: create hook, `PROJECTS_QUERY_KEY`, `app/api/projects`, api-client, `proxy.ts`, `next.config.ts` (`cacheComponents`, `partialPrefetching` already on).
- No spec-review findings to carry. The §6 server-read-list exception is promoted at HUMAN_ACCEPTANCE.

## Migration

None.

## Decisions

No new library, no ADR (context: none needed). Guides under `apps/web/node_modules/next/dist/docs/01-app/`; the implementor re-reads each before use.

- `searchParams` unawaited into a gate in `<Suspense>`: `03-api-reference/03-file-conventions/page.md`.
- `useSearchParams` in the filter hook behind `<Suspense>`: `03-api-reference/04-functions/use-search-params.md`, `02-guides/instant-navigation.md`.
- Fresh read per link visit, fallbacks on a filter change: `03-api-reference/05-config/01-next-config-js/partialPrefetching.md`, `02-guides/optimizing-prefetching.md`, `03-api-reference/04-functions/use-link-status.md`.
- Pills as `Link` (new history entry): `03-api-reference/02-components/link.md`; Try again `router.refresh()`: `04-functions/use-router.md`.
- React `cache`, not `'use cache'`: the read is session-bound (D-02-05); precedent `require-project.ts`.
- Styles: no new class (spec §Design); if the pill class set is shared by `project-status-filter.tsx` and its fallback, move it to `components.css` (§9).

## AC → test matrix

Paths under `apps/web/src/`. Vitest + Testing Library (ADR-001); `server-only`/`next/headers` mocked per pattern 12.

| AC | Level | Test file | Cases |
| -- | ----- | --------- | ----- |
| AC-1, 5b, 6 | unit | lib/api/list-projects.spec.ts | two pages joined in order; encoded cursor; `status` always sent; no `limit`; bearer; `no-store` + timeout on every page; page 2 fails; malformed body/item; repeated cursor; 401 codes; 400 and network → unexpected |
| AC-1, 3 | component | features/projects/components/project-table.spec.tsx | columns; `0`; Name/View links; "View {name}"; API order kept; badge only with flag and archived row |
| AC-1, 4 | component | features/projects/components/project-list-create-action.spec.tsx | href; shown non-empty; hidden empty Active/All; shown empty Archived; shown on `null` |
| AC-2 | unit | features/projects/schemas/project-list-filter-schema.spec.ts | three values; missing; `""`; `Archived`; unknown; array → active |
| AC-2 | unit | lib/utils/search-params-record.spec.ts | none; one; repeated key → array |
| AC-2 | unit | features/projects/utils/project-list-href.spec.ts | each status; `uk` |
| AC-2 | hook | features/projects/hooks/use-project-status-filter.spec.tsx | status; default; unknown; hrefs; `?status=archived&status=all` → Active |
| AC-2, 3 | component | features/projects/components/project-status-filter.spec.tsx | `en`/`uk` labels; one `aria-current`; nav name |
| AC-2, 3, 4 | component | features/projects/components/project-list-gate.spec.tsx | status reaches `requireProjects`; All badge vs Archived none; `[]` per view; `null` → error |
| AC-4 | component | features/projects/components/project-list-empty.spec.tsx | Active/All with Create; Archived without |
| AC-5a | component | features/projects/components/project-table-fallback.spec.tsx | 3 rows; `aria-busy`; `common.loading` |
| AC-5a | component | features/projects/components/project-status-filter-fallback.spec.tsx | 3 pills, `aria-hidden` |
| AC-5a | component | app/[locale]/(protected)/projects/page.spec.tsx | header/filter outside gate Suspense; `searchParams` unawaited; metadata title |
| AC-5b, 5c | unit | features/projects/utils/require-projects.spec.ts | data; `session_*` → redirect; other → `null`; one adapter call for two callers |
| AC-5b | component | features/projects/components/project-list-error.spec.tsx | texts; Try again → `router.refresh`; pending |
| AC-7 | component | features/projects/components/project-page-header.spec.tsx (extend) | optional back; `actions`; old cases |
| AC-7 | unit | features/i18n/utils/messages.spec.ts | `projects.list.*` parity en/uk (add a case if absent) |
| AC-7 | manual | spec Test plan (2) | 360 px, no horizontal scroll: Active, All, Empty, Error, en+uk; evidence screenshots; `not met` until made |
| AC-6 | manual | spec Test plan (1) | owner at acceptance: create → sidebar link includes it; Back from Details recorded; `not met` |

## Checks

Beyond the baseline (`pnpm lint`, `typecheck`, `test`, `build`, `format:check`; `prisma:generate` for web first):

- `pnpm --filter @archipelago/web test -- projects`
- `pnpm --filter @archipelago/web build` (Suspense placement under `cacheComponents`)
- Manual checks (1) and (2) listed under "Before accepting".
