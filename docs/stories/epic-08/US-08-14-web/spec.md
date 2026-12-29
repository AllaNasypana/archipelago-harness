---
artifact_type: specification
story: US-08-14-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-28T17:52:30Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-08/US-08-14-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-14-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-14-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-28T17:51:39Z, from: SPEC_REVIEW, key: changes_required }
risk: normal
---

# US-08-14-web — Show the progress of the week as a view of Weekly Attention

## Summary

Weekly Attention of a past week gets a third view, Goal progress: a row per Goal of the progress review
with its Start, its End and the Change, drawn as a line on a track from 0% to 100%. The Goal Progress
table leaves the week page.

Terms: **the view** = Goal progress. **Progress Goals** = the Goals of `progress` in the week review, in
the order of the api. **Scale** = the line from 0% to 100% on which the dots stand. **Track** = the
Progress cell: the scale and the room kept at both of its ends for a percent.

## Acceptance criteria

- **AC-1** Given a past week with recorded time, pending or finalized, with or without a plan, when Goal
  progress, the third pill after By day and By goal, is chosen, then each Progress Goal is one row, in the
  order of the api: its name, a hollow dot at Start and a filled dot at End on the scale, joined by a line,
  each with its percent, and the Change in whole pp. Equal values are one filled, muted dot with one
  percent and no line. A legend names the two dots Start and End, and the section has the one description
  of the view. _(WR-AC-58, WR-AC-11 to 16, WR-AC-42, FR-041, BR-030, C3, C4)_
- **AC-2** Given a rise, then its line, dots and Change are blue; given a fall, then they are red and the
  Change keeps its minus sign; 0 pp is muted. The view is a table named by the section heading with the
  columns Goal, Progress and Change; its Progress cell reads "Start 20%, End 35%" to assistive technology,
  which the drawing is hidden from. _(WR-AC-58, WR-AC-14, NFR-005, C1, C3)_
- **AC-3** Given Goals switched off in the other views, some or all, when Goal progress is shown, then
  every Progress Goal has its row, and there are no Other goals, no chips, no Select all and no "No goal is
  selected."; back in By day or By goal the same Goals are off. The version pills change neither the view
  nor its rows. _(WR-AC-58, WR-AC-41, EPIC-08 §5.3, D-08-22 item 3)_
- **AC-4** Given any week page, then it has no Goal Progress section or table; a week without recorded time
  has neither Weekly Attention nor any progress, also when `progress` is not empty.
  _(WR-AC-54, WR-AC-58, D77)_
- **AC-5** Given a 320 px viewport in `en` and in `uk`, long names and every Progress Goal, then the name
  and the Change share the first line of a row and the track is under them at full width; no percent
  overlaps another one or leaves the track, also at 0%, at 100% and for values 1 pp apart, and neither the
  scale nor a guide runs through its digits; the page has no horizontal scroll. The three views are chosen by keyboard. _(NFR-005, NFR-006, BR-032, C1, C3)_
- **AC-6** Given Progress Goals with the same name, then each of them has the name of its Project under it,
  and no other Goal has. The name is plain text: no link and no badge, also for a Completed or archived
  Goal. _(EPIC-08 §5.2, §5.3 Names, C2)_
- **AC-7** Given Goal progress is chosen, when the page is read again and the week still has time, then the
  view stays, with the new values, and so does the filter; after a reload, a failed re-read or a re-read
  without time the section starts at By day with every Goal on. The URL never changes with the view.
  _(EPIC-08 §5.3, D76, context R4)_

## Out of scope

| What | Where it belongs |
| --- | --- |
| Which Goals are reviewed, their order, Start, End and Change (BR-030, WR-AC-11 to 16) | US-08-14-api. The web draws them as given: no sorting, no filter, no computed Change |
| Eleven Goals by name and Other goals from 12, the palette, the cut names in the legend (FR-041, D77 (1), D-08-22 item 1, §5.3 Names, first half) | US-08-15-web. By day and By goal stay as they are |
| A link to Goal Details, a status badge, numbers on the guides, a second description for a week without a plan | decided against (C2, C3, C4) |
| Colours of the Δ in the Attention Comparison | unchanged: blue and orange, `deviationTone` |
| Pass in real Safari | US-08-01-ops (D-08-01 item 4) |

## Design — web

### Route

`/[locale]/reflection?week=<Monday>`, unchanged. No new route, search param, redirect or Next.js API. The
review is read in the Server Component as before; the section content is the Client Component it is today.

### Components

In `features/reflections/`; `RV` = `components/reflection-view/`.

| Role | File | Change |
| --- | --- | --- |
| component | `RV/goal-progress-section.tsx` | removed, with `GOAL_PROGRESS_TITLE_ID` in `constants.ts` |
| component | `RV/week-content.tsx` | no Goal Progress in either branch; gives `progress` to `WeeklyAttentionSection`. The condition on `weeklyAttention` stays and now decides for the progress too |
| component | `RV/weekly-attention-section.tsx` | new prop `progress: WeekGoalProgress[]`; formats the rows and passes them on |
| component | `RV/weekly-attention-content.tsx` | third pill, description per view, the view; `WeekFilter` only in By day and By goal |
| component | `RV/progress-table.tsx`, new | the table and the legend |
| component | `RV/progress-track.tsx`, new | the drawing of one row, decorative |
| hook | `hooks/use-week-filter.ts` | `view: AttentionView` and `showView(view)` in place of `isByGoal` and `showByGoal`; starts at By day. The marks of the filter stay beside it, untouched by a change of view |
| util | `utils/progress-rows.ts`, new | `toProgressRows(locale: Locale, goals: WeekGoalProgress[]): ProgressRow[]` |
| util | `utils/week-chart.ts` | `repeatedNameIds` is shared with `toProgressRows`, never copied; here it gets the Progress Goals, so a Goal without time counts too |
| types | `types.ts` | `AttentionView = 'day' \| 'goal' \| 'progress'`; `ProgressRow` below |
| component | `components/week-review-fallback/` | two section skeletons instead of three (context R9) |

`ProgressRow`: `key` (Goal ID), `name`, `project: string | null` (only for a repeated name), `start` and
`end` (0 to 100), `startText`, `endText`, `progressText` (what the Progress cell reads), `changeText`,
`direction: 'rise' | 'fall' | 'same'` by the sign of the api's `change`, which is 0 exactly when Start
equals End (BR-030).

Reused: `PillButton`, `formatPercent`, `formatWholePercentagePoints`, `formatMessage`. `GoalGrid` is the model
for the roles and the change of display; it is not changed.

### Form

None.

### UI states

| State | What the section shows |
| --- | --- |
| By day, By goal | as delivered, filter included |
| Goal progress | description, table, legend. Judged before "no series is shown", so that text never stands here |
| Pending, finalized | the same view (context R6); it is read-only in both |
| Week without recorded time | no section, with and without a plan |
| No Progress Goal | cannot occur with time: every Goal with time is in `progress` (dependency spec AC-1, AC-3). No branch and no text for it |
| Loading | cards and two section skeletons |
| Load error | unchanged; it replaces the review, which ends the state of the section (AC-7) |

### Design

Mockup: `02-reflection-week.html`, Weekly Attention, for the section and its pills (Screen 04 and WR-04 of the epic
are now this view). The view follows README
→ EPIC-08 → Weekly Attention, corrections of 2026-12-28, and C1, C3; they win over the mockup, its panel 04
and README → EPIC-08 → Goal Progress.

| Part | Rule |
| --- | --- |
| Row from 640 px | name, track and Change side by side; the column of the name is bounded and a long name wraps in it, so that the track always keeps the width for its scale and both rooms, also where the sidebar narrows the section (768 px). PLANNING chooses the widths. The Change stays on one line at every width |
| Row below 640 px | name on the left and Change on the right of the first line, aligned at the top; the track under them over the full width |
| Header row | from 640 px Goal, Progress and Change are visible; below it all three are visually hidden and still exposed as column headers |
| Name | `wrap-anywhere`, never cut; the Project under it is `.data-table-meta` |
| Scale | a thin line in `--border` with dashed guides at 0, 25, 50, 75 and 100%, without numbers |
| Room | on both sides of the scale, inside the Progress cell, wide enough for a percent beside a dot at that end: "0%" on the left, "100%" on the right |
| Dots | Start hollow: outline in the tone, inside `--card`; End filled with the tone. Same size |
| Order of drawing | from the back: scale and guides, percents with their ground, line, Start, End. Dots of close values may overlap, End on top; their percents do not |
| Percents | `text-foreground`, one line: the lower left of its dot, the higher right of its dot, whichever is Start; centred on the scale, with a small gap to the dot |
| Ground of a percent | each percent stands on a ground in `--card`, as large as its text, which hides the scale and any guide behind the digits. It covers no dot and no line: the line runs between the dots, the percents stand outside them |
| Equal values | one filled dot in `--muted-foreground`, its percent on the right, also at 0% and at 100% |
| Tones | rise `--info`; fall `--destructive`; same `--muted-foreground`; for line, dots and Change alike; orange is never a fall here (NFR-007). A tone of its own, not `deviationTone`, whose fall is orange and which the Attention Comparison keeps |
| Legend | under the table, where By goal has its scale: a hollow dot with Start, a filled dot with End, both dots muted |
| Table surface | `.data-table` only, as §9 asks of a table inside this section: no `.data-table-card`, `.data-table-head` or `.data-table-row`, so no hover, on which red text would be under 4.5:1 (§9a) |

No new token or shared class. No `style` prop (§9): a position on the scale is set another way, such as SVG
attributes; PLANNING chooses it. Colours are tokens, never hex.

### Strings

Added under `reflections.week.weeklyAttention`:

| Key | en | uk |
| --- | --- | --- |
| `goalProgress` | Goal progress | Прогрес цілей |
| `descriptionGoalProgress` | The progress of each goal from the start to the end of that week, not its progress today. The goals are those of the Current Plan and those with time recorded or progress updated in that week. | Прогрес кожної цілі від початку до кінця того тижня, а не її прогрес сьогодні. Це цілі поточного плану й цілі, на які того тижня записано час або оновлено прогрес. |
| `start` | Start | Початок |
| `end` | End | Кінець |
| `startToEnd` | Start {start}, End {end} | Початок {start}, кінець {end} |

Removed: the whole block `reflections.week.goalProgress` (`title`, `start`, `end`, `description.withPlan`,
`description.withoutPlan`, `empty`).

Reused for the columns: `contributions.list.columns.goal`, `goals.details.history.columns.progress`,
`goals.details.history.columns.change`. Names of Goals and Projects are shown as written (BR-032).

### BFF and data

No route handler, api call, error or session effect is added. `progress` of `GET /reflections/weeks/{week}`
is already read and checked in `lib/api/get-week-review.ts` (D-08-11); a malformed part still fails the
whole read. The web computes no week and no Change (ADR-014, BR-030). Every value goes through
`features/i18n` (ADR-020), whole percents and whole pp (BR-016, context R2).

### Accessibility

| Topic | Rule |
| --- | --- |
| Table | `aria-labelledby` the section heading; the Goal is the row header. Because the parts change display below 640 px, each has its explicit role, as in `GoalGrid`: table, rowgroup, row, columnheader, rowheader, cell |
| Progress cell | one visually hidden text, `startToEnd`, also for equal values ("Start 40%, End 40%"); the drawing with its percents is `aria-hidden` |
| Hidden texts | each stands in a positioned part of the table, as in `GoalGrid`, so that none widens the page |
| Not by colour alone | the minus sign, both percents, and the hollow and the filled dot (NFR-005, PRD §13) |
| Contrast | `foreground`, `info`, `destructive` and `muted-foreground` on `card` reach 4.5:1 |
| Legend | its words are text, its dots `aria-hidden` |
| Keyboard | from the back link, Tab: By day, By goal, Goal progress. Enter or Space chooses the view and the focus stays on that pill. In Goal progress the next Tab leaves the section |
| Stop after the section | two versions: the pill Current Plan; one version: the first Goal link of the Attention Comparison; no plan: the link to the Contributions |

The pills are toggle buttons in the group View, exactly one of them `aria-pressed="true"`.

## Tests

Browser rows are the checks of ADR-021 and D-08-01 item 4.

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1, AC-2: the row values | unit, `toProgressRows` | for a rise, a fall, 0 pp at 0%, at 40% and at 100%: the texts in `en` and `uk`, the fall with U+2212, the direction; the order given is kept |
| AC-6: a repeated name | unit, `toProgressRows` | two Goals whose names differ only in case have their Projects, a third has none |
| AC-6: a repeated name of a Goal without time | component | two Progress Goals share a name and only one of them has recorded time: both rows have their Project |
| AC-1, AC-2: the view | component, `en` and `uk` | after a press on the third pill only it is pressed; the description of the view replaces the other one; a table named by the section heading with three column headers; per Goal the row header, the Progress cell read as `startToEnd` and the Change; every explicit role; the legend names Start and End |
| AC-1: with a plan, without one; pending, finalized | component, week page | the view has the rows of `progress` and the same description in all four |
| AC-6: plain text | component | a Completed Goal and an archived one: no link and no badge text in the table |
| AC-3: the filter | component | with one Goal off, then with all off: every Progress Goal has a row, no group Goals shown, no Select all, no `noneSelected` text; back in By day and in By goal the same chips are off |
| AC-3: more than eight Goals | component | each has its row, and none is Other goals |
| AC-3: the version pills | component, week page | after Original is chosen the pill Goal progress is still pressed and the rows are equal |
| AC-4 | component, week page | with time: no region or table named Goal progress outside Weekly Attention, in a week with and without a plan. Without time and with `progress` not empty: no region Weekly Attention, no pill Goal progress, and no table but the Attention Comparison, which a week without a plan does not have either |
| AC-7: a re-read | component, week page | new values in the view, which stays chosen, with the chip switched off before still off in By goal |
| AC-7: a failed re-read; one without time | component, week page | By day is pressed and every chip is on after the next good read |
| AC-7: reload, URL | browser | with Goal progress chosen the URL is unchanged; after a reload By day is pressed |
| Loading | component | two section skeletons |
| AC-1, AC-2: the drawing | browser | for a rise, a fall and equal values: computed colours of line, dots and Change; Start not filled with the tone, End filled; both dots at their percent of the scale within 1 px; one dot and no line for equal values. Five dashed guides at 0, 25, 50, 75 and 100% of the scale within 1 px, without text. In the legend the outline of the Start dot and the fill of the End dot are `--muted-foreground`, and Start is not filled with it |
| AC-5: a percent over the scale | browser, 320 px | for a percent that stands on the scale and over a guide: its ground has the colour of `--card`, contains the box of the text, lies above the scale and the guide, and meets neither a dot nor the line |
| AC-2: the header row | browser, 320, 639, 640 and 768 px, `en` and `uk` | at every width the three column headers are found by role and name; from 640 px each has a box that holds its text, below it each is clipped to at most 1 px, by itself or by its row |
| AC-5: percents | browser, 320 px, `en` and `uk` | for 0 to 100, for values 1 pp apart, for equal values at 0% and at 100%: the boxes of the percents do not meet and are inside the Progress cell |
| AC-5: layout | browser, 320, 639, 640 and 768 px | below 640 the Change meets the first line of the name and the track is under both; from 640 the three are side by side; with a 100-character name at every width the percents do not meet and are inside the Progress cell; nothing is wider than its box |
| AC-5: no horizontal scroll | browser, 320 px, `en` and `uk` | in the view with a 100-character name without a break, a repeated name and more than eight Goals: `scrollWidth <= clientWidth` |
| AC-4: a week without time | browser, 320 px, `en` and `uk` | no Weekly Attention and no horizontal scroll, with and without a plan |
| AC-5: keyboard | browser, all three projects | the path of Accessibility with Enter and with Space, the focus after each step; the stop after the section in each of its three cases |
| AC-2: contrast | unit, existing | `src/styles/theme.spec.ts`, "%s on %s reaches %s:1 (AC-1)", its pairs of `foreground`, `info`, `destructive` and `muted-foreground` on `card` at 4.5 |
| Strings: both locales | unit, existing | `messages.spec.ts`, "en and uk have the same keys (AC-5)" |

No manual check is deferred by this story.

## Feedback addressed

SPEC_REVIEW, 2026-12-28T17:51:39Z:

| Finding | Change |
| --- | --- |
| F1 | Design has the row "Ground of a percent" and places the percents in "Order of drawing"; AC-5 asks that nothing runs through the digits; the Tests row "a percent over the scale" checks it |
| F2 | the Tests row "the drawing" checks the guides and the dots of the legend; the new row "the header row" checks it at each width |
| F3 (non-blocking) | no change: the subtitle stays, see Open points |

## Open points

- **Data for a fall.** Start is the last Event before the week, else 0%, so two updates inside one week
  never give a fall. A browser check needs an Event of an earlier week: update, move the account back
  (`moveBackWeeks`, D-08-04), update again with the next version, move it back again. The same holds for equal values above 0%. A Start
  of 0 and an End of 1 is a pair 1 pp apart with one update. The page is read on the server, so a stubbed
  browser route does not help; `updateProgress` of `e2e/past-weeks.ts` sends version 1 only.
- Existing tests the story makes wrong are listed in `context.md` → Existing code; PLANNING maps them.
- The subtitle of a pending week still says "look at the progress of the goals", also for a week without
  time. No source changes it; it stays.
- At acceptance: README → Foundations → Tables names Goal progress beside By goal in its exception (C1);
  README → EPIC-08 → Goal Progress goes; the bullet of §9 on a table inside a section card names both
  views; the module map row `reflections` (web) replaces the Goal Progress table by the view.
