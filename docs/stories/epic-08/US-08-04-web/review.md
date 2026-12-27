---
artifact_type: review
story: US-08-04-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-27T15:52:53Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-04-web/context.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-04-web/spec.md, version: 4 }
  - { path: docs/stories/epic-08/US-08-04-web/plan.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-04-web/tests.md, version: 4 }
  - { path: docs/stories/epic-08/US-08-04-web/implementation.md, version: 4 }
  - { path: docs/stories/epic-08/US-08-04-api/spec.md, version: 1 }
verdict: PASS
---

# US-08-04-web — Review

## Verdict

PASS — every check passes and every AC is covered, the new bar width of AC-1 (24 px below a 960 px viewport, 40 px from it on) included; three non-blocking findings (F3, F4, F5) are left to the owner.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `prisma:generate` (api, web) | 0, 0 | clients generated |
| `pnpm format:check` | 0 | all files match |
| `pnpm turbo run lint typecheck test build` | 0 | 12 tasks, all from the cache; web 794 files, 14561 tests, api 180 files, 4005 tests, all passed; web lint 0 errors, 3 warnings, none in a file of the diff |
| `pnpm --filter @archipelago/web test:int` | 0 | 23 files, 383 passed |
| `caffeinate -d -u pnpm --filter @archipelago/web test:browser` | 0 | 393 passed in Chromium, Firefox and WebKit, against the running `pnpm dev` of this repository. The six lines marked ✘ are the "fails inside signUp…" cases of `sign-up-failure.browser-spec.ts`, which are expected to fail |
| `node scripts/pattern-check.mjs 88e14cb`, `--gate` | 0, 0 | nothing found |
| SHA-256 of the test files against `tests.md` | — | 11 of 11 match; no test repair, none recorded |
| Own probe of the week page (temporary, outside the repository) | — | three engines: bars 24 px at 320 and 959 px, 40 px at 960 and 1280 px, the centre of each within 0.5 px of the centre of its day; screenshots at 320, 960 and 1280 px and one with an open card show nothing wrong |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `week-review-gate.spec.tsx` "WeekReviewGate Weekly Attention"; `week-chart.spec.ts` "axisHours"; `weekly-attention.browser-spec.ts` "draws a segment per Goal and day…", "draws 40 px bars in a page opened at 960 px", "draws 24 px bars below 960 px and follows the viewport", "keeps the place…"; both fallback specs | yes |
| AC-2 | `weekly-attention-section.spec.tsx` "days"; `weekly-attention.browser-spec.ts` pointer, keyboard, touch; `reflection-week.browser-spec.ts` (Tab order) | yes |
| AC-3 | `week-chart.spec.ts` "toWeekSeries", "labels"; `weekly-attention-section.spec.tsx` "series"; `theme.spec.ts` "chart tokens"; `weekly-attention.browser-spec.ts` "gives each series its colour in the bar and in the legend" | yes |
| AC-4 | `weekly-attention.browser-spec.ts` "fits 320 px…" (2 and 9 Goals, `en`, `uk`); `no-horizontal-scroll.browser-spec.ts` | yes |
| AC-5 | `get-week-review.spec.ts` "getWeekReview cells"; "WeekReviewGate load error (AC-6)" | yes |

## Findings

`R/` = `apps/web/src/features/reflections/`, `V/` = `R/components/reflection-view/`. F1 and F2 (blocking in version 1) stay resolved.

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F3 | non-blocking | Correctness | `apps/web/src/hooks/use-tooltip-press.ts:14-24` | A press that never becomes a click leaves `openBeforePress` set. Now reproduced in three engines: open a day, press on it and release elsewhere, focus it again: the first Enter does not open the card, the second does. Non-blocking by impact: a rare sequence that costs one more Enter. Version 2 of this review described it to the owner, whose comment at the gate asked only for the bar widths; plan row 8 moved the handlers unchanged from `useTapTooltip`, so a fix also changes `RoundingInfo` | Owner's choice: leave it, or clear the ref when a press is cancelled or released elsewhere, in this hook for both users |
| F4 | non-blocking | Readability | `R/utils/week-chart.ts:27-28, 71-76` | One-element slices stand in for indexed reads, and `minutes` inside `rows` shadows the minutes of the day computed above. Correct, but slower to follow | Optional: build `rows` from the day's `minutes` already computed, paired with the labels of the series |
| F5 | non-blocking | Correctness, AC-1 | `V/week-chart-segment.tsx:23`, `V/week-chart.tsx` | `w-10`, `-translate-x-2` and the sizes of the day grid are in rem, the drawing under them in px. They agree at the usual root font size of 16 px. With 20 px set by hand (Chromium, 1280 px viewport) the bars were 50 px wide and up to 8 px off the centre of their day, still inside it, and the days 260 px high over a plot of 208 px. Browser zoom should not matter: it scales both | Optional: px values for the segment (`min-[960px]:w-[40px] min-[960px]:-translate-x-[8px]`) and for the box and day grid of `WeekChart` (`h-60`, `top-2 left-12 h-52`) |

Checked in this round, nothing to note: the two new browser cases (they fail on the old width, `tests.md` → Red run; they check the width before and after a resize and that each bar is inside its day; that a 40 px bar is centred is not asserted, the spec does not ask for it, and the probe above shows it), the 960 px variant (`min-[…px]` is already used in `focus`), `barSize` and every other size of the chart unchanged. Nothing else to note in the rest of the diff: BFF boundary and `server-only` (one existing read; no token or ID added to the client view), logging, shape check of the answer against the api spec, placement and version independence, pinned dependencies and lock file, `en` + `uk` keys, tokens. The story writes nothing, so there is no concurrency question.

## Promote

**P1** — `docs/design/README.md` → EPIC-08, Weekly Attention (plan F9; not a pattern): after "Drawn in the product with Recharts." insert

> The bars are 24 px wide below a 960 px viewport and 40 px from it on (owner, at the acceptance of US-08-04-web), not the mockup's 28 px.

**Module map**, `docs/architecture/module-map.md`, web features: replace the row `reflections` with

| `reflections` | Weekly Reflection `/reflection` (US-08-01-web, US-08-02-web, US-08-03-web, US-08-04-web): without `?week=` the overview of the past weeks as the api lists them, 25 a page, read with `usePagedList` under the key `['reflections', 'list']` through `GET /api/reflections/weeks` (`lib/api/list-past-weeks.ts`; only `cursor` is forwarded); each week links to `/reflection?week=<Monday>` (`reflectionWeekHref`), its badge follows the api's `status` and its time of finalization is shown in the week's own timezone; with no past week, the empty state with the api's `firstWeekEnd`; with `?week=<Monday>` the page of that week: `WeekReviewGate` reads `GET /reflections/weeks/{week}` once (`requireWeekReview`, `lib/api/get-week-review.ts`, `server-only`) and draws its dates, status, Summary Cards and Attention Comparison with the shared parts of `components/ui`, the Current / Original choice as page state; between the cards and the comparison, outside that choice, Weekly Attention By day, only for a week with time: the api's `weeklyAttention` in its order as a Recharts stacked bar per day, each day a button whose name has its times; eight Goals with their own `--chart-n` colour, the further ones as Other goals; a Goal name that repeats in the week is shown with its Project; last, outside that choice, Goal Progress: the Start, End and Change of the api's `progress` in its order, for both plan versions, with or without a plan; a missing or malformed part fails the whole read; a value that is no date (no api call) or that the api refuses is replaced by the overview; a failed read, also a re-read of a shown week, is the Load error; it does not import `analytics`; the web computes no week, share, deviation or change, and adds only the minutes of a day and of Other goals; the other parts of the week page and the finalization are later stories | delivered | EPIC-08, ADR-013, ADR-014, ADR-019, BR-024, BR-025, BR-026, BR-030, D59, D60, D62, D-08-10, D-08-11, D-08-12, D76, D-08-13, D-08-19 |

No pattern to promote.

## For the human

- F3 is the one decision here: accept it, or send back "fix F3".
- Look at the bars on both sides of 960 px, and at an open card at 1280 and 320 px. The page was not compared side by side with mockup 02; the intended differences are in `implementation.md` → Notes for review.
- Accepted in the plan: a card taller than the free space cannot be scrolled from the keyboard (F5 of the spec review), and Radix may have the times of an open day read twice (F6 of the spec review).
- Recharts brings Redux Toolkit, react-redux and immer into the browser code of `/reflection`. Its size was not measured and nothing here requires it.
- Epic §5.3 still says "or the keyboard focus"; C1 refined it to Enter or Space. The owner may align the epic.
