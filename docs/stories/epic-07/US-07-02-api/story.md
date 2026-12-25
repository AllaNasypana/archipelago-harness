---
id: US-07-02-api
epic: EPIC-07
layer: api
title: Read each Focus Goal's priority, progress and recorded time
risk: high
depends_on: US-07-01-api
brd_refs: [FR-036, BR-016, BR-024, NFR-002, NFR-010]
epic_refs: [AD-AC-18, AD-AC-22, AD-AC-54, AD-05, D73, D74]
version: 1
---

# US-07-02-api — Read each Focus Goal's priority, progress and recorded time

**As** a signed-in user **I want** the Goals of my plan with their progress and the time I gave
them **so that** I see each Goal beside its attention.

- **AC-1** Given a confirmed version, then the Dashboard read gives, for every Goal of it
  including Completed and archived ones and Goals of an archived Project, the Goal's name,
  Project, priority, state and manual progress as they are now. _(AD-AC-22; AD-05; FR-036)_
- **AC-2** Given a Focus Goal, then the answer gives the minutes recorded on it in the selected
  week, the same minutes its Actual share is calculated from, and 0 when there are none.
  _(AD-AC-54; D73)_
- **AC-3** Given a Focus Goal with Contributions in several weeks, then the answer gives the sum
  of all of them as it is now, also for the previous and for a finalized week and for dates before
  the first week of use, and it is the same for both versions. _(AD-AC-54; D73)_
- **AC-4** Given a progress update, when the Dashboard is read again, then only that Goal's
  progress differs: Tracked Time, shares and deviations are the same. _(AD-AC-18; BR-016, BR-024)_

Notes: module `analytics`, the read model of US-07-01-api. `goals` gains progress in what its
contract answers, and `contributions` gains the all-time minutes per Goal (today
`ContributionMinutes.byGoal` takes a date range). The sum is one grouped query for all Goals of
the plan, never one per Goal; a plan has at most 100 Goals (BR-019), and the history grows with
the user's data (NFR-010). Risk `high`: it changes what two other modules' contracts answer
(D-07-01).
