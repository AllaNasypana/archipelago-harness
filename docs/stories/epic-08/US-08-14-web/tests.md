---
artifact_type: test_report
story: US-08-14-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-28T18:42:55Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-08/US-08-14-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-14-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-28T18:41:17Z, from: IMPLEMENTATION, key: test_gap }
---

# US-08-14-web — Tests

Paths under `apps/web/`; `RV` = `src/features/reflections/components/reflection-view`, `WA` =
`e2e/weekly-attention.browser-spec.ts`.

## Tests

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| 1, 2 | `src/features/reflections/utils/progress-rows.spec.ts` | gives the values and texts (en, uk) | unit |
| 6 | same | gives the Project to Goals whose names differ only in case | unit |
| 1, 2 | `RV/weekly-attention-section.spec.tsx` | is the third view (en, uk); setup passes `progress` | component |
| 6 | same | Project for a name shared with a Goal without time; Completed and archived as plain text | component |
| 3 | same | every Goal with one / every Goal off; more than eight Goals | component |
| 1 | `RV/week-review-gate.spec.tsx` | rows of the review: pending, finalized × plan, no plan | component |
| 3, 4, 7 | same | version pills; no Goal Progress section (with time); no progress without time; re-read; failed re-read and one without time | component |
| 1–4 | same | block "Goal Progress (US-08-03-web)" removed; three cases no longer read that section | update |
| 1, 4 | `RV/finalized-week.spec.tsx` | shows the review as the api gives it | update |
| Loading | `src/features/reflections/components/week-review-fallback/index.spec.tsx` | has two section skeletons | update |
| Loading | `src/features/reflections/components/reflection-fallback/index.spec.tsx` | shows two bars, three cards and two sections for a date (en, uk) | update |
| 4 | `RV/goal-progress-section.spec.tsx` | whole file (goes with the component) | update (deleted) |
| 1, 2 | `WA` | draws each row on its scale, in its tone, and the legend | browser |
| 2 | `WA` | keeps the column headers of the view at every width (en, uk) | browser |
| 5 | `WA` | ground of a percent; percents apart and inside; places name, track and Change; no horizontal scroll (en, uk); keyboard × two versions, one version, no plan | browser |
| 7 | `WA` | keeps Goal progress out of the URL and over no reload | browser |
| 5 | `WA` | the two existing keyboard paths gain the third pill | update |
| 3–5 | `e2e/reflection-week.browser-spec.ts` | third pill in the path; no progress-link stops; rows equal under Original; Goal Details reached from the comparison | update |
| 1 | `e2e/reflection-answers.browser-spec.ts` | two keyboard tests start at About rounding | update |
| 4, 5 | `e2e/no-horizontal-scroll.browser-spec.ts` | weeks with time choose Goal progress; without time have no progress; "shows each value once at every width" removed | update |
| — | `e2e/past-weeks.ts` | helper `progressWeek`; `updateProgress` takes a version | support |
| 2 | `src/styles/theme.spec.ts`, `messages.spec.ts` | contrast pairs on `card`; en/uk key parity | unit, existing |

`progressWeek` was checked once against the current Goal Progress table (temporary spec, deleted):
Rise 20→35, Fall 55→45, Zero 0, Forty 40, Full 100, Whole 0→100, Step 0→1, long name 0→50, two
"Twin" 0. The browser checks of the new view rely on the plan's `data-part` hooks.

## Stubs

All filled by IMPLEMENTATION; listed for the record of the first run.

| File | Stub |
| --- | --- |
| `src/features/reflections/utils/progress-rows.ts` | `toProgressRows` throws `not implemented` |
| `src/features/reflections/types.ts` | `ProgressRow` |
| `RV/weekly-attention-section.tsx` | optional `progress` prop, not read; IMPLEMENTATION makes it required |
| `src/features/i18n/messages/{en,uk}.json` | the five new keys with the spec's texts (the browser checks locate by them); the old block stays for IMPLEMENTATION to remove |

## Red run

Of version 1, before the code. The test changed in version 2 is under Green on entry.

`pnpm run test` (in `apps/web`): exit 1; 24 failed, 15090 passed.

| Failing tests | Where |
| --- | --- |
| `progress-rows.spec.ts`, 3 | stub: `not implemented` |
| fallback, two skeletons | expected length 2, got 3 |
| finalized week, 1; section spec, 7 | no button "Goal progress" / "Прогрес цілей" |
| gate: rows ×4, version pills, re-read ×3 | no button "Goal progress" |
| gate: no Goal Progress section ×2 | the old section is found, expected null |
| gate: no progress without time ×2 | tables 2, expected 1; 1, expected 0 (the old table) |

`caffeinate -d -u pnpm exec playwright test weekly-attention reflection-week.browser reflection-answers
no-horizontal-scroll --project=chromium`: exit 1; 32 failed, 99 passed. Firefox and WebKit
were not run.

| Failing tests | Where |
| --- | --- |
| `WA` new, 14 | pill "Goal progress" / "Прогрес цілей" not found |
| `WA` updated keyboard, 2; reflection-week, 2 | third pill not found at its Tab stop |
| reflection-answers, 2 | Tab from About rounding does not reach the field / Load button (the old Goal link is between) |
| no-horizontal-scroll, 8 (two versions, no plan with time, Needs Review, long name; en, uk) | click on the missing pill times out |
| no-horizontal-scroll, 4 (without time, with and without plan; en, uk) | region "Goal progress" count 1, expected 0 (the old section) |

Green on the red run, by design: the three gate edits that only drop a reference to the removed
section ("leaves the cards and the comparison", "ends a pending week" ×4, "keeps the review when the
answers cannot be read").

Also run: `pnpm exec tsc --noEmit` clean; `pnpm run lint` 0 errors, 3 warnings in files this story
does not touch; `node scripts/pattern-check.mjs --gate` nothing found.

## Green on entry

| Test | Reason |
| --- | --- |
| `reflection-fallback/index.spec.tsx`, "shows two bars, three cards and two sections for a date" (en, uk) | `WeekReviewFallback` already has `sections={2}` (plan #15). With the old counts both cases failed on this code (`implementation.md` → Test gap) |

`pnpm turbo run lint typecheck test --filter=@archipelago/web --continue`: exit 0; 817 files, 15114 tests
passed; lint 0 errors, 3 warnings in files this story does not touch. `node scripts/pattern-check.mjs --gate`:
nothing found. The browser checks were not run again: neither they nor the code changed.

## Feedback addressed

IMPLEMENTATION, 2026-12-28T18:41:17Z:

| Finding | Change |
| --- | --- |
| TG1 | that test expects 5 `.card`, 2 of them `.section-card`, and its name says two sections; no other test changed |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `e2e/no-horizontal-scroll.browser-spec.ts` | 619d415a8128180b1ae154dde464a5456a5fb52540f266867524478d6f4ec1d4 |
| `e2e/past-weeks.ts` | 519352d891f66ca9ab60bd247ad33fcacf5841c0d567f8fff871c21e477e922e |
| `e2e/reflection-answers.browser-spec.ts` | 1b79e34bcd4a39f0fb8491b1109a4454dcba13cc2eb4e026bd18cdc1b4dbe740 |
| `e2e/reflection-week.browser-spec.ts` | 85c8272e88a7e9a8cc4360fc7b7191a56fb723e7014fd23d840520e7ec7ec13e |
| `e2e/weekly-attention.browser-spec.ts` | 4bdfe7a9135144c443120b1efc073f25c87d50f553cfcc9d285f6124bf7ab489 |
| `src/features/reflections/components/reflection-view/finalized-week.spec.tsx` | a29598406fa60d25a48bb63f8ce20f43232b1649147a8cbbdc351b74403fe02c |
| `src/features/reflections/components/reflection-view/week-review-gate.spec.tsx` | c46cc9e2312ff7f91446f97755ea117f1508f17946f3c4a080c95c0647e4686e |
| `src/features/reflections/components/reflection-view/weekly-attention-section.spec.tsx` | a5e801f377901535d1afa87bf9963e18cf3077dd0323c31c07a12ff833d6a897 |
| `src/features/reflections/components/reflection-fallback/index.spec.tsx` | 3f9446c5c105646a6117eabb6011de70775a9411808f15c785aa1a69870afde7 |
| `src/features/reflections/components/week-review-fallback/index.spec.tsx` | 1ebb1a133af22454c4bfe91b146a851ba8f563bc942212ad5c83c93921011492 |
| `src/features/reflections/utils/progress-rows.spec.ts` | 2c1a7e415d860b75ac0473333403a04e4084931a7390cbac75e3a5d04674ebb4 |
