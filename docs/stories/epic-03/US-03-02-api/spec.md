---
artifact_type: specification
story: US-03-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T11:45:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-03/US-03-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-02-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-02-api/clarification.md, version: 1 }
---

# US-03-02-api — Get a Goal by ID

## Summary

A signed-in user reads one Goal of their Workspace by ID. The answer is the D-03-15 Goal plus the
nested `project { id, name, archived }` (D-03-17), for every Goal state, so Goal Details can show
what is allowed. The read changes and locks nothing. No delete operation exists for Goals.

## Acceptance criteria

- **AC-1** Given my Goal, when I `GET /api/v1/goals/{id}`, then `200` with the D-03-15 fields
  (`id`, `projectId`, `name`, `description`, `priority`, `status`, `archived`, `progress`,
  `deadline`, `version`, `createdAt`) and `project: { id, name, archived }`, where `project.id`
  equals `projectId` and `name` is the Project's stored name. _(FR-016, BR-010, ADR-012 Read,
  D-03-15, D-03-17, ADR-005, ADR-006)_
- **AC-2** Given an Active Goal seeded at `progress` 100 and never completed, then `status` is
  `active`; a Completed Goal reports `completed`; the read never derives `status` from `progress`.
  _(GOAL-AC-22, BR-010, §2.2 items 3-4)_
- **AC-3** Given an Archived Goal, or a Goal under an Archived Project, then `200`; the Goal's own
  `status` and `archived` are as stored and `project.archived` reports the Project alone (a Goal
  under an Archived Project with its own `archived: false` answers `archived: false`,
  `project.archived: true`). _(BR-010, BR-011, §2.3 item 1, §2.4, PRJ-AC-025)_
- **AC-4** Given a Goal ID of another Workspace, then `403 forbidden` with no detail about the Goal
  and one `warn` log (`userId`, `goal`, ID); given an unknown ID, then `404 goal_not_found`; given a
  malformed ID, then `400 validation_failed` with `fieldErrors.id`; given no valid session, then
  `401`. A rejected read changes nothing. _(GOAL-AC-39, NFR-002, ADR-011, ADR-005, ADR-008)_
- **AC-5** Given any Goal ID, then `DELETE /api/v1/goals/{id}` answers `404 route_not_found` and
  the OpenAPI document has no `delete` operation under `/goals`. _(GOAL-AC-37, §2.3 item 12, §1.2)_

## Out of scope

- Overdue field (US-03-12-api, D-03-03); any endpoint that changes progress (EPIC-05, D-03-05):
  tests seed `progress` with SQL.
- Create's response stays the base D-03-15 shape (D-03-17). Later single-Goal endpoints (Edit,
  Archive, Restore, Complete, Reopen) adopt the details DTO in their own stories.
- Locking the Project on a read (D-03-14 is for creating children and mutations).
- Web screens (Goal Details), `fieldErrors` mirrors or shared vectors: the request has no body.
- Updating the module map: promoted at acceptance (see Open points).

## Design — api

### Endpoints

| Method | Path                | Auth                  | Success | operationId |
| ------ | ------------------- | --------------------- | ------- | ----------- |
| GET    | `/api/v1/goals/:id` | `SessionGuard` bearer | 200     | `getGoal`   |

Handler `GoalsController.get` beside `create`; `@ApiTags('goals')`. No `DELETE`, `PUT` or `PATCH`
handler is added. The generated `packages/api-client` is regenerated, not hand-edited.

### Request DTO

`GoalIdParamDto` (`goals/presentation/goal-id.param.dto.ts`, own to `goals`): `id: string`,
`@IsUUID()` (any version, as `ProjectIdParamDto`), no normalization. Rejection →
`400 validation_failed`, `fieldErrors.id: ['is_uuid']` (R2, pattern 07).

### Response DTO

`GoalDetailsResponseDto extends GoalResponseDto` (reusable by later single-Goal endpoints), adding:

| Field     | Type                        | Notes                                        |
| --------- | --------------------------- | -------------------------------------------- |
| `project` | `GoalProjectDto` (required) | nested object, `@ApiProperty({ type: ... })` |

`GoalProjectDto`: `id` (uuid), `name` (Project's stored name), `archived` (boolean; true when the
Project is Archived). Base fields, nullability and formats are those of `GoalResponseDto` (D-03-15);
`name_key` is never returned. `GoalDetailsResponseDto.from(view: GoalDetailsView)` copies explicitly
(no spreading of unknown fields). `GoalResponseDto` is unchanged.

Application type: `GoalDetailsView = GoalView & { project: { id: string; name: string; archived: boolean } }`.

### Errors

| Status | Code                                  | When                                   | Body                          |
| ------ | ------------------------------------- | -------------------------------------- | ----------------------------- |
| 400    | `validation_failed`                   | `id` is not a UUID                     | `fieldErrors.id: ['is_uuid']` |
| 401    | `session_invalid` / `session_expired` | no or invalid session (`SessionGuard`) | `ApiError`                    |
| 403    | `forbidden`                           | the Goal belongs to another Workspace  | `ApiError`, no resource data  |
| 404    | `goal_not_found`                      | no Goal with this ID                   | `ApiError`                    |
| 404    | `route_not_found`                     | `DELETE /goals/:id` (no handler)       | existing fallback             |

The controller maps `WorkspaceResourceNotFoundError` → `404 goal_not_found` and
`WorkspaceAccessDeniedError` → `403 forbidden`. Every error response is declared with
`ApiErrorBody` in OpenAPI (ADR-008). `404` is not logged; the `403` is logged once by the helper
(ADR-011 Logging).

### Authorization

Any authenticated user may call; the Workspace comes from `principal.userId` through
`CallerWorkspace.of`, never from the URL, query or body (ADR-011 Resolution). A Goal of another
Workspace is `403`, an unknown ID `404`, in that load-then-check order (R1, ADR-011).
`WorkspaceResourceType` gains `'goal'` (`workspaces/contracts`, pattern 08).

### Domain rules

- The read reports stored `status` and `archived_at IS NOT NULL` as separate fields; nothing is
  derived from `progress` or from the Project (BR-010, BR-011 Glossary).
- Archived Goals and Goals of an Archived Project are readable; a read is not a mutation
  (§2.4, R4).
- `goals` owns the Goal; the Project's name and state are read through the `projects` contract
  only, never by joining `app.projects` (root §3.6, R5).

Use case `GetGoal` (`goals/application/get-goal.ts`), signature
`execute(command: { userId: string; goalId: string }): Promise<GoalDetailsView>`, built with
`provide(GetGoal, [UnitOfWork, CallerWorkspace, GoalRepository, ProjectReferences])` in
`GoalsModule`. One short `UnitOfWork.run` (pattern 01), in this order:

1. `CallerWorkspace.of(userId, tx)`.
2. `GoalRepository.findById(goalId, tx)`; `assertWorkspaceResource({ resourceType: 'goal', ... })`.
3. `ProjectReferences.summaryOf({ projectId: goal.projectId }, tx)`, no lock.
4. Return the Goal view with `project`.

No Workspace check is repeated in step 3: a Goal and its Project always share a Workspace (Create
checks it; FK).

### Persistence

No schema or migration change. `GoalRepository` gains
`findById(id: string, tx): Promise<{ workspaceId: string; goal: GoalView } | null>` (by ID only, no
Workspace or archive filter, like `ProjectRepository.findById`). `PrismaGoalRepository` implements
it with the same raw SQL projection as `create` (`to_char(deadline, 'YYYY-MM-DD')`,
`archived_at IS NOT NULL AS archived`, `progress`, `status`) and reuses `GoalRow` / `toGoalView`.

`projects` contract: `ProjectReferences` gains
`summaryOf(ref: { projectId: string }, tx): Promise<{ id: string; name: string; archived: boolean }>`,
non-locking, built on `ProjectRepository.findById` (`archived` = `status === 'archived'`). A missing
Project is an invariant breach, not a caller error: it throws a plain `Error` (answered `500
internal_error`). The method name may be refined in the plan; it stays in `contracts/`, returns a
plain read model, and exposes no Prisma type.

### Side effects

None. The read writes nothing and emits no outbox event.

### Shared vectors

None: the request carries no body or field a web form mirrors (the ID is not user-typed). The ID
param is tested directly at the API (AC-4).

## Tests required (pattern 03)

- Unit: `GetGoal` with fakes (found; not found; other Workspace; Project summary attached; the
  summary is requested for `goal.projectId`).
- e2e (`goals-get.e2e-spec.ts`): `200` for Active, Completed, Active at 100%, Archived, and under
  an Archived Project; `404`, `403` as a user of another Workspace, `400`, `401`; `DELETE` →
  `404 route_not_found`; the `warn` log on `403`.
- Integration: `PrismaGoalRepository.findById` (deadline string, archived flag, null result).
- OpenAPI drift test updated: `GET /goals/{id}` with `GoalDetailsResponseDto`, `ApiError` on
  400/401/403/404, no `delete` under `/goals`; `packages/api-client` regenerated.
- Fixture `insertGoal` extended with optional `progress`, `status`, `description`, `deadline`.

## Open points

- Module map (`docs/architecture/module-map.md` line 32): the `projects` contract line gains the
  non-locking Project summary read; promoted at HUMAN_ACCEPTANCE, not in this story.
- AC-2 cites GOAL-AC-22, which D-03-05 assigns to EPIC-05; here it binds only what the read reports
  for a seeded value (context Drift).
- Whether `summaryOf` throws a plain `Error` or a typed contract error is decided in the plan; both
  yield `500`.
