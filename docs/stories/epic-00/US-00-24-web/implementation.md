---
artifact_type: implementation_report
story: US-00-24-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-08T09:45:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-24-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-24-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-24-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-24-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-24-web/tests.md, version: 1 }
---

# US-00-24-web — Implementation

Paths under `apps/web/src/features/goals/`.

## Changes

| File                                      | Change                                                                                                                           | AC         |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| `components/goal-clear-filters-link.tsx`  | Stub replaced: `'use client'` `ButtonLink` with `scroll={false}`; `onClick` marks `{status, href}` unless `isModifiedClick`      | AC-1       |
| `components/goal-filter-bar.tsx`          | Clear `ButtonLink` becomes `GoalClearFiltersLink variant="ghost" className="sm:ml-auto"`; unused import dropped                  | AC-1, AC-2 |
| `components/goal-list-filtered-empty.tsx` | Action becomes `GoalClearFiltersLink variant="outline"`; still a server component                                                | AC-1       |
| `hooks/use-no-goals-yet-focus.ts`         | Stub replaced: `useMountEffect` takes the mark for `clearHref`, then `focusPageTitle()`                                          | AC-3, AC-4 |
| `components/goal-list-empty-focus.tsx`    | Stub replaced: one hook call, renders `null`                                                                                     | AC-4       |
| `components/goal-list-empty.tsx`          | Fragment: `GoalListEmptyFocus` with `goalListHref(locale, { view: 'active' })` beside the `StateBlock`; still a server component | AC-4       |

All three stubs of `tests.md` are removed. `use-goal-filters.ts` and the util are unchanged (AC-3: the existing take-once effect).

## Deviations from the plan

None. Change #7 (`lastGoalFilterFocus` fallback) was not needed: the transition spec `goal-clear-no-goals-yet.spec.tsx` passes, so the bar does not take the mark before the hook (F5). jsdom cannot prove the real RSC commit order; the keyboard pass (US-04-15-ops) covers it.

## Green run

| Command                                                             | Exit | Result                                |
| ------------------------------------------------------------------- | ---- | ------------------------------------- |
| `pnpm --filter @archipelago/web exec vitest run src/features/goals` | 0    | 82 files, 1865 passed, 0 failed       |
| `pnpm --filter @archipelago/web exec vitest run` (whole package)    | 0    | 419 files, 7291 passed, 0 failed      |
| `pnpm --filter @archipelago/web lint`                               | 0    | 0 errors, 3 warnings (existing specs) |
| `pnpm --filter @archipelago/web typecheck`                          | 0    | clean                                 |
| `pnpm exec prettier --check` on the six changed files               | 0    | formatted                             |

Not run: `pnpm build`, `pnpm format:check` over the repository (left to REVIEW).

## Test repairs

None. Test file hashes of `tests.md` are unchanged (checked `goal-clear-filters-link.spec.tsx`).

## Notes for review

- Pattern self-check: no `useMemo`/`useCallback`; the only effect is `useMountEffect` in a hook (01, 08); no new class set, no type outside `types.ts`, no import past a feature `index.ts` (08, 09); no string added (en/uk unchanged); Clear stays a `Link`, no `tabindex` (04, 09a).
- `GoalClearFiltersLink` is imported by two components of the same feature only; US-04-09-web moves the mark and these parts to `src/hooks/` (D-04-15).
- Real-browser landing on Status / title and the Tab order into the list: keyboard pass (US-04-15-ops), no manual row here.
