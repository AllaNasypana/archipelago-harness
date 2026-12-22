---
artifact_type: implementation_report
story: US-06-21-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T12:49:07Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-21-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-21-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-21-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-21-web/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-21-api/spec.md, version: 2 }
---

# US-06-21-web — Implementation

Paths under `apps/web/src/`. Every stub of `tests.md` is filled.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `lib/api/affected-weeks.ts` | `parseAffectedWeeks` (array, both keys `isDateShape`) | 1, 2 |
| `lib/api/get-goal-archive-impact.ts`, `get-goal-completion-impact.ts` | adapters as `get-expected-attention.ts`; id encoded; unreadable `200` → unexpected | 1, 2, 4 |
| `app/api/focus/impact/goal-archive/[goalId]/route.ts`, `goal-completion/[goalId]/route.ts` | GET, `no-store`, `bffErrorResponse`, throw → `500` | 1, 2, 4 |
| `features/i18n/utils/format-list.ts`, `index.ts` | `formatList` (`Intl.ListFormat`, conjunction/long, plain spaces) | 1, 2 |
| `features/i18n/messages/en.json`, `uk.json` | `weeks` plurals, `staysInCurrentWeek`, `impact.loading/error`; both Goal `weeklyFocus` removed | 1-4 |
| `features/goals/types.ts`, `constants.ts` | `GoalImpact*`, `UseGoalImpact*` types; `GOAL_IMPACT_QUERY_KEY` | 1-4 |
| `features/goals/requests/get-goal-impact.ts` | one fetch per kind, shape check, `session_ended`, never rejects | 1-4 |
| `features/goals/utils/goal-impact-lines.ts` | stays line, then weeks line | 1, 2 |
| `features/goals/hooks/use-goal-impact.ts` | `useQuery` (`staleTime`/`gcTime` 0, `networkMode: 'always'`), retry state and focus to Cancel | 3-5 |
| `goal-details-gate/goal-impact-lines.tsx`, `goal-impact-error.tsx` | flat parts: loading/weeks `li`s; destructive Banner with Try again | 1-4 |
| `goal-details-gate/archive-goal-dialog.tsx`, `complete-goal-dialog.tsx` | `goalId`; hook; Cancel ref; confirm `keepFocus`, disabled unless ready, click ignored | 1-5 |
| `goal-details-gate/goal-state-actions.tsx` | passes `goalId`; `useGoalState` untouched | 6 |

## Deviations from the plan

- `UseGoalImpactArgs` and `UseGoalImpact` live in `types.ts` (pattern 08), the plan listed the hook file's local types; the hook is `.ts`, as the stub.
- The dialogs destructure the hook result: `react-hooks/refs` flags `impact.retry` on an object that carries refs.
- Retry state is a `useState` flag set in `retry`, cleared after `refetch()`: a reopening over cached failed data must show `loading`, which a derived flag cannot tell from a retry.

## Green run

| Command | Result |
| --- | --- |
| `pnpm exec vitest run` (goals, i18n, lib/api, app/api/focus) | exit 0; 186 files, 4695 passed, 0 failed |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0; lint, typecheck ok; 702 files, 13170 passed, 0 failed |
| `node scripts/pattern-check.mjs --gate` | nothing found |
| `pnpm format:check` | passes |

An earlier full run had one failure in `weekly-plan-create.spec.tsx` (untouched, a timing case under load); the rerun passed.

## Test repairs

None.

## Notes for review

- Deferred manual check (keyboard pass on Try again) left to the verification pass (`tests.md`).
- No existing code changed beyond the plan; project dialogs and their `weeklyFocus` untouched.
