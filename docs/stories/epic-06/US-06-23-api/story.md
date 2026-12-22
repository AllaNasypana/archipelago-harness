---
id: US-06-23-api
epic: EPIC-06
layer: api
title: Tell a Goal archived with its Project from one archived on its own
risk: normal
depends_on: US-06-22-api
brd_refs: [BR-011, BR-009, NFR-002]
epic_refs: [EPIC-03 GOAL-AC-34, EPIC-03 GOAL-AC-35, D-06-29]
version: 2
---

# US-06-23-api — Tell a Goal archived with its Project from one archived on its own

**As** a signed-in user **I want** an archived Goal to say whether it was archived together with
its Project **so that** Goal Details tells me the right way to bring it back.

- **AC-1** Given a Goal archived together with its Project, when I read it through any response
  with the Goal details shape, then it has `archived: true` and `archivedWithProject: true`.
  _(BR-011 D43; GOAL-AC-35; README → EPIC-03 → Archived parent)_
- **AC-2** Given a Goal archived on its own, before its Project or under an Active Project, then
  it reads `archived: true`, `archivedWithProject: false`; a Goal that is not archived reads
  `archived: false`, `archivedWithProject: false`. _(BR-011; GOAL-AC-34)_
- **AC-3** Given Restore Project, then the Goals archived with it read as not archived, and a Goal
  archived on its own still reads as archived on its own and can then be restored with Restore
  Goal; only the caller's Workspace is read. _(BR-011 D43; GOAL-AC-35; NFR-002)_

Notes: module `goals`; the fact is the one US-06-22-api stores. The field is `archivedWithProject:
boolean` on the Goal details shape (D-03-17): `GET /goals/:id`, `GET /goals` items and the
single-Goal mutation answers; Create's base shape is unchanged (clarification C1, C2); the Contributions rows do not need it
(README → EPIC-04 → Restricted rows: Restore Project comes first in both cases). OpenAPI and the
client are regenerated. US-06-23-web consumes it.
