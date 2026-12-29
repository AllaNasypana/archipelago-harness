---
artifact_type: test_report
story: US-08-03-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-27T13:38:03Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-08/US-08-03-web/story.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-03-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-03-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-03-api/spec.md, version: 2 }
---

# US-08-03-web — Tests

Paths are under `apps/web/`; **V/** = `src/features/reflections/components/reflection-view/`.

## Tests

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | `src/lib/api/get-week-review.spec.ts` | "keeps the order of the api …" (with, without a plan); "passes on a change that is not end minus start" | unit |
| AC-1, AC-3 | same | "keeps an empty list empty"; "gives only the fields of the week …", "gives both versions null …" (`body()` has a `progress` with extra fields) | unit, update |
| AC-5 | same | "answers unexpected for %s": no progress, no array, item without name, without project, start 7.5, end −1, change null, no progress without a plan | unit |
| AC-1 | `src/features/i18n/utils/format-number.spec.ts` | "formatWholePercentagePoints …" (15, −10, 0, 100, −100; en, uk) | unit |
| AC-1 | same | "formatPercentagePoints and deviationTone" (the sign check moved from the tone spec) | unit, update |
| AC-1 | `src/lib/utils/deviation-tone.spec.ts` (moved from `src/components/ui/comparison-table/`, old file deleted) | tone and hover cases, plus 1 and −1 | unit, update |
| AC-1 | `V/goal-progress-section.spec.tsx` | "lists Start, End and Change …" (en, uk); "colours a rise, a fall and no change"; "links the Goal … only the badge Archived" | component |
| AC-3 | same | "describes the Goals with activity …", "says in one line that no Goal had activity …" (en, uk) | component |
| AC-4 | same | "reads both values with their names …" (en, uk) | component |
| AC-1 | `V/week-review-gate.spec.tsx` | "stands after the comparison of a %s week with %s" (4 cases) | component |
| AC-2 | same | "keeps its Goals and values when the Original is chosen" | component |
| AC-3 | same | "describes the Goals of a week without a plan and without time"; "… of the plans in a week without time" | component |
| AC-1…3 | same | existing row, Total and no-table queries scoped to the comparison region; same expectations (the empty version is now `versionWithoutTime()`) | component, update |
| AC-5 | same | "stands under the back link and the title in %s" (unchanged) | component, existing |
| AC-6 | `src/features/reflections/components/reflection-fallback/index.spec.tsx` | "shows two bars, three cards and two sections for a date …" | component, update |
| AC-1, AC-3 | `src/features/i18n/utils/messages.spec.ts` | en/uk key parity (unchanged) | unit, existing |
| AC-1, AC-2 | `e2e/reflection-week.browser-spec.ts` | "opens a past week and compares its versions with the keyboard … (US-08-03-web AC-1, AC-2)" | browser, update |
| AC-3 | same | "reaches the contributions of a week without a plan by keyboard … (US-08-03-web AC-3)" | browser, update |
| AC-4 | `e2e/no-horizontal-scroll.browser-spec.ts` | the US-08-02 week tests (two versions, without a plan ×2, without actual data, archived Project) now also check the section | browser, update |
| AC-4 | same | "… progress of a long name …"; "Goal Progress shows each value once at every width" (en, uk) | browser |
| AC-4 | same | "Reflection week loading …" (unchanged, US-08-02) | browser, existing |

Setup: `src/test/fixtures/week-review.ts` gains `goalProgress()`, `weekProgress()` and a default
`progress` in `weekReview()`; `e2e/past-weeks.ts` gains `updateProgress()`.

## Stubs

| File | Stub |
| --- | --- |
| `src/lib/utils/deviation-tone.ts` (new) | `deviationTone` throws; the old file and its import are untouched |
| `src/features/i18n/utils/format-number.ts`, `index.ts` | `formatWholePercentagePoints` throws; exported |
| `V/goal-progress-section.tsx` (new) | `GoalProgressSection` throws; not rendered by `week-content.tsx` |
| `src/lib/api/get-week-review.ts` | type `WeekGoalProgress`; `WeekReview.progress` is **optional** so it compiles without the parser: IMPLEMENTATION makes it required |
| `src/features/i18n/messages/en.json`, `uk.json` | the six `reflections.week.goalProgress` strings of the spec, final (the browser specs read them) |

## Red run

- `pnpm --filter @archipelago/web test`: exit 1; 59 failed, 14432 passed; 6 files failed, all above.

| Failing tests | Where they fail |
| --- | --- |
| `deviation-tone.spec.ts` (12) | stub: `not implemented: deviationTone(…)` |
| `format-number.spec.ts`: whole pp (5), sign and tone (9) | stubs `formatWholePercentagePoints`, `deviationTone` |
| `get-week-review.spec.ts`: full result and order (6) | assertion: the result has no `progress` |
| `get-week-review.spec.ts`: shapes (8) | assertion: expected `unexpected`, received `ok: true` |
| `goal-progress-section.spec.tsx` (10) | stub: `not implemented: GoalProgressSection(…)` |
| `week-review-gate.spec.tsx`: new cases (7) | no region "Goal Progress" |
| `reflection-fallback/index.spec.tsx` (2) | expected 5 cards, received 4 |

- `caffeinate -d -u pnpm --filter @archipelago/web test:browser reflection-week no-horizontal-scroll --grep "US-08-03-web"`
  (running `pnpm dev`; Chromium, Firefox, WebKit): all 48 runs failed.

| Browser test (en, uk where both) | Where it fails |
| --- | --- |
| keyboard, two versions | Tab after the rounding button: the section's Goal link not found |
| keyboard, without a plan | Tab after the Contributions link: the Goal link not found |
| 320 px week tests; long name; without a plan and time | section's table, link or empty text not found |
| one form per width | "Change at 320": column header not found |

Assertions after the first failure of a browser test (values, rows under Original,
Enter on a Goal, widths) have not run yet.

Not red, by design: the scope-only updates of `week-review-gate.spec.tsx`, the existing load-error,
key-parity and Loading tests. They pass now and must keep passing.

Other checks: web `lint` 0 errors (3 warnings, none in these files), `typecheck` passes,
`node scripts/pattern-check.mjs --gate` 0 lines to fix.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/src/lib/api/get-week-review.spec.ts` | e770a11258254f6b25e8393c27164268c848d69a791a863b5fb0a0638e8b5871 |
| `apps/web/src/test/fixtures/week-review.ts` | 23aa415d7ae3e5df9ab81456e1dc183bee9306c58b6a095b63fe23b05f4e90b2 |
| `apps/web/src/features/i18n/utils/format-number.spec.ts` | 70dcb71bf204a7c5ab764ead66c167ebe1cbe10927fc33a346a5e4887ac86127 |
| `apps/web/src/lib/utils/deviation-tone.spec.ts` | ebb7b9e65733959d11bd696582317a0f23b358c28f706ee41fe66945f8be83c2 |
| `apps/web/src/features/reflections/components/reflection-view/goal-progress-section.spec.tsx` | d8fa8b958dede05ecdde1a0b5518db4ba8d84d77974c131983f443a1b9e14d6c |
| `apps/web/src/features/reflections/components/reflection-view/week-review-gate.spec.tsx` | bdebc07f7e04a494880932155e5496c28196e38ae65038457f06a29bc1d99e7e |
| `apps/web/src/features/reflections/components/reflection-fallback/index.spec.tsx` | 3f9446c5c105646a6117eabb6011de70775a9411808f15c785aa1a69870afde7 |
| `apps/web/e2e/past-weeks.ts` | 3b69d6a6f5daeae7b2bc26a15c8c2fd8ce9f1e4e29b3e6fed56c6cb4aafa46d9 |
| `apps/web/e2e/reflection-week.browser-spec.ts` | e7e547d1542698ca36676b2d613cbf59c45698dcbf62d5fc41413b723762054a |
| `apps/web/e2e/no-horizontal-scroll.browser-spec.ts` | a7df08b82a4533c127a3f21e852f7590c8957ff44c6da06aab9848e71a32b1e6 |
