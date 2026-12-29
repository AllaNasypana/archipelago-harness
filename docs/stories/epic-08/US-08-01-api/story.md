---
id: US-08-01-api
epic: EPIC-08
layer: api
title: List the past weeks with their reflection status
risk: high
depends_on: null
brd_refs: [FR-040, BR-018, BR-028, NFR-002]
epic_refs: [WR-AC-02, WR-AC-04, WR-AC-05, WR-AC-46, WR-AC-48, WR-AC-49, WR-01, D59, D61, D62]
version: 2
---

# US-08-01-api — List the past weeks with their reflection status

**As** a signed-in user **I want** my past weeks with their status **so that** I can choose the week
to reflect on.

- **AC-1** Given past weeks since the first week of use, then the list holds every one of them,
  newest first, also a week without a plan or Contributions, 25 a page by default with a cursor for
  the next page; the current week is not in it. _(WR-AC-02, 49; D62; ADR-013)_
- **AC-2** Given a past week, then its status is `pending` (Pending Reflection) until it is
  finalized and `finalized` afterwards, with the time of finalization, `null` while pending, and the
  timezone fixed for the week. _(WR-AC-04; BR-018; D-08-10)_
- **AC-3** Given an account in its first week of use, then the list is empty and the answer gives
  the date the first week ends; the same date is given on every page of an account with past
  weeks. _(WR-AC-46; D59)_
- **AC-4** Given Contributions dated before the first week of use, then their weeks are not listed;
  another Workspace's weeks never appear. _(WR-AC-48; D61; NFR-002)_
- **AC-5** Given pending past weeks, then a plan, a Contribution and a progress update of the
  current week are accepted as before. _(WR-AC-05)_

Notes:

- First code of the module `reflections`. `risk: high`: it spans `reflections` and `weeks`, whose
  contract gains a paged read of past weeks and the time of finalization (ADR-014 keeps the
  finalized state in `weeks`).
- Until US-08-08-api finalizes weeks, a finalized week is seeded by the test. The list and the empty
  case are one read, because the page needs the first week's end only with an empty list.
- A malformed `limit` or `cursor` is `400 validation_failed` as in the other lists (D-04-25).
- A cursor that is not a Monday is `400 validation_failed` with
  `fieldErrors.cursor: ["invalid_cursor"]`; a cursor of any Monday is accepted and the page stays
  within the first week of use and the week before the current one, so it may be empty.
