---
id: US-03-04-api
epic: EPIC-03
layer: api
title: List Goals with filters
risk: normal
depends_on: null
brd_refs: [FR-017, NFR-002]
epic_refs: [GOAL-AC-12, GOAL-AC-13, GOAL-AC-14, GOAL-AC-15, GOAL-AC-18, GOAL-AC-39]
version: 1
---

# US-03-04-api — List Goals with filters

**As** a signed-in user **I want** to list my Goals by archive view, status, Project and Priority
**so that** the Goals List and Project Details show the right Goals in a stable order.

- **AC-1** Given no archive view, then only non-archived Goals are listed; `archived` lists only
  archived Goals; `all` lists both. _(GOAL-AC-14, D14)_
- **AC-2** Given a status (`active`, `completed`), a Project and a Priority, then each filter works
  on its own and in any combination with the others and with the archive view. _(GOAL-AC-14,
  GOAL-AC-15)_
- **AC-3** Given any filters, then the Goals are ordered by Priority P1 → P3, then by Name A–Z in
  the `uk-x-icu` collation, then by ID, in the list envelope with a cursor (default 100 rows).
  _(GOAL-AC-13; ADR-013, ADR-018)_
- **AC-4** Given a listed Goal, then the item carries what the list shows: ID, Name, Priority,
  status, archive flag, progress, and its Project's ID, name and archive state. _(GOAL-AC-12)_
- **AC-5** Given another Workspace's Goals or a `projectId` of another Workspace, then they are
  never listed (an empty result, never `403`); no valid session is `401`; an invalid filter value
  is handled as settled at CLARIFICATION. _(GOAL-AC-39, GOAL-AC-18, ADR-011)_

Notes: module `goals`; Project names and states come through the `projects` contract
(D-02-02). If that needs a new `projects` contract method (e.g. by IDs), the story spans two
modules and SPECIFICATION raises it to `risk: high`. Project Details uses this read with its Project and every archive view (D-03-04).
The invalid-value policy (epic §3.1: an implementation detail that UI, API and tests must share)
is asked at CLARIFICATION; the Projects precedent is D-02-15 (`400` in the API, the web shows the
default). Name of the archive-view parameter on the wire: SPECIFICATION (the URL names are
web-side, epic §3.1).
