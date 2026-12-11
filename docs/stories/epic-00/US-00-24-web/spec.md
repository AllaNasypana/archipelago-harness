---
artifact_type: specification
story: US-00-24-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-08T09:05:25Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-00/US-00-24-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-24-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-24-web/clarification.md, version: 1 }
feedback:
  - { at: 2026-12-08T09:04:36Z, from: SPEC_REVIEW, key: changes_required }
---

# US-00-24-web — Move the focus to the first filter after Clear filters

## Summary

On the Goals List, Clear filters (in the filter bar and in the "No archived goals" / "No goals
match these filters" block) removes itself and today leaves the focus nowhere. After it, the focus
lands on the Status select; when the destination has no bar ("No goals yet"), it lands on the page
title. The clear destination, Back/Forward, the visible UI and the strings do not change.

## Acceptance criteria

- **AC-1** Given the Goals List with a filter in the URL, when I activate Clear filters in the
  filter bar or in the empty block, with the keyboard or the pointer (a plain client navigation),
  then the URL becomes `/<locale>/goals` as today, the route does not scroll to the top
  (`scroll={false}`), and once it renders
  the focus is on the Status select trigger. _(D-03-48, D-04-15, NFR-005, GOAL-AC-18, C1)_
- **AC-2** Given the focus is on Status after clearing, then Tab goes Status → Project → Priority →
  the list (DOM order, Clear filters is gone), nothing else takes focus, and the landing adds no
  text or live region beyond the control's own accessible name. _(NFR-005)_
- **AC-3** Given Back/Forward after clearing, then the earlier filters return as today and this
  rule moves no focus: the mark is taken once and only for the cleared `href`. _(GOAL-AC-17,
  FR-017)_
- **AC-4** Given the Workspace has no Goal and the URL has a filter, when I activate Clear filters
  and the page shows "No goals yet" without a filter bar, then the focus moves to the page title.
  _(D-04-15, NFR-005)_

## Out of scope

- Runbook GL-6 (US-04-15-ops, D-04-11); promotion of the rule to pattern 04 and the design README
  (HUMAN_ACCEPTANCE).
- Moving the mechanism to `src/hooks/` and the Contributions filters (US-04-09-web, D-04-15).
- The clear destination, Back/Forward behavior, the view pills and select focus (unchanged).
- A modified click (new tab, Cmd/Ctrl, `isModifiedClick`): it does not leave the page, so no mark is set.
- Real-browser landing and Tab order: the keyboard pass (US-04-15-ops; pattern 12 "Keyboard rules").
- Quotes of `context.md` not listed here (FR-017, GOAL-AC-16, CON-AC-38, §5 Clear Filters) bind
  behavior that stays as it is.

## Design — web

| Section       | Content                                                                                                                                                                                                                                                                                                                                                    |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Route         | No route, layout or redirect change. `goals/(list)/page.tsx` keeps header, filter gate and empty gate each in `<Suspense>` (pattern 06). Link behavior cited: `next/dist/docs/01-app/03-api-reference/02-components/link.md` → `scroll` (`false` skips Next's own scroll). `Link`'s `onNavigate` is not used (it runs only in the App Router; `PillLink`). |
| Components    | See the table below.                                                                                                                                                                                                                                                                                                                                       |
| Form          | None.                                                                                                                                                                                                                                                                                                                                                      |
| UI states     | No new state. Both Clear links look as today (bar: `ghost` with the `X` icon, `sm:ml-auto`; block: `outline`). Landing: Status trigger shows `focus-ring` (`:focus-visible`, pattern 9a). Fallback: the `h1` (`tabIndex={-1}`) takes focus.                                                                                                                |
| Design        | Mockup `epic-03-goals/01-goals-list.html`: Filtered → Default, Empty · Archived / Empty · filtered, Empty · no goals. Corrections: none. No token or class added.                                                                                                                                                                                          |
| Strings       | None. The Status select keeps its sr-only label `goals.list.filters.statusLabel`; Clear keeps `goals.list.filters.clear`.                                                                                                                                                                                                                                  |
| BFF and data  | None: no BFF route, no api call, no session effect.                                                                                                                                                                                                                                                                                                        |
| Accessibility | WCAG 2.4.3: the focus does not fall to `body`. Plain `.focus()` (no `preventScroll`) so Status scrolls into view (D-04-15); Clear links use `scroll={false}` so the page does not jump. Keyboard: Enter on the link navigates and marks as the pointer does. No `tabindex` added.                                                                          |

### Mechanism

The existing mark (`markGoalFilterFocus` / `takeGoalFilterFocus`, module state `{ control, href }`)
is reused unchanged: Clear marks `{ control: 'status', href: clearHref }` from the link's
`onClick`, skipped when `isModifiedClick(event)` — the trigger `PillLink` uses for the view pills
(Enter on a link fires `click` too). `useGoalFilters`' effect on `[href]` already
takes the mark and focuses `[data-filter="status"]` inside the bar when the cleared `href`
renders. The bar stays mounted across the navigation as for the selects (so no `useGoalFilters`
change). A Back render finds no mark (taken once, cleared on every take) → AC-3.

For "No goals yet" there is no bar, so no effect takes the mark. `GoalListEmpty` (shown only when
the Workspace has no Goal) renders a client part whose hook, on mount, takes the mark for the cleared
`href` and, if one was set, calls `focusPageTitle()` (`src/lib/utils/focus-page-title.ts`, pattern
9a: the action removed its trigger). Opening `/goals` directly sets no mark, so nothing moves.

### Components (`features/goals/`, by file role, web-patterns §8)

| File                                                                          | Role      | Change                                                                                                                                                                                                                                                                                           |
| ----------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `components/goal-clear-filters-link.tsx` (+ spec)                             | component | New, `'use client'`. `GoalClearFiltersLink({ href, variant, className?, children })`: `ButtonLink` with `scroll={false}` and `onClick={(event) => !isModifiedClick(event) && markGoalFilterFocus({ control: 'status', href })}` (as `PillLink`). UI only; one trivial inline handler; no effect. |
| `components/goal-filter-bar.tsx` (+ spec)                                     | component | Replace its `ButtonLink` with `GoalClearFiltersLink` (`variant="ghost"`, `className="sm:ml-auto"`, the `X` icon and label as children).                                                                                                                                                          |
| `components/goal-list-filtered-empty.tsx` (+ spec)                            | component | Stays a server component (`getMessages`); the action becomes `GoalClearFiltersLink variant="outline"` with the server-resolved label as child (C1).                                                                                                                                              |
| `hooks/use-no-goals-yet-focus.ts` (+ spec)                                    | hook      | New. `useNoGoalsYetFocus(clearHref: string): void`: `useMountEffect` that calls `focusPageTitle()` when `takeGoalFilterFocus(clearHref)` returns a control. Effect lives here (pattern §8).                                                                                                      |
| `components/goal-list-empty-focus.tsx` (+ spec)                               | component | New, `'use client'`. `GoalListEmptyFocus({ clearHref })`: one call `useNoGoalsYetFocus(clearHref)`, renders `null`. No effect in the file.                                                                                                                                                       |
| `components/goal-list-empty.tsx` (+ spec)                                     | component | Render `<GoalListEmptyFocus clearHref={goalListHref(locale, { view: 'active' })} />` beside the `StateBlock`; stays a server component.                                                                                                                                                          |
| `hooks/use-goal-filters.ts`, `utils/pending-goal-filter-focus.ts`, `types.ts` | -         | No change (the `status` control and `href` match already exist). `clearHref` stays the single source of the destination; `goal-list-empty-gate.tsx` already builds the same href for the block.                                                                                                  |

Reused primitives: `ButtonLink`, `StateBlock`, `useMountEffect` (`src/hooks`), `focusPageTitle`, `isModifiedClick` (`src/lib/utils`).

## Tests (ADR-001, pattern 12; roles and accessible names, not classes)

| AC      | Spec                                                                                                                                                                                                                                                                                                                                     |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1    | `goal-clear-filters-link.spec`: link by role/name has `href`; a plain `click` (pointer, or Enter) marks `{ status, href }` (take returns `status` for that href only); a Cmd/Ctrl/Shift click marks nothing; `scroll={false}` reaches `Link` (mocked `next/link` receives `scroll: false`). Bar spec: the bar's Clear marks on click.    |
| AC-1    | `goal-list-filtered-empty.spec`: archived and filtered blocks render the Clear link by name that marks on a plain click; no link when `clearHref` is null.                                                                                                                                                                               |
| AC-1, 3 | `use-goal-filters.spec`: with a `status` mark for the new `href`, the bar's Status trigger gets focus once; a re-render for another `href` (Back) focuses nothing and the mark is gone.                                                                                                                                                  |
| AC-2    | `goal-filter-bar.spec`: after the landing, Tab order of the remaining controls is Status, Project, Priority (no Clear link); no extra `role="status"`/`alert`.                                                                                                                                                                           |
| AC-4    | `use-no-goals-yet-focus.spec` (`renderHook`): with a mark for `clearHref`, mount focuses the title element (`PAGE_TITLE_ID`); without one, or a mark for another `href`, nothing is focused. `goal-list-empty-focus.spec`: renders nothing, calls the hook. `goal-list-empty.spec`: it renders the part. Ordering spec: see Open points. |

AC-1, 2 and 4 real-browser landing: keyboard pass (US-04-15-ops), no manual check added here.

## Open points

- Ordering at "No goals yet": the bar should unmount in the commit that changes `href` (the
  navigation is a transition; `GoalFilterGate` returns `null`), so its effect never takes the mark
  before `useNoGoalsYetFocus`. Planning proves it with a spec of the filtered → No-goals-yet
  transition (bar mounted with a mark set, then the gate's `null` plus the empty part), not only by
  reading the code. If the bar's effect can take it first, the fallback holds in either order: the
  util also keeps the last taken target (`lastGoalFilterFocus()`), and the hook lands on the title
  when its take is `null` but focus is on `body` and the last taken target is `status` for
  `clearHref` (no new decision; `utils/pending-goal-filter-focus.ts` then changes).
- `useNoGoalsYetFocus` mounts only after the list's empty first page loads (`GoalListEmptyWhen`);
  the mark waits for it (module state) and is cleared by any other take, so a stale mark is harmless.
- US-04-09-web moves the mark and these two parts to `src/hooks/` when it becomes the second user
  (D-04-15).

## Feedback addressed

| Finding | Change                                                                                                                                                                |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1      | Clear marks from `onClick` skipped by `isModifiedClick`, as `PillLink`; Mechanism, Route, component row, AC-1 tests and the modified-click Out-of-scope line aligned. |
| F2      | Effect moved to `hooks/use-no-goals-yet-focus.ts`; `GoalListEmptyFocus` makes one hook call and renders `null`; AC-4 test row moved to the hook spec.                 |
| F3      | Open point kept with a fallback that holds in either order and a transition spec asked of planning.                                                                   |
| F4      | AC-1 says the route does not scroll to the top (`scroll={false}`); the test asserts `scroll={false}` reaches `Link`.                                                  |
