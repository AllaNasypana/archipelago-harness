---
id: US-06-20-web
epic: EPIC-06
layer: web
title: Show why a plan needs a review
risk: normal
depends_on: US-06-20-api
brd_refs: [BR-019, FR-028, BR-032, NFR-005]
epic_refs: [WF-AC-09, WF-AC-10, WF-AC-41, WF-AC-42, WF-AC-43, D-06-29]
version: 1
---

# US-06-20-web — Show why a plan needs a review

**As** a signed-in user **I want** the confirmed plan to say why it needs a review and which Goals
cause it **so that** I know what to change.

- **AC-1** Given the Plan tab of a plan the read marks Needs Review for inactive Goals, then Needs
  Review stands beside the version badge, one line under the table says that some goals are no
  longer active, and the row of each such Goal is highlighted and keeps its state badge.
  _(WF-AC-41; BR-019 D44; README → EPIC-06 → Needs Review)_
- **AC-2** Given both reasons, then each is its own line under the table; given only the total below
  100%, then the view is as today. _(WF-AC-09, 10, 41)_
- **AC-3** Given a Goal completed during the plan's own week, then its row has only its Completed
  badge, no highlight, and no line for it. _(WF-AC-42)_
- **AC-4** Given a plan the read does not mark for inactive Goals (a past week, a Goal removed,
  restored or reopened), then no such line or highlight is shown; the page renders the read and
  never derives a reason itself. _(WF-AC-41, 43)_

UI: `docs/design/mockups/epic-06-weekly-focus/08-plan-confirmed.html` — states 08 Needs Review, 08
Confirmed · goal later completed. Corrections: README → EPIC-06 → Confirmed view, Needs Review.
Strings: `en` + `uk`.

Notes: feature `focus`; the confirmed view of US-06-03-web. Edit (US-06-07-web) is unchanged: a
retained inactive Goal does not block Save Changes (README → Needs Review).
