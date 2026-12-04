---
artifact_type: specification
story: US-03-10-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-04T09:30:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-03/US-03-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-10-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-10-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-api/spec.md, version: 1 }
---

# US-03-10-web — List a Project's Goals on Project Details

## Summary

The Goals section of Project Details (an empty placeholder since D-02-01) lists every Goal of the
Project, archived ones included, as a four-column semantic table read on the server from the Goals
list of US-03-04-api. An Active Project gets Create Goal to `/goals/create?projectId=<id>`; an
archived Project shows its Goals read-only. The section loads and fails on its own (C1).

## Acceptance criteria

Story ACs 1-3 are kept; story AC-4 is split (AC-4 table rules, AC-5 states); story AC-5 is AC-6.

- **AC-1** Given a Project with Goals, when Project Details opens, then the section lists every
  Goal of that Project (`view=all`, every page followed), archived Goals included with an Archived
  badge beside their own Status, in API order (no re-sort); each Name links to
  `/<locale>/goals/<id>`; no row actions, filters, Project column or aggregate progress. An
  archived Project lists its Goals the same way. _(PRJ-AC-013, PRJ-AC-014, PRJ-AC-029, EPIC-02 §7,
  D-03-04, D-03-21, ADR-013, ADR-018)_
- **AC-2** Given an Active Project, then Create Goal (`outline`, Plus icon, `goals.list.create`) is
  in the section header and links to `/<locale>/goals/create?projectId=<id>`; in the empty block it
  is the primary variant; an archived Project shows no Create Goal in any state. After Archive or
  Restore of the Project the page re-read adds or removes it. _(GOAL-AC-10, FR-016, BR-009, EPIC-03
  §3.2, §6.1.5)_
- **AC-3** Given a Project without Goals, then the section shows "No goals yet" with, on an Active
  Project, "Create the first goal of this project." and the primary Create Goal, and on an archived
  Project, "This project has no goals." and no action. _(PRJ-AC-013, C2)_
- **AC-4** Given the section with Goals, then it is a native `table` named by
  `aria-labelledby="goals-title"` (the section's `h2`), with `th scope="col"` headers, the Goal Name
  as `th scope="row"`, links reached with Tab, no arrow-key navigation, no clickable row, and status
  never conveyed by color alone. _(NFR-005, D-03-01.4, D-03-08, README → Tables)_
- **AC-5** Given the page, then the Project details render without waiting for the Goals (both
  reads start together, no waterfall); while the Goals load the section shows its title, Create Goal
  (Active Project) and skeleton rows; a failed Goals read shows an inline error "Couldn't load
  goals" with Try again inside the section, Create Goal stays (Active Project) and the rest of the
  page stays usable; an ended session redirects as the other gates do. _(GOAL-AC-42, C1, ADR-019,
  pattern 06)_
- **AC-6** Given the page at 320 px, then there is no horizontal page scroll, and every new string
  exists in `en` and `uk`. _(NFR-006, BR-032, Mobile release gate)_

## Out of scope

- Row actions, filters, sorting, Project column (ADR-018); aggregate Project progress (PRJ-AC-013,
  EPIC-02 §10).
- Any api change, BFF route, form or shared vectors: the list read of US-03-04-api is used as is.
- A non-UUID or foreign `[id]`: `requireProject` answers `notFound()`/`forbidden()` first, the
  section never renders (D-03-20 needs nothing more).
- D-03-11 (focus ring) is inherited by `ButtonLink`/`Link` with no change; D-03-18 progress and
  badges are reused as built.

## Design — web

### Route

- Path `/[locale]/projects/[id]`; `page.tsx` unchanged (not async, one `<Suspense>` with
  `ProjectDetailsFallback` around `ProjectDetailsGate`, pattern 06).
- `ProjectDetailsGate` calls `preloadGoals(...)` right after resolving `id`, before
  `await requireProject`, so both reads run together; the Project renders once it is read.
- `ProjectDetails` (sync) wraps the Goals part in its own `<Suspense>`: fallback =
  `ProjectGoalsSection` around `GoalTableFallback inProject`; child = `ProjectGoalsGate` (async
  Server Component). The page fallback keeps its second skeleton card as built.
- No new Next.js API or file convention: `<Suspense>` streaming and `next/link` as built (docs read:
  `apps/web/node_modules/next/dist/docs/01-app/02-guides/instant-navigation.md`, `streaming.md`); no
  `loading.tsx`, no `instant`, no `searchParams`.

### Components

`projects` imports `goals` only through `@/features/goals` (`index.ts`, pattern 08; the story Notes'
"server entry" is corrected, A1). `goals` imports nothing from `projects`: no cycle (D-03-04).

`features/goals` (changed; the Goals List renders as before and its specs stay green):

- `utils/preload-goals.ts` (new, `server-only`): `preloadGoals(filters: GoalListFilters): void`
  starts the cached `readGoals` of `require-goals.ts` (exported from there) without awaiting. The
  read never throws (it returns a `Result`), so an unused preload is harmless; `requireGoals`
  reuses the same cached call.
- `components/goal-table-frame.tsx`: prop `inProject?: boolean` → no `card data-table-card` (a
  `border-t border-border` wrapper instead), `aria-labelledby={PROJECT_GOALS_TITLE_ID}` instead of
  `PAGE_TITLE_ID`, no Project and Actions `th`; `columns` narrows to the keys it draws.
- `components/goal-table.tsx`: prop `inProject?: boolean` → no Project and Actions cells; the muted
  line under the Name is `lg:hidden` (not `xl:hidden`), holds Status (`lg:hidden`) and
  ` · <percent>` (`sm:hidden`) with no Project text (as `goals.js` `table({ inProject: true })`);
  `filters` becomes optional (unused then).
- `components/goal-table-fallback.tsx`: prop `inProject?: boolean` → frame in that mode, four cells
  per skeleton row (Name + muted line `lg:hidden`, Priority, Status `lg`, Progress `sm`); the sr-only
  `role="status"` "Loading…" stays.
- `components/goal-list-error.tsx`: prop `inline?: boolean` passed to `StateBlock`; strings
  unchanged (A2).
- `constants.ts`: `PROJECT_GOALS_TITLE_ID = 'goals-title'`.
- `index.ts` adds `GoalTable`, `GoalListError`, `requireGoals`, `preloadGoals`,
  `PROJECT_GOALS_TITLE_ID`.

`features/projects`:

- `components/project-details-gate.tsx` (changed): the `preloadGoals({ view: 'all', projectId: id })`
  call.
- `components/project-details.tsx` (changed): the inline Goals card becomes `<Suspense>` +
  `ProjectGoalsGate` (props `locale`, `projectId`, `isArchived`); the `Target` and `StateBlock`
  imports leave this file.
- `components/project-goals-gate.tsx` (new): `requireGoals(locale, { view: 'all', projectId })`;
  `null` → error; `[]` → `ProjectGoalsEmpty`; else `GoalTable inProject showArchivedBadge`. Session
  end redirects inside `requireGoals`.
- `components/project-goals-section.tsx` (new, UI only): props
  `{ locale, projectId, canCreate, layout: 'table' | 'block', children }`; renders
  `section[aria-labelledby=goals-title]`, `h2#goals-title.section-title`
  (`projects.details.goalsTitle`) and, when `canCreate`, the header `ButtonLink` outline Create Goal
  (`createGoalHref`). `'table'` = `card overflow-hidden p-0`, header
  `flex flex-wrap items-center justify-between gap-3 p-6 pb-4`; `'block'` = `card p-6`, title only.
- `components/project-goals-empty.tsx` (new): inline `StateBlock` (`Target`,
  `tone="bg-muted text-muted-foreground"`, as built), title + per-state text; Active adds the
  primary `ButtonLink` (Plus, `goals.list.create`) as `action`.
- `utils/create-goal-href.ts` (new): `createGoalHref(locale: Locale, projectId: string): string` →
  `/<locale>/goals/create?projectId=<encodeURIComponent(id)>`; unit-tested.

Section layout by state: loading and loaded = `'table'` with header Create Goal; error = `'table'`
with header Create Goal and `GoalListError inline` as body (it carries its own padding); empty =
`'block'`, no header action (the primary Create Goal is in the block).

Reused as built: `PriorityBadge`, `GoalStatusBadge`, `ProgressBar size="sm"`, `formatPercent`,
`ButtonLink`, `StateBlock`, `useRetryLoad` (via `GoalListError`), `requireProject`.

### Form

None.

### UI states

- Page loading: `ProjectDetailsFallback` as built.
- Goals loading (C1): details rendered; section title, Create Goal (Active only), four-column
  skeleton table (`aria-busy`, sr-only "Loading…").
- Loaded: table in API order; an archived Goal has the `badge-neutral` Archived badge
  (`goals.details.archived`) beside its name and its own Status.
- Empty Active: "No goals yet" + invitation + primary Create Goal. Empty Archived: "No goals yet" +
  "This project has no goals."; no action.
- Error: inline "Couldn't load goals" + text + Try again (`router.refresh()` in a transition,
  re-runs both reads); header Create Goal stays on an Active Project.
- Archived Project with Goals: same table, no Create Goal; Restore as built.
- Session ended: `redirectIfSessionEnded`, no data rendered.

### Design

- Mockup `docs/design/mockups/epic-03-goals/18-project-details.html` (Active with goals, Active
  without goals, Archived) and `goals.js` `table({ inProject: true })`. README → Projects (D-02-01):
  Create Goal `outline` in the header, primary in the empty block, absent when archived.
- Epic text overrides the mockup where it sorts rows (`sorted(goals)`): the web keeps API order
  (ADR-018).
- Columns: Name (`th scope="row"`, `link wrap-anywhere font-medium` in `data-table-tags` with the
  badge), Priority (`w-20 px-2 sm:w-24 sm:px-4`), Status (`hidden w-32 px-4 lg:table-cell`), Progress
  (`hidden w-24 px-4 sm:table-cell lg:w-36`; value always, bar `hidden lg:block`); percent via
  `formatPercent` (ADR-020).
- No new token, utility or class: `data-table*`, `card`, `section-title`, `state-block` exist;
  `table`, `tr`, `th`, `td` keep their display (README → Tables).

### Strings

Reused: `projects.details.goalsTitle`, `goals.list.create`, `goals.list.columns.*`,
`goals.list.loadError.title`, `goals.details.loadError.{text,retry}`,
`goals.details.{archived,statusActive,statusCompleted}`, `common.loading`.

Under `projects.details` (`en.json` and `uk.json` keep the same key set):

- `goalsEmptyTitle` kept: "No goals yet" / "Цілей ще немає".
- `goalsEmptyActiveText` new: "Create the first goal of this project." / "Створіть першу ціль
  цього проєкту."
- `goalsEmptyArchivedText` new: "This project has no goals." / "У цього проєкту немає цілей."
- `goalsEmptyText` removed (C2); `project-details.spec.tsx` (`goalsText`) is updated with it.

### BFF and data

- Read: `GET /api/v1/goals?view=all&projectId=<id>` through `lib/api/list-goals` (`listGoals`),
  every `nextCursor` followed to `null`; items are the Goal details shape with `project` (D-03-22,
  US-03-04-api spec). No BFF route, no TanStack Query (ADR-019, R6).
- Errors: `session_*` → `redirectIfSessionEnded`; any other failure (incl. `400 validation_failed`,
  5xx, network) → `null` → inline error with Try again (pattern 07: failures are values). A foreign
  or unknown id is `200` empty, unreachable here (`requireProject` first).
- Cache: per-request React `cache` keyed by primitives; preload and gate share one NestJS call; no
  shared cache. No token or cookie reaches the client; Try again carries no data.
- Freshness: Archive/Restore Project re-read via `router.refresh()` (`use-project-state.ts`, as
  built); after Create Goal the user navigates back, so the page is re-read.

### Accessibility

- Tab path: header Create Goal, each Name link in row order, Try again in the error block; no
  arrow-key handling, no `tabindex`.
- Table named by `aria-labelledby="goals-title"` (no caption, no new string, D-03-08); Archived and
  Status are text, not color (README → Badges).
- Skeleton: frame `aria-busy`, one sr-only `role="status"`.
- 320 px: Name wraps (`wrap-anywhere`); Status and Progress move under the Name below `lg`/`sm`;
  header wraps (`flex-wrap`). Widths count the sidebar (README → Mobile).

## Open points

- Planning: `GoalTableFrame` `columns` narrowing (union or `Pick`); only the unchanged Goals List
  render is required.
- `ProjectDetailsFallback` keeps a generic second card; the section fallback replaces it once the
  Project resolves.
- `preloadGoals` also fires for an id that later `notFound()`s (a non-UUID id gets a cached `400`);
  accepted instead of duplicating a UUID check in the web.
