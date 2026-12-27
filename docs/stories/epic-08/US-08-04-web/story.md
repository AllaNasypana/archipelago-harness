---
id: US-08-04-web
epic: EPIC-08
layer: web
title: Show the recorded time of a past week by day
risk: normal
depends_on: US-08-04-api
brd_refs: [FR-041, BR-032, NFR-005, NFR-006]
epic_refs: [WR-AC-54, WR-AC-55, WR-AC-57, EPIC-08 §5.3, D76, D-08-19]
version: 2
---

# US-08-04-web — Show the recorded time of a past week by day

**As** a signed-in user **I want** a chart of my week by day **so that** I see on which days my time
went where.

- **AC-1** Given a past week with recorded time, pending or finalized, then Weekly Attention stands
  between the cards and the comparison and opens By day: one stacked bar per day, a segment per
  Goal, the axis in hours; a week without recorded time does not show the section. _(WR-AC-54, 55)_
- **AC-2** Given the By day chart, then each of the seven days is a Tab stop named with the day, its
  total and the time of each Goal; when the day is under the pointer, or opened with Enter, Space or
  a tap, then its times by Goal and their total are shown, and Escape, a second tap or a tap
  elsewhere closes them. _(WR-AC-55; NFR-005)_
- **AC-3** Given up to eight Goals with time, then each has its own colour of the approved order and
  a legend names it, with the name of its Project where the Goal name repeats in the week; from the
  ninth on they are shown together as Other goals: one grey segment, one legend entry and one
  tooltip row with their sum. _(WR-AC-57; NFR-005; README → EPIC-08; D-08-19)_
- **AC-4** Given a 320 px viewport in `en` and in `uk`, then the chart, its axis and the legend are
  readable and the page has no horizontal scroll. _(NFR-006; BR-032)_

UI: `docs/design/mockups/epic-08-weekly-reflection/02-reflection-week.html` — Review, Weekly
Attention By day with its tooltip. Corrections: README → EPIC-08 (Weekly Attention, chart colours).
Strings: `en` + `uk`.

Notes:

- Adds **Recharts** to `apps/web`, approved by the owner on 2026-12-25; this story pins the version.
  It adds the eight Goal colours and the grid steps to `theme.css`.
- Builds on the week page of US-08-02-web. The legend is only a legend here; it becomes the filter
  in US-08-05-web.
