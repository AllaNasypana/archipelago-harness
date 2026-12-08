---
id: US-04-16-api
epic: EPIC-04
layer: api
title: Repeat a Contribution create without a duplicate
risk: normal
depends_on: null
brd_refs: [FR-022, NFR-002, NFR-003]
epic_refs: [CON-AC-40, epic §11, D-04-12]
version: 3
---

# US-04-16-api — Repeat a Contribution create without a duplicate

**As** a signed-in user **I want** a save I repeat after an unclear failure to keep one entry **so
that** my time is never counted twice.

- **AC-1** Given a create whose `requestId` already created a Contribution in my Workspace, when it
  is sent again, then the answer is `200` with that Contribution and no second row is added; the
  first request answered `201`. _(NFR-003 D30, ADR-016 §3, epic §11)_
- **AC-2** Given a repeat with the same `requestId` and different values, then the stored
  Contribution is returned unchanged (the first request wins); another `requestId` with the same
  values creates a second entry. _(ADR-016 §3, epic §11)_
- **AC-3** Given the same `requestId` used in another Workspace, then it never matches my
  Contribution. _(NFR-002, ADR-011, ADR-016 §3)_

Notes: module `contributions`; extends Create (US-04-04-api) and runs right after it, before any
web story calls Create (D-04-12). Adds only the repeat: on a violation of the unique index
`(workspace_id, request_id)` it returns the Contribution already created with `200`. Create
(US-04-04-api) already takes, validates and stores `requestId`, and created the column and the
index with the table (ADR-016 §3, D-04-12 item 7): no migration, no existing table altered. Risk
`normal` (D-04-12). Until this story is DONE, Create has no repeat behaviour; no consumer calls Create before then and the epic merges into `dev` only after it, so
ADR-016 §3 holds at the epic's merge. Promote at HUMAN_ACCEPTANCE: api-patterns §4 Repeated
mutations → `requestId` delivered.
