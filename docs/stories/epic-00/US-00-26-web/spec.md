---
artifact_type: specification
story: US-00-26-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-08T19:50:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-00/US-00-26-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-26-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-26-web/clarification.md, version: 1 }
---

# US-00-26-web — Share one paged-list hook between the lists

## Summary

The Load More mechanic that `useGoalList` and `useProjectList` duplicate moves into one hook,
`usePagedList`, under `src/hooks/`. Both list hooks stay as thin wrappers and run on it. The
Contributions List (US-04-05-web) reuses it later (D-04-07). Nothing changes for users except one
edge: a Goals filter change away from a filter with no Goals shows skeleton rows, not nothing
(D-04-19).

## Acceptance criteria

- **AC-1** Given the Goals List, when it shows first rows, dimmed rows during a filter change,
  Empty (`none`), Loading, Error with Try again and Load More, then each behaves as before, now
  through `usePagedList`. The one change: on a filter change away from a filter with no Goals, while
  the new first page loads, the view is `loading` (skeleton rows), not `none`.
  _(GOAL-AC-45, D-03-39, D-03-44, D-04-07, D-04-19, C1)_
- **AC-2** Given the Projects List, then the same holds, including a placeholder first page with no
  row never shown as Empty (`loading`) and Create Project still shown from the list query
  (`useProjectListCreateVisibility` unchanged). The placeholder rule is the hook's only rule; the
  hook has no per-list option for it. _(FR-013, PRJ-AC-046, D-03-45, D-04-07, D-04-19)_
- **AC-3** Given the session ended during a read, then both lists replace the page through
  `/api/session/clear` as today (via `useSessionClearRedirect`); until then a list with no row is
  `loading` (Goals too, D-04-19); a list with rows keeps them with Load More `pending`. Reads are
  not retried and not refetched on focus. _(D-03-41, D-03-42, D-04-19)_
- **AC-4** Given the last page loads, then the focus moves to the first new row's name link only if
  it was on Load More; otherwise it stays (`useLoadMoreFocus`, reused as is). _(NFR-005, D-03-44)_
- **AC-5** Given the code after the change, then `useGoalList` and `useProjectList` keep their
  names, import paths and return types (`UseGoalList`, `UseProjectList`); component specs and
  `goal-list-query.ts`, `project-list-query.ts`, `useProjectListCreateVisibility`,
  `useGoalListEmptyWhen` are untouched; `usePagedList` imports no feature (no `@/features/*`).
  _(D-04-07, C1, A2)_

## Out of scope

- `useGoalListEmptyWhen`, `useProjectListCreateVisibility`; one shared read-error class (Q2);
  `LoadMore`, `useLoadMoreFocus`, `useSessionClearRedirect` (reused unchanged); any string, BFF
  route, api or query-option change; the Contributions List (US-04-05-web).
- From `context.md` Sources: FR-017 (URL filters) and ADR-013/019 key rules stay met by the
  untouched query utilities and `useSearchParams` in the wrappers; ADR-003 is met by writing no
  `useMemo`/`useCallback`.
- Promotion (C2) is at HUMAN_ACCEPTANCE, not in this story's code (see Design → Promotion).

## Design — web

### Route

None. No page, layout or file convention changes; no Next.js API is added (the wrappers keep
`useSearchParams` from `next/navigation` as today).

### Components (file roles, pattern 08)

| File                                                  | Role         | Change                                                                       |
| ----------------------------------------------------- | ------------ | ---------------------------------------------------------------------------- |
| `src/hooks/use-paged-list.ts`                         | shared hook  | new: `usePagedList`                                                          |
| `src/hooks/use-paged-list.spec.tsx`                   | test         | new, see Tests                                                               |
| `src/types/paged-list.ts`                             | shared types | new: `PagedListPage<T>`, `UsePagedListOptions<T>`, `PagedList<T>`            |
| `features/goals/hooks/use-goal-list.ts`               | feature hook | thin wrapper over `usePagedList`                                             |
| `features/projects/hooks/use-project-list.ts`         | feature hook | thin wrapper over `usePagedList`                                             |
| `features/goals/hooks/use-goal-list.spec.tsx`         | test         | expectations kept; one new case (AC-1) and one for AC-3 Goals ended no-row    |
| `features/projects/hooks/use-project-list.spec.tsx`   | test         | unchanged                                                                    |

No component, `types.ts`, query utility or `components/ui` file changes. No new `src/lib/utils`
helper is needed.

### The hook

```ts
// src/types/paged-list.ts
type PagedListPage<T> = { items: T[]; nextCursor: string | null };
type UsePagedListOptions<T> = {
  queryOptions: /* infiniteQueryOptions result, pages PagedListPage<T>, pageParam string | null */;
  focusKey: string;
  isSessionEnded: (error: unknown) => boolean;
};
type PagedList<T> = {
  view: 'loading' | 'error' | 'rows' | 'none';
  items: T[];
  isDimmed: boolean;
  loadMore: { state: LoadMoreState; onActivate: () => void } | null;
  retry: { onRetry: () => void; isPending: boolean };
  rootRef: RefObject<HTMLDivElement | null>;
};
// src/hooks/use-paged-list.ts  ('use client')
export function usePagedList<T>(options: UsePagedListOptions<T>): PagedList<T>;
```

The exact `queryOptions` generic is the implementor's; it must accept the unchanged
`goalListQueryOptions(...)` and `projectListQueryOptions(...)` results without a cast to `any`.

| Concern             | Rule                                                                                                                                                                                      |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Read                | `useInfiniteQuery({ ...queryOptions, placeholderData: keepPreviousData })`. No `retry` or `refetchOnWindowFocus` here (global `QUERY_DEFAULTS`, D-03-42)                                 |
| Items               | `data?.pages.flatMap(p => p.items) ?? []`                                                                                                                                                 |
| `hasMore`           | last page of the data shown has `nextCursor !== null` (rows kept from the previous filters still offer Load More, `blocked`)                                                              |
| Ended               | `hasEnded = isSessionEnded(error)`; `hasFailedNext = query.isFetchNextPageError && !hasEnded`                                                                                             |
| `view`              | the table below                                                                                                                                                                           |
| `items` returned    | `view === 'rows' ? items : []`                                                                                                                                                            |
| `isDimmed`          | `query.isPlaceholderData`                                                                                                                                                                 |
| Load More state     | `hasEnded` or `isFetchingNextPage` → `pending`; `hasFailedNext` → `failed`; `isFetching` or placeholder → `blocked`; else `idle`. `loadMore` is `null` unless `view === 'rows' && hasMore` |
| Activation          | only from `idle` or `failed`: `planFocus()` then `fetchNextPage()`                                                                                                                        |
| Retry               | `useState` `isRetrying`; `onRetry` sets it, awaits `refetch()`, clears it in `finally`; `retry.isPending = isRetrying`                                                                    |
| Focus               | `useLoadMoreFocus({ key: focusKey, isFetching, hasMore, count: items.length })` supplies `rootRef` and `planFocus` (AC-4)                                                                 |
| Session redirect    | not in the hook: each wrapper calls `useSessionClearRedirect()` and passes it to its query options (`redirectIfEnded`), as today (AC-3)                                                  |
| Memoization         | none (ADR-003, pattern 01)                                                                                                                                                                |

**View rule** (the Projects rule, D-04-19; evaluated top to bottom):

| #   | Condition                                       | `view`                                                                  |
| --- | ----------------------------------------------- | ----------------------------------------------------------------------- |
| 1   | `query.isPending`                               | `isRetrying ? 'error' : 'loading'`                                      |
| 2   | `query.isError` and `hasEnded`                  | `items.length > 0 ? 'rows' : 'loading'` (X2: Goals was `'rows'`, empty) |
| 3   | `query.isError` and not `hasEnded`              | `hasFailedNext ? 'rows' : 'error'`                                      |
| 4   | success, `items.length > 0`                     | `'rows'`                                                                |
| 5   | success, no item, `query.isPlaceholderData`     | `'loading'` (X1: Goals was `'none'`)                                    |
| 6   | success, no item, not placeholder               | `'none'`                                                                |

### Wrappers

| Wrapper           | Passes                                                                                                                                                                  | Returns                                                                                      |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `useGoalList`     | `filters = goalListKeyFilters(useSearchParams())`; `queryOptions: goalListQueryOptions(filters, useSessionClearRedirect())`; `focusKey: JSON.stringify(filters)`; `isSessionEnded: e => e instanceof GoalListReadError && e.kind === 'session_ended'` | `UseGoalList`: `{ view, goals: items, filters, isDimmed, loadMore, retry, rootRef }`           |
| `useProjectList`  | `status` from `projectListFilterSchema.parse(searchParamsRecord(useSearchParams()))`; `queryOptions: projectListQueryOptions(status, useSessionClearRedirect())`; `focusKey: status`; `isSessionEnded` likewise with `ProjectListReadError` | `UseProjectList`: `{ view, projects: items, status, isDimmed, loadMore, retry, rootRef }`      |

The wrappers keep their short doc comments, updated to name `usePagedList`; the duplicated body
is deleted, not commented out.

### Form, strings, BFF and data

- Form: none. Strings: none (no `en`/`uk` key added or changed). Design: no mockup panel is opened;
  the Load More states stay as settled in `docs/design/README.md` → EPIC-03 → Load More (D-03-44).
- BFF and data: no route, api-client call or session effect changes. The ended-session path is the
  existing `useSessionClearRedirect` → `/api/session/clear` (D-03-41).

### UI states

| State     | Shown                                                                                                 |
| --------- | ----------------------------------------------------------------------------------------------------- |
| loading   | skeleton rows; also a placeholder first page with no row, and an ended session with no row (D-04-19)  |
| error     | first-rows error with Try again (`retry`)                                                             |
| rows      | rows (dimmed with `aria-busy` while `isDimmed`), Load More states idle / pending / failed / blocked   |
| none      | `null` in the Goals list (empty block from the server slot, D-03-43); Projects Empty as today         |

### Accessibility

Unchanged: Load More keeps its pattern 9a `isLoading` + `keepFocus` behaviour; the focus after the
last page is AC-4 through `useLoadMoreFocus`. No new interactive element.

### Tests

Level: Vitest + `renderHook` with a test `QueryClient` (ADR-001, pattern 12).

- `use-project-list.spec.tsx`: unchanged; proves AC-2, AC-3, AC-4 through the wrapper.
- `use-goal-list.spec.tsx`: existing cases keep their expectations; none pins X1 (verified: no
  placeholder-empty case) and the ended-session case (first page, `session_expired`) already expects
  `loading`. Add: (a) a filter change away from a filter whose first page is empty → `view`
  `loading`, `isDimmed` true, `goals` `[]` until the new page arrives, then `rows` (AC-1);
  (b) ended session on a refetch with zero cached rows → `loading` (AC-3, X2).
- `use-paged-list.spec.tsx` (only what the parameters add): `isSessionEnded` true → ended view per
  rows 2; `isSessionEnded` false for the same error → `error`/`rows` per row 3; `focusKey` change
  starts a new focus plan (a plan keyed to the old key is dropped); `items` empty while `view` is
  not `rows`.
- Component specs `goal-list.spec.tsx`, `project-list.spec.tsx`, `project-list-create-action.spec.tsx`
  stay green unchanged.

| AC   | Proven by                                                                                                              |
| ---- | ---------------------------------------------------------------------------------------------------------------------- |
| AC-1 | existing `use-goal-list.spec.tsx` rows, failure, filter-change, refetch groups + new case (a)                          |
| AC-2 | existing `use-project-list.spec.tsx`; `project-list-create-action.spec.tsx`                                            |
| AC-3 | session-end groups of both specs + new case (b) + `use-paged-list.spec.tsx`                                            |
| AC-4 | focus groups of both specs (unchanged expectations)                                                                    |
| AC-5 | `pnpm typecheck` and `pnpm lint` (types, imports), component specs green, review of the diff for deleted/edited files  |

### Promotion (C2, at HUMAN_ACCEPTANCE)

Extend the "paged list" line of `apps/web/docs/patterns/04-url-filters.md`: every paged list is
read through `usePagedList` (`src/hooks/use-paged-list.ts`); the feature wrapper passes its query
options, a focus key and an `isSessionEnded` predicate, and a placeholder first page with no row is
`loading`. Touch the `web-patterns.md` index line only if its wording needs it. Not done by this
story's stages.

## Open points

- The `queryOptions` generic of `UsePagedListOptions<T>` is left to the plan; a cast to `any` is not
  allowed (AGENTS.md §5).
- Context cites `apps/api/AGENTS.md` in D-04-07; the binding rule for this web story is
  `apps/web/AGENTS.md` (shared code after a second feature) and pattern 08, with the same outcome.
