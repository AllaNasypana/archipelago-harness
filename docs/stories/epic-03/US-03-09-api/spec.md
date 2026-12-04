---
artifact_type: specification
story: US-03-09-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-04T08:20:00Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-03/US-03-09-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-09-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-09-api/clarification.md, version: 1 }
risk: normal
---

# US-03-09-api — Count the Goals of each Project

## Summary

A signed-in user can read, in one call, how many Goals each Project of their Workspace has. Every
Goal counts, whatever its status or archive flag. The Projects List (US-03-09-web) joins the answer
by `projectId` and shows `0` for a Project that is absent; `projects` never calls `goals` (D-03-04).

## Acceptance criteria

- **AC-1** Given a Workspace whose Project holds Active, Completed and archived Goals (archived
  Active and archived Completed included), when the counts are read, then `items` has one entry for
  that Project whose `goalCount` is the number of all its Goals. The Project's own archive state
  does not change the count. _(FR-013, PRJ-BR-012, PRJ-AC-012, EPIC-02 §7 and §8, BR-010, C1)_
- **AC-2** Given a Project without Goals, when the counts are read, then it has no entry (its count
  is 0). _(FR-013, C1)_
- **AC-3** Given Goals of another Workspace, when I read the counts, then they are never counted
  and never listed; a user whose Workspace has no Goals gets `200` with `items: []`, never `403`.
  _(NFR-002, GOAL-AC-39, ADR-011 Lists, Tests)_
- **AC-4** Given no valid session, when the counts are read, then the answer is `401`
  (`session_invalid`, or `session_expired` past the absolute or idle limit), in the ADR-008 error
  format. _(NFR-002, pattern 08)_
- **AC-5** Given the path `/api/v1/goals/counts`, when it is requested, then the counts answer, not
  `400` from `GET /goals/:id` (UUID check); the OpenAPI document describes the operation and the
  generated file has no drift. _(AGENTS.md §3.11, C1)_

## Out of scope

- Counts by status or archive state; Project names or any Project data; no call to `projects`
  (clarification Out of scope).
- The join with the Projects list and the `0` fallback (US-03-09-web).
- New index, table or migration (R5): one group-by over the Workspace's Goals suffices at MVP scale
  (NFR-009, epic §7 leaves indexes to engineering).
- Filters, `limit`, `cursor` (C1, C2).

## Design — api

### Endpoints

| Method | Path                   | Auth                               | Success | operationId  |
| ------ | ---------------------- | ---------------------------------- | ------- | ------------ |
| GET    | `/api/v1/goals/counts` | `SessionGuard`, `@ApiBearerAuth()` | 200     | `countGoals` |

Declared in `GoalsController` before `@Get(':id')`, tag `goals`. No path, query or body parameters;
the Workspace comes from `principal.userId` (ADR-011 Resolution).

### Request DTO

None. The route takes no input, so there is nothing to validate and no shared vectors.

### Response DTO

`GoalCountsResponseDto` (new, `presentation/goal-counts.response.dto.ts`), with `static from(counts)`.

| Field               | Type          | Rules                                                                         |
| ------------------- | ------------- | ----------------------------------------------------------------------------- |
| `items`             | array of item | `ProjectGoalCountResponseDto`; may be empty                                   |
| `items[].projectId` | string (uuid) | `@ApiProperty({ format: 'uuid' })`                                            |
| `items[].goalCount` | integer       | `@ApiProperty({ type: Number, minimum: 1 })`; counts all Goals of the Project |

No `nextCursor`, `limit` or `cursor`: ADR-013 governs lists of resources (`Page<T>`, `pageOf`); this
is an aggregate read model keyed by Project and bounded by the Workspace's Projects, so no codec,
validator or paging loop is added (C2, assumption A1, challengeable at SPEC_REVIEW; the fallback is
the full envelope of context Q2). Item order: `projectId` ascending (deterministic, unique key).

### Errors

| Status | Code                                  | When                                                 |
| ------ | ------------------------------------- | ---------------------------------------------------- |
| 401    | `session_invalid` / `session_expired` | no or unusable session (`SessionGuard`; no new code) |

`@ApiUnauthorizedResponse({ type: ApiErrorBody, description })` as on the other Goals operations. No
`400`, `403` or `404`: no input, no reference, and a foreign Workspace's data is never visible
(C3, ADR-011 Lists).

### Authorization

Any signed-in user, for their own Workspace only. The repository query filters `workspace_id`; the
caller's Workspace is resolved by `CallerWorkspace.of(userId, tx)` inside the Unit of Work. An
outsider cannot address another Workspace, so there is no `403` path.

### Domain rules

- Owner: module `goals`, read only; no domain entity, no state change. A Goal counts once, whatever
  `status` (BR-010) or `archived_at`; the Project's state is not consulted (R1).
- Use case `CountGoalsByProject` (`application/count-goals-by-project.ts`), signature
  `execute(command: { userId: string }): Promise<ProjectGoalCount[]>`; deps `UnitOfWork`,
  `CallerWorkspace`, `GoalRepository`. No `ProjectReferences` call (C3): a Project with no Goal is
  invisible to `goals`, hence absent.
- `ProjectGoalCount = { projectId: string; goalCount: number }`, exported from
  `goal-repository.ts` beside the other views.

### Persistence

No schema change, no migration. Port method in `GoalRepository`:
`countByProject(workspaceId: string, tx: TransactionContext): Promise<ProjectGoalCount[]>`.
`PrismaGoalRepository` implements it with `$queryRaw` (`Prisma.sql`, as `list`):
`SELECT project_id::text AS project_id, COUNT(*)::int AS goal_count FROM app.goals WHERE workspace_id = $1::uuid GROUP BY project_id ORDER BY project_id`.
Cast `COUNT` to `int` (the driver returns `bigint` otherwise); no archive or status predicate. Sort
by `project_id` as `uuid` (the controller maps rows in order).

### Wiring

`GoalsModule`: `provide(CountGoalsByProject, [UnitOfWork, CallerWorkspace, GoalRepository])`;
controller constructor gains `countGoalsUseCase`. Regenerate OpenAPI
(`pnpm --filter @archipelago/api openapi:generate`) and commit the result; the web client is
regenerated by US-03-09-web, not here.

### Side effects

None (read only; no outbox, no email).

### Shared vectors

None: no validated input, nothing a web form mirrors.

## Tests (by level, pattern 03; the plan owns the matrix)

| Level       | Subject                                                                                                                                                                                                                                                                                | ACs              |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| Unit        | `CountGoalsByProject` with fakes: resolves Workspace through `CallerWorkspace`, passes `workspaceId`, returns the repository rows, `[]` when none                                                                                                                                      | AC-1, AC-2, AC-3 |
| Integration | `PrismaGoalRepository.countByProject`: Active, Completed, archived Active and archived Completed all counted; a Project of Goals under an archived Project counted; Project without Goals absent; another Workspace's Goals not counted; ordered by `projectId`                        | AC-1, AC-2, AC-3 |
| e2e         | `GET /api/v1/goals/counts`: `200` body shape and counts; second user gets `items: []`; no token, bad token and expired session `401`; route not taken by `:id`; document check in `openapi.e2e-spec.ts` (`countGoals`, `200` `GoalCountsResponseDto`, `401` `ApiError`, no parameters) | AC-1 – AC-5      |

## Open points

- A1 (ADR-013 not applied to this aggregate) is the one assumption a reviewer may overturn; the
  alternative costs a keyset on `project_id`, `limit` and `cursor` and a web loop.
- The count is a read at one transaction snapshot; a Goal created meanwhile appears on the next read
  (R8, no lock).
