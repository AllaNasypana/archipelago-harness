---
artifact_type: specification
story: US-04-08-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-10T20:40:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-04/US-04-08-api/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-08-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-api/clarification.md, version: 1 }
---

# US-04-08-api — Delete a Contribution

## Summary

A signed-in user hard-deletes one of their Contributions with `DELETE /api/v1/contributions/:id`.
The use case mirrors `UpdateContribution`: load by ID and check the Workspace, run the existing
`ContributionGate` for the week of the stored date, then delete conditional on that stored date.
Nothing else is written; totals are computed on read.

## Acceptance criteria

- **AC-1** Given my Contribution in an open week whose Goal and Project are not archived, when I
  send `DELETE /api/v1/contributions/:id` (no body, no `version`), then the answer is `204` with no
  body, the row is gone, and `GET /contributions` and `GET /contributions/total` no longer include
  it; a Completed Goal does not block it. _(FR-025, CON-AC-30, BR-014 D24, D-04-03, D-04-31, C1)_
- **AC-2** Given the week of its date is finalized, or its Project or Goal is archived, then the
  answer is `409 week_finalized`, `409 project_archived` or `409 goal_archived`, checked in that
  order, and the row stays. A restored entity never unlocks a finalized week. _(BR-015, BR-009,
  BR-011, CON-AC-18, CON-AC-26, CON-AC-28, D-04-20, D-04-31)_
- **AC-3** Given the Contribution is already gone (a repeated or concurrent delete), then the answer
  is `404 contribution_not_found`; given an Edit moved it to another date after it was read, then
  the answer is `409 stale_write` and the row stays. Nothing else changes. _(ADR-016 §5, NFR-003,
  D-04-30, D-04-31)_
- **AC-4** Given a Contribution of another Workspace the answer is `403 forbidden` and the row
  stays; given no valid session, `401`; a `:id` that is not a UUID is `400 validation_failed`. The
  week lock and the Goal check run in the delete's transaction, so a concurrent finalization or
  archive cannot slip between check and delete. _(NFR-002, ADR-005, ADR-011, ADR-014, CON-AC-40,
  CON-AC-41, D-04-10)_

## Out of scope

- Goal/Project transitions and Contributions leaving each other unchanged (US-04-17-api, D-04-12 item 5).
- Progress, Goal `version` and Progress Events untouched (EPIC-05, CON-AC-31, D-04-10).
- Confirmation dialog text (FR-025, BRD §6): web, US-04-08-web.
- Soft delete or tombstone; a late Create repeat with the same `requestId` creates a new row (ADR-016 §3).
- Any stored aggregate: none exists, so nothing is recalculated (CON-AC-30 holds by computing on read).
- Finalize action itself (EPIC-08); no new log line (NFR-004).

## Design — api

### Endpoints

| Method | Path                        | Auth           | Success                                           |
| ------ | --------------------------- | -------------- | ------------------------------------------------- |
| DELETE | `/api/v1/contributions/:id` | `SessionGuard` | `204`, no body; `operationId: deleteContribution` |

Added to `ContributionsController` with `@HttpCode(204)`, `@ApiBearerAuth`, the `ApiError` responses
below, and `@Param() ContributionIdParamDto` (existing, UUID `id`, ADR-005).

### Request DTO

None: no body, no `version`, no query (D-04-03, ADR-012). Reuse `ContributionIdParamDto`.

### Response DTO

None (`204`).

### Errors

ADR-008 format via the existing `toApiError`; no new mapping code.

| Status | Code                                  | When                                                                                                   |
| ------ | ------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 400    | `validation_failed`                   | `:id` not a UUID                                                                                       |
| 401    | `session_invalid` / `session_expired` | no valid session (`SessionGuard`)                                                                      |
| 403    | `forbidden`                           | Contribution of another Workspace (before any lock)                                                    |
| 404    | `contribution_not_found`              | unknown ID; a repeated or concurrent delete (conditional write matched nothing, re-read finds nothing) |
| 409    | `week_finalized`                      | week of the stored date finalized                                                                      |
| 409    | `project_archived`                    | Goal's Project archived                                                                                |
| 409    | `goal_archived`                       | Goal archived                                                                                          |
| 409    | `stale_write`                         | conditional delete matched nothing and the row is still there (date moved)                             |

Order (D-04-31): `400` → `404`/`403` → `409 week_finalized` → `project_archived` → `goal_archived`
→ conditional delete: `404` or `409 stale_write`. No `422`, no `goal_completed`.

### Authorization

`SessionGuard`; Workspace from `CallerWorkspace.of(userId, tx)`. Load by ID unlocked, then
`assertWorkspaceResource({ resourceType: 'contribution', … })`: no row `404`, another Workspace
`403` with no detail (ADR-011); the `403` warn log comes from the helper. The foreign row's week is
never locked, so it is never revealed.

### Domain rules

Owner: `contributions` (module map). Rules enforced: BR-015 / CON-AC-18 (finalized week), BR-009 and
BR-011 (archived Project or Goal) through the gate, BR-014 D24 (a Completed Goal does not block;
`goalState: 'existing'` → `lockForExisting`, no Completed or date check).

Use case `DeleteContribution` in `application/delete-contribution.ts`, wired in
`contributions.module.ts` beside `UpdateContribution`:

`execute(command: { userId: string; contributionId: string }): Promise<void>`, in `unitOfWork.run`:

1. `callerWorkspace.of` → `findById` → `assertWorkspaceResource` (as Update).
2. `gate.run({ caller, goalId, date: null, weekDates: [stored.date], goalState: 'existing' }, write, tx)`.
   Locks one week (ADR-014), then Project and Goal rows, before the write.
3. `write`: `contributions.delete({ id, workspaceId, expectedDate: stored.date }, tx)`. When it
   returns `false`, re-read with `findById` in the same transaction: gone →
   `WorkspaceResourceNotFoundError('contribution')`; present → `StaleContributionWriteError`.
   No retry, no gate re-run for another week (pattern 01).

An Edit that changes only duration or note in the same week does not block the Delete (no `version`).

### Persistence

No Prisma model, migration or index change. `ContributionRepository` gains
`delete(input: { id; workspaceId; expectedDate }, tx): Promise<boolean>` (`true` when one row was
removed): `DELETE … WHERE id AND workspace_id AND date = expectedDate` in
`prisma-contribution-repository.ts`, same raw-SQL style and date handling as `update`. Hard delete,
no tombstone.

### Side effects

None (no outbox, no email, no log line).

### Shared vectors

None: no validation rule a web form mirrors (the `:id` UUID check is not a form field).

### OpenAPI and client

`@ApiNoContentResponse`, `ApiBadRequestResponse`, `ApiUnauthorizedResponse`, `ApiForbiddenResponse`
(`forbidden`), `ApiNotFoundResponse` (`contribution_not_found`), `ApiConflictResponse`
(`week_finalized`, `project_archived`, `goal_archived`, `stale_write`), all `ApiErrorBody`.
Regenerate `packages/api-client` (`openapi.json`, `openapi-ts`) after the endpoint exists; never edit it
by hand.

### Tests the plan must cover

Per pattern 03; finalized week seeded via `finalized_at` (D-04-10).

| Level | What                                                                                                                                                                                                         | AC       |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| unit  | `DeleteContribution`: happy path; foreign Workspace `403`; unknown ID `404`; gate refusals propagate and no delete; zero rows → `404` / `stale_write`                                                        | 1–4      |
| int   | repository `delete`: removes only the row matching id + Workspace + date; wrong date or Workspace removes nothing                                                                                            | 1, 3, 4  |
| int   | each refusal against the DB in order (`week_finalized`, `project_archived`, `goal_archived`, both archived → `project_archived`); Completed Goal deletes; row stays on refusal                               | 1, 2     |
| race  | finalization waits for a running delete, later delete sees `week_finalized` (CON-AC-41); delete racing an Edit that moves the date → `stale_write`, row stays; two concurrent deletes → one `204`, one `404` | 3, 4     |
| e2e   | `204` then list and total exclude it; repeat `404`; foreign `403` (and row stays); no session `401`; non-UUID `400`; finalized `409`                                                                         | 1–4      |
| e2e   | `openapi.e2e-spec.ts`: a `deleteContribution` case (path, `204`, error codes)                                                                                                                                | contract |

## Open points

- `spec` keeps risk `normal` (D-04-12 item 4): the cross-module transaction is the one built in Create; no `high_when` rule applies.
- US-04-08-web maps `404` as "already deleted" (ADR-016 §5, epic §11) and `stale_write` as list reload (D-04-31); not decided here.
