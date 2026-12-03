---
artifact_type: clarification
story: US-03-02-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-03T11:30:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-02-api/story.md, version: 2 }
---

# US-03-02-api — Clarification

## Questions

### Q1 [response] — How the answer carries the Project

- **Status:** answered
- **Question:** How does the answer carry the Project's ID, name and archive state (AC-1)?
  (a) D-03-15 fields unchanged (`projectId` kept) plus nested `project: { id, name, archived: boolean }`;
  (b) as (a) but `project.status: "active"|"archived"` (D-02-10 field);
  (c) flat `projectName`, `projectArchived` next to `projectId`.
- **Why it matters:** fixes the DTO, OpenAPI schema, generated client and what every web Goal
  story reads; the Goal's and the Project's archive state must not be confused (epic §6 item 6,
  AC-3).
- **Recommended:** (a) — keeps the Goal's own `status`/`archived` and the Project's state apart;
  same meaning, same name (`archived: boolean`); base shape unchanged.
- **Answer:** "Nested object (Recommended)"
- **Decision:** D-03-15 fields unchanged plus `project: { id, name, archived: boolean }` (D-03-17).

### Q2 [response] — Which Goal endpoints return the extended shape

- **Status:** answered
- **Question:** (a) only `GET /goals/:id`; (b) `GET /goals/:id` and every later single-Goal
  endpoint (Edit, Archive, Restore, Complete, Reopen), Create unchanged; (c) all single-Goal
  endpoints including Create.
- **Why it matters:** decides whether each later mutation story reads the Project through the
  contract, and whether US-03-01-api's delivered contract changes. Epic-wide (amends D-03-15).
- **Recommended:** (b) — matches the D-02-10 precedent; one more query per mutation; no delivered
  contract changes.
- **Answer:** "Read + later single-Goal (Recommended)"
- **Decision:** `GET /goals/:id` and every later single-Goal endpoint return the details shape;
  Create unchanged (D-03-17).

## Decisions

- D-03-17 (Q1, Q2): Goal details shape = D-03-15 + `project: { id, name, archived: boolean }`;
  returned by the read and every later single-Goal endpoint; Create unchanged — recorded in the
  epic's decisions.md.

## Assumptions

- None. Repository answers R1–R12 of context.md stand (the human was offered a veto and gave
  none).

## Out of scope

- Overdue field (US-03-12-api, D-03-03).
- Any endpoint that changes progress (EPIC-05, D-03-05); tests seed progress with SQL.
- Changing Create's response (stays D-03-15).
- Locking the Project on the read (R6).

## Needs an ADR

- None.

## Spec checklist

- `GET /api/v1/goals/:id`, `SessionGuard`; Goal ID param DTO with `@IsUUID` (own to `goals`).
- Response DTO: D-03-15 fields + nested `project { id, name, archived }` (D-03-17) as a reusable
  details DTO for later single-Goal endpoints; OpenAPI schema and regenerated `api-client`.
- Use case: one short `UnitOfWork.run`, `CallerWorkspace.of`, load Goal by ID,
  `assertWorkspaceResource` with new resource type `'goal'`, then the Project via a new
  non-locking `projects` contract read (no `app.projects` join from `goals`).
- Errors: `400 validation_failed` (`fieldErrors.id`), `401`, `403 forbidden` (+ one `warn`),
  `404 goal_not_found`; `ApiError` referenced in OpenAPI.
- States answered `200`: Active, Completed, Active at 100%, Archived, under an Archived Project
  (Goal's own `status`/`archived` unchanged).
- No delete: `DELETE /goals/:id` → `404 route_not_found`; no `delete` operation in OpenAPI.
- Tests: unit (use case with fakes), e2e per state and error, cross-Workspace `403`, OpenAPI drift;
  fixture `insertGoal` extended to seed progress, status, description, deadline.
- Module map: the `projects` contract line gains the read (Promote at acceptance).

## Story changes

- AC-1 changed to: Given my Goal, when I read it by ID, then the answer is `200` with the
  D-03-15 Goal fields (Name, Description, Priority, Deadline, status (Active or Completed),
  archive flag, progress, `version`, `projectId`, `createdAt`) plus
  `project: { id, name, archived }` (D-03-17). _(FR-016, BR-010, ADR-012 Read, D-03-17)_
- Notes: "The response shape is shared by every later Goal endpoint (settled at SPECIFICATION;
  the Project precedent is D-02-10)" changed to "The details shape is returned by this read and
  every later single-Goal endpoint; Create keeps the base shape (D-03-17)".
