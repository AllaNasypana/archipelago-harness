---
artifact_type: implementation_report
story: US-08-11-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-28T12:52:53Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-08/US-08-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-11-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-11-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-11-web/tests.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-web/spec.md, version: 2 }
---

# US-08-11-web — Implementation

## Changes

Paths under `apps/web/src/`.

| File | Change | AC |
| --- | --- | --- |
| `features/analytics/components/review-week-gate/index.tsx` | the stub replaced: the link only for `finalization === 'not_finalized'`, every outcome inside `KeptContent` | AC-1, AC-2, AC-4 |
| `features/reflections/index.ts` | exports `reflectionWeekHref` | AC-1 |
| `app/[locale]/(protected)/dashboard/page.tsx` | one wrapper in the `actions` `PeriodBoundary`: `PlanLinkGate`, then `ReviewWeekGate` | AC-1, AC-2 |
| `features/analytics/index.ts`, `features/i18n/messages/en.json`, `uk.json` | export and `dashboard.reviewWeek`, as left by TEST_FIRST | AC-1 |

AC-3 needed no code of its own (spec → BFF and data); the browser checks prove it.

Rerun for `tests.md` v2 (REVIEW F1, the Updated line counted once in `expectFinalizedDashboard`): no code
changed; the checks below were run again.

## Deviations from the plan

None.

## Green run

| Command | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0; 816 files, 15085 tests passed; lint 0 errors, 3 warnings, none in the story's files |
| `pnpm --filter @archipelago/web test:int` | exit 0; 23 files, 383 passed |
| `pnpm --filter @archipelago/web build` | exit 0 |
| `caffeinate -d -u pnpm --filter @archipelago/web test:browser` (default workers, load average about 8, measured just after) | exit 1; 6 failed, see below |
| `caffeinate -d -u pnpm exec playwright test --last-failed --workers=3` (in `apps/web`) | exit 0; 6 passed |
| `caffeinate -d -u pnpm exec playwright test --workers=3` (in `apps/web`, whole suite) | exit 0; 519 passed (Chromium, Firefox, WebKit) |
| `node scripts/pattern-check.mjs --gate` | 0 lines to fix |

The browser runs used the database and the dev server already running on port 3000.

The default-worker run failed 6 tests; the same 6, then the whole suite, passed with `--workers=3`. Version 1 of
this report recorded 519 passed with default workers on the same code. The failures (timeouts of 5 s, one
server error) are consistent with load; the cause was not diagnosed.

- US-08-11 Back (Chromium, Firefox) and sidebar (Firefox): inside `finalizeShownWeek`, Finalize Week still
  disabled, or the dialog still at "Finalizing…".
- Not this story's tests: the Dashboard banner keyboard path (WebKit, title not there in time; that page's header is the one this story changes, but the account there is before its
  first week, so neither link is drawn), an offline
  Restore goal (WebKit, sign-up answered 500), a Weekly Attention drawing (Chromium).

## Test repairs

None. The SHA-256 of the six test files equals `tests.md` → Test file hashes.

## Notes for review

- `analytics` now imports the `reflections` index; no cycle, and `dashboard/page.spec.tsx` needed no new mock.
- §9: the link's `w-full whitespace-nowrap sm:w-auto` now stands in `plan-link-gate` and `review-week-gate`. Three layout utilities fixed by spec → Design; `PlanLinkGate` unchanged (plan → Patterns). The wrapper's set has no other use.
- `e2e/past-weeks.ts`, `finalizeShownWeek`: it waits with the default 5 s, which was not enough under the default
  workers on this machine (Green run). Left as is: the story's tests passed with `--workers=3`.
- At acceptance: the `analytics` (web) row of the module map (spec → Open points).
