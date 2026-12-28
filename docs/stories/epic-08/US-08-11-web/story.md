---
id: US-08-11-web
epic: EPIC-08
layer: web
title: Open the review of the Previous Week from the Dashboard
risk: normal
depends_on: US-08-09-web
brd_refs: [FR-034, FR-038, FR-040, BR-028, NFR-005, NFR-006]
epic_refs:
  [
    WR-AC-06,
    EPIC-07 AD-AC-09,
    EPIC-07 AD-AC-32,
    EPIC-07 AD-AC-34,
    EPIC-07 AD-AC-53,
    EPIC-07 AD-14,
    EPIC-07 state 10,
    D69,
    D-07-02,
  ]
version: 2
---

# US-08-11-web — Open the review of the Previous Week from the Dashboard

**As** a signed-in user **I want** to go from the Dashboard to the review of the week I look at **so
that** I can close the week I have just seen.

- **AC-1** Given a Previous Week that is not finalized, when Review Week is pressed, then the
  Reflection page of that week opens. _(WR-AC-06; AD-AC-09; AD-14)_
- **AC-2** Given the Current Week, a finalized Previous Week, or a Previous Week before the first
  week of use, then there is no Review Week. _(AD-AC-09, 53; EPIC-07 §5; D69)_
- **AC-3** Given the Previous Week was finalized on the Reflection page and the finalization was
  answered, when the user returns to the Dashboard, then it shows Finalized without Review Week, with
  the same attention, and its plan and time cannot be changed from there. _(AD-AC-32, 34; state 10;
  D-07-02)_

UI: `docs/design/mockups/epic-07-alignment-dashboard/09-dashboard-previous.html` — Not Finalized,
Finalized, Previous Week before the first week of use. Corrections: README → EPIC-08 (Links from the
earlier epics), EPIC-07. Strings: `en` + `uk`.

Notes:

- Feature `analytics`; the Dashboard read already tells a week outside Reflection, so no api story
  is needed. EPIC-07 §5 and the approved mockup give Review Week to a not finalized Previous Week
  only.
- A Dashboard reached by browser Back while the finalization is still in flight may show Not
  finalized with Review Week until it is read again (clarification Q1).
