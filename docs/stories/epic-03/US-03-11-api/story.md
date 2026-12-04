---
id: US-03-11-api
epic: EPIC-03
layer: api
title: Start the weeks module with the timezone of each week
risk: high
depends_on: null
brd_refs: [BR-018, FR-008, FR-021]
epic_refs: [D-03-03, D-03-32, D-03-33]
version: 2
---

# US-03-11-api — Start the weeks module with the timezone of each week

**As** the system **I want** one place that knows each Workspace's timezone per week and what
"today" is **so that** Overdue, and later every week-based rule, use the same answer.

- **AC-1** Given a new registration (email, or Google creating an account), then `identity`
  returns the resolved timezone and the Workspace's timezone history gets its first entry in
  that timezone, effective from the registration week, in the same Unit of Work as the account;
  a Google sign-in or link of an existing account writes no entry. _(BR-018, ADR-014 → Timezone
  per week, A2)_
- **AC-2** Given every Workspace that exists before this story, then a one-off SQL migration
  gives it one entry in its owner's `users.time_zone`, effective from the week of
  `users.created_at`, and an integration test shows the SQL agrees with the domain function on
  DST-edge instants. _(ADR-014 → Timezone per week, D-03-32)_
- **AC-3** Given a Workspace, when another module asks for "today", then it is the current
  instant (`Clock`) as a calendar date in the timezone of the week that contains it; correct
  around Monday midnight west and east of UTC, across the spring and autumn change in
  `Europe/Kyiv`, in `UTC` and in a zone with a non-hour offset. With two entries, the entry whose
  Monday 00:00 in its own timezone is the latest instant ≤ now wins (tested switching east and
  west); with no entry for the instant, "today" throws an invariant breach (`500` at the
  caller). _(BR-018, ADR-014, ADR-017 Tests, D-03-33)_
- **AC-4** Given the code, then `temporal-polyfill` is imported only by `modules/weeks/domain/`
  and `modules/weeks/` imports no other module (both enforced by one lint rule), and no
  `Temporal` type crosses the module's contract. _(ADR-017, ADR-014 → Ownership)_
- **AC-5** Given this slice, then no other week operation, week row, finalized state or lock is
  added. _(D-03-03)_

Notes: module `weeks` (new, module map: planned); first slice per D-03-03; EPIC-04 adds the rest
of ADR-014. `risk: high`: it changes the `registration` workflow and moves existing data into a
new table (backfill), and adds a dependency (ADR-017). Justified size exception: new module plus
one contract call in the workflow. The profile timezone change (FR-008) is EPIC-09's.
