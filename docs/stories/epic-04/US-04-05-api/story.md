---
id: US-04-05-api
epic: EPIC-04
layer: api
title: List Contributions with filters
risk: normal
depends_on: null
brd_refs: [FR-023, BR-015, BR-018, NFR-002]
epic_refs:
  [
    CON-AC-18,
    CON-AC-33,
    CON-AC-34,
    CON-AC-35,
    CON-AC-40,
    epic §5,
    D15,
    D-04-02,
    D-04-03,
    D-04-04,
    D-04-06,
    D-04-25,
  ]
version: 2
---

# US-04-05-api — List Contributions with filters

**As** a signed-in user **I want** to list my Contributions by date range, Project and Goal
**so that** I can review where my time went.

- **AC-1** Given no date parameter, when I list Contributions, then I get those of the current
  week (Monday–Sunday in its timezone), 25 per page, newest date first and then by ID descending,
  with `nextCursor` for the next page; each item carries date, duration, note, `version`, its Goal
  and Project (ID, name, archived) and whether its week is finalized.
  _(FR-023, CON-AC-33, CON-AC-34, CON-AC-18, D15, ADR-013, D-04-03)_
- **AC-2** Given `from`, `to`, `projectId` and `goalId`, alone or combined, then only matching
  Contributions are returned; `to` alone means every day up to it, `from` alone every day from it.
  _(CON-AC-35, epic §5, D-04-04)_
- **AC-3** Given `from` later than `to`, then the answer is `400 validation_failed` with
  `date_range_order` under both `from` and `to`; the vectors of the pair rule (`dateRangeVectors`)
  are published for the web (ADR-004). Given a malformed value (`from` / `to` not a calendar date,
  `projectId` / `goalId` not a UUID, `limit` outside 1–100, an undecodable `cursor`), then the
  answer is `400 validation_failed` naming that field; nothing is normalized.
  _(D-04-02, D-04-25, epic §13 Q2)_
- **AC-4** Given a `goalId` whose Goal is not of the selected `projectId`, then the answer is
  `200` with an empty page. _(D-04-06)_
- **AC-5** Given another Workspace's Contributions, or a `projectId` / `goalId` of another
  Workspace, then they are never returned and the answer is never `403`; no valid session is
  `401`. _(NFR-002, ADR-011, CON-AC-40)_

Notes: module `contributions`; Goal and Project names and archived state come through the `goals`
and `projects` contracts in one query per page (like `summariesOf`, D-03-22), the finalized state
through `weeks`. Keyset on `(date, id)` (ADR-013, api-patterns §10); default limit 25. The Goal
Details section reads its five newest with `goalId`, `to` and `limit` 5 (US-04-11-web). Writes the
shared vectors of the `from`/`to` pair. A `from` or `to` after today is accepted. Adds the index
`(workspace_id, date DESC, id DESC)`; `projectId` is resolved through a `goals` contract read, not
a column.
