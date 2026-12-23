---
artifact_type: implementation_report
story: US-07-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T19:05:33Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-07/US-07-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-05-web/spec.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-05-web/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-05-web/tests.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-api/spec.md, version: 2 }
---

# US-07-05-web — Implementation

## Changes

Paths under `apps/web/src/`; `gate/` = `features/analytics/components/dashboard-gate/`.

| File | Change | AC |
| --- | --- | --- |
| `lib/api/get-dashboard.ts` | `DashboardInsight`, `DashboardVersion.insights`; `toInsight` keeps only the listed fields and order, adds `goalName` from the same version's goals; a refused item or a non-array fails the read. TEST_FIRST stub removed | 1 |
| `lib/api/body-checks.ts` | `isNumber` (finite number); `isShare` uses it | 1 |
| `features/analytics/types.ts`, `constants.ts` | `DashboardVersionView.insights`, `INSIGHTS_TITLE_ID` | 1 |
| `features/i18n/messages/en.json`, `uk.json` | `dashboard.insights.*` as spec → Strings | 1, 3, 4 |
| `features/analytics/utils/insight-view.ts` | `insightView`: icon, tone, texts and link of the four kinds | 1, 3, 4, 5 |
| `styles/components.css`, `gate/summary-card.tsx` | `.icon-circle`, used by the card; same look | 1 |
| `gate/insight-item.tsx`, `gate/insights-section.tsx` | new Server Components: one `li`; the card with the list or the "no insight" line | 1, 3, 4 |
| `gate/dashboard-sections.tsx` | draws `shown.insights` after Focus Goals | 1, 2 |
| `gate/index.tsx` | `canAddContribution` (eligible Goals read only for a current week with Missing Activity, once); `viewOf` adds the section | 1, 3, 4, 5 |
| `features/analytics/components/dashboard-fallback/index.tsx` | three section skeletons | 6 |

## Deviations from the plan

`lib/api/body-checks.ts` is not in the plan: the finite-number check that `isShare` held inline is now
`isNumber`, which the three insight numbers need.

## Green run

All after the last code edit. `pnpm test:browser` ran Chromium, Firefox and WebKit against the already
running `pnpm dev`.

| Command | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | 5 of 5 tasks; 764 files, 14129 passed, 0 failed |
| `pnpm --filter @archipelago/web test:int` | 22 files, 379 passed |
| `pnpm --filter @archipelago/web test:browser e2e/dashboard.browser-spec.ts e2e/no-horizontal-scroll.browser-spec.ts` | 102 passed |
| `pnpm --filter @archipelago/web build` | exit 0 |
| `pnpm format:check` | exit 0 |
| `node scripts/pattern-check.mjs`, and with `--gate` | nothing found |
| `pnpm --filter @archipelago/web lint` | 0 errors, 3 warnings, none in story files |

## Test repairs

None.

## Notes for review

- The eligible Goals read follows every page and repeats on each page re-read; the skeleton waits for
  it (plan → Impact, spec review F1: kept as specified).
- The avatar of `profile-menu` and the step number of `wizard-progress` still hold the round utilities
  inline, as spec → Design says.
- At acceptance: the `analytics` web row of the module map should name the Insights section and its
  second read (the eligible Goals).
