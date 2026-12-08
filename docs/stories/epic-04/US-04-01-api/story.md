---
id: US-04-01-api
epic: EPIC-04
layer: api
title: Keep each week open or finalized under one lock
risk: normal
depends_on: null
brd_refs: [BR-015, BR-018, NFR-002, NFR-003]
epic_refs:
  [
    CON-AC-12,
    CON-AC-17,
    CON-AC-21,
    CON-AC-22,
    CON-AC-41,
    epic §11,
    D-03-03,
    D-03-33,
    D-04-08,
    D-04-10,
    D-04-17,
  ]
version: 2
---

# US-04-01-api — Keep each week open or finalized under one lock

**As** a user **I want** every change to my time entries to check that their week is still open,
safely against a finalization at the same moment, **so that** finalized history can never change.

- **AC-1** Given a local date (`YYYY-MM-DD`), when another module asks for its week, then the
  answer is the Monday on or before that date as the week ID, with the week's fixed timezone
  from the Workspace's timezone history; the date never moves to another week when a later
  timezone entry is added; a week before the Workspace's first timezone entry takes the earliest
  entry's timezone. _(BR-018, CON-AC-21, CON-AC-22, D-03-33, D-04-17)_
- **AC-2** Given one or more weeks a mutation touches, when it asks the contract to assert they
  are open inside its transaction, then each week's row is created on first use and locked for
  sharing in ascending week order, also when two mutations use a new week at the same time, and
  the call succeeds while no week is finalized.
  _(ADR-014 → Finalized state and the lock, CON-AC-12)_
- **AC-3** Given a week whose finalized state is set, when a mutation asserts it open, then the
  module's "week finalized" error is raised before anything changes, so the caller can map it to
  its own `409`. _(BR-015, CON-AC-17)_
- **AC-4** Given a mutation holding the shared lock of a week, when an exclusive lock for
  finalization is requested on the same week, then it waits until the mutation commits, and a
  mutation that starts after finalization sees the week finalized. _(CON-AC-41, NFR-003)_
- **AC-5** Given week rows of a Workspace, then they are scoped by `workspace_id` and a Workspace
  never reads or locks another Workspace's week. _(NFR-002, ADR-011)_

Notes: module `weeks`, the rest of ADR-014 after US-03-11-api (D-03-03): week rows with
`finalized_at`, the "assert open" contract, the week of a local date, and the lock order (week
rows first, ascending). No HTTP endpoint; no Finalize action (EPIC-08). Finalized weeks and the
race are proven with `finalized_at` set by the test and a concurrent exclusive lock (D-04-10).
New table of the module's own: normal risk. Promote at HUMAN_ACCEPTANCE: api-patterns §4 Week
row and the lock-order rule (§1), module map.
