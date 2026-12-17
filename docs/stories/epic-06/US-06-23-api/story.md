---
id: US-06-23-api
epic: EPIC-06
layer: api
title: Tell a Goal archived with its Project from one archived on its own
risk: normal
depends_on: US-06-22-api
brd_refs: [BR-011, BR-009, NFR-002]
epic_refs: [EPIC-03 GOAL-AC-34, EPIC-03 GOAL-AC-35, D-06-29]
version: 1
---

# US-06-23-api — Tell a Goal archived with its Project from one archived on its own

**As** a signed-in user **I want** an archived Goal to say whether it was archived together with
its Project **so that** Goal Details tells me the right way to bring it back.

- **AC-1** Given a Goal archived together with its Project, when I read it, then the read says it
  was archived with its Project. _(BR-011 D43; GOAL-AC-35; README → EPIC-03 → Archived parent)_
- **AC-2** Given a Goal archived on its own, before its Project or under an Active Project, then
  the read says it was archived on its own; a Goal that is not archived says neither. _(BR-011;
  GOAL-AC-34)_
- **AC-3** Given Restore Project, then the Goals archived with it read as not archived, and a Goal
  archived on its own still reads as archived on its own and can then be restored with Restore
  Goal; only the caller's Workspace is read. _(BR-011 D43; GOAL-AC-35; NFR-002)_

Notes: module `goals`; the fact is the one US-06-22-api stores. The field and the reads that carry
it (Goal Details at least) are settled at SPECIFICATION; the Contributions rows do not need it
(README → EPIC-04 → Restricted rows: Restore Project comes first in both cases). OpenAPI and the
client are regenerated. US-06-23-web consumes it.
