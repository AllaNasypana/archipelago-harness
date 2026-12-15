---
id: US-05-13-api
epic: EPIC-05
layer: api
title: Keep a Workspace revision that every Workspace write bumps
risk: high
depends_on: null
brd_refs: [NFR-002, NFR-003]
epic_refs: [D-05-18, D-05-20]
version: 1
---

# US-05-13-api — Keep a Workspace revision that every Workspace write bumps

**As** a signed-in user with the app open in several tabs, browsers or devices **I want** the
server to keep one revision of my Workspace that changes with every change of its data **so
that** any client can tell cheaply that what it shows is old.

- **AC-1** Given a Workspace, when a row of any table of schema `app` that has `workspace_id`
  (ADR-011) is inserted, updated or deleted for that Workspace, then the Workspace's revision
  changes in the same transaction as the write; a rolled-back write leaves it unchanged, and the
  revision of another Workspace never changes. _(D-05-20)_
- **AC-2** Given the database catalog, when the integration test lists every table of schema
  `app` that has a `workspace_id` column, then each has the revision trigger, and the test fails
  for a table that has none (a table added later without the trigger is caught). _(D-05-20)_
- **AC-3** Given a signed-in user, when they read the revision of their Workspace, then they get
  its current value, resolved from the principal through the `workspaces` contract; no request
  names a Workspace, and a request without a valid session is refused as every protected read
  is. _(NFR-002; ADR-011 Resolution; D-05-18)_
- **AC-4** Given the existing Workspace rows, when the migration runs, then each has a revision,
  and every existing write path (Projects, Goals, Progress, Contributions, weeks) keeps its
  behavior and its tests, the immutable Progress Event triggers of D-05-09 and D-05-11 included.
  _(NFR-003; D-05-09, D-05-11)_

Notes: module `workspaces` owns the column on `app.workspaces` and the read (contract method +
`presentation/` endpoint, named at SPECIFICATION); the trigger function and one trigger per table
are in one migration. The trigger writes into the `workspaces` table from other modules' tables:
D-05-20 approves exactly this. The ADR-011 amendment that says so, the module map `workspaces`
row and api pattern §6 (a trigger in a migration) are promoted at this story's HUMAN_ACCEPTANCE,
unless the owner amends ADR-011 earlier. Risk high: a migration that alters an
existing table and adds triggers to every Workspace table (`story_rules.risk`). Settled at
SPECIFICATION: the column type and how it changes (a counter or a timestamp), the triggers'
statement or row level, the cost under the existing locks (ADR-014 lock order, D-04-12) and how
the test cleanup that deletes Workspace rows (US-05-08-api) meets the new triggers. Account
deletion (EPIC-09) deletes by `workspace_id`; its story checks that the triggers do not stop it
(hand-off in D-05-20).
