---
id: US-03-04-api
epic: EPIC-03
layer: api
title: List Goals with filters
risk: normal
depends_on: null
brd_refs: [FR-017, NFR-002]
epic_refs: [GOAL-AC-12, GOAL-AC-13, GOAL-AC-14, GOAL-AC-15, GOAL-AC-18, GOAL-AC-39]
version: 2
---

# US-03-04-api — List Goals with filters

**As** a signed-in user **I want** to list my Goals by archive view, status, Project and Priority
**so that** the Goals List and Project Details show the right Goals in a stable order.

- **AC-1** Given no archive view, then only Goals whose own archive flag is off are listed;
  `archived` lists only archived Goals; `all` lists both. A Goal's Project's archive state never
  filters it. _(GOAL-AC-14, D14, D-03-21)_
- **AC-2** Given a status (`active`, `completed`), a Project and a Priority, then each filter works
  on its own and in any combination with the others and with the archive view. _(GOAL-AC-14,
  GOAL-AC-15)_
- **AC-3** Given any filters, then the Goals are ordered by Priority P1 → P3, then by Name A–Z in
  the `uk-x-icu` collation, then by ID, in the list envelope with a cursor (default 100 rows).
  _(GOAL-AC-13; ADR-013, ADR-018)_
- **AC-4** Given a listed Goal, then the item is the Goal details shape of `GET /goals/:id`
  (D-03-17): the Goal plus `project: { id, name, archived }`, read through one batch `projects`
  contract call per page. _(GOAL-AC-12, D-03-22, D-02-02)_
- **AC-5** Given another Workspace's Goals or a `projectId` of another Workspace, then they are
  never listed (an empty result, never `403`); no valid session is `401`; an invalid filter value
  is `400 validation_failed` with `fieldErrors.<param>` (D-03-20). _(GOAL-AC-39, GOAL-AC-18,
  ADR-011)_

Notes: module `goals`; Project name and archive state come through a new batch `projects`
contract method (clarification C1, D-02-02); the story spans two modules and SPECIFICATION raises
it to `risk: high`. Project Details uses this read with its Project and every archive view
(D-03-04). Invalid filter values: D-03-20. Name of the archive-view parameter on the wire:
SPECIFICATION (the URL names are web-side, epic §3.1).
