---
artifact_type: implementation_report
story: US-07-02-web
layer: web
version: 5
status: APPROVED
updated_at: 2026-12-23T16:32:11Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-07/US-07-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-02-web/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-02-web/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-02-web/tests.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-23T15:11:29Z, from: REVIEW, key: implementation_issues }
  - at: 2026-12-23T15:50:05Z
    from: HUMAN_ACCEPTANCE
    comment: 'після 340px не видно частину другої колонеи в Attention Comparison [Image #1] зменши падінки коміпок замість className="px-4 py-3 text-left font-normal" зроби className="px-2 py-3 text-left font-normal sm:px-4", для колонки Actual className="px-2 py-3 text-right whitespace-nowrap sm:px-4"Зменшити gap у колонці Actual дозалдь переноси в p className="data-table-figures whitespace-normal group-hover:text-foreground sm:whitespace-nowrap"'
---

# US-07-02-web — Implementation

Paths are under `apps/web/src/`; `an/` = `features/analytics/`, `dg/` = `an/components/dashboard-gate/`,
`wtg/` = `features/focus/components/week-tab-gate/`. AC numbers are those of `spec.md`.

## Feedback addressed

Rerun: `tests.md` v3 (owner at `HUMAN_ACCEPTANCE`).

| Comment | Change |
| --- | --- |
| Second column head without the version | `dg/comparison-table.tsx`: "Planned" / "Заплановано", from the existing `focus.plan.form.planned` |
| Total row `align-middle` | `<tr className="bg-muted align-middle">` there; no test (styling only) |
| F5, option (a): a new week returns to Current | `dg/index.tsx`: `DashboardSections` is keyed by `week.weekStart` |
| The three Ukrainian texts approved | no change |

The paddings and wrapping of the earlier rounds stay as built.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `lib/api/version-attention.ts` (new), `get-week-attention.ts` | row and version checks moved to the shared file; types re-exported | 1 |
| `lib/api/get-dashboard.ts` | both versions with rows and `deviation`, checked; both `null` or both valid | 1–5 |
| `features/i18n` (`format-number.ts`, messages) | `formatPercentagePoints`; `common.percentagePoints`, `dashboard.viewPlan`, `dashboard.comparison.*` | 1, 5, 6 |
| `components/ui/pill-button`, `styles/pill-variants.ts` | `disabled`, optional `onClick`, disabled look | 5 |
| `components/ui/{rounding-info,goal-state-badge,needs-review-badge,plan-goal-cell,total-header-cell,actual-cell}/` | moved from `focus` with the changes of spec → Components; old files removed | 1, 2 |
| `components/ui/unplanned-header-cell/` (new), `wtg/comparison-table.tsx`, `dg/comparison-table.tsx` | the shared Unplanned Attention row header (F1) | 2 |
| `components/ui/rounding-info/use-tap-tooltip.ts`, `types.ts` | new `onFocus`: a keyboard focus opens the Tooltip a frame later (Deviations) | 2 |
| `hooks/use-compared-version.ts`, `lib/utils/{plan-goal-state,planned-total-of}.ts`, `types/{compared-version,plan-goal-state}.ts` | moved from `focus`; importers switched | 3 |
| `features/focus/index.ts` | exports `weeklyFocusHref` | 6 |
| `dg/` (from `summary-gate/`) | gate, `dashboard-sections`, `comparison-section`, `comparison-table`, `no-plan-comparison`, `no-value`; cards take the version | 1–5, 7 |
| `an/components/{dashboard-fallback,plan-link-gate}/`, `an/utils/{deviation-tone,summary-shares}.ts`, `an/{types,index}.ts` | skeleton with the section, header link, Δ tone | 1, 3, 6, 7 |
| `app/[locale]/(protected)/dashboard/page.tsx` | `actions` link in its own `PeriodBoundary`; new gate and fallback | 6, 7 |

## Deviations from the plan

- By the owner's decision of 2026-12-23T16:26:47Z: the head carries no version number (spec → Table
  "Planned (v‹n›)", AC-3 "the Planned column and its number"; the pills keep theirs), and a re-read
  with another `weekStart` returns to Current (spec → Route and Open points F5, plan → Impact).
  Weekly Focus → Comparison is unchanged and keeps "Planned (v‹n›)".
- Compact cell padding between `md` and `lg` (F6); plan and spec state no padding.
- Spec → Table says numbers do not wrap; by the owner's comment the times in Actual may wrap below
  `sm`. From `sm` they do not.
- Weekly Focus shares the three header cells, so `wtg/plan-table.tsx` and `wtg/comparison-table.tsx`
  take their paddings in the visible cells below `sm` and on the Goal head between `md` and `lg`;
  otherwise the heads would not line up. This goes beyond spec → Components: long `uk` values
  overflowed (441 px in a 428 px card) without it. From `lg` it is as before.
- `UnplannedHeaderCell` is not in the plan; REVIEW F1 asks for it.
- `DashboardVersion` is `Omit<VersionAttention, 'goals'> & {…}`, not `VersionAttention & {…}`: the
  intersection of the two `goals` arrays hides `deviation` from `map` (typecheck error).
- `useTapTooltip` got an `onFocus`, beyond the move and `max-w-56`. The Radix Tooltip closes on a
  scroll of an ancestor, and the scroll that shows a focused button is reported after the focus, so
  About rounding below the fold opened and closed at once. The focus now opens it after one animation
  frame (spec → Accessibility); a focus from a press is left to the click. Weekly Focus shares it.

## Green run

Run after the last source edit of this round (`pnpm dev` was already running).

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | 0 | 757 files, 14024 tests passed; lint 0 errors, 3 warnings in files this story does not touch |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 379 passed |
| `pnpm turbo run build --filter=@archipelago/web` | 0 | built |
| `playwright test dashboard.browser-spec.ts no-horizontal-scroll.browser-spec.ts` | 0 | 66 passed in Chromium, Firefox and WebKit, against the running `pnpm dev` |
| `pnpm format:check`; `node scripts/pattern-check.mjs --gate` | 0 | clean |

## Test repairs

| File | Change | Why technical |
| --- | --- | --- |
| `features/focus/utils/plan-allocation.spec.ts` | `PlanGoalState` imported from `@/types/plan-goal-state` | the type moved (plan → Impact) |
| `apps/web/e2e/no-horizontal-scroll.browser-spec.ts` | `scrollIntoViewIfNeeded()` before the click on About rounding | Playwright scrolled and clicked in one frame; in Chromium the late scroll event closed the Tooltip, so the box was `null`. Expectations unchanged |

Its SHA-256 in `tests.md` already holds this repair.

## Notes for review

- `pattern-check` §9 lines that stay, each under the exception of 09-styles "Column widths,
  paddings and hide classes stay in the table's JSX":
  - `features/analytics/components/dashboard-gate/comparison-table.tsx`,
    `features/focus/components/week-tab-gate/comparison-table.tsx` and
    `features/focus/components/week-tab-gate/plan-table.tsx` (column heads and cells: padding,
    alignment, `hidden … sm:table-cell`);
  - `components/ui/plan-goal-cell/index.tsx` and `components/ui/unplanned-header-cell/index.tsx`
    (the row header's `px-2 py-3 text-left font-normal sm:px-4 md:px-2 lg:px-4`).
- The focus fix has no jsdom case, and the committed keyboard browser check does not guard it in
  Chromium or Firefox: before the fix it passed there, seeing the tooltip before it closed.
- The card check runs on 90-minute data, so longer values at 768 px are not guarded by a test.
- The outside Goals' "share · time" line does not wrap. With "100,0% · 12 год 45 хв" at 320 px
  `uk` the table is 1 px wider than its card, inside the cell padding.
- Deferred manual check of `tests.md` (320 px Load error) was not made.
