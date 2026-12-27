---
artifact_type: implementation_report
story: US-08-02-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-27T09:23:32Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-08/US-08-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-02-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-02-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-web/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-api/spec.md, version: 2 }
---

# US-08-02-web — Implementation

## Changes

Paths are under `apps/web/src/`. `U/` = `components/ui/`, `R/` = `features/reflections/`,
`A/` = `features/analytics/`, `V/` = `R/components/reflection-view/`.

| File | Change | AC |
| --- | --- | --- |
| `lib/api/version-attention.ts`, `get-dashboard.ts` | `toComparedVersion`; the Dashboard adapter adds only its own fields | 1, 2 |
| `lib/api/list-past-weeks.ts` | `toWeek` exported | 1 |
| `lib/api/get-week-review.ts` | `getWeekReview`, `WeekReview`, shape check | 1, 4–6 |
| `lib/utils/week-schema.ts`, `features/focus/schemas/weekly-focus-query-schema.ts` | `weekSchema` moved, shared | 5 |
| `U/{no-value,summary-grid,summary-cards,comparison-section,comparison-table}` | Moved from `A/`; `isPast` replaces `period`, typed on `ComparedVersion` | 1–4 |
| `U/{summary-skeleton,version-pills,no-plan-comparison}` | Taken out of `DashboardFallback`, `DashboardSections` and the old no-plan part | 2, 4, 6 |
| `A/` (`dashboard-content`, `dashboard-sections`, `dashboard-fallback`, `types`, `constants`) | Use the shared parts; old files, type and constant removed; same output | — |
| `R/schemas/reflection-query-schema.ts`, `R/utils/{reflection-href,redirect-to-overview,require-week-review}.ts` | URL value, redirect, the one read | 5, 6 |
| `R/components/{overview-header,week-status-badge,reflection-load-error,week-review-fallback,reflection-fallback}` | Header, moved badge, load error with a `title`, skeletons | 1, 6, 7 |
| `V/{index,week-review-gate,week-content,week-sections,week-load-error}.tsx` | Overview or week; one `PageHeader` for both outcomes | 1–7 |
| `R/index.ts`, `app/[locale]/(protected)/reflection/page.tsx` | Exports the view and its fallback; two boundaries | 1, 5, 6 |
| `features/i18n/messages/{en,uk}.json` | `reflections.week.*` | 1, 6 |

## Deviations from the plan

- `SummaryShares` is in `U/summary-cards/types.ts`, not inside `summary-shares.ts` (§8).
- `DashboardFallback` drops `'use client'`: its hook moved to `SummarySkeleton`.

## Green run

After the last source edit.

| Command (exit code) | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` (0) | 5 tasks successful; 14446 tests passed; 3 old lint warnings, none in a story file |
| `pnpm --filter @archipelago/web test:int` (0) | 23 files, 383 passed |
| `pnpm --filter @archipelago/web build` (0) | built |
| `caffeinate -d -u pnpm exec playwright test reflection-week reflection-overview no-horizontal-scroll dashboard` (in `apps/web`, running `pnpm dev`) (0) | 264 passed in Chromium, Firefox and WebKit |
| `node scripts/pattern-check.mjs --gate` (0) | nothing found |
| `node scripts/pattern-check.mjs` (1) | 0 comment or lint lines; 4 §9 lines, see Notes |
| `pnpm format:check` (0) | all files formatted |

## Test repairs

None. The hashes of the test files match `tests.md`.

## Notes for review

- **§9, `apps/web/src/components/ui/comparison-table/index.tsx` lines 64–73:** the four header class
  sets also stand in `focus-goals-section.tsx`. Exception: `09-styles.md`, data tables, "Column
  widths, paddings and hide classes stay in the table's JSX" (US-03-04-web). The markup is the
  moved Dashboard table, unchanged.
- `requireWeekReview` redirects on any status 400: the adapter makes a 400 on another field
  `unexpected`, so only a refusal of `week` arrives.
- As the plan's Impact says, until the inline swap (and without JavaScript) the page column is
  empty, for the overview too. The browser check of Loading holds the stream instead.
- SPEC_REVIEW F4 (focus after a failed background re-read) is not handled; US-08-06-web asks again.
- At acceptance: the module map rows `reflections` and `analytics`.
