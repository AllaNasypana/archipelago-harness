---
artifact_type: implementation_plan
story: US-03-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-03T17:44:41Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-03/US-03-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-05-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-05-web/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-05-web/spec-review.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-04-api/spec.md, version: 1 }
---

## Approach

Copy the Projects List shape: a server gate list (ADR-019) fed by one Zod schema that the server parts and the client hook both parse. The page passes unawaited `searchParams` to three Suspense parts. Pure helpers (`normalizeGoalFilters`, `goalListHref`, `hasGoalFilters`, `goalListEmptyKind`) carry all branching so the components stay thin. Reads are `cache`d on primitives, so the list gate, filter gate and Create action share one request per render. The only new shared pieces are `PillLink` (second use, pattern 09) and a one-prop opt-out on `Select`. The focus mark follows the `pending-locale-focus` precedent. No api, BFF or TanStack change.

Paths below are under `apps/web/src/`; `G` = `features/goals`, `P` = `features/projects`. Specs sit beside their file.

## Changes

| # | File (create / modify) | What and why | AC |
| - | ---------------------- | ------------ | -- |
| 1 | `G/constants.ts` (modify) | Add `GOAL_VIEWS = ['active','archived','all']`, `GOAL_STATUS_FILTERS = ['active','completed']`, `GOAL_PRIORITY_FILTERS = ['1','2','3']` (`as const`). | 2,3,4 |
| 2 | `G/types.ts` (modify) | Add `GoalView`, `GoalListFilters { view; status?; projectId?; priority? }`, `ViewPill { value: GoalView; href; selected }`, `ProjectFilterOption { id; name; archived }`, `GoalFilterControl = 'view'\|'status'\|'projectId'\|'priority'`. | all |
| 3 | `G/schemas/goal-list-filter-schema.ts` (create) | `goalListFilterSchema` per spec table (every field `.catch`; `projectId` `z.uuid()` then `.transform` lower-case, `.optional().catch(undefined)`). | 3,4 |
| 4 | `G/utils/normalize-goal-filters.ts` (create) | `normalizeGoalFilters(parsed, projects: ProjectFilterOption[] \| null): GoalListFilters`; keeps `projectId` only if some option id matches lower-cased, returns the option's id; `null` projects drops it; absent = `undefined`. | 4 |
| 5 | `G/utils/goal-list-href.ts` (create) | `goalListHref(locale, filters): string`; `hasGoalFilters(filters): boolean` (`view !== 'active'` or any other key). | 2,4 |
| 6 | `G/utils/goal-list-empty-kind.ts` (create) | `goalListEmptyKind(filters): 'archived'\|'filtered'\|'default'`. | 5 |
| 7 | `lib/api/list-goals.ts` (modify) | `listGoals(query: { view; status?; projectId?; priority? })`: builds `URLSearchParams` from known keys only (priority `1`-`3` → `P1`-`P3`), cursor kept; new `hasAnyGoal(): Promise<Result<boolean>>` = one `view=all&limit=1` request via `readPage` (shared URL-building helper, no duplicated fetch). | 2,5 |
| 8 | `G/utils/require-goals.ts` (modify) | `requireGoals(locale, filters: GoalListFilters)`; module `cache` wraps `(view, status, projectId, priority) => listGoals(...)` on primitives (`undefined` kept as a stable primitive). | 2,5 |
| 9 | `G/utils/require-all-projects.ts` (create) | `requireAllProjects(locale): Promise<ProjectFilterOption[] \| null>`; `cache(listProjects)` with `'all'`; maps `status === 'archived'` → `archived`; `session_*` → `redirectIfSessionEnded`. | 1,4 |
| 10 | `G/utils/require-has-any-goal.ts` (create) | `requireHasAnyGoal(locale): Promise<boolean \| null>`; `cache(hasAnyGoal)`; `session_*` redirects. | 5 |
| 11 | `G/utils/require-goal-list-filters.ts` (create) | `requireGoalListFilters(locale, searchParams): Promise<{ filters; projects: ProjectFilterOption[] \| null }>`: parse awaited `searchParams`, `requireAllProjects`, normalize. | 2-4 |
| 12 | `G/utils/require-no-goals-yet.ts` (create) | `requireNoGoalsYet(locale, filters): Promise<boolean \| null>` as spec: filters → `false` (no read); default read rows → `false`; empty → `!requireHasAnyGoal`; failure `null`. | 5 |
| 13 | `G/utils/pending-goal-filter-focus.ts` (create) | Module mark: `markGoalFilterFocus({ control, href })`, `takeGoalFilterFocus(href): GoalFilterControl \| null` (always clears; control only when href matches). | 1 |
| 14 | `components/ui/pill-link.tsx` (create) | `PillLink({ href, selected, onNavigate?, children, ...data attrs })`: `Link` with `aria-current`, the pill class string moved from `project-status-filter.tsx`; `onNavigate` per `link.md`. | 1 |
| 15 | `P/components/project-status-filter.tsx` (modify) | Render pills through `PillLink`; behaviour unchanged. | 1 |
| 16 | `components/ui/select.tsx` (modify) | Add prop `plainEmpty?: boolean`: the `has-[option[value=""]:checked]:text-muted-foreground` class applies only when it is false (no `!important`, no copied string). | 1 |
| 17 | `G/hooks/use-goal-filters.ts` (create) | `useGoalFilters(projects): { filters; pills; ids; rootRef; clearHref; handleSelect(name, value); handlePillNavigate(href) }` per spec. `handleSelect`: next state → re-parse → `markGoalFilterFocus` → `startTransition(() => router.push(href, { scroll: false }))` (pattern 04 asks `startTransition`; F9). `handlePillNavigate`: no mark when `href` equals the bar's current `goalListHref` (F10). Effect keyed on the current href takes the mark and focuses `[data-filter]` in `rootRef`. | 1-4 |
| 18 | `G/components/goal-filter-bar.tsx` (create) | Client: `GoalFilterBar({ projects })`; `<nav>` of `PillLink`s, three `Select plainEmpty` with `sr-only` `Label`, Clear `ButtonLink` ghost + `X`. Copy from `useI18n`. | 1,4 |
| 19 | `G/components/goal-filter-fallback.tsx` (create) | `GoalFilterFallback()`: skeleton pills and selects, `aria-hidden`. | 5 |
| 20 | `G/components/goal-filter-gate.tsx` (create) | Async server `GoalFilterGate({ locale, searchParams })`: `requireGoalListFilters`; `requireNoGoalsYet === true` → `null`; else `GoalFilterBar`. | 5 |
| 21 | `G/components/goal-list-filtered-empty.tsx` (create) | `GoalListFilteredEmpty({ locale, kind, clearHref })` `StateBlock` + outline Clear `ButtonLink`. | 5 |
| 22 | `G/components/goal-table.tsx` (modify) | Prop `showArchivedBadge`; archived Goal: name cell `.data-table-tags` + `badge badge-neutral` `details.archived`; Status, Progress kept. | 5 |
| 23 | `G/components/goal-list-gate.tsx` (modify) | `{ locale, searchParams }`; state table of spec "UI states". | 2,4,5 |
| 24 | `G/components/goal-list-create-action.tsx` (modify) | `{ locale, searchParams }`; hidden only when `requireNoGoalsYet === true`. | 5 |
| 25 | `G/index.ts` (modify) | Also export `GoalFilterGate`, `GoalFilterFallback`. | - |
| 26 | `features/i18n/messages/{en,uk}.json` (modify) | New `goals.list` keys from spec "Strings", both files. | 1,5 |
| 27 | `app/[locale]/(protected)/goals/page.tsx` (modify) | Take `searchParams`, pass unawaited to `GoalListCreateAction`, `GoalFilterGate` (own `Suspense`, fallback `GoalFilterFallback`), `GoalListGate`. | 2,3 |

Tests are written by TEST_FIRST (matrix below); files 1-27 carry no test code here.

## Impact

- `requireGoals`, `GoalListGate`, `GoalListCreateAction`, `listGoals` change signature; their callers are only the goals page (`grep` before editing; Project Details uses its own read). Existing specs of these, `goal-table.spec`, `select.spec`, `project-status-filter.spec` and `goals/page.spec` are updated, not weakened.
- Forms keep the muted `Select` (prop default); Projects List looks and behaves as before (regression spec).
- No change to `packages/api-client`, BFF routes, `docs/`, or the Create Goal flow. `GoalListEmpty` unchanged.
- Loading row (F7): `GoalFilterGate` does at most Projects + (no filters only) the default Goals read, both shared with the list gate through `cache`, so it never waits longer than the list. If its fallback still shows on every change, REVIEW lists it under "For the human".
- Mark safety: stale marks are cleared by `takeGoalFilterFocus` on the next effect; a pill click on the current href sets none (F10).

## Migration

None (no Prisma, no `bff` schema).

## Decisions

- **URL change from a select**: `router.push(href, { scroll: false })` inside `startTransition` (one history entry; Q1 answer; `next/dist/docs/01-app/03-api-reference/04-functions/use-router.md`, pattern 04). Pills and Clear are `Link`s (`01-app/01-getting-started/04-linking-and-navigating.md`).
- **Pill focus mark**: `PillLink onNavigate` (`01-app/03-api-reference/02-components/link.md`); pill remounts are avoided because the bar lives outside the list Suspense.
- **`searchParams`**: unawaited in `page.tsx`, awaited inside the Suspense parts (`03-file-conventions/page.md`, pattern 06). `useSearchParams` sits under the filter Suspense (`04-functions/use-search-params.md`).
- **Hidden bars**: `<Activity>` preserves state, effects of a hidden bar do not run (`02-guides/preserving-ui-state.md`); `useId` labels and a `rootRef`-scoped lookup keep two instances apart. No `restoreFocus`.
- **`Select` opt-out**: prop `plainEmpty` (chosen over a className override, which cannot beat the `has-` variant without `!important`, and over a second component, which would copy the surface).
- **Hook split**: one hook (`useGoalFilters`) for the bar; pure logic stays in `utils/` (pattern 08). No new dependency, no ADR needed (ADR-005, 013, 018, 019 apply as is).
- **Mark module**: a module variable as `pending-locale-focus.ts` (browser only; tests reset it via `takeGoalFilterFocus`).

## AC → test matrix

| AC | Test level | Test file | Cases (incl. boundaries) |
| -- | ---------- | --------- | ------------------------ |
| 3,4 | unit | `G/schemas/goal-list-filter-schema.spec.ts` | valid combo; no params → `active`; unknown view/status; priority `0`,`4`,`P1`,`""`; non-UUID; upper-case UUID → lower-cased; repeated key (array) → default; extra keys ignored |
| 4 | unit | `G/utils/normalize-goal-filters.spec.ts` | match; upper-case match returns option id; no match drops only `projectId`; `null` projects; other filters kept |
| 2,4 | unit | `G/utils/goal-list-href.spec.ts` | default → `/en/goals`; `view` omitted for active; each key; all four; order; `hasGoalFilters` default false, `view=all` true, each filter true |
| 5 | unit | `G/utils/goal-list-empty-kind.spec.ts` | archived alone; archived + status → filtered; all alone → filtered; status alone; default |
| 2,5 | unit (node) | `lib/api/list-goals.spec.ts` | no filters → only `view`; each filter sent; priority `2` → `P2`; cursor kept across pages; unknown key never sent; `hasAnyGoal` `limit=1&view=all` true / false; `401 session_*`; other failure → `unexpected`; never throws |
| 2,5 | unit (node) | `G/utils/require-goals.spec.ts` | one read for equal filters; priority mapped; `null` on failure; redirect on `session_*` |
| 1,4 | unit (node) | `G/utils/require-all-projects.spec.ts` | options in API order with `archived`; failure → `null`; `session_*` redirects; `'all'` requested |
| 5 | unit (node) | `G/utils/require-has-any-goal.spec.ts` | true / false / `null`; redirect |
| 2-4 | unit (node) | `G/utils/require-goal-list-filters.spec.ts` | parse+normalize; failed Projects drops `projectId`; repeated key |
| 5 | unit (node) | `G/utils/require-no-goals-yet.spec.ts` | filtered → no Goals read; default with rows → no `hasAnyGoal`; empty + none → `true`; empty + some → `false`; either failure → `null` |
| 1 | unit | `G/utils/pending-goal-filter-focus.spec.ts` | mark/take match; other href → `null` and cleared; second take `null` |
| 1-4 | hook | `G/hooks/use-goal-filters.spec.tsx` | pills selected from URL; hrefs keep other filters; select → `push(href, { scroll: false })` once; `""` removes a filter; invalid URL value ignored, URL untouched; `clearHref` null at default / set otherwise (`?view=active` and junk → null); pill click on current href sets no mark; ids differ per instance |
| 1,4 | component | `G/components/goal-filter-bar.spec.tsx` | nav name; `aria-current`; three labelled selects (`toHaveAccessibleName`); archived Project "(archived)"; "All …" not muted (`plainEmpty`); Clear href `/en/goals`; select change → push; **two-instance spec**: hidden `<Activity mode="hidden">` bar A first, visible B; names `within(B)`; mark for B's href focuses B's select/pill; other href focuses nothing |
| 5 | component | `G/components/goal-filter-gate.spec.tsx` | bar with options; `null` only for "No goals yet"; failed Projects → bar with no options |
| 5 | component | `G/components/goal-filter-fallback.spec.tsx` | `aria-hidden` skeleton |
| 5 | component | `G/components/goal-list-filtered-empty.spec.tsx` | archived/filtered copy (en, uk); Clear present only with `clearHref` |
| 2,4,5 | component | `G/components/goal-list-gate.spec.tsx` | rows → table, badge flag only for `view=all`; failed Goals / Projects → Error; empty archived → "No archived goals"; empty filtered, `view=all` alone → filtered + Clear; zero Goals with `?view=archived` → archived; default empty + none → "No goals yet"; default empty + some → filtered without Clear; second-read failure → Error; default with rows → no second read |
| 5 | component | `G/components/goal-list-create-action.spec.tsx` | hidden only on `true`; shown on `false`, `null`, filtered |
| 5 | component | `G/components/goal-table.spec.tsx` | badge shown with flag + archived; none without; Status and Progress kept; Project "(archived)" kept |
| 1 | component | `components/ui/pill-link.spec.tsx` | `aria-current` only when selected; `onNavigate` called; data attrs forwarded |
| 1 | component | `components/ui/select.spec.tsx` | default mutes on `""`; `plainEmpty` does not |
| 1 | component | `P/components/project-status-filter.spec.tsx` | regression: pills, `aria-current`, hrefs unchanged |
| 2,3 | component | `app/[locale]/(protected)/goals/page.spec.tsx` | `searchParams` passed unawaited to three parts |
| 1,5 | unit | `features/i18n/utils/messages.spec.ts` | new keys exist in `en` and `uk` (existing parity check) |
| 1 | manual | `tests.md` row **M1** | Chrome, Safari, Firefox: each select and a pill by keyboard keep focus after change; Back/Forward steps through filters; evidence: note per browser (O-1) |
| 5 | manual | `tests.md` row **M2** | `/goals` at 320 px in Filtered, All, Archived-empty, filtered-empty: no horizontal scroll (NFR-006); evidence: screenshots (F8) |

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then `pnpm --filter @archipelago/web typecheck`, `lint`, `test`; `pnpm format:check`.
- `pnpm --filter @archipelago/web build` (route stays dynamic under `cacheComponents`, no prerender error from `searchParams`).
- Manual M1, M2 above.
