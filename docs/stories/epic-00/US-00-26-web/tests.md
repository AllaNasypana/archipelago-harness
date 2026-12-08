---
artifact_type: test_report
story: US-00-26-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-08T19:23:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-26-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-26-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-26-web/plan.md, version: 1 }
---

# US-00-26-web — Tests

## Tests

Paths under `apps/web/src/`. Existing tests of the matrix (`use-project-list.spec.tsx`, component specs, existing Goals cases) are unchanged.

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | `features/goals/hooks/use-goal-list.spec.tsx` | is loading, never none, while a filter with no Goals is replaced, then shows the new rows | hook, update (added case) |
| AC-1 | same | is none when the new filter has its own empty first page | hook, update (added case) |
| AC-3 | same | stays loading when session_expired answers a filter change over an empty placeholder | hook, update (added case) |
| AC-3 | same | is loading, not an empty rows view, when a refetch says session_expired and no row is cached | hook, update (added case) |
| AC-3 | `hooks/use-paged-list.spec.tsx` | 4 cases: predicate true/false x first page/next page (loading; rows + pending; error; rows + failed; one read call) | hook (new) |
| AC-4 | same | passes its focusKey and the rows shown to useLoadMoreFocus | hook (new) |
| AC-5 | same | 5 cases: loading shape, none shape, Load More only with next cursor, loading (not none) over empty placeholder with dimming, retry pending while refetching | hook (new) |
| AC-2, AC-4 | existing `use-project-list.spec.tsx`, `project-list-create-action.spec.tsx`, existing focus groups | unchanged | hook / component |
| AC-5 (static) | `pnpm typecheck`, `pnpm lint`, grep `@/features` | not a test file; run by REVIEW | static |

## Stubs

- `types/paged-list.ts`: the planned types in full (types only, no runtime).
- `hooks/use-paged-list.ts`: `usePagedList<T>(options)` throws `not implemented`.

## Red run

`pnpm --filter @archipelago/web exec vitest run src/hooks/use-paged-list.spec.tsx src/features/goals src/features/projects`: exit 1, 12 failed.

- 10 cases of `use-paged-list.spec.tsx`: `Error: not implemented` (the hook is missing).
- Goals "loading, never none, while a filter with no Goals is replaced": expected `none` to be `loading` (X1, D-04-19).
- Goals "loading, not an empty rows view ... no row is cached": expected `rows` to be `loading` (X2, D-04-19).

## Green on entry

Characterize unchanged behavior; they must stay green after the change:

- Goals "is none when the new filter has its own empty first page" (rule row 6 already holds).
- Goals "stays loading when session_expired answers a filter change over an empty placeholder" (already `loading`, no data in the error state).

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/src/hooks/use-paged-list.spec.tsx` | 821cb3ea5c883c633fbb52ba6aa37952e8ce897d6920fbc57d03ede0eca03e4c |
| `apps/web/src/features/goals/hooks/use-goal-list.spec.tsx` | 1fa9869e58f5a5681eebcf02305e52197393c128ff2ebc48f5a325277dc2523a |
