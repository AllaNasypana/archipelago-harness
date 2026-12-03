---
artifact_type: specification
story: US-03-05-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-03T17:40:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-03/US-03-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-05-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-05-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-03T17:25:36Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-03T17:32:50Z, from: SPEC_REVIEW, key: changes_required }
---

# US-03-05-web — Filter the Goals List through the URL

## Summary

The Goals List (`/goals`) gets four URL filters: archive-view pill links, Status / Project / Priority native selects and Clear filters. The page reads the Goals on the server for every request with the normalized URL state (ADR-019, GOAL-AC-19), and adds the Archived and filtered empty states and the Archived badge in the All view. No api change: `GET /api/v1/goals` (US-03-04-api) is consumed as is.

## Acceptance criteria

- **AC-1** Given the Goals List, then the archive view is a `<nav>` of three pill `Link`s (Active, Archived, All; the selected has `aria-current="page"`), and Status, Project and Priority are native selects with visually hidden labels; the Project select lists "All projects" then every Project in API order, archived ones suffixed "(archived)"; "All …" in normal text; a select change calls `router.push(href, { scroll: false })`, focus stays on the control used (select or pill); labels and focus stay correct with hidden earlier bars in the document (`cacheComponents`). _(GOAL-AC-14; README → EPIC-03 "Filters"; C1, C5, C7, R6)_
- **AC-2** Given a pill, a select change or Clear filters, then the URL carries `view` (omitted for Active), `status`, `projectId`, `priority` (`1`–`3`), built by one pure function from the normalized state with the other filters kept; the list changes by client navigation and is read per request with those filters (`priority` sent as `P1`–`P3`). _(GOAL-AC-14, GOAL-AC-15, GOAL-AC-16, GOAL-AC-19, ADR-019; C1)_
- **AC-3** Given a reload or Back / Forward, then pills, selects and list come from the URL parsed by one Zod schema shared by the server parts and the filter hook; with no `view` the Active view shows. _(GOAL-AC-17, FR-017, D14)_
- **AC-4** Given an invalid value (unknown `view` / `status`, `priority` outside `1`–`3`, non-UUID `projectId`, repeated key) or a `projectId` matching no Project (compared lower-cased), then only that filter is dropped, the URL is not rewritten, the api never receives it and the page works. Clear filters shows only when the normalized state differs from the default (`view` ≠ `active`, or any of `status`, `projectId`, `priority`) and links to `/<locale>/goals`. _(GOAL-AC-18, D-03-20, FR-017; C3, C4)_
- **AC-5** Given an empty read, then: `view=archived` with no other filter → "No archived goals" + Clear filters; any other non-default state (`view=all` alone included) → "No goals match these filters" + Clear filters; the default view (no filter) → one `view=all&limit=1` read, made only then: no Goal → "No goals yet" with Create Goal, no filter row, no header Create; some Goal → filter row and "No goals match these filters" without Clear. A default read with rows makes no second read. Failed Goals, Projects or that second read → Error block with Try again (retry re-runs all); `session_*` redirects. In the All view an archived Goal shows the Archived badge and keeps its Status, Progress and "(archived)" Project mark. No horizontal scroll at 320 px. _(GOAL-AC-42, GOAL-AC-30, NFR-006, D-03-23, D-03-24; C2, C6)_

## Out of scope

- Rewriting an invalid value in the address bar; debouncing select changes (C3, C7). Counts, sort control, "N goals" (README → EPIC-03 List); the web never sorts (ADR-018).
- Any api, OpenAPI or generated-client change; shared validation vectors (none: the api spec sets none, ADR-004 not triggered).
- Windows arrow-key `change` per step and the keyboard pass: US-03-13-ops (A1). NFR-002 is the api's (foreign `projectId` → empty page); the web sends only IDs of its own Projects. BR-032 is met by the keys below.
- D-03-23 is refined by D-03-24 (AC-5): an empty default view asks for one `view=all` Goal before choosing "No goals yet".

## Design — web

### Route

`goals/page.tsx` (existing) passes its unawaited `searchParams` into three Suspense-wrapped server parts (pattern 06; `next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md`), as `projects/page.tsx`: `GoalListCreateAction` in `PageHeader` actions (fallback `null`), `GoalFilterGate` (fallback `GoalFilterFallback`), `GoalListGate` (fallback `GoalTableFallback`), each `{ locale, searchParams }`. No `loading.tsx`, no `instant`. Selects navigate with `useRouter().push(href, { scroll: false })` (`…/04-functions/use-router.md`); `useSearchParams` sits inside the filter Suspense (`…/04-functions/use-search-params.md`); links per `01-app/01-getting-started/04-linking-and-navigating.md`.

### Components (feature `goals`, §8 roles)

Every server part starts with `requireGoalListFilters(locale, searchParams)`.

- `components/goal-filter-gate.tsx` (async server, `{ locale, searchParams }`): `requireNoGoalsYet(locale, filters) === true` → `null`; else `<GoalFilterBar projects={projects ?? []}/>` (failed Projects read → no options, C6).
- `components/goal-filter-bar.tsx` (client): one hook call; `<nav aria-label>` of `PillLink`s; `ref={rootRef}` on its root; three `Select`s (`name` = filter key, `id` from the hook's `ids`), each with an `sr-only` `Label htmlFor`; pills and selects carry `data-filter` (`view` / `status` / `projectId` / `priority`); Clear filters `ButtonLink variant="ghost"` + `X` icon at the row end when `clearHref`. Pills wrap; selects stacked full width below `sm`, one row from `sm` (`sm:w-44`, Project `sm:w-56`).
- `components/goal-filter-fallback.tsx`: skeleton pills and selects (`.skeleton`, `aria-hidden`), as `ProjectStatusFilterFallback`.
- `components/goal-list-gate.tsx` (change): `{ locale, searchParams }`; filters → `requireGoals` → per the state table.
- `components/goal-list-filtered-empty.tsx`: `{ locale, kind: 'archived' | 'filtered', clearHref: string | null }`; `StateBlock` (`Target`, `bg-primary-soft text-primary`), Clear filters `ButtonLink variant="outline"` when `clearHref`.
- `components/goal-list-create-action.tsx` (change): `{ locale, searchParams }` (as `ProjectListCreateAction`); hides Create only when `requireNoGoalsYet` is `true` (R13); `false` or `null` shows it.
- `components/goal-table.tsx` (change): prop `showArchivedBadge`; with `goal.archived`, name + `badge badge-neutral` `details.archived` in `.data-table-tags`, as `ProjectTable`.
- `hooks/use-goal-filters.ts`: `useGoalFilters(projects)` → `{ filters, pills, ids, rootRef, clearHref: string | null, handleSelect(name, value), handlePillNavigate(href) }`. Parses `searchParamsRecord(useSearchParams())`, normalizes with `projects`; `ids` from one `useId()` (per instance); `handleSelect` builds the next state (`""` = no filter), re-parses it, marks `{ control, href }`, calls `router.push`; `handlePillNavigate` marks `{ control: 'view', href }`. An effect keyed on the bar's own `goalListHref` (mount, reveal, in-place change) calls `takeGoalFilterFocus(href)` and focuses that `[data-filter]` inside `rootRef` (pill: also `[aria-current]`).
- `utils/pending-goal-filter-focus.ts` (as `i18n`'s `pending-locale-focus.ts`): `markGoalFilterFocus({ control, href })`; `takeGoalFilterFocus(href): GoalFilterControl | null` — always clears, returns the control only when `href` matches the mark.
- `schemas/goal-list-filter-schema.ts`: `goalListFilterSchema` (below), used by the server parts and the hook.
- `utils/normalize-goal-filters.ts`: `(parsed, projectIds) => GoalListFilters`; keeps `projectId` only if in `projectIds` (lower-cased compare, the option's id kept). An absent filter is `undefined`, never `""`.
- `utils/goal-list-href.ts`: `goalListHref(locale, filters): string` (`/<locale>/goals`, then `view` unless `active`, `status`, `projectId`, `priority`; no `?` when empty) and `hasGoalFilters(filters): boolean` (the AC-4 condition).
- `utils/goal-list-empty-kind.ts`: `goalListEmptyKind(filters): 'archived' | 'filtered' | 'default'`, pure: `view=archived` and nothing else → `archived`; any other `hasGoalFilters` → `filtered`; else `default`.
- `utils/require-goal-list-filters.ts`: `requireGoalListFilters(locale, searchParams) → { filters: GoalListFilters, projects: ProjectFilterOption[] | null }`: parse, `requireAllProjects`, normalize (a failed Projects read drops `projectId`).
- `utils/require-goals.ts` (change): `requireGoals(locale, filters)`; `cache` wraps a function of primitives `(view, status, projectId, priority)` that maps `1`–`3` to `P1`–`P3`, so the list gate, filter gate and Create action share one read per render.
- `utils/require-all-projects.ts`: `cache(listProjects)` with `'all'` → `ProjectFilterOption[]` (`{ id, name, archived }`, API order) or `null`; `session_*` redirects (as `requireActiveProjects`).
- `utils/require-has-any-goal.ts`: `cache(hasAnyGoal)` → `boolean | null`; `session_*` redirects.
- `utils/require-no-goals-yet.ts`: `requireNoGoalsYet(locale, filters): Promise<boolean | null>` — `hasGoalFilters` → `false` with no Goals read; else `requireGoals(default)`: `null` → `null`, rows → `false`; empty → `requireHasAnyGoal` negated (`null` stays `null`). The one place the D-03-24 second read is made.
- `constants.ts`: `GOAL_VIEWS`, `GOAL_STATUS_FILTERS` (`active`, `completed`), `GOAL_PRIORITY_FILTERS` (`'1'`–`'3'`), no ids; `types.ts`: `GoalView`, `GoalListFilters`, `ViewPill`, `ProjectFilterOption`, `GoalFilterControl`. `index.ts` also exports `GoalFilterGate`, `GoalFilterFallback`.

Shared (second use, pattern 09): `components/ui/pill-link.tsx` — `PillLink({ href, selected, children, onNavigate?, ...data-* })`, a `Link` with `aria-current` (`onNavigate`: `next/dist/docs/01-app/03-api-reference/02-components/link.md`) and the pill classes now inline in `project-status-filter.tsx`, which switches to it (behaviour and spec unchanged). `components/ui/select.tsx` keeps its forms behaviour; the filter selects draw the `""` "All …" option in normal text by a mechanism the plan picks that wins over the `has-[option[value=""]:checked]` variant without `!important` or a copied class string (e.g. an opt-out prop), with a test that "All …" renders in normal text (C5; no `disabled hidden` option).

`lib/api/list-goals.ts` (change): `listGoals(query: { view; status?; projectId?; priority? })` sends only known params on every page request (cursor kept), still follows `nextCursor`; new `hasAnyGoal(): Promise<Result<boolean>>`, one `view=all&limit=1` request. Expected errors stay `401 session_*`; any other failure is `unexpected`. Never throws, never logs.

`goalListFilterSchema` (`z.object`, every field `.catch`; a repeated key is an array and falls to the default):

| Field       | Rule                                                      | Catch       |
| ----------- | --------------------------------------------------------- | ----------- |
| `view`      | `z.enum(GOAL_VIEWS)`                                      | `active`    |
| `status`    | `z.enum(GOAL_STATUS_FILTERS).optional()`                  | `undefined` |
| `projectId` | `z.uuid()` lower-cased (ADR-005 wire form), `.optional()` | `undefined` |
| `priority`  | `z.enum(GOAL_PRIORITY_FILTERS).optional()`                | `undefined` |

### Form

No form and no react-hook-form: filters are URL state (pattern 04). The schema above is the only validator; the api stays authoritative (D-03-20).

### UI states

`GoalListGate` after filters and the Goals read, first match wins:

- Goals or Projects read failed → `GoalListError` (`useRetryLoad` → `router.refresh()` re-runs all reads, C6).
- Goals non-empty → `GoalTable`, `showArchivedBadge={view === 'all'}`.
- Empty, kind `archived` → `GoalListFilteredEmpty` "No archived goals" + Clear; filter row, header Create.
- Empty, kind `filtered` → `GoalListFilteredEmpty` "No goals match these filters" + Clear; filter row, header Create.
- Empty, kind `default` → `requireHasAnyGoal`: `null` → `GoalListError`; `false` → `GoalListEmpty` (existing), filter row and header Create hidden (D-03-24, R13); `true` → `GoalListFilteredEmpty` "No goals match these filters", `clearHref` `null`, filter row, header Create.
- Loading (navigation) → `GoalTableFallback` replaces the list (pattern 06, ADR-019); the filter row shows its fallback only while its reads run after a remount; the plan keeps that short; if it shows on every change, the review lists it under "For the human" (F7).

No control is disabled.

### Design

- Mockup `docs/design/mockups/epic-03-goals/01-goals-list.html` (Filtered, All, Archived, Empty · Archived, Empty · filtered, Empty · no goals, Loading) and the pill row of `epic-02-projects/01-projects-list.html`. Corrections: "Active" is both a view and a status; Priority URL values are `1`–`3`, not the mockup's `P1`–`P3` (epic §3.1 wins, R4); no counts or sort (README → EPIC-03 List).
- Clear filters: ghost with `X` in the row, outline in the empty blocks. No new token or class: `PillLink` moves existing classes; the rest reuses `sr-only`, `skeleton`, `badge badge-neutral`, `data-table-tags`.

### Strings (`goals.list.*`, `en` / `uk`, both files in one change, BR-032)

- `filterLabel`: Archive view / Архівний вигляд
- `views.active|archived|all`: Active, Archived, All / Активні, Архівні, Усі
- `filters.statusLabel`: Status / Статус; `allStatuses`: All statuses / Усі статуси; `statusActive`: Active / Активні; `statusCompleted`: Completed / Виконані
- `filters.projectLabel`: Project / Проєкт; `allProjects`: All projects / Усі проєкти
- `filters.priorityLabel`: Priority / Пріоритет; `allPriorities`: All priorities / Усі пріоритети
- `filters.clear`: Clear filters / Скинути фільтри
- `emptyArchived.title`: No archived goals / Архівних цілей немає; `.text`: Goals you archive appear here. / Тут зʼявляються цілі, які ви архівуєте.
- `emptyFiltered.title`: No goals match these filters / Немає цілей за цими фільтрами; `.text`: Change or clear the filters to see more goals. / Змініть або скиньте фільтри, щоб побачити більше цілей.

Reused: `projectArchivedSuffix` (Project select), `goals.details.archived` (badge), `priorityOptions.P1..P3.label` (Priority options), `goals.details.loadError` (Error block).

### BFF and data

No BFF route and no TanStack Query: a gate list read on the server (ADR-019, R1); reads go through `lib/api` with `@archipelago/api-client` types, server-only.

- `GET /api/v1/goals?view&status&projectId&priority` (`listGoals`): follows `nextCursor` (ADR-013), API order (ADR-018). `401 session_*` → `redirectIfSessionEnded`; anything else → Error block. A known value never gets `400` (D-03-20).
- `GET /api/v1/goals?view=all&limit=1` (`hasAnyGoal`): only when the default read (`view=active`, no filter) is empty (D-03-24); decides "No goals yet", the filter row and header Create. Failure: Error block; filter row and Create stay shown.
- `GET /api/v1/projects?status=all` (`listProjects('all')`): options and the `projectId` match (C4). Failure: Project select shows only "All projects"; the list shows the Error block.

### Accessibility

- Pills are links in a named `<nav>`; the selected has `aria-current="page"`, shown by fill and weight, not colour alone (NFR-005). Selects are native with a programmatic label. Tab order: pills, Status, Project, Priority, Clear filters, list.
- Several bars may be in the document (Activity, `02-guides/preserving-ui-state.md`): `useId` labels and the `rootRef`-scoped lookup stay per instance; a hidden bar runs no effects; no `restoreFocus` (its `main h1` fallback is unscoped). Focus stays on the control used (C7). Clear filters removes itself; Next's default focus applies.
- 320 px: pills wrap, selects stacked, no horizontal page scroll (NFR-006).

## Open points

- **O-1 Focus check.** Manual row (AC-1, C7): each select and a pill by keyboard keep focus. Two-instance spec: hidden bar A (`<Activity mode="hidden">`, first in tree order), visible bar B; each select `within(B)` `toHaveAccessibleName`; a mark for B's href focuses B's select or pill; another href focuses nothing. Mark unit tests.
- **O-2 Tests** (the plan maps them to ACs): schema (valid, invalid, repeated key, upper-case UUID); `goalListHref`, `hasGoalFilters`, `normalizeGoalFilters`, `goalListEmptyKind` all branches; `requireNoGoalsYet` (filtered → no Goals read; default with rows → no `hasAnyGoal` call; empty → `hasAnyGoal`; failures → `null`); `listGoals` query building and `hasAnyGoal`; `GoalListGate` every state row (incl. zero Goals with `?view=archived` → "No archived goals"); `GoalFilterGate` and `GoalListCreateAction` hidden only for "No goals yet"; `GoalFilterBar` by role (`aria-current`, select → `push` with `{ scroll: false }`, Clear condition, archived Project suffix, "All …" normal text); `GoalTable` badge; `PillLink`; Projects filter regression; `en`/`uk` key parity.

## Feedback addressed

- **F6** Fixed ids dropped. Labels: per-instance `useId`. Focus: an href-keyed module mark (`pending-goal-filter-focus`, as the locale precedent) set by `handleSelect` and pill `onNavigate`, looked up by `data-filter` inside the instance's `rootRef`; one rule for pills and selects. O-1: two-instance `<Activity>` spec.
- **F7** Loading row.
