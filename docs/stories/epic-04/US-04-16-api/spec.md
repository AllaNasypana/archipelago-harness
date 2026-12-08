---
artifact_type: specification
story: US-04-16-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-09T08:00:00Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-04/US-04-16-api/story.md, version: 4 }
  - { path: docs/stories/epic-04/US-04-16-api/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-16-api/clarification.md, version: 1 }
risk: normal
---

# US-04-16-api — Repeat a Contribution create without a duplicate

## Summary

`POST /api/v1/contributions` learns the repeat of ADR-016 §3. A create whose `requestId` already
produced a Contribution in the caller's Workspace answers `200` with that Contribution as stored
now, before any of Create's refusals (D-04-24); the first request answers `201`. Two simultaneous
first requests give one `201`, one `200` and one row. No migration, no new endpoint, no new module.

## Acceptance criteria

- **AC-1** Given a create with a new `requestId`, then the answer is `201` as today; when the same
  request is sent again, then the answer is `200` with the same `ContributionResponseDto` body
  (the Contribution as stored now: current `version`, no `requestId`) and the table still holds
  one row. Two simultaneous first requests with one `requestId` give one `201`, one `200` and one
  row, never a `500`. _(NFR-003 D30, ADR-016 §3, ADR-012, epic §11, C1)_
- **AC-2** Given a repeat with the same `requestId` and other `date`, `durationMinutes`, `note` or
  `goalId`, then the stored Contribution is returned unchanged (`200`, no `409`, nothing
  updated); another `requestId` with the same values is `201` and a second row. _(ADR-016 §3,
  epic §11, CON-AC-08, CON-AC-24)_
- **AC-3** Given the same `requestId` used in another Workspace, then it never matches my
  Contribution: each Workspace gets its own `201` and its own row. _(NFR-002, ADR-011, ADR-016 §3)_
- **AC-4** Given a saved Contribution, when its create is repeated after its week was finalized,
  its Goal archived or Completed or its Project archived, or with values Create would refuse
  (a date in the future, a foreign, unknown or archived `goalId`), then the answer is `200` with
  the stored Contribution, not a refusal; the repeat locks no week and creates no `app.weeks` row.
  A body that fails DTO validation is still `400 validation_failed`, and no session is still
  `401`. _(D-04-24, D-04-23, NFR-003 D30, CON-AC-40)_
- **AC-5** Given the stored Contribution's Goal, `GoalReferences.refOf` returns its
  `{ goalId, projectId }` without locking and without lifecycle refusals; a Goal of another
  Workspace or an unknown one throws the `assertWorkspaceResource` errors. _(C1, NFR-002,
  ADR-011, GOAL-AC-09, CON-AC-24)_

## Out of scope

- A repeat after the row was deleted (creates a new row, ADR-016 §3 "Deleted meanwhile"): not
  testable until Delete (US-04-08-api).
- Repeats of Edit or Delete; any automatic retry by the BFF or the server (ADR-016 §6).
- A migration, a change to the `contributions` table or its index (D-04-12 item 7).
- Returning `requestId` in any response (ADR-016 §3 "Scope and visibility").
- Comparing a repeat's payload with the stored one (ADR-016 §3: first wins).
- Web handling of `200` (web stories treat `200` and `201` alike, D-04-24).

## Design — api

### Endpoints

| Method | Path                    | Auth         | Success                           |
| ------ | ----------------------- | ------------ | --------------------------------- |
| POST   | `/api/v1/contributions` | SessionGuard | `201` first request; `200` repeat |

`operationId` `createContribution` unchanged. The controller adds `@ApiOkResponse({ type:
ContributionResponseDto, description: 'A repeat: …' })` beside `@ApiCreatedResponse`, drops the
fixed `@HttpCode(201)` and sets the status per call: `@Res({ passthrough: true })` (Express,
`@nestjs/platform-express`) with `res.status(created ? 201 : 200)`. Run `openapi:generate`;
`openapi.json` and the generated client are committed (`test/openapi.e2e-spec.ts` fails on drift).

### Request DTO

Unchanged (`CreateContributionRequestDto`; `requestId` already required UUID).

### Response DTO

Unchanged: seven fields of `ContributionResponseDto`, same body for `200` and `201`.

### Errors

No new code. A repeat never raises the D-04-20/D-04-23 refusals when the row is found (AC-4).
A first request keeps every existing refusal in its D-04-23 order. Any other database error is
rethrown unchanged (`500 internal_error`).

### Authorization

Unchanged: session required; the lookup is scoped by the caller's `workspaceId` from
`CallerWorkspace.of`, so a `requestId` of another Workspace is invisible and reveals nothing
(AC-3, NFR-002). A found row is the caller's own by construction.

### Domain rules

Owned by `contributions`. Use case `CreateContribution.execute`, all in one `UnitOfWork.run`:

1. `CallerWorkspace.of(userId, tx)`.
2. `contributions.findByRequestId(workspaceId, requestId, tx)`; found → step 5 (no gate, no lock).
3. Not found → `gate.run(…)` exactly as today, but the write calls `contributions.create` that
   returns `null` when `(workspace_id, request_id)` already exists. Stored → `created: true`
   with `goal.projectId`.
4. `null` (a concurrent first request committed the row) → `findByRequestId` again in the same
   `tx` → step 5.
5. Found row → `projectId` from `GoalReferences.refOf({ goalId: row.goalId, caller }, tx)`
   (always the stored Goal, never the repeat's own `goalId`, C1) → `created: false`.

Return type becomes `{ contribution: ContributionView; created: boolean }`; `ContributionView`
unchanged. Step 4 cannot miss the row: under `READ COMMITTED` the insert waits for the other
transaction, then a new statement sees its committed row (context R3); if it misses, throw an
`Error` (never a silent create). Nothing is compared with the repeat's values (ADR-016 §3).
The repeat is a plain read: no lock on the row (A1; `request_id` is never updated).

Inter-module: `contributions` calls only `goals/contracts` (`GoalReferences`); it never reads
Goal tables (epic §11).

### Persistence

No schema change, no migration. Uses the existing unique index
`contributions_workspace_id_request_id_key`. Repository (`ContributionRepository`, implemented
in `PrismaContributionRepository`, raw SQL kept as today for `date`, ADR-006):

| Method                                                    | Behavior                                                                                                                                                                                                 |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `findByRequestId(workspaceId, requestId, tx)`             | `SELECT … WHERE workspace_id = $1 AND request_id = $2` → `StoredContribution \| null`                                                                                                                    |
| `create(input, tx)` (return `StoredContribution \| null`) | `INSERT … ON CONFLICT (workspace_id, request_id) DO NOTHING RETURNING …`; no returned row → `null`. The transaction is not aborted, so the reload in step 4 runs in the same `tx` (context R2, option 3) |

`ON CONFLICT … DO NOTHING` replaces the `P2010` detection of context R1: no error is caught, so no
error-shape matching is needed. Update the repository doc comment ("goes out unchanged").

### `goals` contract (C1)

`GoalReferences.refOf(ref: { goalId: string; caller: Caller }, tx): Promise<GoalRef>`: `goals.findById`
→ `assertWorkspaceResource({ resourceType: 'goal', … })` → `{ goalId, projectId }`. No lock, no
archive/Completed/Project check, no week/date check. `GoalRef` and `Caller` already exported via
`goals/contracts`; no new export is needed beyond the method. Like `ProjectReferences.summaryOf`
(pattern 08).

### Side effects

None (no outbox, no email).

### Shared vectors

None: no validation rule changes (`requestId` vectors exist from US-04-04-api).

## Tests (for the plan's AC → test matrix)

| AC   | Level                                | Case                                                                                                                                                                                         |
| ---- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | e2e `contributions-create`           | `201` then same body `200` with the same `id`; one row; `200` body shows the current `version` and has no `requestId`                                                                        |
| AC-1 | int `create-contribution.race`       | two simultaneous creates with one `requestId`: statuses `{201, 200}`-equivalent (`created` true/false), one row, equal `id`                                                                  |
| AC-2 | e2e                                  | repeat with other values/`goalId` → `200`, stored values unchanged; other `requestId`, same values → `201`, two rows                                                                         |
| AC-3 | e2e                                  | same `requestId` in a second Workspace → its own `201`; first Workspace's row unchanged                                                                                                      |
| AC-4 | e2e                                  | repeat after seeded finalized week; after Goal archived, Goal Completed, Project archived; with future date; with foreign and unknown `goalId` → `200`; invalid body `400`; no session `401` |
| AC-4 | unit `create-contribution.spec`      | found by lookup → gate and `create` never called; order lookup → gate → create → reload                                                                                                      |
| AC-5 | unit + int `goal-references`         | `refOf`: returns ref for an archived/Completed Goal; foreign Goal → `WorkspaceAccessDeniedError`; unknown → `WorkspaceResourceNotFoundError`; takes no lock                                  |
| AC-1 | int `prisma-contribution-repository` | replaces "…without an HTTP behaviour": `create` with a taken key returns `null`, adds no row, leaves the transaction usable; `findByRequestId` is Workspace-scoped                           |
| —    | e2e `openapi`                        | contract carries `200` for `createContribution`; generated client refreshed                                                                                                                  |

## Open points

- A concurrent second request still passes the gate before its insert conflicts; if the first
  request's commit is followed by a finalization of that week before the second passes the gate,
  the second may answer a refusal. The window is the lock wait of one request; accepted, no
  retry (ADR-016 §6).
- At HUMAN_ACCEPTANCE promote `requestId` delivered into `apps/api/docs/api-patterns.md` §4
  "Repeated mutations" (story Notes, context R12), including the `ON CONFLICT DO NOTHING` + reload
  pattern.
- Update the US-04-04-api e2e/clarification expectation "duplicate `requestId` → `500`" only in
  tests (the plan lists it); those artifacts are not edited.
