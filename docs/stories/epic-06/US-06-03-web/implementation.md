---
artifact_type: implementation_report
story: US-06-03-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-16T15:40:28Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-03-web/tests.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-16T15:34:23Z, from: IMPLEMENTATION, key: test_gap }
  - { at: 2026-12-16T15:39:15Z, from: REVIEW, key: implementation_issues }
verdict: PASS
---

# US-06-03-web — Implementation

Paths under `apps/web/src/`; `WTG` = `features/focus/components/week-tab-gate`.

## Verdict

`PASS`: all story tests and the package checks are green. Review F1 fixed: `PlanGoalState` moved
to `features/focus/types.ts`.

## Changes

| File                                          | Change                                                                      | AC      |
| --------------------------------------------- | --------------------------------------------------------------------------- | ------- |
| `lib/api/get-weekly-plan.ts`                  | Stub filled: server-only read, shape check, mapped fields only              | 1-4, 6  |
| `features/focus/utils/require-weekly-plan.ts` | Stub filled: `session_*` → `redirectIfSessionEnded`, other failure → `null` | 6       |
| `features/focus/utils/plan-goal-state.ts`     | Stub filled: precedence Project archived, Archived, Completed               | 3       |
| `features/focus/types.ts`                     | `PlanGoalState` (moved here from `plan-goal-state.ts`, review F1)           | 3       |
| `features/i18n/messages/en.json`, `uk.json`   | `focus.plan` group, texts of spec → Strings                                 | 1-5     |
| `WTG/week-tab-heading.tsx`                    | Heading row: `h2` and badges as siblings, then action (C2)                  | 1, 2, 5 |
| `WTG/plan-version-badges.tsx`                 | Version badge; Needs Review badge + hidden icon when true                   | 1, 2    |
| `WTG/edit-plan-button.tsx`                    | `Button type="button" variant="outline"`, no handler (C1)                   | 5       |
| `WTG/goal-state-badge.tsx`                    | Client leaf; Completed via `GoalStatusBadge`, two neutral badges            | 3       |
| `WTG/plan-table.tsx`                          | Table of spec → Table, Goal `Link`s, Total, Not allocated                   | 1-3     |
| `WTG/weekly-plan-view.tsx`                    | `<time>` line in the response time zone, table, one warning line            | 1-3     |
| `WTG/weekly-plan-empty.tsx`                   | Empty with Create (`default`, no handler) or No confirmed plan              | 4       |
| `WTG/index.tsx`                               | Plan read after the view (not beyond, Plan only), branch order, `canPlan`   | 1-6     |

All stubs of `tests.md` are removed. `packages/api-client` is untouched.

## Deviations from the plan

None. Next.js APIs used: `Link`, Server Components (docs cited in plan → Decisions); no new
convention. The path in `get-weekly-plan.ts` follows the `get-project.ts` template
(`PLAN_PATH.replace('{week}', encodeURIComponent(week))`).

## Green run

- `pnpm turbo run lint typecheck test --filter=@archipelago/web`: exit 0; 637 files, 11442 passed,
  0 failed; no lint warning on changed files.
- `node scripts/pattern-check.mjs --gate`: exit 0, 0 lines to fix.
- `node scripts/pattern-check.mjs 703edcb`: exit 1, 2 lines, both §9 exceptions (review F2, F3;
  see Notes for review); the §8 line of F1 is gone.
- Not run: the two deferred manual checks of `tests.md` (320 px, keyboard).

## Feedback addressed

| Finding | Result |
| --- | --- |
| F1 (blocking) `PlanGoalState` outside `types.ts` | Moved to `features/focus/types.ts`; `plan-goal-state.ts` and `WTG/goal-state-badge.tsx` import it from there |
| F4 pattern-check run recorded wrongly | Green run now records both runs (`--gate` and against `703edcb`) with their output |
| F2, F3, F5, F6, F7 (non-blocking) | Unchanged: F2, F3 are §9 exceptions; F5–F7 are optional, kept as they were |

## Test repairs

None.

## Notes for review

- `WeeklyPlanView` returns `null` for `plan: null` (its prop is the whole `WeeklyPlanRead`, as the
  specs pass it); the gate never renders it then.
- `GoalStateBadge` is a client leaf (it takes no `locale`, reads `useI18n`); the other new parts
  are Server Components.
- pattern-check against the base prints two §9 lines covered by exceptions: `WTG/plan-table.tsx:33`
  (§9 data table: paddings stay in the table's JSX; §9a row-header `text-left font-normal`) and
  `WTG/weekly-plan-view.tsx:27` (§9 `.hint-line`: the icon keeps `mt-0.5 size-4 shrink-0` inline).
- `.json` files were edited textually (HEAD content + the `focus.plan` block) to keep the file's
  inline-object style.
