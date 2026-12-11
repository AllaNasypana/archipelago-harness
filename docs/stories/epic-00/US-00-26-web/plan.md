---
artifact_type: implementation_plan
story: US-00-26-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-08T20:05:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-26-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-26-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-26-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-26-web/spec-review.md, version: 1 }
---

# US-00-26-web — Plan

## Approach

Lift the body that `use-goal-list.ts` and `use-project-list.ts` duplicate into
`usePagedList<T>` (`src/hooks/use-paged-list.ts`), typed by `src/types/paged-list.ts`. The hook
takes the already-built `infiniteQueryOptions`, a focus key and an `isSessionEnded` predicate, and
applies the Projects view rule (spec → View rule), so X1 and X2 (context → Where the two hooks
differ) are decided once, with no option. Each feature hook shrinks to: read its filters, call
`useSessionClearRedirect()`, build its unchanged query options, call `usePagedList`, and rename
`items` to `goals` / `projects`. Query utilities, types, components and
`useLoadMoreFocus` / `useSessionClearRedirect` stay as they are, so the existing specs keep their
imports. This is the smallest change: no new abstraction beyond the one hook the story names.

## Changes

| #   | File                                                       | What and why                                                                                                                                                                                                                                                                                                                                                                                                                                         | AC               |
| --- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| 1   | `src/types/paged-list.ts` (create)                         | Types only (spec → The hook): `PagedListPage<T>`, `UsePagedListOptions<T>`, `PagedList<T>`. `queryOptions: UseInfiniteQueryOptions<PagedListPage<T>, Error, InfiniteData<PagedListPage<T>, string \| null>, readonly unknown[], string \| null>` (TanStack 5.107.1) accepting both unchanged query-option results, no `any`.                                                                                                                         | AC-1, AC-2, AC-5 |
| 2   | `src/hooks/use-paged-list.ts` (create)                     | `'use client'`; `usePagedList<T>(options: UsePagedListOptions<T>): PagedList<T>`. The shared body of both hooks with the spec's view rule rows 1–6 (X1 → `loading`, X2 → `loading` when no rows), `placeholderData: keepPreviousData`, `hasEnded = isSessionEnded(error)`, `loadMoreState`, `onActivate`, `isRetrying` retry, `useLoadMoreFocus({ key: focusKey, … })`. No memoization, no `retry`/`refetchOnWindowFocus`, no `@/features/*` import. | AC-1 to AC-4     |
| 3   | `src/features/goals/hooks/use-goal-list.ts` (modify)       | `useGoalList(): UseGoalList`, same name, path, type. Reads `goalListKeyFilters(useSearchParams())`, calls `useSessionClearRedirect()`, passes `goalListQueryOptions(filters, redirectIfEnded)`, `focusKey: JSON.stringify(filters)`, `isSessionEnded` on `GoalListReadError.kind`; returns `goals: items`. Duplicated body deleted; doc comment names `usePagedList`.                                                                                | AC-1, AC-3, AC-5 |
| 4   | `src/features/projects/hooks/use-project-list.ts` (modify) | Same shape: `status` from `projectListFilterSchema.parse(searchParamsRecord(useSearchParams()))`, `projectListQueryOptions`, `focusKey: status`, predicate on `ProjectListReadError`; returns `projects: items`.                                                                                                                                                                                                                                     | AC-2, AC-3, AC-5 |
| 5   | `src/hooks/use-paged-list.spec.tsx` (create)               | See matrix. Own fake `infiniteQueryOptions`, no feature import, test `QueryClient` with `QUERY_DEFAULTS`.                                                                                                                                                                                                                                                                                                                                            | AC-3 to AC-5     |
| 6   | `src/features/goals/hooks/use-goal-list.spec.tsx` (modify) | Existing expectations unchanged; added cases per the matrix (spec Tests (a), (b); review F1, F2).                                                                                                                                                                                                                                                                                                                                                    | AC-1, AC-3       |

(Paths under `apps/web/`.) Not touched: `use-project-list.spec.tsx`, `features/*/types.ts`, `goal-list-query.ts`,
`project-list-query.ts`, `useProjectListCreateVisibility`, `useGoalListEmptyWhen`, `LoadMore`,
`use-load-more-focus.ts`, `use-session-clear-redirect.ts`, any component, string, BFF route or api.

## Impact

- Visible change: only the Goals filter change away from an empty filter shows skeleton rows (D-04-19).
  `goal-list.tsx` already renders `loading` as skeleton rows and `none` as `null`; no component edit.
- X2 for Goals: after an ended session with zero cached rows the view is `loading`, not `rows` with an
  empty array. No existing Goals case pins the old outcome (spec Tests); `goal-list.spec.tsx` mocks
  or renders the hook through existing paths and must stay green; if one fails on X1/X2, report it to
  the human, do not edit its expectation.
- Existing tests whose setup changes: none. No test is `update`: no existing expectation changes.
- Behaviour that must not change: query keys, cursor handling, retry/focus-refetch defaults
  (`QUERY_DEFAULTS`, D-03-42), focus-after-last-page (AC-4), Create Project visibility (D-03-45),
  the `/api/session/clear` redirect (D-03-41).
- Spec review notes carried: F1/F2/F3 are answered in the matrix; F4 (cite D-04-19, not D-03-45, for
  the placeholder rule) and F5 (doc path in Decisions) are applied in this plan.

## Patterns

| §   | Topic                    | How the plan follows it (Changes #)                                                                                                                                        |
| --- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | React Compiler           | No `useMemo`/`useCallback`/`memo` in the hook or wrappers; inner functions stay plain (#2–#4)                                                                              |
| 04  | URL filters, paged list  | `useInfiniteQuery`, key parsed filters, `keepPreviousData`, dimming, placeholder never decides emptiness: kept by #2; filters stay parsed in the wrappers (#3, #4)         |
| 05  | Context / QueryClient    | Retry and focus-refetch stay global, the hook sets neither (#2)                                                                                                            |
| 06  | Suspense                 | Not used: the lists read with TanStack, `loading` is a view, not a boundary (#2)                                                                                           |
| 07  | BFF errors               | Unchanged: error classes stay in the query utilities; wrappers only classify `session_ended` (#3, #4)                                                                      |
| 08  | File roles / shared code | Hook in `src/hooks/`, types in `src/types/`, no feature import, used by two features now (#1, #2); wrappers stay feature hooks (#3, #4); one hook per file, spec beside it |
| 09a | Interactive elements     | `LoadMore` pending/keepFocus and `useLoadMoreFocus` reused as is (#2)                                                                                                      |
| 11  | BFF session              | Ended session still goes through `useSessionClearRedirect` → `/api/session/clear`, wired in the wrappers (#3, #4)                                                          |
| 12  | Tests                    | `renderHook` with a test `QueryClient`, `fetch` stubbed, no mocks of the hook under test, existing expectations kept (#5, #6)                                              |
| 13  | Browser navigation       | No navigation or history change: `useSearchParams` only reads (#3, #4)                                                                                                     |

Pattern check: searched for repetition. The Goals and Projects bodies are the only copies of the mechanic
(`grep useLoadMoreFocus` finds only them and the shared hook's own spec). No new class set, no type
outside `types.ts` beyond the shared `src/types/paged-list.ts` (shared-code home per pattern 08;
`UseGoalList` / `UseProjectList` stay in their features' `types.ts`, untouched).

## Migration

None (no `bff` schema, no Prisma change).

## Decisions

- **One hook with no option** (D-04-19, clarification C1): the Projects view rule is the only rule.
  Rejected: a `placeholderEmptyIsLoading` flag (speculative option, AGENTS.md §5).
- **Predicate, not a shared error class** (Q2 / A2): each wrapper passes `isSessionEnded`; the two
  `*ReadError` classes and their specs stay.
- **Session redirect stays in the wrappers**: `useSessionClearRedirect()` is called by each wrapper
  because the redirect callback is baked into the query options (`redirectIfEnded`); the hook only
  sees the resulting `session_ended` error.
- **`queryOptions` typed as `UseInfiniteQueryOptions<...>`**: the narrowest type both callers satisfy;
  if the `infiniteQueryOptions` brand (`DataTag`) is not assignable, widen the `TQueryKey` generic
  inside the type file, never cast to `any`. TanStack 5.107.1 is pinned in `apps/web/package.json`.
- **Next.js API**: only `useSearchParams` (existing, in the wrappers, unchanged); guide:
  `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-search-params.md`.
  No new Next.js API, file convention or flag.
- No library, ADR or convention is introduced. Promotion (spec → Promotion) is at HUMAN_ACCEPTANCE
  and is not a Changes row.

## AC → test matrix

| AC   | Level     | Test file (under `apps/web/src/`)                                  | Cases                                                                                                                                                                                                                                                                                                                                         |
| ---- | --------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | hook      | `features/goals/hooks/use-goal-list.spec.tsx`                      | Existing groups unchanged (first rows, dimmed, `none`, loading, error + Try again, Load More). NEW: loading, never none, while a filter with no Goals is replaced (`loading`, `goals` `[]`, `loadMore` null, `isDimmed`; `seen.views` has no `none`/`error`; then `rows`). NEW: `none` when the new filter's own first page is empty (row 6). |
| AC-2 | hook      | `features/projects/hooks/use-project-list.spec.tsx`                | Unchanged: loading never none over an empty placeholder, own empty page → `none`, cached empty → `none`.                                                                                                                                                                                                                                      |
| AC-2 | component | `features/projects/components/project-list-create-action.spec.tsx` | Unchanged, stays green.                                                                                                                                                                                                                                                                                                                       |
| AC-3 | hook      | `features/goals/hooks/use-goal-list.spec.tsx`                      | Existing session-end group unchanged. NEW: `session_expired` on a filter change over an empty placeholder stays `loading` (F2). NEW: ended refetch with zero cached rows → `loading` (X2).                                                                                                                                                    |
| AC-3 | hook      | `features/projects/hooks/use-project-list.spec.tsx`                | Unchanged session-end group.                                                                                                                                                                                                                                                                                                                  |
| AC-3 | hook      | `hooks/use-paged-list.spec.tsx` (new)                              | `isSessionEnded` true: first page `loading`; with rows `rows` + `pending`. Same error, predicate false: `error` / `rows` + `failed`. One fetch call: no retry, no focus refetch.                                                                                                                                                              |
| AC-4 | hook      | both feature specs                                                 | Existing focus groups unchanged.                                                                                                                                                                                                                                                                                                              |
| AC-4 | hook      | `hooks/use-paged-list.spec.tsx`                                    | One case: `focusKey` reaches `useLoadMoreFocus` (F3; do not re-test it).                                                                                                                                                                                                                                                                      |
| AC-5 | hook      | `hooks/use-paged-list.spec.tsx`                                    | `items` `[]` unless `view` is `rows`; `loadMore` null unless `rows` with a next cursor; `retry.isPending` while `onRetry` refetches.                                                                                                                                                                                                          |
| AC-5 | static    | `pnpm typecheck`, `pnpm lint`                                      | Wrappers keep `UseGoalList` / `UseProjectList`; no feature import in the hook (grep in Checks).                                                                                                                                                                                                                                               |

## Checks

REVIEW runs, beyond the baseline (`pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`,
`pnpm format:check`; run `pnpm --filter @archipelago/web prisma:generate` first):

- `pnpm --filter @archipelago/web exec vitest run src/hooks/use-paged-list.spec.tsx src/features/goals src/features/projects`
- `grep -rn "@/features" apps/web/src/hooks/use-paged-list.ts apps/web/src/types/paged-list.ts` → no match.
- `git diff --stat` shows only Changes #1–#6; `use-project-list.spec.tsx` and every query utility unchanged.
- Existing hook specs keep their expectations: the only edits to `use-goal-list.spec.tsx` are added cases.
