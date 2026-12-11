---
id: US-00-23-api
epic: EPIC-00
layer: api
title: Keep deleteExpired within its batch limit
risk: normal
depends_on: null
brd_refs: [NFR-011, NFR-008]
epic_refs: [D-04-01, D-03-49]
version: 2
---

# US-00-23-api — Keep deleteExpired within its batch limit

**As** the operator **I want** the cleanup of expired attempt counters to delete at most its batch
limit per call **so that** each run stays bounded and its tests are stable.

- **AC-1** Given more expired counters than the limit, when `deleteExpired` runs with limit `n`,
  then exactly `n` expired rows are deleted and the call reports `n`; a second call deletes the
  next ones. _(D-03-49)_
- **AC-2** Given fewer expired counters than the limit, then all of them are deleted and the count
  is returned; a counter that has not expired is never deleted. _(D-03-49, NFR-011)_
- **AC-3** Given two cleanups running at the same moment, then no row is deleted twice, neither
  waits on rows the other has selected, and the total deleted equals the expired rows.
  _(D-03-49)_

Notes: module `identity` (`PrismaAttemptCounterRepository`, EPIC-01). The batch is selected once —
a `MATERIALIZED` CTE with `FOR UPDATE SKIP LOCKED` (D-03-49); the integration test that saw 3 rows
for a limit of 2 asserts the exact count. Throttling behaviour (NFR-008) does not change. AC-1 also
has a test that forces the nested-loop plan (hash and merge joins off in the test transaction) so it
fails on the old statement, if that reproduces the overrun; otherwise the exact counts and review of
the statement prove it (C1).
