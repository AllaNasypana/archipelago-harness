---
id: US-05-04-api
epic: EPIC-05
layer: api
title: List a Goal's Progress History
risk: normal
depends_on: US-05-02-api
brd_refs: [FR-027, BR-017, BR-018, NFR-002]
epic_refs:
  [PRG-AC-01, PRG-AC-13, PRG-AC-18, PRG-AC-19, PRG-AC-20, PRG-AC-29, PRG-AC-30, PRG-AC-39, D-05-03]
version: 2
---

# US-05-04-api — List a Goal's Progress History

**As** a signed-in user **I want** to read my Goal's Progress Events, newest first, ten at a time
**so that** the Goal's history can be shown and older Events loaded.

- **AC-1** Given a Goal I own, then its Events are listed newest first by timestamp, then by ID
  (ADR-013), 10 per page by default with `nextCursor` for the next page, and, on every page,
  `totalCount` of all its Events; pages never repeat or skip an Event. A new Goal has no Event.
  _(PRG-AC-01, 18, 20; FR-027; epic §8)_
- **AC-2** Given an Event, then it carries its ID, the previous and the new percentage, the Note
  (or none) and the server timestamp (ADR-006). _(PRG-AC-13, 19)_
- **AC-3** Given an Event, then it carries the week it belongs to by its timestamp and the
  timezone that owns its timestamp (D-05-07), and whether that week is finalized; Events of a
  finalized week (seeded) and of open weeks are marked each by its own week, including weeks
  with different timezones. _(PRG-AC-29, 30; §2.3.1, §2.3.7; ADR-014, ADR-020; D-05-03)_
- **AC-4** Given a Completed, Archived or archived-Project Goal, then its history is still read;
  given a Goal of another Workspace or none, the answer is `403 forbidden` or
  `404 goal_not_found` (ADR-011); an undecodable cursor is `400 validation_failed`. _(PRG-AC-39;
  QA "existing history is viewable under lifecycle restrictions"; NFR-002)_

Notes: module `goals`; week and timezone of each Event from US-05-01-api (one call per page).
Reuses the cursor codec and `pageOf` of api pattern §10; `totalCount` is the ADR-013 exception for
"Showing X of Y". The signed change (`new − previous`) is not returned; the web computes it.
Endpoint name: SPECIFICATION (epic §10 item 1).
