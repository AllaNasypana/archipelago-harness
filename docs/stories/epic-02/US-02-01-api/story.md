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
version: 3
---

# US-02-01-api — Create a Project

**As** a signed-in user **I want** to create a Project in my Workspace **so that** I can group my
Goals under an area of importance.

- **AC-1** Given a signed-in user, when they submit a valid Name, a Priority `"P1"`, `"P2"` or
  `"P3"` and an optional Description, then an Active Project is created in the caller's own
  Workspace, resolved from the session (no Workspace ID is accepted from the client), and the
  answer is `201` with the Project `{ id, name (stored form), description, priority, status:
  "active", version: 1, createdAt }`. _(PRJ-AC-001, PRJ-AC-007, PRJ-AC-036; ADR-011, ADR-012;
  D-02-06, D-02-10)_
- **AC-2** Given a Name with surrounding or repeated inner whitespace or a decomposed Unicode
  form, then it is stored normalized (NFC, inner whitespace collapsed to one space, trimmed) and
  the 2–100 length is checked on the stored form; outside that range the answer is
  `400 validation_failed` on `name`, and a stored Name that still contains a control character
  (`\p{Cc}`) is `400 validation_failed` with `control_characters` on `name`; nothing is created.
  _(PRJ-AC-002, PRJ-BR-008, BR-007 D29, ADR-015, D-02-08)_
- **AC-3** Given a Description, then it is trimmed at the ends (inner text and line breaks kept),
  and an empty or whitespace-only one is stored as `null`; one over 1,000 characters after trim,
  or a missing or unknown Priority, is `400 validation_failed` on that field, and a Description
  containing a control character other than tab, line feed or carriage return is
  `400 validation_failed` with `control_characters` on `description`; nothing is created.
  _(PRJ-AC-004, PRJ-AC-005, PRJ-BR-010, PRJ-BR-011, D-02-07, D-02-12)_
- **AC-4** Given a Project in the same Workspace whose Name differs only by letter case,
  surrounding whitespace or apostrophe variant (`'`, `’`, `ʼ`), or two concurrent creates of the
  same Name, then only one Project with that Name exists and the other request gets
  `409 project_name_taken` on `name`; the same Name in another Workspace is accepted.
  _(PRJ-AC-003, PRJ-AC-038, PRJ-BR-009, ADR-015)_
- **AC-5** Given no valid session, then the answer is `401` and nothing is created.
  _(PRJ-AC-035)_

Notes:

- Module `projects` (new). Adds one method to the `workspaces` contract that returns the caller's
  Workspace for a `userId` inside the caller's transaction (ADR-011); the load-then-check helper
  comes with US-02-03-api (D-02-11). Justified size exception:
  two modules, because ADR-011 puts Workspace resolution in `workspaces`. `risk: high`: first
  implementation of Workspace scoping (an authorization rule) and spans two modules.
- New table `app.projects` (ADR-005 ID, `workspace_id`, `name_key` with unique
  `(workspace_id, name_key)`, `priority smallint` 1–3 with `CHECK` per D-02-06). It is created
  with `version` (ADR-012), `archived_at timestamptz(3) NULL` and `created_at` / `updated_at`
  (clarification C1), so the Edit and Archive stories add no column to an existing table.
- `normalizeName` / `nameKey` live in `src/common/` (ADR-015); EPIC-03 reuses them for Goal names.
- Writes the shared vector sets (ADR-004) that `apps/web` mirrors: `storedNameVectors` (the
  stored-name rule of ADR-015 and D-02-08, named for the rule since Goal names reuse it) and
  `descriptionVectors` (D-02-07, D-02-12); accept entries carry the expected `stored` form (D-02-09). Key
  equality (case, apostrophes) is tested here only, not shared.
- Priority representation is decided (D-02-06). The endpoint shape (epic §13.3, proposed
  `POST /api/v1/projects`) is fixed at SPECIFICATION. Archived-name reservation (D10) is tested
  in US-02-05-api, once archiving exists.
