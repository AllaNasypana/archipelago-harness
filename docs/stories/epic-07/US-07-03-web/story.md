---
id: US-07-03-web
epic: EPIC-07
layer: web
title: Show the Focus Goals with their recorded time and progress
risk: normal
depends_on: US-07-02-api
brd_refs: [FR-036, BR-010, BR-011, NFR-005, NFR-006]
epic_refs:
  [AD-AC-04, AD-AC-07, AD-AC-21, AD-AC-22, AD-AC-54, AD-05, AD-12, EPIC-01 ONB-06, D73, D74]
version: 2
---

# US-07-03-web — Show the Focus Goals with their recorded time and progress

**As** a signed-in user **I want** the Goals of my plan with their time and progress **so that** I
can open the one that needs me.

- **AC-1** Given a confirmed plan, then the Focus Goals section, under the Attention Comparison,
  lists every Goal of the chosen version, Completed and archived ones with the one state badge of
  the Attention Comparison (Project archived, else Archived, else Completed), with Project, Priority
  and manual Progress, each readable at every width from 320 px; Planned and Actual are not
  repeated, and no Progress of a Project is shown. _(AD-AC-04, 22; FR-036; D74; ONB-06; C1, C2)_
- **AC-2** Given a Goal of the list, then it shows the time recorded on it in the selected week,
  "0 min" when there is none, and in all weeks, both as durations; the all-time value is the same
  for Current and Original. _(AD-AC-54; D73)_
- **AC-3** Given Original Plan is chosen, then the list is that version's Goals. _(AD-AC-21, 22)_
- **AC-4** Given a Goal of the list, when its name is chosen, then its Goal Details open.
  _(AD-AC-07; AD-12)_
- **AC-5** Given no confirmed plan, then the section is not rendered. _(README → EPIC-07)_

UI: `docs/design/mockups/epic-07-alignment-dashboard/01-dashboard.html` — Default, Focus Goals
Overview, Original vs Actual. Corrections: README → EPIC-07 (columns, no Planned and Actual),
Foundations → Tables, Badges, Mobile. Clarification C1 (Priority under the name below `lg`), C2
(one state badge) win over the mockup. Strings: `en` + `uk`.

Notes: feature `analytics`; after US-07-02-web, whose version choice it follows. Reuses
`PriorityBadge`, `GoalStatusBadge`, `ProgressBar`.
