---
id: US-02-04-api
epic: EPIC-02
layer: api
title: Edit a Project
risk: normal
depends_on: null
brd_refs: [FR-014, BR-007, BR-009, NFR-002, NFR-003]
epic_refs:
  [
    PRJ-AC-016,
    PRJ-AC-017,
    PRJ-AC-018,
    PRJ-AC-020,
    PRJ-AC-021,
    PRJ-AC-035,
    PRJ-AC-036,
    PRJ-AC-037,
    PRJ-AC-038,
    PRJ-AC-040,
    PRJ-AC-041,
  ]
version: 2
---

# US-02-04-api — Edit a Project

**As** a signed-in user **I want** to change the Name, Description or Priority of an Active
Project **so that** it reflects what matters to me now.

- **AC-1** Given my Active Project and its current `version`, when I send its Name, Description
  and Priority (full body: `name`, `priority`, `version` required; `description` optional as on
  Create) with any of them changed, then the change is saved, the ID stays the same, `version`
  increases by 1 and the response returns the stored values; an edit whose values equal the stored
  ones also succeeds and increments `version`. _(PRJ-AC-016, PRJ-AC-018, PRJ-BR-007; ADR-012)_
- **AC-2** Given an edit, then the Create rules apply: stored-name normalization and 2–100,
  Description ≤1,000, Priority P1–P3, and `409 project_name_taken` when the new Name's key
  belongs to another Project of the Workspace (Archived ones included, also under concurrent
  requests); renaming to a Name whose key equals the Project's own (a change of case or
  apostrophe) is accepted. _(PRJ-AC-017, PRJ-AC-038, ADR-015)_
- **AC-3** Given a `version` that is no longer current, then the answer is `409 stale_write` and
  nothing changes; a `version` that is not an integer 1…2147483647 is `400 validation_failed`. _(NFR-003, PRJ-AC-040, ADR-012, ADR-016 §1)_
- **AC-4** Given an Archived Project, when I send an edit with any `version`, then the answer is
  `409 project_archived` (it wins over `stale_write`, D-02-17) and nothing changes, whatever the
  client showed. _(PRJ-AC-020, PRJ-AC-037,
  PRJ-BR-015, UF-03 step 6)_
- **AC-5** Given a Project of another Workspace the answer is `403 forbidden`, for an unknown ID
  `404 project_not_found`, without a valid session `401`; nothing changes. _(PRJ-AC-036,
  PRJ-AC-035, ADR-011)_

Notes:

- Module `projects`. First conditional write by `version` and first `stale_write` (ADR-012);
  reuses the ADR-011 helper (US-02-03-api) and the name functions and vectors (US-02-01-api).
- A Priority change writes only the Project's record; no plan data exists or is touched
  (PRJ-AC-021, PRJ-AC-041 within EPIC-02). Recommendations and saved plan versions: EPIC-06
  (D-02-03); historical records: D-02-04.
- Endpoint `PATCH /api/v1/projects/:id`, `operationId: updateProject` (epic §8; clarification Q3).
