---
artifact_type: test_report
story: US-08-11-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-28T12:20:58Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-08/US-08-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-11-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-11-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-09-web/spec.md, version: 2 }
feedback:
  - { at: 2026-12-28T12:10:25Z, from: REVIEW, key: test_gap }
---

# US-08-11-web — Tests

## Tests

Paths under `apps/web/`. `gate` = `src/features/analytics/components/review-week-gate/index.spec.tsx`;
`page` = `src/app/[locale]/(protected)/dashboard/page.spec.tsx`;
`messages` = `src/features/i18n/utils/app-shell-messages.spec.ts`;
`flow` = `e2e/dashboard.browser-spec.ts`; `320` = `e2e/no-horizontal-scroll.browser-spec.ts`.

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | gate | `in %s, %s, links to the reflection of the week that was read` (`en`, `uk` × with a plan, without a plan, without time) | component |
| AC-2 | gate | `renders nothing for %s` (5 states) | component |
| AC-4 | gate | 4 cases of `ReviewWeekGate on a failed read`: first read, kept link, save in this tab, new `finalized` answer | component |
| AC-1 | page | `puts Review Week after the plan link in that one boundary` | component |
| AC-1 (BR-032) | messages | `has the spec texts in %s` (`en`, `uk`) | unit, update |
| AC-2 | flow | `before the first week of use the header has no link and no space for one` | browser, guard |
| AC-1, NFR-005 | flow | `keyboard path through View Plan and Review Week` | browser, update |
| AC-3 | flow | `Back from the finalized week shows it Finalized, with the same attention` | browser |
| AC-3 | flow | `the sidebar leads to the finalized week, its plan and time read-only` (sidebar, plan and time) | browser |
| AC-1, AC-2, NFR-006 | 320 | `Dashboard of a week %s, before and after it is finalized, …` (`en`, `uk` × with, without a plan) | browser, update |
| support | `e2e/past-weeks.ts` | `finalizeShownWeek(page, locale)` | helper, update |

Matrix rows covered by existing tests, unchanged: AC-3 offline (`use-page-reread.spec.tsx`), snapshot
(`week-snapshot.spec.ts`), read-only plan and time (`week-tab-gate/index.spec.tsx`,
`goal-contribution-table.spec.tsx`); NFR-006 before the first week of use (320); BR-032 key parity
(`messages.spec.ts`). All pass in `pnpm test` (the browser one was not run).

`messages` was missed by the plan: it compares the whole `dashboard` namespace, so the new key breaks it.
The expectation follows from spec → Strings.

## Stubs

| File | Stub |
| --- | --- |
| `src/features/analytics/components/review-week-gate/index.tsx` | new; `ReviewWeekGate(props: DashboardGateProps): Promise<ReactElement>` throws `not implemented` |
| `src/features/analytics/index.ts` | exports `ReviewWeekGate` |
| `src/features/i18n/messages/en.json`, `uk.json` | `dashboard.reviewWeek`, final text of spec → Strings (the browser specs locate by it) |

`dashboard/page.tsx` and `reflections/index.ts` are untouched.

## Red run

`pnpm --filter @archipelago/web test`: 16 failed, 15069 passed (2 files failed).

| Failing tests | Where |
| --- | --- |
| `gate`: all 15 (6 AC-1, 5 AC-2, 4 AC-4) | the stub call, `not implemented: ReviewWeekGate (en/uk)` |
| `page`: `puts Review Week after the plan link…` | gates expected `[PlanLinkGate, ReviewWeekGate]` → received one |

Browser: `caffeinate -d -u pnpm exec playwright test dashboard.browser no-horizontal-scroll -g "US-08-11"`
(in `apps/web`; Chromium, Firefox, WebKit; database and `pnpm dev` running): 21 failed, 3 passed.

| Failing tests (× 3 engines) | Where |
| --- | --- |
| `flow`: keyboard path; Back; sidebar (3) | `expect(reviewWeek).toBeVisible()` → element not found |
| `320`: the 4 week cases (en, uk × plan, no plan) | the same expect → element not found |

Passing by design (3): the `flow` guard of AC-2 (plan → "Guard": no link exists yet; it fails for a
wrapper that keeps its gap).

`messages` passes, because the key is part of the stubs. Before its update it failed with the key in
place (14 keys received, 13 expected).

Steps after the red point were proven with throwaway copies (the Review Week press replaced by
`page.goto` of the week), in all three engines, then deleted: finalize, Back, sidebar, plan and time, both
320 px halves passed; the pending week's title holds the pending badge. Controls for the negative
assertions: the not finalized week's contribution row had its two buttons, and the current week's plan has
the Edit Plan button. The Tab and Enter steps of the keyboard path need the link: see Green on entry.
The last edit of `flow` was followed by its own red run (9 failed, 3 passed, as above).

`pnpm exec tsc --noEmit`, lint (no warning in the story's files) and `node scripts/pattern-check.mjs --gate`
(0 lines) are clean.

## Green on entry

The code is complete, so the two AC-3 `flow` tests with the corrected assertion pass: no save is reported
and no line is shown. `caffeinate -d -u pnpm exec playwright test e2e/dashboard.browser-spec.ts
-g "US-08-11-web" --workers=3 --repeat-each=3`: exit 0, 36 passed (4 tests, 3 engines), the keyboard path
with its Tab and Enter steps among them.

Proof that the assertion can fail: a throwaway spec (deleted) made the Dashboard show the line on the path of
the Back test: Review Week, one hour saved in the Add Contribution form, Back to the week, finalize, Back.
`expectFinalizedDashboard` failed 9 times of 9 (3 per engine) at the count: expected 0, received 1. The
line was there at the first look after the badge and the notice, and stayed for 4.6 to 5 s. The former
assertion passed 4 times of 9 on the same path.

In the sidebar test the same count is a guard only: entering Previous Week by its pill uses the save up
(`dashboard-read-store.ts`, `changePeriod`), so a line is not expected there even after a save.

The other suites were not run again: only `flow` changed. Lint (no warning in the story's files), `tsc --noEmit`,
Prettier on `flow` and `node scripts/pattern-check.mjs --gate` (0 lines) are clean.

## Feedback addressed

Round of 2026-12-28T12:10:25Z, from REVIEW:

| Finding | Change |
| --- | --- |
| F1 | `flow`, `expectFinalizedDashboard`: the Updated line is counted once, without a retry, right after the badge and the notice are visible and before the Review Week check. Proven red (Green on entry) |
| F2, F3 (non-blocking, for the human) | no change |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/src/features/analytics/components/review-week-gate/index.spec.tsx` | `fc5abffb7932d7cec0f897c53037bcff36740955f4203be1ac51b8007ad9acdb` |
| `apps/web/src/app/[locale]/(protected)/dashboard/page.spec.tsx` | `f555728fc6dd557c2c62bcc4f3e38fdcb77bc68845e48a6179d362072c156d28` |
| `apps/web/src/features/i18n/utils/app-shell-messages.spec.ts` | `c8f20aab6b606f51abddb64f60be976d787d1992781cd4f6ead5ae53df2971ef` |
| `apps/web/e2e/dashboard.browser-spec.ts` | `dc852136dd0f52e7446975472406146b8558fb3702850dbe28213b8bdb1f4909` |
| `apps/web/e2e/no-horizontal-scroll.browser-spec.ts` | `70acc296cc657c9e00b84071be852304e686b4dac6b790369ad8f26d072a4232` |
| `apps/web/e2e/past-weeks.ts` | `c7a3825efbe6730bfe3bb239106d5f0fc04e56b624db87a1434d30b61866309c` |
