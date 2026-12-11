---
id: US-04-25-web
epic: EPIC-04
layer: web
title: Preset the Project filter from Goal Details
risk: normal
depends_on: US-04-22-web
brd_refs: [FR-023, NFR-005]
epic_refs: [CON-AC-35, CON-AC-36, CON-AC-37, CON-AC-38, D-04-34, D-04-42, D-04-04, D-04-06]
version: 2
---

# US-04-25-web — Preset the Project filter from Goal Details

**As** a user going from a Goal to its Contributions **I want** the Project filter already set to
that Goal's Project **so that** the filters show where the Goal belongs.

- **AC-1** Given Goal Details, when I follow the link of its Contributions section, then the URL
  is `/contributions?to=<today>&projectId=<the Goal's Project>&goalId=<the Goal>` and the
  Contributions List shows the Project filter set to that Project, the Goal filter set to the
  Goal and the Goal choices narrowed to that Project; To is today and From is empty, as before
  (D-04-04). _(D-04-34, D-04-42, CON-AC-35, CON-AC-36)_
- **AC-2** Given that list, then its rows, the range line and the total are the same as with the
  Goal alone (D-04-06). _(D-04-34, D-04-06)_
- **AC-3** Given that list, when I refresh or go Back and Forward, then the Project and Goal
  filters are restored; Clear filters removes both. _(CON-AC-36, CON-AC-37, CON-AC-38)_
- **AC-4** Given a Goal whose Project is archived, then the Project filter shows that Project
  marked "(archived)", as the filter already marks archived choices. _(D-04-34)_
- **AC-5** Given Goal Details whose server read of the Goal failed, when the Contributions
  section still shows its link, then the link is `/contributions?to=<today>&goalId=<the Goal>`
  and the list shows the Goal's Contributions with the Project filter on "All".
  _(clarification C1)_

UI: `docs/design/mockups/epic-04-contributions/07-goal-details.html` — state Active with
contributions; `01-contributions-list.html` — state "Only To · from Goal Details", with the
Project and Goal Selects set as in "03 Empty · filtered". Corrections: D-04-34 and D-04-42 (amend
the link of D-04-04). Strings: none new.

Notes: feature `features/contributions` (`goalContributionsHref`, the filters). The link carries
`projectId` (D-04-42): the Goal read of Goal Details already has its Project. The list does not
derive a Project from `goalId`; a URL with `goalId` alone keeps the Project filter on "All" and is
out of scope. The api is unchanged: `projectId` and `goalId` are a plain AND (D-04-06).
