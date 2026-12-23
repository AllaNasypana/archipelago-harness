---
id: US-07-05-web
epic: EPIC-07
layer: web
title: Show the insights of the chosen plan version
risk: normal
depends_on: US-07-03-api
brd_refs: [FR-037, BR-025, BR-027, BR-032, NFR-005, NFR-006]
epic_refs:
  [
    AD-AC-04,
    AD-AC-08,
    AD-AC-16,
    AD-AC-29,
    AD-AC-35,
    AD-AC-36,
    AD-AC-37,
    AD-AC-38,
    AD-AC-39,
    AD-AC-41,
    AD-AC-45,
    AD-11,
    D55,
  ]
version: 2
---

# US-07-05-web — Show the insights of the chosen plan version

**As** a signed-in user **I want** the insights of my week in plain words **so that** I know what
to look at and where to act.

- **AC-1** Given insights, then the last section lists them in the order of the api, at most four,
  each as text in `en` and `uk` with its real values: the unallocated share, the Unplanned share,
  or a Goal's Planned, Actual and signed deviation. _(AD-AC-04, 35…39, 45; BR-032)_
- **AC-2** Given Original Plan is chosen, then the insights are those of the Original version.
  _(AD-AC-41)_
- **AC-3** Given a plan and no insight, then the section says so in one line, worded for the
  current or the Previous Week; given no confirmed plan, then the section is not rendered.
  _(README → EPIC-07)_
- **AC-4** Given the current week, then Underallocated Plan links to Edit Plan, under the Current
  and the Original Plan alike, and Missing Activity to Add Contribution, the latter only when an
  eligible Goal exists; a past week has neither link, and its Missing Activity text is worded for
  a past week. _(AD-AC-08, 29; README → EPIC-07)_

UI: `docs/design/mockups/epic-07-alignment-dashboard/01-dashboard.html` — Rule-based Insights
(more than four valid; none), Unplanned Attention, Negative Deviation, Positive Deviation (tie),
Underallocated Plan; `05-dashboard-empty.html` — Plan + No Actual Data. Strings: `en` + `uk`.

Notes: feature `analytics`; after US-07-02-web (the version choice) and US-07-04-web (the Add
Contribution link). The mockup draws the Add Contribution link in every current week; AD-AC-29
wins over it. Whether an eligible Goal exists comes from the existing eligible Goals read
(D-07-03).
