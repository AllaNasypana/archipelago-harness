---
id: US-03-12-web
epic: EPIC-03
layer: web
title: Show Overdue on Goal Details
risk: normal
depends_on: US-03-12-api
brd_refs: [FR-021, NFR-005, BR-032]
epic_refs: [GOAL-AC-38, D-03-34, D-03-35]
version: 2
---

# US-03-12-web — Show Overdue on Goal Details

**As** a signed-in user **I want** to see that a Goal is past its Deadline **so that** I can act
on it.

- **AC-1** Given a Goal the api reports as Overdue, then Goal Details shows an "Overdue" badge
  (`badge-warning` with a clock icon) next to the Deadline; the label carries the meaning, not
  the color, and the badge text reaches 4.5:1 on its background. _(FR-021, NFR-005, D-03-35)_
- **AC-2** Given a Goal not reported as Overdue, then no badge is shown, and the web never decides
  it from the date itself. _(FR-021, GOAL-AC-38, ADR-014)_
- **AC-3** Given `en` and `uk`, then the badge text exists in both and fits at 320 px. _(BR-032,
  NFR-006)_

UI: `docs/design/mockups/epic-03-goals/09-goal-details.html` — state Overdue. Corrections: design
README → EPIC-03 "Overdue" (Goal Details only). Strings: `en` + `uk`.

Notes: feature `goals`; the badge class is in the Foundations ("Badges, Goal statuses").
