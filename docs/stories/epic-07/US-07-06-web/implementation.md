---
artifact_type: implementation_report
story: US-07-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T20:08:28Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-07/US-07-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-06-web/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-06-web/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-06-web/tests.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-05-web/spec.md, version: 1 }
---

# US-07-06-web — Implementation

## Changes

Paths under `apps/web/src/`; `an/` = `features/analytics/`, `gate/` = `an/components/dashboard-gate/`.

| File | Change | AC |
| --- | --- | --- |
| `an/utils/require-next-step.ts` | stub replaced: the reads of spec → The next step, in order, stopping at the first answer; `null` for a failed read | 1–6 |
| `an/utils/next-step-view.ts` | stub replaced: icon, texts, address and `isCreate` of the five kinds | 1–5 |
| `an/types.ts` | `NextStep`, `NextStepView` (added by TEST_FIRST, kept) | 1–5 |
| `gate/next-step-link.tsx` (new) | the step's `ButtonLink` | 1–5 |
| `gate/empty-dashboard.tsx` (new) | card `StateBlock` with the step's link and, for `plan`, Add Contribution | 2–5 |
| `gate/no-plan-comparison.tsx` | `hasTime` → `link`; Current Week draws it and the Contributions link; Previous Week as before | 1, 6 |
| `gate/index.tsx` | without a plan: next step in the Current Week only; Empty Dashboard or Load error at 0 min | 1–6 |
| `features/i18n/messages/en.json`, `uk.json` | spec → Strings; `comparison.noPlan.withoutTime` removed | 1–5 |
| `features/goals/index.ts`, `features/projects/index.ts` | export `goalListHref` (`requireHasAnyGoal` was exported by TEST_FIRST); `createGoalHref`, `projectListHref` | 1, 4, 5 |
| `components/ui/state-block/index.tsx` | `wrap-anywhere` on the `h2` | 4 |

All stubs of `tests.md` are replaced.

## Deviations from the plan

None.

## Green run

After the last code edit; run from the repository root unless a directory is named.

| Command | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0; 766 files, 14161 tests passed |
| `pnpm --filter @archipelago/web test:int` | exit 0; 22 files, 379 tests passed |
| `pnpm turbo run build --filter=@archipelago/web` | exit 0 |
| `pnpm exec playwright test -g "US-07-06-web\|US-07-02-web AC-5" --workers=2 --timeout 45000` (`apps/web`) | 57 passed; Chromium, Firefox, WebKit |
| `pnpm exec playwright test e2e/{dashboard,no-horizontal-scroll,add-contribution-link,offline-actions}.browser-spec.ts --workers=2 --timeout 45000` (`apps/web`) | 186 passed |
| `node scripts/pattern-check.mjs`, `--gate` | nothing found, 0 lines to fix |

The second run is the whole browser suite (186 tests in 4 files). `tests.md` lists no deferred
manual checks.

## Test repairs

None. The seven test files have the SHA-256 recorded in `tests.md`.

## Notes for review

- `gate/empty-dashboard.tsx` holds the action wrapper of spec → Design
  (`flex flex-col justify-center gap-3 sm:flex-row`). `PageStateBlock` has a longer, different set
  (widths below `sm`, its own `mt-6`), so this is not a second copy.
- For acceptance: the `analytics` web row of `docs/architecture/module-map.md` should name the next
  step, its reads and the Empty Dashboard.
