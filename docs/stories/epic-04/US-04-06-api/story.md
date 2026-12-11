---
id: US-04-06-api
epic: EPIC-04
layer: api
title: Total the Contributions that match the filters
risk: normal
depends_on: null
brd_refs: [FR-022, FR-023, BR-012, NFR-002]
epic_refs: [CON-AC-09, CON-AC-30, CON-AC-35, epic §5, epic §6, D-04-04, D-04-06, D-04-13]
version: 3
---

# US-04-06-api — Total the Contributions that match the filters

**As** a signed-in user **I want** the total time and the number of entries of every Contribution
that matches my filters **so that** I see the whole period, not only the rows loaded.

- **AC-1** Given the same filters as the list (US-04-05-api), when I ask for the total, then the
  answer is the sum of the minutes and the number of entries of every matching Contribution,
  not only of one page, and the range that was applied (the current week when no date is given,
  `to` alone, `from` alone, or both). _(FR-023, CON-AC-35, design README → Range and total,
  D-04-04)_
- **AC-2** Given one date (`from` = `to`), then the answer is that day's total minutes across all
  Goals, so the web can warn when a new duration makes the day exceed 24 hours; given also
  `excludeId`, the ID of one Contribution to leave out, that Contribution is not counted, so Edit
  counts the entry with its new values and not its stored ones; an unknown ID, another
  Workspace's ID or one outside the range leaves nothing out. _(BR-012, CON-AC-09, D-04-13)_
- **AC-3** Given a Contribution was created, edited or deleted, then the next total reflects it.
  _(CON-AC-30)_
- **AC-4** Given filters that match nothing, then the total is 0 minutes and 0 entries; the
  `from`/`to` and `goalId`/`projectId` rules are those of US-04-05-api (D-04-02, D-04-06); another
  Workspace's rows never count; no valid session is `401`. _(NFR-002, ADR-011)_

Notes: module `contributions`; computed on read (no stored aggregate; EPIC-04 §13 Q5 is
SPECIFICATION's). The count is shown by Goal Details (design README → From Goal Details), which
ADR-013 requires before a count is returned. Its own read, `GET /contributions/total`, answering
the applied range, the total minutes and the count (clarification C3). AC-3 is proven with rows
changed and deleted directly in the test, since Edit and Delete come later (C1).
