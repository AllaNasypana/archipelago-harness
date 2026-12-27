---
artifact_type: test_report
story: US-08-04-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-27T15:40:24Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-08/US-08-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-04-web/spec.md, version: 4 }
  - { path: docs/stories/epic-08/US-08-04-web/plan.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-04-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-27T14:55:51Z, from: IMPLEMENTATION, key: test_gap }
  - { at: 2026-12-27T15:07:58Z, from: REVIEW, key: test_gap }
---

# US-08-04-web — Tests

Paths: `R/` = `apps/web/src/features/reflections/`, `V/` = `R/components/reflection-view/`, `E/` = `apps/web/e2e/`, `A/` = `apps/web/src/`.

## Feedback addressed

Rerun (spec v4, plan v2), no new finding: AC-1 now fixes the bar width, 24 px below a 960 px viewport and 40 px from it on. Two browser cases are added to `E/weekly-attention.browser-spec.ts`; no other test file changed.

## Tests

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | `V/week-review-gate.spec.tsx` | "WeekReviewGate Weekly Attention": "stands between the cards and the comparison" (pending, finalized; plan, no plan), "is gone from a week … once it has no time" (plan, no plan) | component, update |
| AC-1 | `V/week-review-gate.spec.tsx` | "keeps its days and legend when the Original is chosen" | component, update |
| AC-1 | `R/utils/week-chart.spec.ts` | "labels a longest day of %d minutes" (spec vectors and 1441) | unit |
| AC-1 | `R/components/week-review-fallback/index.spec.tsx` | "has three section skeletons" | component |
| AC-1 | `R/components/reflection-fallback/index.spec.tsx` | "shows two bars, three cards and three sections for a date in %s (AC-6)" (en, uk; the tag is of the earlier story) | component, update |
| AC-1 | `E/weekly-attention.browser-spec.ts` | "draws a segment per Goal and day, in proportion, the first at the bottom" (includes the 1 min segment) | browser |
| AC-1 | `E/weekly-attention.browser-spec.ts` | "keeps the place of what is under the plot when the drawing appears" | browser |
| AC-1 | `E/weekly-attention.browser-spec.ts` | "draws 40 px bars in a page opened at 960 px"; "draws 24 px bars below 960 px and follows the viewport" (959, 960, 959); three segments, each inside its day | browser |
| AC-2 | `V/weekly-attention-section.spec.tsx` | "has seven buttons, Monday to Sunday, named in %s" (en, uk) | component |
| AC-2 | `V/weekly-attention-section.spec.tsx` | "WeeklyAttentionSection days": Enter and Space, focus alone, tap, mouse press, Escape, press elsewhere, Tab, day opened last, day without time | component |
| AC-2 | `E/weekly-attention.browser-spec.ts` | "shows the card under the pointer, keeps it there, and closes it with Escape"; "opens and closes each day by keyboard; the drawing is no stop"; "with touch": "opens with a tap, closes with a second one and with a tap elsewhere" | browser |
| AC-2 | `E/reflection-week.browser-spec.ts` | "opens a past week and compares its versions with the keyboard"; "reaches the contributions of a week without a plan by keyboard" (seven day stops) | browser, update |
| AC-3 | `R/utils/week-chart.spec.ts` | "toWeekSeries" (1, 8, 9, 10 Goals); "toWeekChartView labels" (same name, case, four apostrophes, other one inside Other goals, single name) | unit |
| AC-3 | `V/weekly-attention-section.spec.tsx` | "WeeklyAttentionSection series": legend of two, nine entries for ten Goals, one row Other goals with the sum and the Project | component |
| AC-3 | `A/styles/theme.spec.ts` | "chart tokens": 14 values with `--color-*`; "draws Other goals at 3:1 or more on the card" | unit, update |
| AC-3 | `E/weekly-attention.browser-spec.ts` | "gives each series its colour in the bar and in the legend" | browser |
| AC-4 | `E/weekly-attention.browser-spec.ts` | "fits 320 px with %d Goals (%s)" (2 and 9 Goals; en, uk) | browser |
| AC-5 | `A/lib/api/get-week-review.spec.ts` | "getWeekReview cells": order and typed fields; 12 `unexpected` rows | unit, update |

Also from the matrix, unchanged: the Load error case of the gate spec, `messages.spec.ts` (key parity) and `no-horizontal-scroll.browser-spec.ts`.

Test support: `A/test/fixtures/week-review.ts` (`weeklyAttention: []` by default, `weekDays`, `weekGoalDays`); `E/past-weeks.ts` (`addTime`); `body()` in `get-week-review.spec.ts` sends `weeklyAttention: []`.

## Stubs

Files changed or created only so tests compile (filled by IMPLEMENTATION; none is left on this re-entry).

| File | Stub |
| --- | --- |
| `R/utils/week-chart.ts` | `axisHours`, `toWeekSeries`, `toWeekChartView` throw `not implemented`; `repeatedNameIds` is not stubbed (no test imports it) |
| `V/weekly-attention-section.tsx` | `WeeklyAttentionSection({ locale, goals })` throws `not implemented`; not wired into `WeekContent` |
| `R/types.ts` | `WeekChartDay`, `WeekChartTick`, `WeekChartView` (plan row 3; final) |
| `A/lib/api/get-week-review.ts` | `WeekGoalDays` and the field on `WeekReview`; the mapper returns `weeklyAttention: []` under a `TEST_FIRST stub` comment |
| `A/features/i18n/messages/en.json`, `uk.json` | `reflections.week.weeklyAttention.*` of spec "Strings" (final), since the browser specs read names from them |

## Red run

The run of version 1, before the code. Later cases are under Green on entry; the red run of version 4 ends this section.

`npx vitest run` in `apps/web`: exit 1, 70 failed, 14491 passed (14561). All 70 are new.

| Failing tests | Where it fails |
| --- | --- |
| gate, 7 | `getByRole('region', { name: 'Weekly Attention' })` finds none |
| section, 15 | stub `WeeklyAttentionSection` throws |
| `week-chart.spec.ts`, 19 | stubs `axisHours`, `toWeekSeries`, `toWeekChartView` throw |
| fallback, 1 | `.section-card` length 3 expected, 2 received |
| theme, 15 | `expect(css).toMatch(--chart-…)` does not match |
| adapter, 13: order and fields | `toStrictEqual`: two items expected, `[]` received |
| adapter, the 12 `unexpected` rows | `{ ok: false, 500 }` expected, `{ ok: true }` received |

The section spec was also run once against a throwaway implementation (then removed): 15 of 15 passed, so its selectors and interactions work.

`caffeinate -d -u npx playwright test weekly-attention reflection-week` against the running `pnpm dev`: exit 1, 33 failed, 9 passed, in Chromium, Firefox and WebKit. The 9 passed are the three cases of `reflection-week` the story does not change.

| Failing test (each in three engines) | Where it fails |
| --- | --- |
| "draws a segment per Goal and day…" | `toBeVisible` of the section |
| "keeps the place of what is under the plot…" | `toBeVisible` of the legend |
| "shows the card under the pointer…", "opens and closes each day by keyboard…", "opens with a tap…" | `toHaveCount(7)` day buttons, 0 received |
| "fits 320 px…" (4) | `toHaveCount(7)` day buttons, 0 received |
| the two updated keyboard cases of `reflection-week` | `toHaveCount(7)` in `tabThroughDays`, 0 received |

The browser specs were also run once against a throwaway section (a hand-drawn SVG, the Radix card, a legend; then removed): 42 of 42 passed, so the gestures, the place check and the 320 px helpers work in three engines. Only the real implementation shows what Recharts draws: its segments, axis texts and their lines, and the drawing after hydration.

Two waits in the spec come from that run: the card opens a frame after a scroll (a Radix card closes on scroll), and the place check reads `document.fonts.status` (WebKit settles `fonts.ready` only on load).

`pnpm lint` (0 errors; 3 warnings in files the story does not touch), `pnpm typecheck` and `node scripts/pattern-check.mjs --gate` (nothing to fix) ran in this stage.

**Red run of this round** (version 4): `caffeinate -d -u npx playwright test weekly-attention.browser-spec` against the running `pnpm dev`: exit 1, 6 failed, 30 passed, in Chromium, Firefox and WebKit.

| Failing test (each in three engines) | Where it fails |
| --- | --- |
| "draws 40 px bars in a page opened at 960 px" | widths `[40, 40, 40]` expected, `[24, 24, 24]` received |
| "draws 24 px bars below 960 px and follows the viewport" | passes at 959 px on opening, fails at the resize to 960 px: the same |

A temporary copy of the spec (removed) that put the planned widths over the page as CSS passed both cases in all three engines, so their selectors, geometry and resize waits work. `lint` (0 errors; 3 warnings in files the story does not touch), `typecheck` and `node scripts/pattern-check.mjs --gate` (nothing to fix) pass. Vitest and the other browser specs were not run again: no file they use changed.

## Green on entry

| Test | Why it passes |
| --- | --- |
| "gives each series its colour in the bar and in the legend" (version 3) | the colour map was already right; the gap was the missing check |
| "shows two bars, three cards and three sections for a date in en", "… in uk" (version 2) | the fallback already had three sections |

The other cases of the earlier versions also pass on this tree, the code being there.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/e2e/weekly-attention.browser-spec.ts` | `8c4f9ad100048ea14dd933c7ba08d8b2d5154799e99ac63bc8530d3b5a8a0f2d` |
| `apps/web/e2e/reflection-week.browser-spec.ts` | `6a13473fee96bb34affc0a0c792d5ea4697d92afc32bb6b2ce542761407a0a16` |
| `apps/web/e2e/past-weeks.ts` | `39bf0ac02226e895ec7f3865734b18c2596c1850adbc1ceeb65bb6977036d1a8` |
| `apps/web/src/features/reflections/components/reflection-view/week-review-gate.spec.tsx` | `d202f57161184cea5aef642518d8f60639f481431b7e942597d9135182e37200` |
| `apps/web/src/features/reflections/components/reflection-view/weekly-attention-section.spec.tsx` | `e761e36ec8790b9e66bbe1ba6b851be8d8dac9b6abc2afdc212a1a332a31d0de` |
| `apps/web/src/features/reflections/components/reflection-fallback/index.spec.tsx` | `ae7bf4dec706355672669c6cac83de9f5ae5fe60da8178044fe0d7219a27a081` |
| `apps/web/src/features/reflections/components/week-review-fallback/index.spec.tsx` | `3923ef392732df90b410a22e5dea43c3714f9c3ebcf9be1406dcbac666bad169` |
| `apps/web/src/features/reflections/utils/week-chart.spec.ts` | `0eadf0556d32f578e63fb601f11571d5f8bf4d525c20555b2dba9fafc062518e` |
| `apps/web/src/lib/api/get-week-review.spec.ts` | `f32088d128c98f18dee8aed13eb3a05ca56a5cdf79a620b2cc47650de3d2668f` |
| `apps/web/src/styles/theme.spec.ts` | `6027fda74edcfdec6e779070e1900cc77016ee41e89068385bc623c77d0837f4` |
| `apps/web/src/test/fixtures/week-review.ts` | `3e052ef43e836bb4b957450492bad31334eda3decad4988bb70e0c5b3c0b46df` |
