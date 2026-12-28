---
artifact_type: implementation_plan
story: US-08-15-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-28T21:09:11Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-08/US-08-15-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-15-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-15-web/spec.md, version: 3 }
  - { path: docs/stories/epic-08/US-08-15-web/spec-review.md, version: 3 }
  - { path: docs/stories/epic-08/US-08-14-web/spec.md, version: 2 }
---

# US-08-15-web — Plan

## Approach

The cut into named Goals and Other goals stays in `toWeekSeries`, now told which Goals are in the Current
Plan. `toAttentionSeries` chooses each series' colour once and the views carry it, so no component looks a
colour up by index and Other goals needs no fixed place. The rest is presentation: a two-line cut chip, two
sticky parts in the card of a day, and (AC-7) a CSS cut of the names in the row headers of both tables with a
wider name column of Goal progress from 1024 px. No new file, route, read, string or dependency.

**Where the work stands:** Changes #1–13 (AC-1 to AC-6) and their tests are already in the working tree. Only
#14, #15 and the AC-7 rows of the matrix are still to do; the rest stays listed as the story's diff.

## Changes

Paths under `apps/web/`; `F` = `src/features/reflections/`, `RV` = `F/components/reflection-view/`.

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 1 | modify `F/types.ts` | New `SeriesColor = { fill: string; dot: string }`; `AttentionSeries`, `WeekChartView.series`, `WeekChartDay.rows`, `GoalTable.rows` as spec → Components → "Types". The comment of `WeekChartView` no longer says the index is the colour | 1–4 |
| 2 | modify `F/constants.ts` | `SERIES_COLORS`: the eleven Goal colours (full class names). New `OTHER_SERIES_COLOR`: `var(--chart-other)` / `bg-chart-other` | 1–3 |
| 3 | modify `F/utils/week-chart.ts` | `toWeekSeries(goals: WeekGoalDays[], plannedGoalIds: string[])`, return type unchanged: the rule of spec → "Which Goals are named"; p counts the `goals` whose ID is in the list, not the list's length. `OWN_SERIES` gives way to the two numbers (11, 10). `toAttentionSeries(locale, goals, plannedGoalIds)` sets `name`, `project`, `label`, `color` (Decisions). `repeatedNameIds` still gets all Goals. `toWeekChartView`: `series` = the colours, each day row carries its `color` | 1–4 |
| 4 | modify `F/utils/goal-table.ts` | A row carries `color` in place of `position` | 1–3 |
| 5 | modify `src/styles/theme.css` | `--chart-9`…`--chart-11` (spec → Design) and their `--color-chart-*` | 1 |
| 6 | modify `src/styles/filter-chip-variants.ts` | `max-w-full` → `max-w-[min(15rem,100%)]` (both limits of AC-4; the group at 320 px can be under 240 px); add `group` to the base | 4 |
| 7 | modify `RV/series-dot.tsx` | `SeriesDot({ color, isOff }: { color: SeriesColor; isOff?: boolean })` | 1–3 |
| 8 | modify `RV/week-chart-drawing.tsx` | A `Bar` per `view.series` colour, `fill` from it; the key stays the index | 1, 3 |
| 9 | modify `RV/goal-grid.tsx` | Dot from `row.color` | 1–3 |
| 10 | modify `RV/week-filter.tsx` | Dot from `one.color`; in place of the wrapping label a `flex min-w-0 flex-col` span: `truncate` name, then only when `project` is set a `{' '}` and a `truncate text-xs text-muted-foreground group-hover:text-foreground group-active:text-foreground` Project (a space without a Project breaks `textContent`). No `title`, no `aria-label` | 4, 5 |
| 11 | modify `RV/week-day.tsx` | Card: `px-3 py-0 overscroll-contain` in place of `p-3` (`py-0` explicit, or the `p-1` of `popoverSurface` returns). Day: `sticky top-0 bg-card pt-3`. Total: `sticky bottom-0 bg-card pb-3`. It comes later in the DOM, so it lies over the day without `z-index`. The list gets no scroll. Dot from `row.color`; key stays `row.series` | 6 |
| 12 | modify `RV/weekly-attention-section.tsx` | New prop `plannedGoalIds: string[]`, passed to `toAttentionSeries` | 2, 3 |
| 13 | modify `RV/week-content.tsx` | `plannedGoalIds` = the `goalId`s of `current.goals`, `[]` when `current` is `null`; never `unplannedGoals` or the chosen version | 2, 3 |
| 14 | modify `RV/goal-grid.tsx` | The label span of the row header: `truncate` in place of `wrap-anywhere`, `min-w-0` kept. Dot, header cell and the seven cells unchanged | 7 |
| 15 | modify `RV/progress-table.tsx` | Row header: `row.name` in its own `block truncate` span; the Project span adds `truncate` to `data-table-meta block`; the `th` drops `wrap-anywhere`. Goal column header: `sm:w-36 lg:w-62` (248 px less `sm:pr-2` = 240 px of text). No `title`, no `aria-label` | 7 |

## Impact

- Setup only (new argument or prop): the other calls of `toWeekSeries` / `toAttentionSeries` in
  `week-chart.spec.ts` and `goal-table.spec.ts`, and `show` in `weekly-attention-section.spec.tsx`
  (`plannedGoalIds={[]}` by default).
- Must not change: `useWeekFilter` (spreads the new fields, keeps marks by key, so R5 holds), `WeekChart`,
  `WeekChartSegment`, `FilterChip`, the order the api gives, a card that fits and its wrapping names,
  `.data-table-meta` (other tables use it), Goal progress apart from #15.
- #15: from 1024 px the track is 104 px narrower; its scale and the room for both percents must hold. From 640
  to 1023 px the column is as delivered.
- #14, #15: `expectNothingWiderThanItsBox` sees the cut names as too wide until it leaves them out (matrix).
- At acceptance: the README chart colours and the module map row `reflections` (web) take the new colours and
  numbers; the README corrections of 2026-12-28 and that row also take the one-line row names (spec → Open
  points).
- Stay green unchanged: `filter-chip/index.spec.tsx`, the progress-view case with ten Goals, the gate case on the
  chips after Original, and the browser case "fits 320 px with 9 Goals" (`expectNothingCutOff` on the chip
  buttons stays: the cut is on the inner text, not on the button).
- Requests and reads: none added. The series grow with the Goals with time in one week; every planned Goal has
  an entry by D77, so no cap.
- No write, so no concurrency concern.
- Spec review F4 (accepted with the spec): in a very low viewport the total may lie over the day and the Goals
  may not be readable in the card.
- Spec review F6 (accepted with the spec): a usual name is still cut at some widths below 1024 px, most in By
  goal with the sidebar open just above 768 px; its options (b) and (c) are not planned.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | React Compiler | Series and colours computed in render; no memo, state or effect added: #3, #10, #12 |
| 8 | File roles | Types in `types.ts` (#1), constants (#2), the cut and the colour in `utils/` (#3, #4), UI files only render (#7–#12, #14, #15); no new file |
| 9 | Styles | Three tokens in `theme.css` (#5); chip look stays in its `cva` file (#6); the Project line and the sticky classes are each used once, so stay in JSX (#10, #11; searched: `flex min-w-0 flex-col` also stands in `update-progress-form.tsx`, plain layout; the nearest hover set, in `priority-field`, follows `:checked`, not a press); `.data-table-meta` wraps and has no pressed state, so is not reused; `.split-row` stays on the total. #14, #15: by the owner's decision (spec → Design, "Names in the rows") these row headers are cut with `truncate` instead of `wrap-anywhere`; `implementation.md` → Notes for review names both files with this exception. Column width stays in the table's JSX |
| 9a | Interactive elements | The Project line turns `foreground` on hover and press, as `muted-foreground` fails on `--muted` / `--pressed`; no layout shift; 32 px target and `focus-ring` kept: #6, #10 |
| 10 | Localization | No new key; `otherGoals` and `goalInProject` reused; names shown as written: #3 |
| 12 | Tests | Browser cases sign up a user, make data through the BFF, move it with `pastWeekData`; names located from the message files |

## Migration

None.

## Decisions

- **Colour of a series.** A named Goal: `SERIES_COLORS[index % SERIES_COLORS.length] ?? OTHER_SERIES_COLOR`,
  index from 0; Other goals: `OTHER_SERIES_COLOR`. The `??` never runs: it only satisfies
  `noUncheckedIndexedAccess` without a non-null assertion, as `minutes[day] ?? 0` does in `goal-table.ts`.
- **Sticky, not a scrolling list.** One scroll element at every height (spec → "Card of a day"); no JavaScript.
- No Next.js API, config flag, library or ADR is introduced or newly relied on.

## AC → test matrix

AC numbers are the spec's; each row of spec → Tests is here, with its full assertions there. The AC-1 to AC-6
rows are written already; TEST_FIRST adds the AC-7 rows and the `update` for them. `W` =
`e2e/weekly-attention.browser-spec.ts`. "13-Goal week": 12 planned Goals and one outside, all with time on
Monday. No manual check.

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| 1–3 | unit | update `F/utils/week-chart.spec.ts` | "keeps %d Goals…" for 1 and 11; "of %d Goals shows the ninth…" becomes the table of "Which Goals are named" (12/0, 12/10, 12/11, 12/12, 14/12), with the sum per day; a planned ID without time does not count |
| 1–3 | unit | `F/utils/week-chart.spec.ts` | n = p = 13 colours; grey Other goals after 10, 11 and 12 named (n = 12, 12, 14) |
| 4 | unit | update `F/utils/week-chart.spec.ts` | "names the Project when the other Goal is inside Other goals" with 12 Goals; repeated name has `project` and "Goal (Project)", every other `project: null` |
| 1–3 | unit | update `F/utils/goal-table.spec.ts` | the two cases reading `position` expect `color`; "fits the scale again…" with 12 Goals, Other goals the 11th series holding two |
| 1 | unit | update `src/styles/theme.spec.ts` | three token rows |
| 4 | unit, existing | `src/styles/theme.spec.ts` | the three contrast pairs of the Project line, unchanged |
| 2 | component | update `RV/weekly-attention-section.spec.tsx` | "has nine entries for ten Goals" and "has one row Other goals…": a 12-Goal fixture of its own (`tenGoals` stays for the Goal progress case), eleven chips and rows, sum in card and day name. Their shared `eight` splits: chip text `Read Work`, card and day name still "Read (Work)". Block "Other goals (US-08-05-web AC-4)": rest of one = n 12 with 11 planned; rest of two = n 12 with none |
| 4 | component | update `RV/weekly-attention-section.spec.tsx` | "keeps the Project of a repeated name…" finds the chip as "Read Home" |
| 4 | component | `RV/weekly-attention-section.spec.tsx` | repeated name: chip "Read Home" without `title`; "Read (Home)" in row header, card line and day name, also with the other switched off |
| 5 | component | `RV/weekly-attention-section.spec.tsx` | n = 12: a named Goal off, then Other goals off; the rest unchanged |
| 3 | component | `RV/week-review-gate.spec.tsx` | 11 planned of 12: all named and one Other goals; same chips after Original, whose own Goal outside Current stays in Other goals |
| 2 | component | `RV/week-review-gate.spec.tsx` | `current: null`, n = 12: ten and Other goals |
| 5 (R5) | component | update `RV/week-review-gate.spec.tsx` | every filter case built on `...eight` plus X: ten names, X and a last Goal Z (n = 12, none planned), so Other goals holds two: Monday sum 20 at row index 10; "moves into" follows the mark and is off again after leaving; "moves out" of a switched-off Other goals is on |
| 1, 3, 5 | browser | update `W` | `COLORS` = eleven then grey; "gives each series its colour…" becomes the 13-Goal week: segments, chips, card lines, By goal rows; then places 1 and 11 off, all others keep their colour |
| 4 | browser | `W` | 320 and 1280 px: chip ≤ 240 px and ≤ group; 100-character name and Project one line each, cut with `ellipsis`; short name not cut; Project under the name; accessible name "name Project" |
| 4 | browser, 3 projects | `W` | Project line colour at rest, on hover, on a press without hover |
| 5 | browser | update `W` | "fits 320 px in both views and with a filter" (`en`, `uk`): 12 Goals with long and repeated names (Goal 0, nine with over 1,440 min, two with less, one of them 1,440 on Tuesday), eleven chips; chips and row headers inside the section; By day, By goal, a Goal off. What `expectNothingWiderThanItsBox` leaves out: see the AC-5, 7 row |
| 5 | browser, 3 projects | `W` | 320 px, 13-Goal week: Tab over every chip in order then out; Enter and Space switch, focus stays |
| 6 | browser, 3 projects | `W` | 320 x 640, 13-Goal week, Monday mid-viewport: card inside and overflowing; wheel over the list past the end; day and total still, last line whole, page not scrolled, card open, focus on Monday; Tab to Tuesday |
| 6 | browser, 3 projects | `W` | 320 x 420 and 320 x 360 as spec → Tests "Room too small for AC-6" |
| 7 | component | `RV/weekly-attention-section.spec.tsx` | By goal and Goal progress: the row header has the full name and, for a repeated name, the full Project; no `title` on it or inside. Passes on entry (a guard: the cut is CSS) |
| 7 | browser | `W` | 320, 640, 768, 1280 px, `en` and `uk`, both views: a 100-character name one line, cut with `ellipsis`, box inside the row header; the same for a repeated 100-character name with its Project (By goal) and a 100-character Project under the name (Goal progress); "Run" whole; no horizontal page scroll |
| 7 | browser | `W` | 1024 and 1280 px, `en` and `uk`: the 30-character name one line and whole in both views; its element in Goal progress at least 240 px wide; percents apart and inside the Progress cell |
| 5, 7 | browser | update `W` | `expectNothingWiderThanItsBox` also leaves out `ellipsis` texts inside `[role="rowheader"]`, nothing else; concerns "fits 320 px … 12 Goals", "places name, track and Change at every width" and "has no horizontal scroll in Goal progress at 320 px" |
| 7 | browser, existing | `W` | "places name, track and Change at every width" at 640 and 768 px: the track keeps its room |
| all (BR-032) | unit, existing | `src/features/i18n/utils/messages.spec.ts` | "en and uk have the same keys (AC-5)" |

**Browser data** (`W`, TEST_FIRST):

- `openWeek` takes a planned count (default 1) and the Goals of a second Project; current callers keep their
  data. Above 1: `pastWeekData` with `hasPlan: false`, and `beforeMove` posts the plan in Goal order
  (`version: 0`, 8 each, total ≤ 100). The api keeps the posted order as the plan order (`prisma-weekly-plan-repository.ts`,
  `position: index + 1`, read `ORDER BY pos.position`).
- Cases that make 12 or 13 Goals call `test.slow()`.
- The card holds Radix's hidden copy of its text: locate the day, the total and the last line as the visible
  children of the card.
- AC-7, one line: `openWeek` with `elsewhere`, every Goal with time (so it is in both views): "Run", a
  100-character name used once, another in both Projects, the second Project 100 characters long.
- AC-7, usual name: `progressWeek` with its own list (not `PROGRESS`, whose percents a case asserts), an `after`
  on every Goal and "Prepare the spring conference!" first, which gives it the time for By goal; distinct
  `before` and `after`, one row with `after: 100` and no `before`. No helper change.

## Checks

Beyond the baseline (`pnpm turbo run lint typecheck test --filter=@archipelago/web`):

- `pnpm --filter @archipelago/web build`
- `caffeinate -d -u pnpm --filter @archipelago/web test:browser e2e/weekly-attention.browser-spec.ts` (all three
  projects; needs `pnpm db:up` and `pnpm dev`)
- The same for `e2e/reflection-week.browser-spec.ts` and `e2e/no-horizontal-scroll.browser-spec.ts`, which also open
  the week page with this section
