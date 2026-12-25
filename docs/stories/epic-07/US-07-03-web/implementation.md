---
artifact_type: implementation_report
story: US-07-03-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T17:18:18Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-07/US-07-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-03-web/spec.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-03-web/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-web/tests.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-02-api/spec.md, version: 1 }
---

# US-07-03-web — Implementation

Paths are under `apps/web/src/`; `an/` = `features/analytics/`, `dg/` = `an/components/dashboard-gate/`.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `lib/api/get-dashboard.ts` | `priority`, `progress`, `allTimeMinutes` checked and returned on the `goals` rows | 2, 6 |
| `features/i18n/messages/{en,uk}.json` | `dashboard.focusGoals`, the texts of spec → Strings | 1, 2 |
| `dg/focus-goals-section.tsx` | the section and its table, replacing the stub | 1, 2, 4 |
| `dg/index.tsx`, `dg/dashboard-sections.tsx` | the section rendered per version, the chosen one after the comparison | 1, 3, 5 |
| `an/types.ts`, `an/constants.ts` | `DashboardVersionView.focusGoals`, `FOCUS_GOALS_TITLE_ID` | 1, 3 |
| `an/components/dashboard-fallback/index.tsx` | two section skeletons | 6 |

## Deviations from the plan

- The progress cell's wrapper is `flex items-center justify-end gap-2`, as in the Goals table with
  the right alignment of spec → Table, where the plan names `inline-flex items-center gap-2`. The
  percent has `w-10 text-right`, as the mockup draws it, so that the bars line up.

## Green run

After the last source edit.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | 0 | 758 files, 14056 tests passed; lint 0 errors, 3 warnings, none on a line of this story |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 379 passed |
| `playwright test dashboard.browser-spec.ts no-horizontal-scroll.browser-spec.ts` | 0 | 75 passed in Chromium, Firefox and WebKit, against the running `pnpm dev` |
| `pnpm format:check`; `node scripts/pattern-check.mjs --gate` | 0 | clean |

## Test repairs

None.

## Notes for review

- `pattern-check` without `--gate` prints six §9 lines, all in
  `apps/web/src/features/analytics/components/dashboard-gate/focus-goals-section.tsx`: column head
  and cell paddings, alignment and hide classes, the same sets as `comparison-table.tsx`,
  `plan-goal-cell` and `contribution-table.tsx`. They stay under the exception of 09-styles
  "Column widths, paddings and hide classes stay in the table's JSX".
- The width check uses 90-minute values only; longer durations at 768 px in `uk` are not
  guarded by a test.
- The deferred manual check of `tests.md` (320 px Load error) was not made.
- For acceptance: the `analytics` web row of `docs/architecture/module-map.md` names the new section.
