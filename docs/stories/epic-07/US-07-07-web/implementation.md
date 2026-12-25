---
artifact_type: implementation_report
story: US-07-07-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T21:40:23Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-07/US-07-07-web/story.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-07-web/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-07-web/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-07-web/tests.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
---

# US-07-07-web — Implementation

## Changes

Under `apps/web/src/`; `an/` = `features/analytics/components/`.

| File | Change | AC |
| --- | --- | --- |
| `lib/api/get-dashboard.ts` | `DashboardWeek.finalization`; the body check accepts `null` only for `current` and a status only for `previous` | 1-5 |
| `features/i18n/messages/en.json`, `uk.json` | the seven keys of spec → Strings | 1-4 |
| `features/contributions/index.ts` | exports `contributionListHref` | 3 |
| `an/dashboard-gate/past-week-notice.tsx` (new) | the banner of a status, the line before the first week, nothing for `null` | 1, 2, 4, 5 |
| `an/dashboard-gate/index.tsx` | draws the notice first, with and without a plan, outside `DashboardSections` | 1-5 |
| `an/dashboard-gate/no-plan-comparison.tsx` | takes the week; one Contributions link for both periods, shown only with tracked time | 3 |
| `an/past-week-badge-gate/index.tsx` | replaces the stub: `LockBadge` when finalized, else a neutral badge | 1, 2, 4, 5 |
| `app/[locale]/(protected)/dashboard/page.tsx` | the badge in the title, in its own `PeriodBoundary` | 1, 2, 4, 5 |

The export of `PastWeekBadgeGate` in `features/analytics/index.ts` came with `TEST_FIRST`; the stub is gone.

## Deviations from the plan

None.

## Green run

Every command ran after the last code edit.

| Command | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0, 5 of 5 tasks; 767 files, 14204 tests passed |
| `pnpm --filter @archipelago/web test:int` | 22 files, 379 tests passed |
| `pnpm --filter @archipelago/web test:browser dashboard.browser-spec.ts no-horizontal-scroll.browser-spec.ts` | 162 passed in Chromium, Firefox and WebKit, default workers; the WebKit timeouts of `tests.md` did not return |
| `node scripts/pattern-check.mjs --gate` | 0 lines to fix |
| `pnpm format:check` | all files pass |

## Test repairs

None. The SHA-256 of the ten files equals the table of `tests.md`.

## Notes for review

- `NoPlanComparison` now decides the link by `trackedMinutes > 0` for both periods. The Current Week reaches it only with time, so its block does not change.
- The deferred manual check of `tests.md` (320 px, Not Finalized with a plan) was not made.
- For acceptance: the web `analytics` row of the module map still says that the Previous Week by its status follows (spec → Open points).
