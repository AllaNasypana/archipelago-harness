---
artifact_type: clarification
story: US-04-08-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-10T20:20:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-08-api/story.md, version: 3 }
---

# US-04-08-api — Clarification

## Questions

### Q1 [concurrency] — A Delete racing an Edit that moves the row to another week

- **Status:** answered
- **Question:** The stored row is read without a lock, then the gate locks the week of its stored
  date. An Edit can commit between the two and move the Contribution to another week, which this
  Delete has not locked (and which could be finalized meanwhile). What does Delete do then?
- **Why it matters:** an unconditional `DELETE … WHERE id` would remove a row in a week it never
  locked open (CON-AC-41, NFR-003). Decides the repository method, the codes in OpenAPI and the
  race tests; US-04-08-web must map the result.
- **Recommended:** (A) delete conditional on the stored date (`WHERE id AND workspace_id AND date =
<stored date>`, no `version`); zero rows → re-read in the same transaction: gone →
  `404 contribution_not_found`, still present (date moved) → `409 stale_write`. No automatic retry
  (pattern 01).
- **Answer:** "Conditional delete (Recommended)"
- **Decision:** Delete is conditional on the stored date (no `version`); zero rows → re-read in
  the same transaction: gone → `404 contribution_not_found`, moved → `409 stale_write`; no retry.
  Recorded as D-04-31 (binds US-04-08-web).

### Q2 [response] — Route, operation and success answer

- **Status:** answered
- **Question:** Route, operation and success answer.
- **Why it matters:** no `DELETE` route exists yet in `apps/api`; the spec, the OpenAPI test and
  the generated client name it, and US-04-08-web calls it.
- **Recommended:** `DELETE /api/v1/contributions/:id`, `operationId: 'deleteContribution'`, `204`
  with no body; errors `400`, `401`, `403 forbidden`, `404 contribution_not_found`,
  `409 week_finalized | project_archived | goal_archived | stale_write`.
- **Answer:** "Yes, 204 no body (Recommended)"
- **Decision:** `DELETE /api/v1/contributions/:id`, `operationId: 'deleteContribution'`, `204`
  with no body; error responses as recommended.

## Decisions

- C1 (Q2): `DELETE /api/v1/contributions/:id`, `deleteContribution`, `204` no body.

- D-04-31 (Q1): conditional delete on the stored date; precedence `400` → `404`/`403` →
  `409 week_finalized` → `project_archived` → `goal_archived` → zero rows: gone `404`, moved
  `409 stale_write` — recorded in the epic's decisions.md.

## Assumptions

## Out of scope

- Goal/Project lifecycle leaving Contributions unchanged and vice versa (US-04-17-api).
- Progress Events untouched (EPIC-05, D-04-10).

## Needs an ADR

- None.

## Spec checklist

- Endpoint `DELETE /api/v1/contributions/:id` (`deleteContribution`), `SessionGuard`, UUID param
  (`ContributionIdParamDto`), no body, `204`.
- Use case in `contributions`: load by ID → `assertWorkspaceResource` → `ContributionGate.run`
  (week of the stored date, `goalState: 'existing'`) → conditional delete on `id`, Workspace,
  stored `date` → zero rows: re-read → `404` or `409 stale_write`.
- New repository delete method (conditional); module wiring.
- Error responses and their order (D-04-31) in OpenAPI via `ApiError`; reuse `toApiError`.
- Tests: unit/int for each refusal; finalized week seeded (D-04-10); race int tests — finalization
  waits for a delete, a delete racing an edit that moves the date (`409 stale_write`), two
  concurrent deletes (`404`); e2e for `204`, `401`, `403`, `404` repeat; `openapi.e2e-spec.ts`
  case; regenerate `packages/api-client`.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1: add the route and answer — "when I send `DELETE /api/v1/contributions/:id` (no body, no
  `version`), then the answer is `204`, …".
- AC-2: name the codes — `409 week_finalized`, `409 project_archived`, `409 goal_archived`, in that
  order (D-04-31).
- AC-3 becomes: Given the Contribution is already gone (a repeated or concurrent delete), the
  answer is `404 contribution_not_found`; given an Edit moved it to another date after it was read,
  the answer is `409 stale_write` and it stays. Nothing else changes. _(ADR-016 §5, D-04-31,
  NFR-003)_
- `epic_refs`: add `D-04-31`. Bump `version` to 3.
