---
id: US-08-15-web
epic: EPIC-08
layer: web
title: Name up to 11 Goals and every planned Goal in Weekly Attention
risk: normal
depends_on: US-08-14-web
brd_refs: [FR-041, BR-032, NFR-005, NFR-006]
epic_refs: [WR-AC-57, EPIC-08 §5.3, D77, D-08-13, D-08-19, D-08-22]
version: 2
---

# US-08-15-web — Name up to 11 Goals and every planned Goal in Weekly Attention

**As** a signed-in user **I want** my planned Goals always shown by name in a short legend **so that**
a Goal I planned never disappears into Other goals.

- **AC-1** Given a week with at most 11 Goals with recorded time, then each has its own chip, colour,
  segment and row, and there is no Other goals. The ninth, tenth and eleventh Goal have the colours
  brown, navy and burgundy after the eight of the palette, which do not change. _(WR-AC-57; D77)_
- **AC-2** Given 12 or more Goals with recorded time, at most ten of them in the Current Plan, then
  ten are named: those of the plan first, then the Goals outside it with the most time in the week;
  the others are Other goals in By day and By goal. Without a confirmed plan the ten are the Goals
  with the most time. _(WR-AC-57; D77)_
- **AC-3** Given 12 or more Goals with recorded time, more than ten of them in the Current Plan, then
  every Goal of the plan is named and only the Goals outside it are Other goals; when there is none
  outside it, there is no Other goals. From the twelfth named Goal on the eleven colours start again
  from the first; the grey is the colour of Other goals alone. _(WR-AC-57; D77)_
- **AC-4** Given a chip, then it is at most 240 px wide and never wider than the section; the name of
  its Goal stays on one line and is cut with an ellipsis when it does not fit; a name that occurs more
  than once among the Goals with recorded time in the week has the name of its Project under it, on
  one line and cut in the same way; nothing else is added to a cut chip, and its accessible name is
  the full name and the Project. The card of a day and By goal keep "Goal (Project)". _(epic §5.3
  Names; D77; D-08-19)_
- **AC-5** Given 12 Goals with long and repeated names at 320 px in `en` and in `uk`, then the chips
  are readable and usable by keyboard and the page has no horizontal scroll; a Goal keeps its colour
  whatever is filtered. When the card of a day is taller than its room, the day and the total stay in
  view and only the list of Goals scrolls. _(WR-AC-57, WR-AC-55; NFR-005, NFR-006; BR-032)_

UI: `docs/design/mockups/epic-08-weekly-reflection/02-reflection-week.html` — Weekly Attention By day,
By goal, A goal filtered out. Corrections, which win over the mockup: README → EPIC-08 → Weekly
Attention, corrections of 2026-12-28 (it draws eight colours and names that wrap). Strings: `en` +
`uk`.

Notes:

- Feature `reflections` and the chart tokens of `theme.css`. No endpoint: the review already gives the
  Goals with time in the order needed (D-08-13) and the Goals of the Current Plan, so the story
  depends on the web story whose section it extends.
- Only Goals with recorded time are counted: a planned Goal without time is not in By day or By goal.
- Settled at CLARIFICATION: `clarification.md` C1–C7.
