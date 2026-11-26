---
id: US-02-01-api
epic: EPIC-02
layer: api
title: Create a Project
risk: high
depends_on: null
brd_refs: [FR-012, BR-007, NFR-002, NFR-003]
epic_refs:
  [
    PRJ-AC-001,
    PRJ-AC-002,
    PRJ-AC-003,
    PRJ-AC-004,
    PRJ-AC-005,
    PRJ-AC-007,
    PRJ-AC-035,
    PRJ-AC-036,
    PRJ-AC-038,
  ]
version: 1
---

# US-02-01-api — Create a Project

**As** a signed-in user **I want** to create a Project in my Workspace **so that** I can group my
Goals under an area of importance.

- **AC-1** Given a signed-in user, when they submit a valid Name, a Priority P1, P2 or P3 and an
  optional Description, then an Active Project is created in the caller's own Workspace, resolved
  from the session (no Workspace ID is accepted from the client), and the response returns it with
  its ID, the stored Name and `version` 1. _(PRJ-AC-001, PRJ-AC-007, PRJ-AC-036; ADR-011, ADR-012)_
- **AC-2** Given a Name with surrounding or repeated inner whitespace or a decomposed Unicode
  form, then it is stored normalized (NFC, inner whitespace collapsed to one space, trimmed) and
  the 2–100 length is checked on the stored form; outside that range the answer is
  `400 validation_failed` on `name` and nothing is created. _(PRJ-AC-002, PRJ-BR-008, BR-007
  D29, ADR-015)_
- **AC-3** Given a Description over 1,000 characters, or a missing or unknown Priority, then the
  answer is `400 validation_failed` on that field and nothing is created. _(PRJ-AC-004,
  PRJ-AC-005, PRJ-BR-010, PRJ-BR-011)_
- **AC-4** Given a Project in the same Workspace whose Name differs only by letter case,
  surrounding whitespace or apostrophe variant (`'`, `’`, `ʼ`), or two concurrent creates of the
  same Name, then only one Project with that Name exists and the other request gets
  `409 project_name_taken` on `name`; the same Name in another Workspace is accepted.
  _(PRJ-AC-003, PRJ-AC-038, PRJ-BR-009, ADR-015)_
- **AC-5** Given no valid session, then the answer is `401` and nothing is created.
  _(PRJ-AC-035)_

Notes:

- Module `projects` (new). Adds one method to the `workspaces` contract that returns the caller's
  Workspace for a `userId` inside the caller's transaction (ADR-011). Justified size exception:
  two modules, because ADR-011 puts Workspace resolution in `workspaces`. `risk: high`: first
  implementation of Workspace scoping (an authorization rule) and spans two modules.
- New table `app.projects` (ADR-005 ID, `workspace_id`, `name_key` with unique
  `(workspace_id, name_key)`). It is created with `version` (ADR-012) and the archive state, so
  the Edit and Archive stories add no column to an existing table.
- `normalizeName` / `nameKey` live in `src/common/` (ADR-015); EPIC-03 reuses them for Goal names.
- Writes the shared vector sets (ADR-004) that `apps/web` mirrors: the stored-name
  rule of ADR-015 (named for the rule, not for Projects, since Goal names reuse it) and
  Description ≤1,000. Key equality (case, apostrophes) is tested here only, not shared.
- Priority representation (epic §2 note) and the endpoint shape (epic §13.3, proposed
  `POST /api/v1/projects`) are decided at SPECIFICATION. Archived-name reservation (D10) is tested
  in US-02-05-api, once archiving exists.
