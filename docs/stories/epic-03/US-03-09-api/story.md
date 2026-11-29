---
id: US-03-09-api
epic: EPIC-03
layer: api
title: Count the Goals of each Project
risk: normal
depends_on: null
brd_refs: [FR-013, NFR-002]
epic_refs: [EPIC-02 PRJ-AC-012, D-02-01, D-03-04]
version: 1
---

# US-03-09-api — Count the Goals of each Project

**As** a signed-in user **I want** to know how many Goals each of my Projects has **so that** the
Projects List shows a real Goals count.

- **AC-1** Given my Projects, when the Goals counts are read, then each Project's count includes
  its Active, Completed and archived Goals. _(EPIC-02 PRJ-AC-012, FR-013)_
- **AC-2** Given a Project without Goals, then its count is 0; another Workspace's Goals are never
  counted. _(NFR-002, ADR-011)_
- **AC-3** Given no valid session, then the answer is `401`. _(NFR-002)_

Notes: module `goals`, read only; `projects` never calls `goals` (D-03-04). The shape (one count
per requested Project, or every Project of the Workspace) is settled at SPECIFICATION together
with how US-03-09-web joins it with the Projects list.
