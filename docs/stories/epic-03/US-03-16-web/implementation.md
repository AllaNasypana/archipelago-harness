---
artifact_type: implementation_report
story: US-03-16-web
layer: web
version: 5
status: APPROVED
updated_at: 2026-12-07T14:00:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-03/US-03-16-web/story.md, version: 4 }
  - { path: docs/stories/epic-03/US-03-16-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-16-web/spec.md, version: 4 }
  - { path: docs/stories/epic-03/US-03-16-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-16-web/tests.md, version: 4 }
---

# US-03-16-web — Implementation

Paths under `apps/web/src/`; `g/` = `features/goals/`. (#) = row of `plan.md` → Changes.

## Changes

File (#) — change — AC

- `g/utils/goal-list-key-filters.ts`, `goal-list-query.ts`, `parse-goal-list-query.ts`,
  `to-goal-list-item.ts`, `session-clear-path.ts`, `focus-row-link.ts` (#3-#6e) — stubs filled — 1-5
- `g/utils/goal-list-href.ts` (#6a) — `goalListSearchParams`; `goalListHref` uses it — 3
- `g/utils/normalize-goal-filters.ts` (#6b), `require-goal-list-filters.ts` (#6f),
  `require-no-goals-yet.ts` (#6g) — `Pick<…,'id'>` projects; returns `parsed`; one `hasAnyGoal`, no
  `requireGoals` (D-03-43) — 3, 6
- `g/requests/get-goal-list-page.ts` (#7) — one GET, light shape check, `session_ended` via
  `redirectIfEnded` on 401 only, never rejects — 2, 4, 5, 8
- `g/hooks/use-session-clear-redirect.ts` (#8) — `disarm()` then
  `location.replace(sessionClearPath(...))` (D-03-41) — 5
- `g/hooks/use-goal-list.ts` (#9) — `useInfiniteQuery` + `keepPreviousData`; views, Load More
  state, retry, focus plan (see Focus) — 1-5, 8
- `g/hooks/use-goal-list-empty-when.ts` (#10) — same options, `enabled: false` — 3, 6
- `providers/query-provider.tsx` (#11) — `QUERY_DEFAULTS` `retry: false`,
  `refetchOnWindowFocus: false` (D-03-42) — 4, 8
- `g/components/goal-list-empty-gate.tsx`, `goal-list-empty-when.tsx` (#12, #13) — server slot for
  the parsed filters; client wrapper — 3, 6
- `g/components/goal-list-load-more.tsx`, `goal-list.tsx` (#14, #15) — `outline` `Button keepFocus`,
  alert line; list shell — 1-6, 8
- `g/components/goal-table.tsx`, `goal-table-frame.tsx`, `goal-list-error.tsx` (#16-#18) — `dimmed`
  (`opacity-60`, `aria-busy`); caller `retry` — 3, 6, 8
- `g/components/goal-list-gate.tsx` + spec (#19) — deleted — 6
- `g/index.ts`, `server.ts` (#20, #21) — − `GoalListGate`; + `parseGoalListQuery`,
  `normalizeGoalFilters`, `toGoalListItem`
- `g/hooks/use-goal-state.ts`, `use-create-goal-form.ts`, `use-edit-goal-form.ts`;
  `features/projects/hooks/use-edit-project-form.ts`, `use-project-state.ts` (#22, #23) —
  `onSettled` invalidates `GOAL_LIST_QUERY_KEY` unless `session_ended` — 7
- `features/i18n/messages/en.json`, `uk.json` (#24) — `goals.list.loadMore.label`, `.failed` — 2, 4, 6
- `app/[locale]/(protected)/goals/(list)/page.tsx`, `layout.tsx` (#25, #26; old `goals/page.tsx`
  removed) — page: header, filter row, empty slot; layout: children + `Suspense(GoalTableFallback)`
  + `GoalList` — 1, 3, 6
- `app/api/goals/route.ts` (#27) — `GET`: parse, Projects read only with `projectId`,
  `listGoalPage`, narrowed 200 + `no-store`; `bffErrorResponse`, never `endSession` — 1-5
- `lib/api/list-goals.ts` (#28) — `listGoalPage` (`limit=50`, cursor, `fields: ['cursor']`) — 1, 2, 4

## Focus and `session_ended` (per HUMAN_PLAN_APPROVAL 2026-12-07)

- F1 (review, fixed in `use-goal-list.ts`): `onActivate` records a plan only when
  `document.activeElement` is the Load More button (`isLoadMoreControl`: an `HTMLButtonElement` in
  the list root, outside the table), so a focused row link never starts a plan. A document
  `focusin` listener marks the plan moved if another element takes focus while loading. After the
  load, focus goes to the first new row link only if no page remains, the plan was not moved and
  the key is unchanged. Removing the focused button fires no `focusin`, so removal never cancels.
- F5 (review, fixed in `use-goal-list.ts`): focus dropping to the body fires no `focusin`, so the
  plan also listens for `focusout` on the button. `stop()` removes both listeners.
- F7 (review, fixed in `use-goal-list.ts`): Chrome fires `focusout` on the focused Load More while it
  is still connected as it leaves the DOM, so the connected check at event time marked it moved.
  `onFocusOut` now defers the decision with `queueMicrotask`: the plan is moved only if the target
  is still connected after the removal settles (a real Tab away leaves it connected).
- `session_ended`: first page — view stays `loading` (never `error`/`none`); next page — control
  stays `pending`, never `failed`; refetch — rows stay.

## Deviations from the plan

- `hasNextPage` replaced by `last page nextCursor !== null`: TanStack computes `hasNextPage` from
  real data, not placeholder rows, so Load More would vanish (not `blocked`) on a filter change
  (AC-2, AC-3).
- `GoalListEmptyGate` keeps its branching inline (no helper in the component file, pattern 8).
- `GoalListFocusPlan` lives in `types.ts` (pattern 8). `useGoalList` keeps `isRetrying` state so the
  first-rows Error keeps its busy Try again during a first-page retry (query status returns to
  `pending`).
- `requireGoalListFilters` returns `parsed` required (stub: optional); see Test repairs.

## Green run

Environment: `pnpm db:up` running; `prisma:generate` done by TEST_FIRST.

| Command                                                         | Exit | Result                                     |
| --------------------------------------------------------------- | ---- | ------------------------------------------ |
| `pnpm --filter @archipelago/web typecheck`                      | 0    | clean                                      |
| `pnpm --filter @archipelago/web lint`                           | 0    | 0 errors, 3 pre-existing warnings (a)      |
| `pnpm --filter @archipelago/web test`                           | 0    | 403 files, 6890 passed, 0 failed (was 220 red) |
| `pnpm --filter @archipelago/web test:int`                       | 0    | 14 files, 280 passed                       |
| same with `API_BASE_URL=http://localhost:3999`                  | 0    | 14 files, 280 passed                       |
| `pnpm --filter @archipelago/web build`                          | 0    | built, `/api/goals` dynamic                |
| `pnpm format:check`                                             | 0    | clean                                      |

(a) `priority-field`, `edit-goal.spec`, `edit-project.spec`.

Stubs from `tests.md` → Stubs: all filled or removed (`QUERY_DEFAULTS` set; `GoalListGate` removed).

## Test repairs

- `g/components/goal-filter-gate.spec.tsx` — `requireGoalListFilters` mocks gain `parsed` (2
  places) — mock shape: the return type now requires `parsed`; no expectation changed.
- `g/components/goal-list-create-action.spec.tsx` — same (2 places), same reason.

Both files are outside `tests.md`; no test was otherwise changed, skipped or loosened.

## Notes for review

- Not run: manual checks of the plan matrix (HUMAN_ACCEPTANCE) — keyboard in Chrome, Safari,
  Firefox; throttled filter change and Back; 320 px. They stay `not met`.
- Safari does not focus a button on click, so `activeElement` is not the control and focus does not
  move after the last page (approval: "only if it was on Load more").
- `GoalTable` now renders inside a client component (`GoalList`) and calls `getMessages(locale)`.
- No api change, no new dependency, generated code untouched.
- `GET /api/goals` sets no cookie and never calls `endSession` (route spec and int spec cover it).
