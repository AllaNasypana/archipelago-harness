---
artifact_type: implementation_plan
story: US-00-24-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-08T09:08:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-24-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-24-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-24-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-24-web/spec-review.md, version: 2 }
---

# US-00-24-web — Plan

## Approach

Reuse the existing focus mark (`markGoalFilterFocus` / `takeGoalFilterFocus`) and the `[href]` effect of
`useGoalFilters`, which already focuses `[data-filter="status"]`. One new client link, `GoalClearFiltersLink`,
replaces both Clear `ButtonLink`s; its `onClick` marks `{ status, clearHref }` unless `isModifiedClick`
(as `PillLink`), and it passes `scroll={false}`. For "No goals yet", where no bar exists, a hook
`useNoGoalsYetFocus` takes the same mark on mount and calls `focusPageTitle()`; a render-null client part
carries the hook into the server component `GoalListEmpty`. No change to `useGoalFilters`, the util or
`types.ts`, unless the transition spec (Decisions) shows the bar takes the mark first. Simplest because
nothing new is stored and no string, route or BFF is touched.

## Changes

| #   | File (create / modify)                                                                              | What and why                                                                                                                                                                                                                                                                   | AC         |
| --- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- |
| 1   | `features/goals/components/goal-clear-filters-link.tsx` (create)                                    | `'use client'`. `GoalClearFiltersLink({ href, variant, className, children }: { href: string; variant: 'ghost' \| 'outline'; className?: string; children: ReactNode }): JSX.Element`. `ButtonLink` with `scroll={false}`; `onClick` marks unless `isModifiedClick`.           | AC-1       |
| 2   | `features/goals/components/goal-filter-bar.tsx` (modify)                                            | Swap the Clear `ButtonLink` for `GoalClearFiltersLink variant="ghost" className="sm:ml-auto"`; same `X` icon and label. Drop the now unused `ButtonLink` import.                                                                                                               | AC-1, AC-2 |
| 3   | `features/goals/components/goal-list-filtered-empty.tsx` (modify)                                   | Action becomes `GoalClearFiltersLink variant="outline"`; stays a server component (a client child with server-resolved label, spec C1). Drop the `ButtonLink` import.                                                                                                          | AC-1       |
| 4   | `features/goals/hooks/use-no-goals-yet-focus.ts` (create)                                           | `useNoGoalsYetFocus(clearHref: string): void`: `useMountEffect` calling `focusPageTitle()` when `takeGoalFilterFocus(clearHref)` returns non-null.                                                                                                                             | AC-4, AC-3 |
| 5   | `features/goals/components/goal-list-empty-focus.tsx` (create)                                      | `'use client'`. `GoalListEmptyFocus({ clearHref }: { clearHref: string }): null`; one hook call, no effect.                                                                                                                                                                    | AC-4       |
| 6   | `features/goals/components/goal-list-empty.tsx` (modify)                                            | Render `<GoalListEmptyFocus clearHref={goalListHref(locale, { view: 'active' })} />` beside the `StateBlock` (fragment); stays a server component.                                                                                                                             | AC-4       |
| 7   | `features/goals/utils/pending-goal-filter-focus.ts` (modify, **only if** the transition spec fails) | Fallback of spec Open points: keep the last taken target, `lastGoalFilterFocus(): GoalFilterFocusTarget \| null`; hook #4 then also lands on the title when its take is `null`, focus is on `body` and the last target is `status` for `clearHref`. Not planned unless needed. | AC-4       |

No change: `use-goal-filters.ts`, `types.ts` (the `status` control and `href` already exist), `goal-list-empty-gate.tsx`
(already passes the same clear `href`), `index.ts` (nothing new is exported past the feature).

## Impact

- Existing specs keep their expectations. `goal-filter-bar.spec` and `goal-list-filtered-empty.spec` query the
  Clear link by role/name and `href`; both still hold. `goal-list-empty.spec` renders `GoalListEmpty` in jsdom:
  the added `GoalListEmptyFocus` mounts, takes no mark and focuses nothing (setup unchanged, no `update` row).
  A mark left by an earlier case is cleared by the specs' own `takeGoalFilterFocus` (as `use-goal-filters.spec`).
- Visible UI, strings, the clear destination (`/<locale>/goals`) and Back/Forward are unchanged.
- The `Link` click handler order: `onClick` marks, then Next navigates; a modified click marks nothing.
- US-04-09-web moves the mark and these parts to `src/hooks/` (D-04-15); not done here.

## Patterns

| §   | Topic          | How the plan follows it (Changes #)                                                                                                                                                            |
| --- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | React Compiler | No `useMemo`/`useCallback`; the only effect is `useMountEffect` in a hook (#4).                                                                                                                |
| 04  | URL filters    | Clear stays a `Link` to the pure-function `href`; the focus mark is the pattern's existing "focus stays on the control after navigation" (#1, #4). `scroll={false}` as the selects' push (#1). |
| 06  | Suspense       | Page keeps header, filter gate and empty gate each in `<Suspense>`; no change (#2, #3, #6).                                                                                                    |
| 08  | File roles     | #1, #5 components: UI only, one inline handler / one hook call; #4 hook owns the effect; no type outside `types.ts`; no logic in the page.                                                     |
| 09  | Styles         | No new class set: `ButtonLink` variants (`ghost`/`outline`) and `sm:ml-auto` move with the element (#2, #3).                                                                                   |
| 09a | Interactive    | Action removed its trigger: Status trigger takes `focus-ring`; fallback `focusPageTitle()`, not a feature copy (#4). No `tabindex` added.                                                      |
| 12  | Tests          | Roles and names, no classes; jsdom proves the focus move, real landing and the Tab step into the list go to the keyboard pass (US-04-15-ops).                                                  |

## Migration

None.

## Decisions

- **Reuse the mark, not a new store or a `Link` `onNavigate`.** `onNavigate` runs only in the App Router and not on modified
  clicks; `PillLink` already chose `onClick` + `isModifiedClick` for this. `link.md` → `scroll`
  (`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/02-components/link.md`): `scroll={false}` skips Next's own scroll;
  `.focus()` stays plain so Status scrolls into view (D-04-15).
- **Stay in `features/goals`** (D-04-15, `apps/web/AGENTS.md`: shared code moves after a second feature needs it).
- **Ordering at "No goals yet" (spec F5): proved, not assumed.** TEST_FIRST writes a transition spec first
  (`goal-clear-no-goals-yet.spec.tsx`): render the bar with a `status` mark for `/en/goals` while the URL has a filter, then
  re-render with the gate's `null` plus `GoalListEmptyFocus` and the URL without filter. It must not rely on the bar
  "staying mounted". If it shows the bar's `[href]` effect can take the mark before the hook, IMPLEMENTATION adds #7 (and its
  spec case) and records why; otherwise #7 is not touched. jsdom cannot prove the real RSC commit order: the keyboard pass
  covers it.
- No library, Next.js file convention or flag is added; no ADR needed.

## AC → test matrix

| AC         | Test level | Test file                                                                 | Cases                                                                                                                                                                                                                  |
| ---------- | ---------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1       | component  | `features/goals/components/goal-clear-filters-link.spec.tsx`              | link by role/name has `href`; plain click marks `{status, href}` (take returns `status` for that href only); Enter marks; Cmd / Ctrl / Shift / middle click marks nothing; mocked `next/link` receives `scroll: false` |
| AC-1       | component  | `features/goals/components/goal-filter-bar.spec.tsx` (add cases)          | bar's Clear marks `status` for `/<locale>/goals` on click; modified click marks nothing                                                                                                                                |
| AC-1       | component  | `features/goals/components/goal-list-filtered-empty.spec.tsx` (add cases) | archived and filtered blocks: Clear link marks on plain click; `clearHref` null → no link, no mark                                                                                                                     |
| AC-1, 3    | hook       | `features/goals/hooks/use-goal-filters.spec.tsx` (add cases)              | mark `status` for the new `href` → Status trigger focused once; re-render for another `href` (Back) focuses nothing and the mark is gone                                                                               |
| AC-2       | component  | `features/goals/components/goal-filter-bar.spec.tsx` (add case)           | after landing, Tab: Status → Project → Priority, no Clear link; no extra `role="status"` / `alert`. Tab from the bar into the list: keyboard pass (US-04-15-ops), not jsdom (F6)                                       |
| AC-4, 3    | hook       | `features/goals/hooks/use-no-goals-yet-focus.spec.tsx`                    | mark for `clearHref` → title (`PAGE_TITLE_ID`) focused on mount; no mark → nothing; mark for another `href` → nothing; mark taken once (second mount focuses nothing)                                                  |
| AC-4       | component  | `features/goals/components/goal-list-empty-focus.spec.tsx`                | renders nothing; calls the hook with `clearHref`                                                                                                                                                                       |
| AC-4       | component  | `features/goals/components/goal-list-empty.spec.tsx` (add case)           | renders the focus part with the `/<locale>/goals` href; existing cases unchanged                                                                                                                                       |
| AC-4       | component  | `features/goals/components/goal-clear-no-goals-yet.spec.tsx`              | filtered bar with a mark → bar gone (`null`) + `GoalListEmptyFocus`: title focused, bar did not take the mark first (F5)                                                                                               |
| AC-1, 2, 4 | manual     | keyboard pass, US-04-15-ops (recorded there, not here)                    | real-browser landing on Status / title, Tab order into the list; no manual row added to `tests.md`                                                                                                                     |

## Checks

`pnpm --filter @archipelago/web prisma:generate`, then `pnpm --filter @archipelago/web lint`, `typecheck`, `test`, `build`;
`pnpm format:check`. Targeted: `pnpm --filter @archipelago/web exec vitest run src/features/goals`.
