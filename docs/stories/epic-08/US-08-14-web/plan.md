---
artifact_type: implementation_plan
story: US-08-14-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-28T18:00:27Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-08/US-08-14-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-14-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-api/spec.md, version: 2 }
---

# US-08-14-web — Plan

## Approach

The server section formats `review.progress` into rows, as it does for the time series, and the client
content shows them as a third view in place of the Goal Progress section. The table stacks below 640 px
with explicit roles, as `GoalGrid` does. Each row is drawn by a small SVG with percent coordinates, so
0 to 100 is placed without `style` or measuring; each percent is HTML in a `foreignObject`, so its
ground is as large as its text. No api, BFF, route, library or migration change.

Paths below are under `apps/web/`; `F` = `src/features/reflections`, `RV` = `F/components/reflection-view`.

## Changes

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `src/features/i18n/messages/{en,uk}.json` (modify) | five keys under `reflections.week.weeklyAttention` (spec → Strings); remove the block `reflections.week.goalProgress` | 1–4 |
| 2 | `F/types.ts` (modify) | `AttentionView = 'day' \| 'goal' \| 'progress'`; `ProgressRow` with the fields of spec → Components | 1, 2, 6 |
| 3 | `F/constants.ts` (modify) | `PROGRESS_TONES`: direction → `text-info` / `text-destructive` / `text-muted-foreground`; remove `GOAL_PROGRESS_TITLE_ID` | 2 |
| 4 | `F/utils/week-chart.ts` (modify) | export `repeatedNameIds`, unchanged; By day and By goal keep their input | 6 |
| 5 | `F/utils/progress-rows.ts` (create) | `toProgressRows(locale: Locale, goals: WeekGoalProgress[]): ProgressRow[]`: api order; repeated names judged among these Goals; texts by `formatPercent`, `formatWholePercentagePoints`, `formatMessage(startToEnd)`; direction by the sign of `change` | 1, 2, 6 |
| 6 | `F/hooks/use-week-filter.ts` (modify) | `view` / `showView(view)` in place of `isByGoal` / `showByGoal`, starting at `'day'`; the off marks untouched | 3, 7 |
| 7 | `RV/progress-dot.tsx` (create) | `ProgressDot({ part: 'start' \| 'end', cx, cy })`: the circle, Start filled `--card` with an outline, End filled, both in `currentColor`; used by #9 and #10 | 1, 2 |
| 8 | `RV/progress-percent.tsx` (create) | `ProgressPercent({ at: number, side: 'left' \| 'right', text })`: one percent beside position `at` (Drawing, below) | 1, 5 |
| 9 | `RV/progress-track.tsx` (create) | `ProgressTrack({ row: ProgressRow })`: the `aria-hidden` drawing of one row (Drawing) | 1, 2, 5 |
| 10 | `RV/progress-table.tsx` (create) | `ProgressTable({ rows: ProgressRow[] })`: the table named by `WEEKLY_ATTENTION_TITLE_ID` and the legend (Layout); no directive | 1, 2, 5, 6 |
| 11 | `RV/weekly-attention-content.tsx` (modify) | prop `progress: ProgressRow[]`; third pill; description by view; `'progress'` judged before `isNoneShown`; `WeekFilter` not drawn in that view | 1, 3 |
| 12 | `RV/weekly-attention-section.tsx` (modify) | prop `progress: WeekGoalProgress[]`; passes `toProgressRows(locale, progress)` | 1 |
| 13 | `RV/week-content.tsx` (modify) | no Goal Progress in either branch; gives `progress` to the section under the unchanged `weeklyAttention` condition; update its doc comment | 4 |
| 14 | `RV/goal-progress-section.tsx` (delete) | the table goes; its spec is deleted by TEST_FIRST | 4 |
| 15 | `F/components/week-review-fallback/index.tsx` (modify) | `sections={2}` | — |

### Drawing (#7–#9)

- A wrapper `aria-hidden`, horizontal padding 48 px (the two rooms, `px-12`), holds one block SVG of full
  width, height 24 px, `overflow-visible`, no `viewBox`. Every x is a percentage, every y `50%`.
- Document order is paint order: scale line and five dashed vertical guides (`stroke-border`), the
  percents, the line, Start, End. Line and dots sit in a `<g>` with the tone class and use `currentColor`.
- A percent: `foreignObject` at `x="{at}%"`, 48 px wide, full height; inside, a flex box with a span
  `bg-card text-foreground text-xs tabular-nums whitespace-nowrap`. Right side: aligned to the start
  with 10 px of padding. Left side: the same inside `<g transform="translate(-48 0)">`, aligned to the
  end. No `position` on anything inside a `foreignObject` (WebKit misplaces positioned content there).
- Start is left and End right on a rise; the reverse on a fall. Equal: no line, no Start dot, only the
  muted End dot and its percent on the right.
- DOM hooks the browser checks rely on: `data-part="scale" | "guide" | "line" | "start" | "end" | "percent"`
  (`percent` on the span). The legend dots carry `start` / `end` through `ProgressDot`.

### Layout (#10)

| Part | From 640 px | Below 640 px |
| --- | --- | --- |
| `table` | `data-table`, `relative`, `sm:table sm:table-fixed` | `block` |
| `thead` | `sm:table-header-group`, `relative` | `block`, `relative` |
| header `tr` | `sm:not-sr-only sm:table-row`; widths on the `th`s: Goal `sm:w-36`, Progress takes the rest, Change `sm:w-24` | `sr-only` |
| `tbody` / body `tr` | `sm:table-row-group` / `sm:table-row` | `block` / grid `minmax(0,1fr) auto`, items at the start |
| cells, DOM order Goal, Progress, Change | three columns | Goal row 1 column 1; Change row 1 column 2; Progress row 2 over both |

At 768 px (content 480 px) the Progress cell keeps about 190 px, so the scale about 95 px; "+100 в. п."
fits `sm:w-24` on one line. Every element with a changed display has its explicit role (spec →
Accessibility). Goal is `th scope="row"` with `wrap-anywhere`, the Project `.data-table-meta`; the
Progress cell is `relative` with the `sr-only` `progressText` and `ProgressTrack`; Change is
`whitespace-nowrap tabular-nums` with the tone class. The legend is a line under the table
(`flex flex-wrap justify-end gap-x-4 gap-y-1 text-xs text-muted-foreground`, its own set, not a copy of
the `GoalGrid` scale line): two items, each
a small `aria-hidden` SVG with a muted `ProgressDot` and the word `start` / `end`.

## Impact

- Setup only: `RV/weekly-attention-section.spec.tsx` `show()` passes `progress={[]}`.
- `e2e/past-weeks.ts` (TEST_FIRST): `updateProgress` gets `version = 1`; one new helper seeds a past week
  with many Goals: create them, update the `before` values, move back a week, update the `after` values
  (version 2 where the Goal had a `before`, else 1), move back again, then `addTime` into that finished
  week. A `before` of 0 is left out, and `after` differs from `before` (BR-016). Time goes to every Goal
  without `after` (else it is not reviewed without a plan) and always to at least one Goal (else no
  section). One seeded week covers several states, since each costs a sign-up and two moves.
- A press before hydration is lost: a browser check chooses Goal progress only after the By day drawing
  is there (`svg rect` count above 0), as `chooseByGoal` does.
- Unchanged: By day, By goal, the filter, the version pills, the Attention Comparison and `deviationTone`,
  `PlanGoalCell` (other users), the read in `lib/api/get-week-review.ts`. No new request; the added work
  is one row per reviewed Goal, already in that read.
- Existing `expectNothingWiderThanItsBox` skips only `.sr-only` and the chart; the new view must pass it.
- Spec-review F3 (subtitle of a week without time): kept as specified, owner's choice.
- At acceptance (spec → Open points): README Foundations → Tables and EPIC-08 → Goal Progress, the §9
  bullet on a table inside a section card, the module map row `reflections` (web).

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | React Compiler | no memoisation; rows and tones computed in render: #9–#11 |
| 8 | File roles | util, type, constant, hook each in its file; one component per file, flat in `reflection-view` as all importers are there: #2–#10 |
| 9 | Styles | no `style`, hex, new token or shared class; `.data-table` without card, head and row classes; the stacking classes differ from `GoalGrid`'s by need, not copied; the dot has one home: #7, #10 |
| 9a | Interactive elements | third `PillButton`; table named by the heading, row header in `th`; no row hover: #10, #11 |
| 10 | Localization | both message files, values through `features/i18n`: #1, #5 |
| 12 | Tests | names from the message files; past weeks by `moveBackWeeks`: matrix |

## Migration

None.

## Decisions

- SVG with percentage attributes plus `foreignObject` text, instead of `style` (§9 forbids), an SVG
  `<rect>` (cannot size to its text) or a text halo (no box as large as the text). No Next.js API, file
  convention or config flag is added, so no guide is cited; no library.

## AC → test matrix

Each case is the spec's Tests row of that name; assert what that row says.

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1, AC-2 | unit | `F/utils/progress-rows.spec.ts` | "row values": rise, fall (U+2212), 0 pp at 0, 40, 100; `en`, `uk`; order kept |
| AC-6 | unit | same | "a repeated name": case-only difference; a third without |
| AC-1, AC-2 | component | `RV/weekly-attention-section.spec.tsx` | "the view" `en` and `uk`: pill, description, table, headers, row, `startToEnd`, roles, legend |
| AC-3 | component | same | "the filter": one off, all off, back; "more than eight Goals" |
| AC-6 | component | same | "repeated name of a Goal without time"; "plain text": Completed and archived |
| AC-1 | component | `RV/week-review-gate.spec.tsx` | pending and finalized, with and without a plan |
| AC-3 | component | same | "the version pills" |
| AC-4 | component | same | with time (both plan states); without time with `progress` not empty |
| AC-7 | component | same | "a re-read"; "a failed re-read"; "one without time" |
| Loading | component | update `F/components/week-review-fallback/index.spec.tsx` | two skeletons, not three |
| AC-4 | component | update (delete) `RV/goal-progress-section.spec.tsx` | the whole file goes with the component; its cases are replaced by the rows above |
| AC-1–AC-5 | component | update `RV/week-review-gate.spec.tsx` | remove the block "Goal Progress (US-08-03-web)" and `progress()`; "leaves the cards…" compares cards and comparison only; "ends a pending week" orders Your Reflection after the comparison; "keeps the review when the answers cannot be read" expects the comparison |
| AC-1, AC-4 | component | update `RV/finalized-week.spec.tsx` | "shows the review as the api gives it": press Goal progress, the row reads "Start 20%, End 35%" and "+15 pp" |
| AC-1, AC-2 | browser | `e2e/weekly-attention.browser-spec.ts` | "the drawing": rise, fall, equal; colours, dots and guides within 1 px, legend |
| AC-2 | browser | same | "the header row" at 320, 639, 640, 768, `en`, `uk` |
| AC-5 | browser | same | "percents" (0–100, 1 pp apart, equal at 0 and 100); "a percent over the scale"; "layout" at 320, 639, 640, 768 with a 100-character name; "no horizontal scroll" at 320, `en`, `uk`, with a repeated name and more than eight Goals |
| AC-5 | browser | same | "keyboard": Enter and Space on the pills, stop after the section for two versions, one version, no plan |
| AC-7 | browser | same | "reload, URL" |
| AC-5 | browser | update `e2e/weekly-attention.browser-spec.ts` | both existing keyboard paths gain the third pill after By goal |
| AC-3–AC-5 | browser | update `e2e/reflection-week.browser-spec.ts` | `tabThroughDays` has the third pill; no progress-link stops; with the view chosen the rows are equal under Original; the way to Goal Details starts at the comparison link; no plan: the contributions link is the last check |
| AC-1 | browser | update `e2e/reflection-answers.browser-spec.ts` | in the two keyboard tests `before` is the button About rounding of the Attention Comparison, the last stop before the fields |
| AC-4, AC-5 | browser | update `e2e/no-horizontal-scroll.browser-spec.ts` | weeks with time choose Goal progress and check its table (no `expectFitsItsCard`: it has no card); weeks without time assert no Weekly Attention, with and without a plan ("a week without time"); the long-name test needs time; remove "Goal Progress shows each value once at every width" (replaced by "header row" and "layout") |
| AC-2 | unit, existing | `src/styles/theme.spec.ts` | contrast pairs on `card` |
| strings | unit, existing | `messages.spec.ts` | `en` / `uk` key parity |

No manual check is deferred.

## Checks

- `pnpm turbo run lint typecheck test --filter=@archipelago/web`, `pnpm format:check`, `pnpm build`.
- `node scripts/pattern-check.mjs --gate`.
- `pnpm --filter @archipelago/web test:browser` (needs `pnpm db:up` and `pnpm dev`; all three engines, which
  matters for `foreignObject`).
