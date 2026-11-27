---
artifact_type: clarification
story: US-02-04-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-27T11:05:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-02/US-02-04-api/story.md, version: 2 }
---

# US-02-04-api — Clarification

## Questions

### Q1 [errors] — Archived refusal: code and precedence over `stale_write` — blocking

- **Status:** answered
- **Question:** What is the code for an edit of an Archived Project, and which answer wins when the
  `version` is also stale (archive increments `version`, ADR-012)?
- **Why it matters:** AC-3/AC-4 tests, OpenAPI codes, the web conflict message (UF-03 step 6).
- **Recommended:** `409 project_archived`, no `fieldErrors`, no copy of the state. Conditional
  write `WHERE id AND version AND archived_at IS NULL`; on zero rows re-read in the same Unit of
  Work: Archived → `project_archived` whatever the `version`, else `stale_write`.
- **Answer:** "project_archived wins (Recommended)"
- **Decision:** `409 project_archived` (no `fieldErrors`), and it wins over `stale_write`; zero
  rows → re-read in the same Unit of Work decides between them (D-02-17).

### Q2 [validation] — Full body or partial PATCH — blocking

- **Status:** answered
- **Question:** Must every field be sent? In a partial PATCH an absent `description` means
  "unchanged", which contradicts D-02-07 (absent → `NULL`, same rule for Create and Edit).
- **Why it matters:** DTO required fields, meaning of absent `description`, vectors and tests.
- **Recommended:** Full body: `name`, `priority`, `version` required; `description` optional as on
  Create (absent, `null`, blank → `NULL`).
- **Answer:** "Full body (Recommended)"
- **Decision:** Full body: `name`, `priority`, `version` required; `description` optional exactly as on Create (absent, `null`, blank → `NULL`, D-02-07).

### Q3 [response] — Method, path, operationId

- **Status:** answered
- **Question:** Epic §8 proposes `PATCH /api/v1/projects/:id`; §13.3 leaves the names open.
- **Why it matters:** The generated client name US-02-04-web calls.
- **Recommended:** `PATCH /api/v1/projects/:id`, `operationId: 'updateProject'`, `200`
  `ProjectResponseDto`; errors `400`, `401`, `403`, `404`, `409` (`project_name_taken`,
  `stale_write`, Q1's code) with `ApiErrorBody`.
- **Answer:** "PATCH, updateProject (Recommended)"
- **Decision:** `PATCH /api/v1/projects/:id`, `operationId: updateProject`, `200 ProjectResponseDto`; errors `400`, `401`, `403`, `404`, `409` (`project_name_taken`, `stale_write`, `project_archived`) with `ApiErrorBody`.

### Q4 [concurrency] — An unchanged save

- **Status:** answered
- **Question:** If every value equals the stored one and `version` is current, does the save
  succeed and increment `version`?
- **Why it matters:** One test case; whether the web can rely on every successful save bumping
  `version`.
- **Recommended:** Yes — ADR-012's conditional write does not compare values.
- **Answer:** "Succeeds, version +1 (Recommended)"
- **Decision:** An unchanged save with a current `version` succeeds and increments `version`; no value comparison.

### Q5 [validation] — Upper bound on `version`

- **Status:** answered
- **Question:** ADR-012 says only "integer ≥ 1"; the column is int4, so a larger value would be a
  PostgreSQL error → `500`.
- **Why it matters:** Untrusted input must not cause a `500` (AGENTS.md §5).
- **Recommended:** `@Max(2147483647)` → `400 validation_failed`, `fieldErrors.version: ['max']`.
- **Answer:** "@Max(2147483647) (Recommended)"
- **Decision:** `version` is an integer 1…2147483647; above → `400 validation_failed`,
  `fieldErrors.version: ['max']`; promoted with the ADR-012 pattern at acceptance.

## Decisions

- D-02-17 (Q1): `409 project_archived`, no `fieldErrors`; wins over `stale_write`. Conditional
  write `WHERE id AND version AND archived_at IS NULL`; zero rows → re-read in the same Unit of
  Work decides `project_archived` vs `stale_write` — recorded in the epic's decisions.md.
- C1 (Q2): Full body — `name`, `priority`, `version` required; `description` optional, absent /
  `null` / blank → `NULL` (D-02-07). Same field DTO rules as Create, shared, not forked.
- C2 (Q3): `PATCH /api/v1/projects/:id`, `operationId: updateProject`, `200 ProjectResponseDto`.
- C3 (Q4): An unchanged save with a current `version` succeeds and increments `version`.
- C4 (Q5): `version` integer 1…2147483647 (`is_int`, `min`, `max`).

## Assumptions

- None.

## Out of scope

- Priority history, recommendations, Weekly Plan versions (EPIC-06; D-02-03, D-02-04).
- Archive / Restore (US-02-05-api); the edit form (US-02-04-web).
- A `projects` module contract for other modules (EPIC-03, R13).

## Needs an ADR

- None.

## Spec checklist

- Endpoint `PATCH /api/v1/projects/:id`, `operationId: updateProject`, `SessionGuard`; `:id` via
  `ProjectIdParamDto`.
- Request DTO: `name`, `description`, `priority` with Create's validators (shared), `version`
  1…2147483647; `forbidNonWhitelisted` for `workspaceId`, `id`, `status`; error codes per field.
- Order of checks: `401` → `400` → in one Unit of Work `CallerWorkspace.of`, `findById`,
  `assertWorkspaceResource` (`404` / `403` + warn) → conditional write → zero rows → re-read →
  `409 project_archived` or `409 stale_write`.
- Conditional `UPDATE … SET name, name_key, description, priority, updated_at, version = version + 1
  WHERE id AND version AND archived_at IS NULL`; P2002 on `(workspace_id, name_key)` →
  `409 project_name_taken` + `fieldErrors.name` (Archived rows, concurrency, own-key rename).
- Response `200` D-02-10 shape; `id`, `createdAt` unchanged, `version` +1.
- OpenAPI responses and codes; regenerated `packages/api-client`; OpenAPI drift test.
- Tests: shared `storedNameVectors` / `descriptionVectors` on the Edit DTO; integration for the
  conditional write, stale, archived precedence, name race; e2e for `401`/`403`/`404`, foreign
  Project unchanged (ADR-011 Tests); only the Project row changes.
- Promotion at acceptance: api-patterns §4 ADR-012 row → topic section (conditional write,
  `stale_write`, archived re-read, `version` bound).

## Story changes

- AC-1: add "an edit whose values equal the stored ones also succeeds and increments `version`";
  "the request carries every field (`name`, `priority`, `version`; `description` optional as on
  Create)".
- AC-4 changed to: Given an Archived Project, when I send an edit with any `version`, then the
  answer is `409 project_archived` and nothing changes, whatever the client showed; it wins over
  `stale_write`.
- AC-3: add "a `version` that is not an integer 1…2147483647 is `400 validation_failed`".
- Notes: endpoint `PATCH /api/v1/projects/:id`, `operationId: updateProject` (replaces "Endpoint
  shape at SPECIFICATION").
