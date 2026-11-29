---
id: US-03-11-api
epic: EPIC-03
layer: api
title: Start the weeks module with the timezone of each week
risk: high
depends_on: null
brd_refs: [BR-018, FR-008, FR-021]
epic_refs: [D-03-03]
version: 1
---

# US-03-11-api — Start the weeks module with the timezone of each week

**As** the system **I want** one place that knows each Workspace's timezone per week and what
"today" is **so that** Overdue, and later every week-based rule, use the same answer.

- **AC-1** Given a new registration (email or Google), then the Workspace's timezone history gets
  its first entry, effective from the registration week, in the same Unit of Work as the
  account. _(BR-018, ADR-014 → Timezone per week, A2)_
- **AC-2** Given every Workspace that exists before this story, then it gets one entry from the
  account's timezone, effective from its registration week. _(ADR-014 → Timezone per week)_
- **AC-3** Given a Workspace, when another module asks for "today", then it is the current
  instant (`Clock`) as a calendar date in the timezone of the week that contains it; correct
  around Monday midnight west and east of UTC, across the spring and autumn change in
  `Europe/Kyiv`, in `UTC` and in a zone with a non-hour offset. _(BR-018, ADR-014, ADR-017 Tests)_
- **AC-4** Given the code, then `temporal-polyfill` is imported only by `modules/weeks/domain/`
  (enforced by a lint rule), no `Temporal` type crosses the module's contract, and `weeks`
  depends on no domain module. _(ADR-017, ADR-014 → Ownership)_
- **AC-5** Given this slice, then no other week operation, week row, finalized state or lock is
  added. _(D-03-03)_

Notes: module `weeks` (new, module map: planned); first slice per D-03-03; EPIC-04 adds the rest
of ADR-014. `risk: high`: it changes the `registration` workflow and moves existing data into a
new table (backfill), and adds a dependency (ADR-017). Justified size exception: new module plus
one contract call in the workflow. The profile timezone change (FR-008) is EPIC-09's.
