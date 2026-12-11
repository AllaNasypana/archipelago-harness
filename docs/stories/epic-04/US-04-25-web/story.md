---
id: US-04-25-web
epic: EPIC-04
layer: web
title: Preset the Project filter from Goal Details
risk: normal
depends_on: US-04-22-web
brd_refs: [FR-023, NFR-005]
epic_refs: [CON-AC-35, CON-AC-36, CON-AC-37, CON-AC-38, D-04-34, D-04-04, D-04-06]
version: 1
---

# US-04-25-web — Preset the Project filter from Goal Details

**As** a user going from a Goal to its Contributions **I want** the Project filter already set to
that Goal's Project **so that** the filters show where the Goal belongs.

- **AC-1** Given Goal Details, when I follow the link of its Contributions section, then the
  Contributions List shows the Project filter set to that Goal's Project, the Goal filter set to
  the Goal and the Goal choices narrowed to that Project; To is today and From is empty, as
  before (D-04-04). _(D-04-34, CON-AC-35)_
- **AC-2** Given that list, then its rows, the range line and the total are the same as with the
  Goal alone (D-04-06). _(D-04-34, D-04-06)_
- **AC-3** Given that list, when I refresh or go Back and Forward, then the Project and Goal
  filters are restored; Clear filters removes both. _(CON-AC-36, CON-AC-37, CON-AC-38)_
- **AC-4** Given a Goal whose Project is archived, then the Project filter shows that Project
  marked "(archived)", as the filter already marks archived choices. _(D-04-34)_

UI: `docs/design/mockups/epic-04-contributions/07-goal-details.html` — state Active with
contributions; `01-contributions-list.html` — state Filtered (Project and Goal). Corrections:
D-04-34 (amends the link of D-04-04). Strings: none new.

Notes: feature `features/contributions` (`goalContributionsHref`, the filters). Candidate question
for CLARIFICATION (D-04-34): the link carries `projectId` (the Goal read of Goal Details already
has its Project), or the list derives the Project from `goalId`; they differ for a URL with
`goalId` alone (CON-AC-36). The api is unchanged: `projectId` and `goalId` are a plain AND
(D-04-06).
