---
id: US-02-02-api
epic: EPIC-02
layer: api
title: List Projects with a status filter
risk: normal
depends_on: null
brd_refs: [FR-013, NFR-002]
epic_refs: [PRJ-AC-009, PRJ-AC-010, PRJ-AC-011, PRJ-AC-035, PRJ-AC-036, D-02-15]
version: 2
---

# US-02-02-api — List Projects with a status filter

**As** a signed-in user **I want** to list my Projects as Active, Archived or All **so that** I can
browse every area of importance, including archived ones.

- **AC-1** Given my Projects, when I list them without a filter, then only Active Projects are
  returned. _(PRJ-BR-004, D14, PRJ-AC-011)_
- **AC-2** Given the filter `status=archived` or `status=all`, then only Archived Projects, or all
  of them, are returned, and each item's `status` states whether it is Archived; an unknown
  `status` value is `400 validation_failed` on `status`. _(PRJ-AC-011, D-02-15)_
- **AC-3** Given several Projects, then they are ordered by Priority P1 → P2 → P3, then by Name
  A–Z, then by a stable last key, and the order holds across pages. _(PRJ-AC-010, PRJ-BR-003,
  ADR-013)_
- **AC-4** Given Projects of another Workspace, then they never appear in my list; a Workspace
  with no matching Project gets an empty list. _(PRJ-AC-036, ADR-011)_
- **AC-5** Given more Projects than `limit`, then the next page is reached with the returned
  `nextCursor`, and `nextCursor` is `null` on the last page; a cursor that is not a valid encoded
  sort position is `400 validation_failed` on `cursor` (`invalid_cursor`); a `limit` outside 1–100
  or not an integer is `400 validation_failed` on `limit`; without a valid session the answer is
  `401`. _(ADR-013, PRJ-AC-035)_

Notes:

- Module `projects`. First implementation of ADR-013: the `Page<T>` schema in OpenAPI and the
  cursor codec in `src/common/`; default `limit` 100 (no page size in the epic).
- Each item has the D-02-10 Project shape (incl. `status` and `version`). No Goals Count
  (D-02-01) and no `totalCount` (ADR-013).
- Name order follows ADR-018 (`COLLATE "uk-x-icu"`, Accepted).
