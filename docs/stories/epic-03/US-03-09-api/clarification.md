---
artifact_type: clarification
story: US-03-09-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-04T08:05:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-09-api/story.md, version: 2 }
---

# US-03-09-api — Clarification

## Questions

### Q1 [response] — Shape of the counts read

- **Status:** answered
- **Question:** What does the count read take and return? (a) Whole Workspace: no parameters, one
  entry per Project with at least one Goal (`{ projectId, goalCount }`); an absent Project has 0.
  (b) Requested Projects: the caller sends Project IDs (≤100, `IsUUID`) and gets one entry per
  requested ID, `0` included.
- **Why it matters:** (b) needs a limit, repeated-query-param validation, batching in the web and a
  rule for foreign/unknown IDs (Q3); (a) needs none and serves every Projects filter. AC-2 is tested
  as "absent" under (a), as `0` under (b).
- **Recommended:** (a) — one group-by query, nothing to validate, independent of filter and page
  size.
- **Answer:** "Whole Workspace (Recommended)"
- **Decision:** `GET /api/v1/goals/counts`, no parameters; one entry per Project of the caller's
  Workspace with ≥1 Goal; a Project absent from the answer has 0 Goals (the web treats it as 0).

### Q2 [response] — ADR-013 envelope for an aggregate read

- **Status:** answered
- **Question:** Is the counts read a "list endpoint" under ADR-013 (`{ items, nextCursor }` with
  `limit`/`cursor`)?
- **Why it matters:** a cursor over an aggregate adds a codec, a validator and a web loop for a
  result bounded by the number of Projects; without it the spec must say why ADR-013 does not apply.
- **Recommended:** aggregate read model, not a resource list: `{ items: [{ projectId, goalCount }] }`
  without cursor or limit.
- **Answer:** "No cursor (Recommended)"
- **Decision:** Response `{ items: [{ projectId, goalCount }] }`, no `limit`, no `cursor`, no
  `nextCursor`; the spec states that ADR-013 governs resource lists and this aggregate is bounded
  by the Workspace's Projects.

### Q3 [authz] — Foreign or unknown requested projectId (only if Q1 = b)

- **Status:** answered
- **Answer:** Not applicable — closed by Q1 = (a): the read takes no Project IDs.
- **Decision:** No `projectId` input, no `ProjectReferences` call on this read.
- **Question:** A requested `projectId` that does not exist or belongs to another Workspace: (a) `0`
  like any Project without Goals, or (b) `404`/`403` through `ProjectReferences`?
- **Why it matters:** decides whether `goals` calls the `projects` contract on this read.
- **Recommended:** (a) — a read filter, not a reference; matches the Goals list precedent (R6).

## Decisions

- C1 (Q1): `GET /api/v1/goals/counts` with no parameters; one entry per Project of the caller's
  Workspace that has at least one Goal; a missing Project means 0.
- C2 (Q2): `{ items: [{ projectId, goalCount }] }` without the ADR-013 cursor envelope (aggregate
  read model bounded by the Workspace's Projects).
- C3 (Q3): no Project IDs in the request, so no `ProjectReferences` call and no `403`/`404` path.

## Assumptions

- A1 (Q2): ADR-013 "every list endpoint" means lists of resources; an aggregate keyed by Project is
  not one. Challengeable at SPEC_REVIEW; if the reviewer reads it otherwise, the alternative is the
  full envelope recorded in Q2.

## Out of scope

- Counts by status or archive state (one total per Project only).
- Project names or any other Project data in the answer; no call to `projects`.
- The join with the Projects list and the `0` fallback (US-03-09-web).
- New indexes or schema changes (R5).

## Needs an ADR

- None.

## Spec checklist

- Endpoint `GET /api/v1/goals/counts` in `GoalsController`, declared before `@Get(':id')`;
  `SessionGuard`, `@CurrentPrincipal()`; `401` per ADR-008 / pattern 08.
- Response DTO and OpenAPI schema (`items[].projectId` UUID, `items[].goalCount` integer ≥ 1),
  `ApiError` for `401`; regenerate OpenAPI and pass the drift check.
- Use case: Unit of Work → `CallerWorkspace` → repository group-by `project_id` filtered by
  `workspace_id`, all statuses, archived included; deterministic item order (e.g. by `projectId`).
- Why ADR-013 does not apply (A1).
- Tests: unit (use case with fakes), integration (count query: Active, Completed, archived;
  Project without Goals absent; another Workspace's Goals not counted, its user gets empty `items`),
  e2e (`200`, `401`, route not captured by `:id`).

## Story changes

- AC-2 changed to: Given a Project without Goals, when the Goals counts are read, then that
  Project is absent from the answer (its count is 0); another Workspace's Goals are never counted
  and its user gets an empty answer. _(NFR-002, ADR-011)_
- Notes: replace the last sentence with: "Shape: `GET /api/v1/goals/counts`, no parameters,
  `{ items: [{ projectId, goalCount }] }` for every Project of the Workspace with at least one Goal,
  no cursor (clarification C1, C2)."
