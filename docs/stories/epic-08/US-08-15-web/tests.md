---
artifact_type: test_report
story: US-08-15-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-28T21:19:01Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-08/US-08-15-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-15-web/spec.md, version: 3 }
  - { path: docs/stories/epic-08/US-08-15-web/plan.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-web/spec.md, version: 2 }
---

# US-08-15-web — Tests

Paths under `apps/web/`. `F` = `src/features/reflections`, `RV` = `F/components/reflection-view`, `W` = `e2e/weekly-attention.browser-spec.ts`. AC numbers are the spec's. This version adds the AC-7 rows (spec v3, plan v2); the AC-1 to AC-6 tests and code are already in the tree.

## Tests

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| 1 | `F/utils/week-chart.spec.ts` | keeps %d Goals in their order (1, 11) | unit, update |
| 2, 3 | same | of %d Goals, %d of them planned, names the first %d (12/0, 12/10, 12/11, 12/12, 14/12) | unit, update |
| 2 | same | does not count a planned Goal without time | unit |
| 3 | same | gives the places the eleven colours and starts again from the twelfth | unit |
| 1, 3 | same | of %d Goals with %d planned draws Other goals grey (after 10, 11, 12) | unit |
| 4 | same | names the Project when the other Goal is inside Other goals (`name`, `project`, `label`) | unit, update |
| 1, 4 | same | fits the axis, the totals, the names and the rows to the rest (rows carry `color`) | unit, update |
| 1–3 | `F/utils/goal-table.spec.ts` | has a row per Goal in order…; keeps the colour of a series…; fits the scale again… (12 Goals) | unit, update |
| 1 | `src/styles/theme.spec.ts` | defines --chart-9, -10, -11 | unit, update |
| 2 | `RV/weekly-attention-section.spec.tsx` | has eleven chips and rows for twelve Goals; has the sum of Other goals in the card and the name of the day | component, update |
| 2, 4 | same | is one row and chip for the rest of twelve Goals (11 planned; none) | component, update |
| 4 | same | keeps the Project of a repeated name when the other is off (chip "Read Home") | component, update |
| 4 | same | has the Project under the chip and "Goal (Project)" elsewhere | component |
| 5 | same | keeps the other chips, rows and names when series are switched off | component |
| 3 | `RV/week-review-gate.spec.tsx` | names all eleven Goals of the Current Plan, also with the Original chosen | component |
| 2 | same | names ten Goals of twelve in a week without a plan | component |
| 5 (R5) | same | lets Other goals decide…; shows a Goal that moves out…; applies the mark… left and came back; leaves Select all disabled…; removes with Select all… (ten names, X, Z) | component, update |
| 5 (R5) | same | keeps a Goal off in its new place among the named ones (title only) | component, update |
| 1, 3, 5 | `W` | gives each series its colour in every view and keeps it when others are off | browser, update |
| 4 | `W` | keeps a chip at most 240 px wide and cuts its texts (320, 1280) | browser |
| 4 | `W` | colours the Project of a chip for rest, hover and press | browser |
| 5 | `W` | fits 320 px in both views and with a filter, 12 Goals (en, uk) | browser, update |
| 5 | `W` | reaches and switches every chip of thirteen Goals by keyboard at 320 px | browser |
| 6 | `W` | keeps the day and the total in view while the Goals of a tall card scroll | browser |
| 6 | `W` | keeps the total in view in a card with no room for the Goals (420, 360) | browser |
| 7 | `RV/weekly-attention-section.spec.tsx` | keeps the full name and Project in each row header, with no title | component |
| 7 | `W` | keeps each name of a row on one line at every width (en, uk; 320, 640, 768, 1280; both views) | browser |
| 7 | `W` | keeps a usual name whole from 1024 px (en, uk; 1024, 1280) | browser |
| 5, 7 | `W` | `expectNothingWiderThanItsBox` also leaves out ellipsis texts inside `[role="rowheader"]`, nothing else (helper of "fits 320 px … 12 Goals", "places name, track and Change at every width", "has no horizontal scroll in Goal progress at 320 px") | browser, update |

Unchanged tests that cover the rest of the matrix: `theme.spec.ts` "%s on %s reaches %s:1" (the Project line's contrast pairs, AC-4) `messages.spec.ts` "en and uk have the same keys", and "places name, track and Change at every width" at 640 and 768 px (the track keeps its room, AC-7).

Setup only: the other calls of `toWeekSeries` / `toAttentionSeries` got the new argument; `show` in the section spec got `plannedGoalIds` (default `[]`); in `W`, `COLORS` has the eleven colours then grey, `openWeek` takes `planned` and `elsewhere` (defaults keep the old data), and `expectNothingWiderThanItsBox` leaves out only the cut texts named above. The repair of `expectTotalInView` recorded in `implementation.md` is kept.

## Stubs

None: no production file is touched, and AC-7 adds no signature.

## Red run

- `pnpm --filter @archipelago/web test`: exit 0, 817 files, 15130 passed (no unit or component test is red: the cut of AC-7 is CSS).
- `caffeinate -d -u pnpm exec playwright test e2e/weekly-attention.browser-spec.ts` against the running `pnpm dev`, three engines: exit 1, 12 failed, 120 passed. The 12 are the two AC-7 browser tests in `en` and `uk`.

| Test (chromium, firefox, webkit; en, uk) | Fails at (expected → received) |
| --- | --- |
| each name of a row on one line | By goal at 320 px, the 100-character name: `lines` 1 → several, `isWider` true → false, `overflow` `ellipsis` → `clip` |
| a usual name whole from 1024 px | Goal progress at 1024 px, the 30-character name: `lines` 1 → 2 |

## Green on entry

| Tests | Reason |
| --- | --- |
| every AC-1 to AC-6 row above | written in version 1; Changes #1–13 are in the tree |
| the AC-7 component case | a guard: the full text is in the row header today, and the cut is CSS only |
| the widened `expectNothingWiderThanItsBox` | no row header is cut yet, so it leaves out nothing more today |

## Notes for IMPLEMENTATION

- The AC-7 browser tests measure the parent element of the text node of a name or Project inside its row header. That element carries the cut and is not inline (an inline box has no width to overflow); in Goal progress its width is the one held to 240 px.
- Feasibility, by a temporary probe (removed): the same tests with the markup and widths of plan #14 and #15 applied in the page only passed, 12 of 12, in the three engines. So the later assertions of each red test can be met.
- `pnpm --filter @archipelago/web lint`: 0 errors, 3 warnings, none in a file of this story; `typecheck` exit 0; `node scripts/pattern-check.mjs --gate`: nothing found.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `src/styles/theme.spec.ts` | `233eaeef9d10642cfdd61da85fb545cc13ff9136e41d8db7f48e527c9536fc1c` |
| `F/utils/week-chart.spec.ts` | `31bf9fed3c11431a6f47c5922f69e17c9150955ef7b74ecb7047d3fc707975a3` |
| `F/utils/goal-table.spec.ts` | `3ef5808be9606d73a7c6b9be5dd2c564649f9016bb84ad25ef54bda305758bde` |
| `RV/weekly-attention-section.spec.tsx` | `c36acfbda1e8df947c611564a3364fbd8f2c19fb3a8bbf70987b0bdf0921c1fc` |
| `RV/week-review-gate.spec.tsx` | `99595d27c20da2e5aead9b7b9a668df888e5b44dac2d37a8202737d22ec33e91` |
| `e2e/weekly-attention.browser-spec.ts` | `f84a0d74a3b8c566a7dddc702369e7588933a12eec6f132395b353f92f723cf3` |
