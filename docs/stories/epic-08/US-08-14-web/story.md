---
id: US-08-14-web
epic: EPIC-08
layer: web
title: Show the progress of the week as a view of Weekly Attention
risk: normal
depends_on: US-08-14-api
brd_refs: [FR-041, BR-030, BR-032, NFR-005, NFR-006]
epic_refs:
  [
    WR-AC-11,
    WR-AC-12,
    WR-AC-13,
    WR-AC-14,
    WR-AC-15,
    WR-AC-16,
    WR-AC-41,
    WR-AC-42,
    WR-AC-54,
    WR-AC-58,
    WR-04,
    Screen 04,
    EPIC-08 §5.2,
    EPIC-08 §5.3,
    D77,
    D-08-22,
  ]
version: 2
---

# US-08-14-web — Show the progress of the week as a view of Weekly Attention

**As** a signed-in user **I want** to see each Goal move from its start to its end of the week in the
same section as my time **so that** I read time and progress in one place.

- **AC-1** Given a past week with recorded time, pending or finalized, when Goal progress, the third
  view after By day and By goal, is chosen, then each Goal of the progress review is a row with its
  name, a hollow dot at Start and a filled dot at End on a track from 0% to 100%, joined by a line,
  each with its percent, and the Change in whole pp; equal values are one dot, and a legend names the
  two dots. _(WR-AC-58; WR-AC-11…14, 42)_
- **AC-2** Given a rise, then its line and Change are blue; given a fall, then both are red and the
  Change keeps its minus sign; 0 pp is muted. The view is a table named by the section heading with the
  columns Goal, Progress and Change, and the name, Start, End and Change of every row can be read
  without the drawing and its colours. _(WR-AC-58; NFR-005)_
- **AC-3** Given Goal progress is shown, then every Goal of the review is named with no Other goals,
  also one switched off in the other views, and the chips and Select all are not shown; back in By day
  or By goal the filter is as it was left; the version pills do not change the view.
  _(WR-AC-58, 41; epic §5.3)_
- **AC-4** Given any week page, then it has no Goal Progress table; a week without recorded time shows
  neither Weekly Attention nor the progress, also when a Goal had a Progress Event in it.
  _(WR-AC-54, 58; D77)_
- **AC-5** Given a 320 px viewport in `en` and in `uk`, long names and every Goal of the review, then
  the name and the Change share the first line of a row with the track under them, the percents neither
  overlap nor leave the track, the view is readable and the page has no horizontal scroll; the three
  views are chosen by keyboard. _(NFR-005, NFR-006; BR-032)_

UI: `docs/design/mockups/epic-08-weekly-reflection/02-reflection-week.html` — Weekly Attention (the
section and its view pills). The Goal progress view is **not drawn**: README → EPIC-08 → Weekly
Attention, corrections of 2026-12-28 describes it and wins over the mockup, which still draws the Goal
Progress table. Corrections: also Foundations → Mobile. Strings: `en` + `uk`.

Notes:

- Feature `reflections`. The table of US-08-03-web is removed with the texts only it used; its
  description names the Original Plan, which is no longer true.
- A Goal name that occurs more than once has the name of its Project under it in this view.
- The name of a Goal in this view is plain text, with no link to Goal Details and no status badge.
- The view has one description, the same for a week with and without a plan.
- Whether the chosen view survives a re-read and what a reload opens is delivered (US-08-05-web AC-5)
  and holds for the third view. The URL does not change.
