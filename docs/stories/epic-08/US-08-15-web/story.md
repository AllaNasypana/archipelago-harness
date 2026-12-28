---
id: US-08-15-web
epic: EPIC-08
layer: web
title: Name up to 11 Goals and every planned Goal in Weekly Attention
risk: normal
depends_on: US-08-14-web
brd_refs: [FR-041, BR-032, NFR-005, NFR-006]
epic_refs: [WR-AC-57, EPIC-08 §5.3, D77, D-08-13, D-08-19, D-08-22]
version: 1
---

# US-08-15-web — Name up to 11 Goals and every planned Goal in Weekly Attention

**As** a signed-in user **I want** my planned Goals always shown by name in a short legend **so that**
a Goal I planned never disappears into Other goals.

- **AC-1** Given a week with at most 11 Goals with recorded time, then each has its own chip, colour,
  segment and row, and there is no Other goals. _(WR-AC-57; D77)_
- **AC-2** Given 12 or more Goals with recorded time, at most ten of them in the Current Plan, then
  ten are named: those of the plan first, then the Goals outside it with the most time in the week;
  the others are Other goals in By day and By goal. Without a confirmed plan the ten are the Goals
  with the most time. _(WR-AC-57; D77)_
- **AC-3** Given 12 or more Goals with recorded time, more than ten of them in the Current Plan, then
  every Goal of the plan is named and only the Goals outside it are Other goals; when there is none
  outside it, there is no Other goals. _(WR-AC-57; D77)_
- **AC-4** Given a chip, then the name of its Goal stays on one line and is cut with an ellipsis when
  it does not fit; a name that occurs more than once has the name of its Project under it, not after
  it. _(epic §5.3 Names; D77)_
- **AC-5** Given 12 Goals with long and repeated names at 320 px in `en` and in `uk`, then the chips
  are readable and usable by keyboard and the page has no horizontal scroll; a Goal keeps its colour
  whatever is filtered. _(WR-AC-57; NFR-005, NFR-006; BR-032)_

UI: `docs/design/mockups/epic-08-weekly-reflection/02-reflection-week.html` — Weekly Attention By day,
By goal, A goal filtered out. Corrections, which win over the mockup: README → EPIC-08 → Weekly
Attention, corrections of 2026-12-28 (it draws eight colours and names that wrap). Strings: `en` +
`uk`.

Notes:

- Feature `reflections` and the chart tokens of `theme.css`. No endpoint: the review already gives the
  Goals with time in the order needed (D-08-13) and the Goals of the Current Plan, so the story
  depends on the web story whose section it extends.
- Only Goals with recorded time are counted: a planned Goal without time is not in By day or By goal.
- Left to CLARIFICATION: the colours beyond the eight of the palette, also for more than ten Goals of
  the plan (a plan holds up to 100, BR-019), checked for colour-vision deficiency; whether the tooltip
  of a day and the By goal grid keep the Project after a repeated name (D-08-19); how the full name of
  a cut chip is read.
