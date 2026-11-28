---
id: US-02-03-api
epic: EPIC-02
layer: api
title: Get a Project by ID
risk: high
depends_on: null
brd_refs: [FR-012, FR-013, NFR-002]
epic_refs: [PRJ-AC-013, PRJ-AC-014, PRJ-AC-035, PRJ-AC-036, PRJ-AC-039, D-02-16]
version: 2
---

# US-02-03-api — Get a Project by ID

**As** a signed-in user **I want** to read one of my Projects by its ID **so that** I can see its
current information and state.

- **AC-1** Given my Active or Archived Project, when I request it by ID, then I get its Name,
  Description, Priority, archived state and `version`. _(PRJ-AC-013, PRJ-AC-014; ADR-012)_
- **AC-2** Given an ID that matches no Project, then the answer is `404 project_not_found`.
  _(ADR-011, ADR-008)_
- **AC-3** Given a Project of another Workspace, then the answer is `403 forbidden` with nothing
  about the Project, and one `warn` log `workspace resource access refused` records `userId`,
  `resourceType: project` and `resourceId`, and no Workspace ID, name or description.
  _(PRJ-AC-036, NFR-002, ADR-011, ADR-007, D-02-16)_
- **AC-4** Given an ID that is not a UUID, then the answer is `400 validation_failed` with
  `fieldErrors.id: ["is_uuid"]`; given no valid session, `401` (also for a non-UUID ID).
  _(ADR-005, PRJ-AC-035)_
- **AC-5** Given the public API, then it has no operation that deletes a Project, and OpenAPI
  lists none. _(PRJ-AC-039, PRJ-BR-006)_

Notes:

- Module `projects`. This is the first load of a Workspace resource by ID, so it adds the shared
  load-then-check helper of ADR-011 (`404`, then `403`) in
  `workspaces/contracts/` (D-02-16), which Edit, Archive/Restore and every
  later module reuse. `risk: high`: it is the authorization rule for every resource by ID.
- The Project's Goals are not part of this read (D-02-01, EPIC-03). Endpoint
  `GET /api/v1/projects/:id`, `operationId: getProject`.
