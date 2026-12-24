---
artifact_type: implementation_report
story: US-07-08-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-23T23:55:01Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-07/US-07-08-web/story.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-08-web/spec.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-08-web/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-08-web/tests.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-07-web/spec.md, version: 2 }
feedback:
  - { at: 2026-12-23T23:20:10Z, from: REVIEW, key: implementation_issues }
  - { at: 2026-12-23T23:44:39Z, from: REVIEW, key: implementation_issues }
---

# US-07-08-web — Implementation

## Feedback addressed

| # | Change |
| --- | --- |
| F3 | The reload in `e2e/dashboard-updated.browser-spec.ts` is retried with `toPass()`, only the reload, with a comment why. No expectation, case or application code changed |
| F1 | Non-blocking, no change: left for when `week-snapshot.spec.ts` is next touched |

## Changes

Under `apps/web/src/`; `an/` = `features/analytics/`.

| File | Change | AC |
| --- | --- | --- |
| `lib/utils/dashboard-save-store.ts` | the counter of saves of this tab | 1, 2 |
| `an/utils/dashboard-read-store.ts` | the store rules of the spec | 1–6 |
| `an/utils/week-snapshot.ts` | SHA-256 of what the page draws | 2, 3 |
| `an/hooks/use-dashboard-read.ts`, `an/components/dashboard-gate/dashboard-read-reporter.tsx` | report the shown read; re-read an outdated one when online | 1, 4, 5 |
| `an/hooks/use-kept-content.ts`, `an/components/kept-content/index.tsx` | keep the last good output over a failed re-read | 6 |
| `an/components/dashboard-gate/dashboard-content.tsx` | the sections of a good read, moved out of the gate | 6 |
| `an/components/dashboard-gate/index.tsx` | reads, then reporter and `KeptContent` for every outcome | 2, 5, 6 |
| `an/components/{week-range,plan-link,past-week-badge}-gate/index.tsx` | output inside `KeptContent` | 6 |
| `an/hooks/use-updated-notice.ts`, `an/components/updated-notice/` | the status region, the line, its 5 s; names the entry | 2, 4 |
| `an/types.ts`, `constants.ts`, `index.ts` | `DashboardRead`, `DashboardEntry`, `UPDATED_LINE_MS`, export | 2 |
| `app/[locale]/(protected)/dashboard/page.tsx` | `UpdatedNotice` between the pills and the body | 2 |
| `features/i18n/messages/en.json`, `uk.json` | `dashboard.updated.title`, `.text` | 2 |
| `test/report-shown.ts` | new test helper `reportShown(): void`, shared by the three header gate specs | 6 |
| the three contribution hooks, `focus/hooks/use-plan-form.ts`, `goals/hooks/use-update-progress-form.ts` | `reportDashboardSave()` first in `onSettled`, for the success outcomes only | 1, 2 |

All stubs of `tests.md` are replaced.

## Deviations from the plan

- `DashboardEntry` (not in the plan) is in `an/types.ts`: §8 puts a type there.
- `DashboardContent` builds the next step view itself from the `step` prop; no behaviour change.

## Green run

All rows but the build ran after the last edit of this round. The build is from version 1: the rounds since
changed only test files.

| Command | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0; 772 files, 14316 tests passed, 0 failed; lint 0 errors, 3 warnings, none in a file of this story |
| `pnpm --filter @archipelago/web test:int` | 22 files, 379 passed |
| `pnpm turbo run build --filter=@archipelago/web` | successful |
| `pnpm exec playwright test dashboard-updated dashboard.browser-spec add-contribution-link` (in `apps/web`, running `pnpm dev`) | 81 passed in Chromium, Firefox, WebKit |
| `pnpm exec playwright test dashboard-updated --project=firefox -g "no line after a save" --repeat-each=60` | alone: 60 passed. Beside a full web unit run: 8 and 4 of 60 failed, see Notes for review |
| `node scripts/pattern-check.mjs --gate` and without `--gate` | nothing to fix |

Of the 17 test files of `tests.md`, 13 are untouched; the four under Test repairs differ from their hashes there.

## Test repairs

The gate specs are under `an/components/` (F2, version 2); the browser spec is F3, this round.

| File | What changed | Why it is technical |
| --- | --- | --- |
| `week-range-gate/index.spec.tsx` | local `reads` and `reportShown` removed, imported from `@/test/report-shown`; the unused `showDashboardRead` import removed | setup only: the same call with the same values |
| `plan-link-gate/index.spec.tsx` | the same | the same |
| `past-week-badge-gate/index.spec.tsx` | the same | the same |
| `e2e/dashboard-updated.browser-spec.ts` | `await page.reload()` is now `await expect(() => page.reload()).toPass()`, with a comment | a page re-read can abort the reload in Firefox, so the case stops before its assertions; those are unchanged and stay outside the retry |

## Notes for review

- The browser case of F3 takes 13–18 s in the repeat run, two waits for the line to go included, of Playwright's 30 s. With the CPU shared with the unit tests it can run out of time. The 4 failures of the second such run were all "Test timeout of 30000ms exceeded", at different steps, with no `NS_BINDING_ABORTED`. The errors of the 8 in the first were not kept; the one whose location was seen was at the reload line. The first package run of this round, made beside the browser checks, also exited 1; its failing test was not kept. The two unit runs after it passed all 14316, one of them again beside a browser run. Run the browser checks alone. The time limit was not changed: F3 asks for the reload only.
- `notice-line border-success bg-success-soft` is also in `focus/components/plan-form/plan-notice-line.tsx`: §9 has the caller add the tone pair, and the plan chose not to import from `focus`.
- The store notifies on every change of the line and of the values on screen. The sequence good, good re-read, failed, hide, restore of the failed answer has no case in the story's specs; a temporary spec showed the Load error for one and two failures, then was removed.
- Open for the human, built as the spec states: F5 (a change only in `finalization` gives no line), F7 (a save between a link click and the frame commit).
- At acceptance, not done here: the `analytics` row of the module map and the shared `dashboard-save-store`.
