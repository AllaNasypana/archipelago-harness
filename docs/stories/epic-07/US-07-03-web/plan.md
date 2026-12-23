---
artifact_type: implementation_plan
story: US-07-03-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T17:05:08Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-07/US-07-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-03-web/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-web/spec.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-03-web/spec-review.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-02-api/spec.md, version: 1 }
---

# US-07-03-web — Plan

## Approach

`toDashboardVersion` stops dropping `priority`, `progress` and `allTimeMinutes` of the Focus rows. A new server-rendered `FocusGoalsSection` draws one version's table; `viewOf` renders it for both versions and `DashboardSections` shows the chosen one after the comparison, so the existing version choice covers it with no new state. No new route, request, hook, shared class or dependency.

## Changes

Paths are under `apps/web/src/`; `gate/` is `features/analytics/components/dashboard-gate/`.

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 1 | `lib/api/get-dashboard.ts` (modify) | A `goals` row of `DashboardVersion` also has `Pick<DashboardFocusGoalResponseDto, 'priority' \| 'progress' \| 'allTimeMinutes'>` (type import from `@archipelago/api-client`). Check them in the existing per-row map of `toDashboardVersion`, per spec → BFF and data: `PRIORITIES` of `@/lib/utils/form-fields`, widened to `readonly unknown[]` for `includes` (no new list); `isCount` and at most 100; `isCount`. `unplannedGoals` and `version-attention.ts` unchanged | 2, 6 |
| 2 | `features/i18n/messages/en.json`, `uk.json` (modify) | `dashboard.focusGoals`, the keys and texts of spec → Strings | 1, 2 |
| 3 | `features/analytics/types.ts`, `constants.ts` (modify) | `DashboardVersionView.focusGoals: ReactNode`; `FOCUS_GOALS_TITLE_ID` beside `COMPARISON_TITLE_ID` | 1, 3 |
| 4 | `gate/focus-goals-section.tsx` (create) | `FocusGoalsSection({ locale: Locale; period: DashboardPeriod; version: DashboardVersion }): ReactElement`, server, UI only: section, heading with the version, explaining line, table, as spec → Table, Design, Accessibility. `PriorityBadge` takes no `className`: the badge under the name sits in a `lg:hidden` wrapper, the whole Project line is `xl:hidden`. Progress: `ProgressBar size="sm" className="hidden lg:block"` and the percent in an `inline-flex items-center gap-2` span. `next/link` for the name | 1, 2, 4 |
| 5 | `gate/index.tsx` (modify) | `viewOf` also returns `focusGoals`; the doc comment names the third section. No-plan and Load error branches unchanged | 1, 3, 5, 6 |
| 6 | `gate/dashboard-sections.tsx` (modify) | Renders `shown.focusGoals` after `ComparisonSection`; the doc comment, which names two parts, follows | 1, 3 |
| 7 | `features/analytics/components/dashboard-fallback/index.tsx` (modify) | Two `card section-card` skeletons of the same shape, written once and mapped, in the same `role="status"` | 6 |

## Impact

- **Existing expectations that change:** the three `update` rows below (`app-shell-messages`, `get-dashboard`, `dashboard-fallback`).
- **Setup only, done by TEST_FIRST, expectations unchanged:**
  - `test/fixtures/dashboard-week.ts`: `dashboardGoal` defaults the three fields; the two Goals of `dashboardVersion` differ in priority and progress, and `allTimeMinutes` differs from `minutes`, so a swapped value fails.
  - `gate/dashboard-sections.spec.tsx`: `goalRows()` takes every row header of the page (`slice(0, -2)`) and would count the new table. Scope it, and `plannedCells()`, to the Attention Comparison table.
  - `e2e/dashboard-data.ts`: `DashboardData` also returns `project`, the Project's name.
- **Spec open point, decided:** `dashboardData` keeps its priorities, progress and minutes. The browser rows tell values apart by column and line label, distinct values are proven in component tests, and new data would move the `3 h` / `3 h 30 min` expectations of `dashboard.browser-spec.ts`.
- **Unaffected:** `comparison-table.spec.tsx` (renders its table alone), `gate/index.spec.tsx` existing cases, the delivered browser checks (scoped to the comparison table by name), `page.spec.tsx`, Weekly Focus.
- **Rendering and data:** still one read. Both versions' tables are rendered on the server, as the two delivered parts are; each grows with its plan's Goals only (BR-019 bound). No write.
- **Review notes F2, F3:** both kept as the spec decides (row header in the section; `data-table-figures group-hover:text-foreground` on the time lines).
- **For acceptance:** the `analytics` web row of `docs/architecture/module-map.md` names the new section.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | React Compiler | No memo hooks, no new state (#4, #6) |
| 6 | Suspense | No new boundary or read; the existing fallback gets the section's skeleton (#7); a failed read stays a value (#5) |
| 7 | BFF errors | A wrong body is `unexpectedFailure`, only listed fields are returned, type from the generated client (#1) |
| 8 | File roles | A UI-only part flat in its one importer's folder; types and constants in their files; no `index.ts` export (#3, #4) |
| 9 | Styles | Shared `.card`, `.section-card`, `.section-title`, `.data-table*`, `.numeric`; no new class set to home (#4, #7). **Exception:** the cell classes repeat those of `comparison-table.tsx` and `plan-goal-cell`, and `pattern-check` will flag them; "Column widths, paddings and hide classes stay in the table's JSX" (§9, data tables). IMPLEMENTATION names `focus-goals-section.tsx` and this sentence in `implementation.md` → Notes for review (#4) |
| 9a | Interactive elements | Only name links (`link` utility), no clickable row; named table, `th scope` col and row, muted text to `foreground` on hover (#4) |
| 10 | Localization | Every text in `en` and `uk`; `formatDuration`, `formatPercent`, `formatInteger`, `formatMessage`; links keep the locale (#2, #4) |
| 12 | Tests | Component specs by role and name; browser checks with `signUp` and `dashboardData` (matrix) |

## Migration

None.

## Decisions

No new library, pattern or ADR need. No new Next.js API or config; `Link` is used as delivered (`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/02-components/link.md`).

## AC → test matrix

`A/` is `apps/web/src/features/analytics/components/`. The case names refer to the rows of spec → Tests, which hold the assertions. jsdom applies no CSS, so in component cases Project, Priority and both times stand twice in a row: query the cells and the row header separately. Browser specs read `dashboard.focusGoals` inside the test, so the other tests still load while red.

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| 1 | component | A/dashboard-gate/focus-goals-section.spec.tsx (new) | table and six headers, `en`/`uk`; rows in the given order; explaining line; no Planned or share; progress 0 and 100, no `progressbar`; Completed / archived and Completed / archived Project / Active badges |
| 1 | component | A/dashboard-gate/index.spec.tsx | section follows the comparison |
| 1 | unit, existing | apps/web/src/lib/utils/plan-goal-state.spec.ts | badge order |
| 1 | unit | update apps/web/src/features/i18n/utils/app-shell-messages.spec.ts | "has the spec texts": `expected.dashboard` of both locales gains `focusGoals` (spec → Strings); this is the spec's Strings row, since the case compares the whole namespace |
| 1 | browser | apps/web/e2e/no-horizontal-scroll.browser-spec.ts | one test per locale, `versions: 2` with time, resizing over 320, 640, 768, 1024, 1280: on Current and Original no page scroll and the table fits its card (`expectFitsItsCard`, local to this file); Original rows show Project, Priority, both times and percent once each among visible elements; columns and bar per width. Covers both browser rows of AC-1 |
| 2 | component | A/dashboard-gate/focus-goals-section.spec.tsx | week and all-time differ, cells and lines, `en`/`uk`; Previous Week texts; "0 min" for one Goal and for a whole week, all-time kept and 0, no "—" |
| 3 | component | A/dashboard-gate/dashboard-sections.spec.tsx | Original changes rows and heading number, shared Goal keeps All time, Current restores; re-read with Original chosen shows new progress, state (Active → Completed), week and all-time values, none of the old |
| 3 | component, existing | A/dashboard-gate/dashboard-sections.spec.tsx | the three re-read, new week and failed re-read cases |
| 3 | browser, existing | apps/web/e2e/dashboard.browser-spec.ts | period change returns to Current |
| 4 | component | A/dashboard-gate/focus-goals-section.spec.tsx | href `/<locale>/goals/<id>`; the only link or button of its row |
| 4 | browser | apps/web/e2e/dashboard.browser-spec.ts | Original chosen: from About rounding, Tab (WebKit Alt+Tab) to the first then second name in this table, Enter → Details with that `h1` |
| 5 | component, existing | A/dashboard-gate/index.spec.tsx | no plan: no table (passes before the code) |
| 6 | component | update A/dashboard-fallback/index.spec.tsx | five cards: three summary, then two `section-card` each with four skeleton bars, one status |
| 6 | unit | update apps/web/src/lib/api/get-dashboard.spec.ts | expected planned rows of `mapped`, idle ones included, carry the three fields; outside rows are sent without them and accepted; progress 0 and 100, all-time 0; each field missing, `P4`, progress −1, 101, 1.5, all-time −1, 1.5 → unexpected |
| 6 | component, existing | A/dashboard-gate/index.spec.tsx, A/dashboard-gate/dashboard-load-error.spec.tsx | one Load error and no table; Try again pending |
| 6 | unit, existing | apps/web/src/features/analytics/utils/require-dashboard.spec.ts | session redirect |
| 1, 2 | browser, existing | apps/web/e2e/no-horizontal-scroll.browser-spec.ts | 320 px: one version with and without time, no plan |
| 6 | browser, existing | apps/web/e2e/no-horizontal-scroll.browser-spec.ts | loading at 320 px |
| 6 | manual, deferred | US-07-01-web/tests.md → Deferred manual checks | Load error at 320 px: that row, unchanged block; next to the component row above |

## Checks

- `pnpm --filter @archipelago/web test:browser` (needs `pnpm db:up` and `pnpm dev`).
- `node scripts/pattern-check.mjs` without `--gate` (the gate skips §8 and §9): only the §9 cell classes named above.
