---
id: US-08-12-web
epic: EPIC-08
layer: web
title: Open the review of a past week from Weekly Focus
risk: normal
depends_on: US-08-12-api
brd_refs: [FR-032, FR-040, BR-028, NFR-005, NFR-006]
epic_refs: [WR-AC-06, WR-AC-48, D61, EPIC-08 §11 EPIC-06, D-08-06]
version: 1
---

# US-08-12-web — Open the review of a past week from Weekly Focus

**As** a signed-in user **I want** a link from a past week in Weekly Focus to its review **so that**
I can finalize it from where I see it.

- **AC-1** Given a past week that is not finalized, when Review and finalize this week is pressed in
  its banner, then the Reflection page of that week opens. _(epic §11; WR-AC-06; README → EPIC-06,
  Past weeks)_
- **AC-2** Given a finalized week, or a past week before the first week of use, then the banner has
  no such link. _(WR-AC-48; D61)_

UI: `docs/design/mockups/epic-06-weekly-focus/11-history-comparison.html` — Past week (not
finalized, finalized). Corrections: README → EPIC-06 → Past weeks, EPIC-08 (Links from the earlier
epics). Strings: `en` + `uk`.

Notes:

- Feature `focus`. The page of US-08-02-web is the target. WR-AC-06 names the Dashboard; the same
  rule is applied here because the epic §11 gives the link the week.
