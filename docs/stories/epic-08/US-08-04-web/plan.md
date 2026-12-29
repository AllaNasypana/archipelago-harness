---
artifact_type: implementation_plan
story: US-08-04-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-27T15:37:20Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-08/US-08-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-04-web/context.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-04-web/spec.md, version: 4 }
  - { path: docs/stories/epic-08/US-08-04-web/spec-review.md, version: 4 }
  - { path: docs/stories/epic-08/US-08-04-api/spec.md, version: 1 }
---

# US-08-04-web — Plan

## Approach

`getWeekReview` starts mapping `weeklyAttention`; no new request or route. A server section turns it,
through pure functions, into a serializable view with every text formatted, and draws the legend. A
client chart lays seven day buttons behind a Recharts drawing that takes no pointer events; each
button has a controlled Radix Tooltip as its card, and one state holds the open day. The press
handling of `useTapTooltip` moves to a shared hook, so the tap behaviour has one home.

Most rows are already in the working tree; spec v4 adds only the bar width (#14 and its browser row
of the matrix). Check each row against the tree.

## Changes

Paths are relative to the repository root; `R/` = `apps/web/src/features/reflections/`, `V/` = `R/components/reflection-view/`.

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `apps/web/package.json` (modify); `pnpm-lock.yaml` (regenerate) | dependencies `recharts` `3.11.3`, `react-is` `19.3.0`, exact | 1 |
| 2 | `apps/web/src/lib/api/get-week-review.ts` (modify) | export `WeekGoalDays = GoalFields & { days: { date: string; minutes: number }[] }`; `WeekReview.weeklyAttention: WeekGoalDays[]`; a `toGoalDays(value: unknown): WeekGoalDays \| null` beside `toGoalProgress`, rules of spec "Route and data" (`toGoalFields`, `isDateShape`, `isCount`, seven days) | 5, 1 |
| 3 | `R/types.ts` (modify) | `WeekChartView = { series: string[]; days: WeekChartDay[]; ticks: WeekChartTick[]; totalLabel: string }`; `WeekChartDay = { date; weekday; title; name; total: string; minutes: number[]; rows: { series: number; label: string; time: string }[] }`; `WeekChartTick = { minutes: number; label: string }`. `series` holds labels; the index is the colour; `minutes` is by series index | 1-3 |
| 4 | `R/constants.ts` (modify) | `WEEKLY_ATTENTION_TITLE_ID`; `SERIES_COLORS`: nine `{ fill: 'var(--chart-n)', dot: 'bg-chart-n' }` written in full, the ninth `chart-other` | 3 |
| 5 | `R/utils/week-chart.ts` (create) | `axisHours(longestMinutes: number): number[]`; `toWeekSeries(goals: WeekGoalDays[]): { goal: WeekGoalDays \| null; minutes: number[] }[]` (`null` = Other goals); `repeatedNameIds(goals: Pick<WeekGoalDays, 'goalId' \| 'name'>[]): Set<string>`; `toWeekChartView(locale: Locale, goals: WeekGoalDays[]): WeekChartView`, which formats every text. Rules of spec "Pure functions" and "Accessible name of a day"; dates from `goals[0].days` (called only for a non-empty list) | 1-3 |
| 6 | `apps/web/src/features/i18n/messages/en.json`, `uk.json` (modify) | `reflections.week.weeklyAttention.*`, spec "Strings"; reuse `focus.plan.total`, `goals.list.heading` | 1-3 |
| 7 | `apps/web/src/styles/theme.css` (modify) | the 14 tokens of spec "Colours" in `:root` and as `--color-*` in `@theme inline` | 3 |
| 8 | `apps/web/src/hooks/use-tooltip-press.ts` (create) | `useTooltipPress(open: boolean, onOpenChange: (open: boolean) => void): { pressProps: { onPointerDown; onClick }; isPressing: () => boolean }`: the `openBeforePress` ref and the two handlers now in `useTapTooltip`, unchanged in behaviour | 2 |
| 9 | `apps/web/src/components/ui/rounding-info/use-tap-tooltip.ts` (modify) | uses #8; keeps its own state and focus logic (skips on `isPressing()`); same return type, its spec untouched | 2 |
| 10 | `R/hooks/use-open-day.ts` (create) | `useOpenDay(): { openDay: number \| null; setDayOpen(day: number, open: boolean): void }`; a close is a functional update that clears only when `day` is the open one; an open always wins | 2 |
| 11 | `V/series-dot.tsx` (create) | `SeriesDot({ series: number })`: the decorative dot, used by #12 and #13 | 3 |
| 12 | `V/week-legend.tsx` (create) | `WeekLegend({ label, series })`: `ul` named `label`, wrapping, each `li` a dot and a `wrap-anywhere` name | 3, 4 |
| 13 | `V/week-day.tsx` (create) | `WeekDay({ day, totalLabel, open, onOpenChange })`: `TooltipRoot` / `TooltipTrigger asChild` / `Button variant="ghost"` (`h-full w-full px-0`, `aria-label={day.name}`). Trigger props: #8's `pressProps` and an `onFocus` that only calls `preventDefault()`. `TooltipContent` with `cn(popoverSurface, …)`: `w-48 sm:w-56`, `p-3 text-sm`, `max-h-(--radix-tooltip-content-available-height) overflow-y-auto`, `collisionPadding={8}`; content as spec "The day control and its card" | 2-4 |
| 14 | `V/week-chart-segment.tsx` (create) | the Bar `shape`: a `rect` at `y + 2` of height `height - 2` with the given `fill`; returns `null` when `height <= 2` (a custom shape also receives zero-size cells). The `rect` takes `className="min-[960px]:w-10 min-[960px]:-translate-x-2"`: 40 px wide and still centred from a 960 px viewport, the 24 px of `barSize` below it | 1 |
| 15 | `V/week-chart-drawing.tsx` (create) | `WeekChartDrawing({ view })`: `BarChart responsive width="100%" height={240} margin={{ top: 8, right: 0, bottom: 0, left: 0 }} accessibilityLayer={false}`; `XAxis dataKey="weekday" height={24} interval={0}`; `YAxis width={48}` with explicit `ticks`, `domain` 0 to the last tick, `interval={0}`, labels looked up in `view.ticks`; horizontal `CartesianGrid` `--border`, X axis line `--input`, no tick lines; both axes `tickSize={0}`, `tickMargin={4}` and `tick={{ fill: 'var(--muted-foreground)', style: { fontSize: '12px' } }}` (Recharts measures wrapping with the tick's `style`, not inherited CSS, and drops a size without a unit); one `Bar` per series with `dataKey={(day) => day.minutes[series]}`, one `stackId`, `barSize={24}`, `isAnimationActive={false}`, `shape` #14, `minPointSize={(_, i) => (view.days[i].minutes[series] > 0 ? 4 : 0)}`. No Recharts Tooltip or Legend, no `style` prop. `barSize` stays 24 at every width (#14); plot height, axis, days, gap and card do not depend on the viewport width | 1, 4 |
| 16 | `V/week-chart.tsx` (create, `'use client'`) | `WeekChart({ view })`: one `TooltipProvider delayDuration={0}`, `useOpenDay`; a `relative h-60` box with an absolute `grid grid-cols-7` of #13 at `top-2 left-12 right-0 h-52` (the margins and axis of #15; a comment says so), then #15 in a `relative pointer-events-none` `aria-hidden` wrapper | 1, 2, 4 |
| 17 | `V/weekly-attention-section.tsx` (create, server) | `WeeklyAttentionSection({ locale, goals })`: `section.card.section-card` with `h2.section-title`, description, `WeekChart`, `WeekLegend` | 1, 3 |
| 18 | `V/week-content.tsx` (modify) | builds #17 once when `weeklyAttention.length > 0`, else `null`; without a plan places it between `SummaryCards` and `NoPlanComparison`; with one passes it to `WeekSections` | 1 |
| 19 | `V/week-sections.tsx` (modify) | prop `weeklyAttention: ReactNode`, rendered between `shown.summary` and `ComparisonSection` | 1 |
| 20 | `R/components/week-review-fallback/index.tsx` (modify) | `sections={3}` | 1 |

## Impact

- `WeekReview` gains a required field: the `weekReview()` fixture (`apps/web/src/test/fixtures/week-review.ts`) defaults it to `[]`, so current component cases stay as they are, and exports a `weekGoalDays(overrides)` builder for new cases. `body()` in `get-week-review.spec.ts` adds `weeklyAttention` (setup); the existing `toStrictEqual` cases then hold.
- `e2e/past-weeks.ts` gains a helper that adds a Contribution of a given Goal, date and minutes after the move (`previousWeekTime` is fixed to Sunday, 90 min); 1 minute is allowed. More Goals are made in `beforeMove`.
- `e2e/no-horizontal-scroll.browser-spec.ts` week states now draw the section; no edit expected.
- Reads: none added. The drawing grows with the Goals of one week (7 cells each, at most nine series); the client view is that size. No write, lock or retry.
- F5 accepted: a card taller than the free space cannot be scrolled from the keyboard; the day's name has every time. F6 accepted: Radix adds `aria-describedby` on the trigger and its Slot concatenates it, so a child prop cannot remove it. F4: vector added below.
- F9, at acceptance: add the bar widths (24 px, 40 px from 960 px) to `docs/design/README.md` → EPIC-08, Weekly Attention.
- Must not change: `RoundingInfo` tap, focus and Escape behaviour; the comparison, its Original / Current choice and Goal Progress.
- Possible regression: Radix keeps a pointer grace area towards an open card, so a pointer resting on a neighbour right at its edge opens it on the next move. One shared provider is kept for that grace area (WCAG 1.4.13).
- At acceptance: the `reflections` row of the module map (spec Open points).

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | React Compiler | no memo hooks; the view and the open day are derived or plain state (#5, #10, #16) |
| 6 | Suspense | the existing gate and fallback; no new boundary (#18, #20) |
| 7 | BFF errors | a bad body is `unexpectedFailure`, the page's Load error (#2) |
| 8 | File roles | state in hooks #8, #10; calculations and formatting in #5; types #3, constants #4; one component per file, flat in the owner folder (#11-#17); the hook shared by `components/ui` and a feature goes to `src/hooks` (#8) |
| 9 | Styles | tokens only, full class names, no `style={{}}`; `card section-card`, `section-title`, `popoverSurface` reused; the dot has one home; the bar width is Tailwind classes of its one component (#7, #11, #13, #14, #17) |
| 9a | Interactive elements | `Button variant="ghost"`, Escape and focus on the day, no animation (#13, #15) |
| 10 | Localization | keys in both files; `formatDuration`, `formatWeekday*`, `formatList`, `formatInteger`, `formatMessage`; formatted on the server (#5, #6) |
| 12 | Tests | names from message files; past weeks by `moveBackWeeks` (matrix) |

## Decisions

| Topic | Choice and why |
| --- | --- |
| Charts | Recharts 3.11.3, approved by the owner (epic §12); its `responsive` prop needs no wrapper and no `style` object. It draws nothing on the server or in `jsdom`, so bars are checked in the browser and `h-60` reserves the height |
| Segment gap and minimum | custom `shape` plus a per-cell `minPointSize` (#14, #15): a fixed one also draws a sliver for 0 (spec "The drawing") |
| Bar width | CSS `width` and `translate` on the `rect` of #14, not `barSize` from a media-query hook: right at the first drawing and on resize, with no hook, `matchMedia` or `jsdom` stub. Checked on a static SVG at 959 and 960 px in Chromium, Firefox and WebKit: 24 and 40 px, same centre |
| Day card | Radix Tooltip parts of `components/ui/tooltip`, unchanged, controlled; not `useTapTooltip`, which opens on focus |
| Server / client | only `WeekChart` is `'use client'` and gets plain data (`apps/web/node_modules/next/dist/docs/01-app/01-getting-started/05-server-and-client-components.md`); client files import `lib/api` types only |

## AC → test matrix

`T/` = `apps/web/e2e/weekly-attention.browser-spec.ts`; `G` = `V/week-review-gate.spec.tsx`; `S` = `V/weekly-attention-section.spec.tsx`.

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1 | component | `G` | region after the cards and before the comparison or no-plan block: with plan, without plan, pending, finalized; `[]` gives no region, with and without plan |
| AC-1 | component | `G` | choosing Original leaves day names and legend |
| AC-1 | unit | `R/utils/week-chart.spec.ts` | axis vectors of spec "Pure functions", plus 1441 → 0, 7, 14, 21, 28 |
| AC-1 | component | `R/components/week-review-fallback/index.spec.tsx` | three section skeletons |
| AC-1 | browser | `T` | segments per day, colours and order from the bottom, none on other days, heights in proportion within 3 px, a 1 min segment beside a long one is visible |
| AC-1 | browser | `T` | bar width: opened at 960 px, 40 px before any resize; opened at 959 px, 24 px before any resize, then 960 → 40 px and 959 → 24 px; all within 0.5 px, each segment inside its day at both widths |
| AC-1 | component | update `R/components/reflection-fallback/index.spec.tsx` | "shows two bars, three cards and … for a date in %s": three sections, six cards, three `section-card` |
| AC-1 | browser | `T` | legend and comparison heading keep their place before the drawing (script files held back) and after it |
| AC-2 | component, `en` and `uk` | `S` | seven buttons Monday to Sunday with exact names, a day without time included |
| AC-2 | component | `S` | Enter and Space open with day, rows in order, total, and the same key closes; touch press opens, second closes; mouse press closes a hover-opened card; Escape and outside press close; Tab focuses the next day, no card left; focus alone opens none; pointer on one day and Enter on another leaves the second; a day without time has day and total only |
| AC-2 | browser | `T` | hover shows the card, it stays with the pointer moved onto it, Escape closes it |
| AC-2 | browser, three engines | `T` | focus after each Tab, Enter, Space, Escape; the drawing is no stop |
| AC-2 | browser (touch, `test.use({ hasTouch: true })`) | `T` | tap opens, second tap closes, tap elsewhere closes |
| AC-2 | browser | update `apps/web/e2e/reflection-week.browser-spec.ts` | "opens a past week and compares its versions with the keyboard": seven day stops between the back link and the Current pill |
| AC-2 | browser | update `apps/web/e2e/reflection-week.browser-spec.ts` | "reaches the contributions of a week without a plan by keyboard": seven day stops between the back link and the link |
| AC-3 | unit | `R/utils/week-chart.spec.ts` | 1, 8, 9, 10 Goals: order kept, colour index, ninth alone is Other goals, its minutes are the sums |
| AC-3 | unit | `R/utils/week-chart.spec.ts` | repeated name: Project on each, differing by case only, by apostrophe only, the other inside Other goals; a single name has none |
| AC-3 | component | `S` | ten Goals: legend "Goals" has nine entries, Other last; one Other row, last, with the sum; a repeated name shows its Project in legend, card and day name |
| AC-3 | unit | `apps/web/src/styles/theme.spec.ts` | 14 token values and their `--color-*` names; `chart-other` on `card` ≥ 3:1 |
| AC-3 | browser | `T` | nine series: the rendered colours of the legend dots and of the segments, in order (the classes and `var()` reach the drawing, which the token test cannot show) |
| AC-4 | browser, 320 px, `en` and `uk` | `T` | no horizontal scroll with two Goals, nine Goals and a long unbroken name, the card of Monday and of Sunday open; a 1440 min day: axis "0" to "24 h" / "24 год"; card inside the viewport; weekdays and axis labels inside the section, each label one line |
| AC-4 | browser, existing | `apps/web/e2e/no-horizontal-scroll.browser-spec.ts` | the Reflection week states of spec Tests, "the other UI states" |
| AC-5 | unit | `apps/web/src/lib/api/get-week-review.spec.ts` | `unexpected`: missing, no array, item without a Goal field, 6 or 8 days, bad date shape, minutes negative / fraction / string; good answer keeps order and only the typed fields |
| AC-5 | component, existing | `G` | "WeekReviewGate load error (AC-6)": `unexpected` is the Load error |
| AC-1-3 | unit, existing | `apps/web/src/features/i18n/utils/messages.spec.ts` | key parity of `en` and `uk` |

## Checks

- `pnpm turbo run lint typecheck test --filter=@archipelago/web`, `pnpm --filter @archipelago/web build`, `pnpm format:check`, `node scripts/pattern-check.mjs --gate`.
- `pnpm --filter @archipelago/web test:browser` (needs `pnpm db:up`, `pnpm dev`): `weekly-attention`, `reflection-week`, `no-horizontal-scroll`.
