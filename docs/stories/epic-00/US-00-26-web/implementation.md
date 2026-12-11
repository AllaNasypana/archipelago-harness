---
artifact_type: implementation_report
story: US-00-26-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-08T20:30:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-26-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-26-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-26-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-26-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-26-web/tests.md, version: 1 }
---

# US-00-26-web — Implementation

## Changes

Paths under `apps/web/src/`.

| File                                          | Change                                                                                                                                                                                         | AC               |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| `types/paged-list.ts`                         | Stub filled: `PagedListPage<T>`, `UsePagedListOptions<T, TQueryKey>`, `PagedList<T>`; `queryOptions` is `UseInfiniteQueryOptions<..., InfiniteData<..., unknown>, TQueryKey, string \| null>`. | AC-1, AC-2, AC-5 |
| `hooks/use-paged-list.ts`                     | Stub replaced by the shared body with the Projects view rule (X1, X2 → `loading`), `keepPreviousData`, `isSessionEnded(error)`; no memoization, no feature import.                             | AC-1 to AC-4     |
| `features/goals/hooks/use-goal-list.ts`       | Reads filters, `useSessionClearRedirect()`, calls `usePagedList`, returns `goals: items`; duplicated body deleted.                                                                             | AC-1, AC-3, AC-5 |
| `features/projects/hooks/use-project-list.ts` | Same shape with `status` and `projects: items`.                                                                                                                                                | AC-2, AC-3, AC-5 |

## Deviations from the plan

- `usePagedList` and `UsePagedListOptions` take a second type parameter `TQueryKey extends readonly unknown[]`
  (default `readonly unknown[]` on the type). The plan's fixed `readonly unknown[]` key was not assignable from
  the tuple keys of the two query options (`enabled`/`select` callbacks are invariant in the key). No `any`, no
  cast; callers infer it.
- The page-param type of `InfiniteData` is `unknown` (what `infiniteQueryOptions` returns for `select`), not
  `string | null`. Same reason.

## Green run

Run in `apps/web`.

| Command                                                                                          | Result                        |
| ------------------------------------------------------------------------------------------------ | ----------------------------- |
| `pnpm exec vitest run src/hooks/use-paged-list.spec.tsx src/features/goals src/features/projects` | exit 0, 132 files, 2890 passed |
| `pnpm test`                                                                                      | exit 0, 426 files, 7476 passed, 0 failed |
| `pnpm typecheck`                                                                                 | exit 0                        |
| `pnpm lint`                                                                                      | exit 0, 0 errors, 3 warnings (existing files, not touched) |
| `prettier --check` on changed files                                                              | clean                         |
| `grep -rn "@/features" hooks/use-paged-list.ts types/paged-list.ts`                              | no match                      |

`pnpm build` not run (REVIEW runs it).

## Test repairs

| File                                | What changed                                                                                 | Why it is technical                                                                                     |
| ----------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `hooks/use-paged-list.spec.tsx`     | `usePagedList<Row>(...)` → `usePagedList(...)` (type argument dropped; inferred from options) | The hook has two type parameters now (see Deviations); an explicit single argument does not compile. No expectation changed. |

`use-goal-list.spec.tsx`: no change by me (zero removed lines in its diff). The test-hash for
`use-paged-list.spec.tsx` in `tests.md` therefore differs now (new SHA-256
`b782a6025c450179d194dfa521d24b002f33e4d5bad23a0d936c1be74a6d47d8`).

## Notes for review

- Stubs of `tests.md` (both) removed.
- Behaviour change is the intended one (D-04-19): Goals shows `loading` over an empty placeholder and with an
  ended session and no cached rows; `use-project-list.spec.tsx` untouched and green.
- Pattern self-check: no `useMemo`/`useCallback`; one copy of the paged-list mechanic (grep `useLoadMoreFocus`
  finds only `use-paged-list.ts`); no new class set, string or type outside `types/`.
- Promotion of the shared hook (spec → Promotion) is left for HUMAN_ACCEPTANCE.
