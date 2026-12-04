---
artifact_type: implementation_plan
story: US-03-10-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-04T09:50:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-03/US-03-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-10-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-10-web/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-10-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-api/spec.md, version: 1 }
---

# US-03-10-web — Plan

All paths are under `apps/web/src/`. Spec = `spec.md`.

## Approach

`ProjectDetailsGate` starts the Goals read (`preloadGoals`) before awaiting the Project, so both
NestJS calls overlap. `ProjectDetails` wraps a new async `ProjectGoalsGate` in its own `<Suspense>`
(C1). The gate reads with the existing `requireGoals({ view: 'all', projectId })` and renders the
existing `GoalTable` in a new `inProject` mode. Loading, empty and error reuse
`GoalTableFallback`, `StateBlock` and `GoalListError` through one optional prop each, not copies.
The section chrome (title, Create Goal) is one UI-only `ProjectGoalsSection`. No api, BFF, form or
vector change.

## Changes

Order: constants/utils → goals components → projects components → strings.

| #   | File                                                       | What and why                                                                                                                                                                                                                                                                                                | AC         |
| --- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1   | `features/goals/constants.ts` (mod)                        | add `PROJECT_GOALS_TITLE_ID = 'goals-title'`.                                                                                                                                                                                                                                                               | AC-4       |
| 2   | `features/goals/utils/require-goals.ts` (mod)              | export the cached `readGoals`; `requireGoals` unchanged.                                                                                                                                                                                                                                                    | AC-5       |
| 3   | `features/goals/utils/preload-goals.ts` (new, server-only) | `preloadGoals(filters: GoalListFilters): void` calls `readGoals(...)` without `await` (never rejects: returns a `Result`). `React.cache` dedupes with the later `requireGoals`.                                                                                                                             | AC-5       |
| 4   | `features/goals/components/goal-table-frame.tsx` (mod)     | prop `inProject?: boolean`. On: `div.border-t.border-border` (no card) holding `aria-busy`; `aria-labelledby={PROJECT_GOALS_TITLE_ID}`; headers Name, Priority, Status, Progress. Off: unchanged. `columns` stays the full `list.columns` object (resolves the spec's open point; no `Pick`).                 | AC-1, 4    |
| 5   | `features/goals/components/goal-table.tsx` (mod)           | props a union: `{ inProject: true; filters?: never }` or `{ inProject?: false; filters: GoalListFilters }` (F4). On: no Project/Actions cells; muted line `lg:hidden` = Status (`lg:hidden`) + ` · percent` (`sm:hidden`), no Project text; frame `inProject`. Off: unchanged.                               | AC-1, 4    |
| 6   | `features/goals/components/goal-table-fallback.tsx` (mod)  | prop `inProject?: boolean`: frame `inProject`, four cells per row (Name + muted line `lg:hidden`, Priority, Status `hidden lg:table-cell`, Progress `hidden sm:table-cell`); sr-only status stays.                                                                                                           | AC-5       |
| 7   | `features/goals/components/goal-list-error.tsx` (mod)      | prop `inline?: boolean` passed to `StateBlock`; strings unchanged.                                                                                                                                                                                                                                          | AC-5       |
| 8   | `features/goals/index.ts` (mod)                            | export `GoalTable`, `GoalListError`, `requireGoals`, `preloadGoals`, `PROJECT_GOALS_TITLE_ID`.                                                                                                                                                                                                              | all        |
| 9   | `features/projects/utils/create-goal-href.ts` (new)        | `createGoalHref(locale: Locale, projectId: string): string` → `/<locale>/goals/create?projectId=<encodeURIComponent(id)>`.                                                                                                                                                                                  | AC-2       |
| 10  | `features/projects/components/project-goals-section.tsx` (new) | UI only: `{ locale, projectId, canCreate: boolean, layout: 'table' \| 'block', children }`. `section[aria-labelledby=goals-title]`, `h2#goals-title.section-title`. `'table'` = `card data-table-card` (F1) with header `flex flex-wrap items-center justify-between gap-3 p-6 pb-4`; `canCreate` adds outline Create Goal `ButtonLink` (Plus, `goals.list.create`, `createGoalHref`). `'block'` = `card p-6`, title only. | AC-2, 6    |
| 11  | `features/projects/components/project-goals-empty.tsx` (new) | `ProjectGoalsEmpty({ locale, projectId, isArchived })`: inline `StateBlock` (Target), text by state; Active adds primary Create Goal `ButtonLink` as `action`; archived none.                                                                                                                              | AC-2, 3    |
| 12  | `features/projects/components/project-goals-gate.tsx` (new, async) | `ProjectGoalsGate({ locale, projectId, isArchived }): Promise<ReactElement>`: `null` → section `'table'` + `GoalListError inline`; `[]` → section `'block'` + `ProjectGoalsEmpty`; else section `'table'` + `GoalTable inProject showArchivedBadge`. `canCreate = !isArchived`.                              | AC-1..5    |
| 13  | `features/projects/components/project-details.tsx` (mod)   | Goals card → `<Suspense>`: fallback `ProjectGoalsSection layout="table"` around `GoalTableFallback inProject`; child `ProjectGoalsGate`. Drop `Target`/`StateBlock` imports.                                                                                                                                | AC-5       |
| 14  | `features/projects/components/project-details-gate.tsx` (mod) | after `await params`, `preloadGoals({ view: 'all', projectId: id })` before `await requireProject`.                                                                                                                                                                                                      | AC-5       |
| 15  | `features/i18n/messages/en.json`, `uk.json` (mod)          | `projects.details`: add `goalsEmptyActiveText`, `goalsEmptyArchivedText` (texts in spec → Strings); remove `goalsEmptyText`; same key set.                                                                                                                                                                  | AC-3, 6    |

`page.tsx` is unchanged; `GoalTableFallback` is already exported from `goals/index.ts`.

## Impact

- Goals List render is unchanged: every new prop is optional and off by default; its specs stay
  green.
- `project-details.spec.tsx` drops `goalsText`; an async Server Component does not render in
  Testing Library, so it mocks `./project-goals-gate`. `project-details-gate.spec.tsx` mocks
  `@/features/goals` (`preloadGoals`).
- `projects` → `goals` only through `index.ts`; `goals` never imports `projects` (D-03-04).
- `requireProject` order (`notFound()`/`forbidden()`) unchanged; a bad id leaves a harmless
  cached preload (spec Open points).

## Migration

None.

## Decisions

- `preloadGoals` over the existing `React.cache` read, so the Project and the section stream
  independently. Doc: `apps/web/node_modules/next/dist/docs/01-app/01-getting-started/06-fetching-data.md`
  → "Preloading data" (F2).
- `<Suspense>` streaming and `next/link` as built (`02-guides/instant-navigation.md`,
  `streaming.md`); no `loading.tsx`, no `instant`.
- One `inProject` prop on frame, table and fallback, `inline` on the error; no second table.
- Section surface is `card data-table-card` (F1); no new class, token or library; no ADR needed.

## AC → test matrix

Tests: Vitest, `renderWithI18n`, `en` + `uk` via `it.each` (pattern 12). AC-3/AC-5 also meet
PRJ-AC-015 (F3). Specs sit next to their file.

| AC   | Level     | Test file                                         | Cases                                                                                                                                                                              |
| ---- | --------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | unit      | `projects/components/project-goals-gate.spec.tsx` | `requireGoals(locale, { view: 'all', projectId })` once; goals → `GoalTable` `inProject` + `showArchivedBadge`, API order; archived Project same; redirect rejection propagates    |
| AC-1 | component | `goals/components/goal-table.spec.tsx`            | `inProject`: four headers, no Project/Actions cells, no View/Edit; Name link `/<locale>/goals/<id>`; Archived badge beside own Status; muted line classes, no Project text; default unchanged |
| AC-2 | unit      | `projects/utils/create-goal-href.spec.ts`         | `en`, `uk`; id with space encoded; plain UUID                                                                                                                                      |
| AC-2 | component | `projects/components/project-goals-section.spec.tsx` | `canCreate` → outline link `/en/goals/create?projectId=p-1`; not `canCreate` → no link; `'block'` → no header action; `en`/`uk`                                                  |
| AC-2 | component | `projects/components/project-goals-empty.spec.tsx` | Active → primary (default variant) Create Goal; archived → no link or button                                                                                                       |
| AC-2 | component | `projects/components/project-details.spec.tsx`    | loading fallback has Create Goal on Active, none on archived                                                                                                                       |
| AC-3 | component | `projects/components/project-goals-empty.spec.tsx` | Active "No goals yet" + "Create the first goal of this project."; archived + "This project has no goals."; `uk`                                                                    |
| AC-3 | unit      | `projects/components/project-goals-gate.spec.tsx` | `[]` → section `'block'` with `ProjectGoalsEmpty` and `isArchived`                                                                                                                 |
| AC-4 | component | `goals/components/goal-table.spec.tsx`            | `inProject`: table named by `goals-title`, `columnheader`s, Name `rowheader`, only Name links tabbable, no clickable row, status as text                                           |
| AC-4 | component | `goals/components/goal-table-fallback.spec.tsx`   | `inProject`: named by `goals-title`; four `columnheader`s `en`/`uk`; no rowheader                                                                                                  |
| AC-5 | unit      | `goals/utils/preload-goals.spec.ts` (node env)    | starts `listGoals` with filters and returns `undefined`; later `requireGoals` makes no second call (memo stand-in as `require-goals.spec.ts`); failed read does not throw            |
| AC-5 | unit      | `projects/components/project-details-gate.spec.tsx` | `preloadGoals({ view: 'all', projectId })` is called before `requireProject` resolves; old cases stay                                                                             |
| AC-5 | unit      | `projects/components/project-goals-gate.spec.tsx` | `null` → section `'table'` + `GoalListError inline`; Create Goal kept on Active, absent on archived                                                                                |
| AC-5 | component | `projects/components/project-details.spec.tsx`    | Suspense fallback = title + `GoalTableFallback inProject` (skeleton rows, `aria-busy`, sr-only status) beside rendered details                                                     |
| AC-5 | component | `goals/components/goal-table-fallback.spec.tsx`   | `inProject`: three rows, four cells, Status `lg` and Progress `sm` hide classes; default spec unchanged                                                                            |
| AC-5 | component | `goals/components/goal-list-error.spec.tsx`       | `inline`: no card surface, "Couldn't load goals", Try again calls `router.refresh()`, `en`/`uk`                                                                                    |
| AC-6 | unit      | existing i18n key-parity spec, `project-details.spec.tsx` | new keys in both locales, `goalsEmptyText` gone                                                                                                                            |
| AC-6 | manual    | `tests.md` row                                    | 320 px: Active with Goals, empty, error, Archived; no horizontal page scroll, Name wraps, Status/Progress under the Name. Evidence: screenshots; recorded `not met` until made    |

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then web `lint`, `typecheck`, `test`
  (includes `server-entries.spec.ts` and i18n parity), `build` (no `server-only` code in a client
  bundle).
- `pnpm format:check` on changed files; `grep -rn goalsEmptyText apps/web/src` is empty.
