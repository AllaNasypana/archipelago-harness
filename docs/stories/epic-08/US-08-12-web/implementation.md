---
artifact_type: implementation_report
story: US-08-12-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-28T13:41:26Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-08/US-08-12-web/story.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-web/spec.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-web/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-api/spec.md, version: 2 }
---

# US-08-12-web — Implementation

## Changes

Paths under `apps/web/src/`. The test files and the fixture are as TEST_FIRST wrote them.

| File | Change | AC |
| --- | --- | --- |
| `lib/api/get-week-planning-state.ts` | `PlanningState.reviewable: boolean`; `toState` refuses a non-boolean and returns the value | AC-1, AC-3 |
| `features/focus/components/week-banner-gate/index.tsx` | a past week that is reviewable and not finalized passes a `Link` (`link text-sm`, `reflectionWeekHref(locale, view.weekStart)`) as the `Banner` `action`; doc comment updated | AC-1, AC-2 |
| `features/i18n/messages/en.json`, `uk.json` | `focus.page.pastBanner.review` | AC-1 |

`next/link` with `href` only: `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/02-components/link.md`.

## Deviations from the plan

None.

## Green run

| Command | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0; 5 of 5 tasks successful; 816 files, 15096 tests passed, 0 failed |
| `pnpm --filter @archipelago/web test:int` | exit 0; 23 files, 383 tests passed, 0 failed |
| `caffeinate -d -u pnpm --filter @archipelago/web test:browser weekly-focus no-horizontal-scroll` | exit 0; 270 passed (Chromium, Firefox, WebKit), the 18 of this story among them |
| `pnpm lint` (in `apps/web`) | 0 errors; 3 warnings, none in a file of this story |
| `node scripts/pattern-check.mjs` and `--gate` | nothing to fix |

## Test repairs

None.

## Notes for review

- No deferred manual check.
- At `HUMAN_ACCEPTANCE`: the `focus` row (web) of `docs/architecture/module-map.md` should name the
  review link and the import of `reflections`.
