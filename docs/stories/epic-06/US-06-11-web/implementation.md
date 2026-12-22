---
artifact_type: implementation_report
story: US-06-11-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T11:05:54Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-11-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-11-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-11-web/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-11-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-20T11:03:58Z, from: REVIEW, key: implementation_issues }
---

# US-06-11-web — Implementation

Paths under `apps/web/src/`; `wt/` = `features/focus/components/week-tab-gate/`.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `lib/api/get-week-attention.ts` | adapter, shape guard `toWeekAttention`, types (stub filled) | 1, 3, 5, 6 |
| `features/focus/utils/require-week-attention.ts` | `redirectIfSessionEnded`, `null` = Load error | 6 |
| `features/focus/utils/planned-total-of.ts`, `plan-tab-href.ts` | sum of stored Planned (C1); Plan href, `null` on past/finalized | 1, 6 |
| `features/focus/utils/plan-goal-state.ts` | parameter `Pick<PlanGoal, ...>` | 1 |
| `features/focus/hooks/use-compared-version.ts`, `use-tap-tooltip.ts` | page state; press toggles relative to state before it (ref + `preventDefault`, plan Decisions) | 2, 4 |
| `features/i18n/utils/format-number.ts`, `plain-spaces.ts`, `format-date.ts`, `messages/en.json`, `uk.json` | `formatShare`; `plainSpaces` shared (plan #6); `focus.comparison.*` 15 keys | 3, 1-6 |
| `styles/pill-variants.ts`, `components/ui/pill-link/index.tsx`, `components/ui/pill-button/index.tsx` | `pillVariants`; `PillLink` uses it; `PillButton` | 2 |
| `wt/plan-goal-cell.tsx`, `plan-table.tsx` | Goal row header extracted, markup unchanged | 1, 7 |
| `wt/total-header-cell.tsx` | Total row header (`th scope="row"`, label + caller's line), used by `PlanTable` and `ComparisonTable` (review F2) | 1 |
| `wt/actual-cell.tsx`, `rounding-info.tsx`, `comparison-table.tsx` | Actual share, bar, minutes; Tooltip; table, Unplanned row, Total | 1-4, 7 |
| `wt/no-actual-data.tsx`, `no-plan-block.tsx` (replaces `history-empty.tsx`, deleted), `history-body.tsx` | states | 5, 6 |
| `wt/week-comparison.tsx`, `comparison-body.tsx`, `index.tsx` | pills and chosen body; server body per version; gate reads only on Comparison | 1-6 |

## Deviations from the plan

- `styles/pill-variants.ts` base adds `cursor-pointer` (a `<button>` has no pointer cursor by default; `PillLink` is unaffected as a link). `PillLink` uses `pillVariants` without `cn` (cva needs no merge).
- The outside-Goal list and the "all recorded time" line sit in the Unplanned row's Actual cell, not its row header: the spec tests name the row by the exact row header text.
- `ActualCell` takes `share: number | null` and draws `share ?? 0`; the table is only rendered with `trackedMinutes > 0`, where the guard makes it a number.

## Green run

| Command | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` (after the last edit) | exit 0; 5 tasks successful; 12885 passed, 0 failed; no lint warning on changed files |
| `node scripts/pattern-check.mjs --gate` | nothing found, 0 lines to fix |
| `node scripts/pattern-check.mjs 747590d` | 2 §9 lines, both F1 (name cell, §9a exception); the Total header line is gone |
| `pnpm exec prettier --check` on changed files | pass |
| `pnpm --filter @archipelago/web build` | exit 0 (round 1; not re-run, round 2 changes markup only) |

## Test repairs

None.

## Notes for review

- One run of the `week-tab-gate` folder alone showed `weekly-plan-create.spec.tsx:1329` failing once under load; the file is untouched, passes alone (84/84) and in the full turbo run.
- Deferred manual checks (AC-7 at 320 px, AC-2/AC-4 keyboard and touch) stay in `tests.md` for US-06-16-ops; not made here.
- `TooltipProvider` is local to `RoundingInfo` (plan Decisions); the Radix hover delay (700 ms) applies.
- Promotion candidates at HUMAN_ACCEPTANCE: pattern 9 `pillVariants`/`PillButton`; pattern 10 `formatShare`.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F2 (blocking) | New `wt/total-header-cell.tsx` (`TotalHeaderCell`, the one home of `px-4 py-3 text-left font-semibold`; paddings stay in table JSX per §9 data table); `PlanTable` and `ComparisonTable` render it. The Comparison Total's "Planned: N%" line now adds `font-normal` (`plannedLine(total, 'font-normal')` via `cn`), matching `PlanTable` and the mockup. No test changed |
| F1, F3, F4, F5 (non-blocking) | Unchanged: F1 is covered by §9a; F3, F5 are owner's choices; F4 not worth a loop (review) |
