---
artifact_type: specification
story: US-03-06-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T19:10:00Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-03/US-03-06-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-06-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-06-api/clarification.md, version: 1 }
risk: normal
---

# US-03-06-api — Edit a Goal

## Summary

`PATCH /api/v1/goals/:id` in the `goals` module replaces a Goal's Name, Description, Priority and Deadline under optimistic concurrency. It works for an Active or Completed Goal that is not archived and whose Project is not archived, in the caller's Workspace. It answers with the D-03-17 Goal details shape. Project, status, archive flag and progress never change here.

## Acceptance criteria

- **AC-1** Given my Active or Completed, non-archived Goal in an Active Project and the `version` I read, when I send a valid `name`, `priority`, `version` and optional `description`/`deadline`, then `200` with the Goal details, `version` + 1 (also when the values are unchanged), and `projectId`, `status`, `archived`, `progress`, `createdAt` unchanged. An absent or `null` `description`/`deadline` is stored as `NULL`. _(GOAL-AC-20, FR-018, BR-010, ADR-012)_
- **AC-2** Given a body with any key beyond `name`, `description`, `priority`, `deadline`, `version` (`projectId`, `status`, `progress`, `archived`, …), then `400 validation_failed` with `fieldErrors.<key>: ['whitelist_validation']`, and nothing changes. A missing or out-of-range `version` (not an integer 1–2147483647) is `400` on `version`. _(GOAL-AC-09, GOAL-AC-21, ADR-008, ADR-012)_
- **AC-3** Given the four fields, then they follow the rules of US-03-01-api AC-2 (same decorators, same shared vector sets): Name stored per ADR-015 (2–100 UTF-16 units after normalization), Description per D-03-06, Priority `P1|P2|P3`, Deadline per D-03-16. A Name whose key equals another Goal's key in the same Project is `409 goal_name_taken` with `fieldErrors.name`, decided by the unique index, not a pre-check. A change of case or apostrophe of the Goal's own Name succeeds. _(BR-008, BR-007 D29, GOAL-AC-11, GOAL-AC-41, ADR-015, D-03-06, D-03-16)_
- **AC-4** Given the Goal's Project is archived, then `409 project_archived`; given the Goal is archived, `409 goal_archived`; given an older `version`, `409 stale_write`. When several apply, `project_archived` wins over `goal_archived`, both win over `stale_write`, whatever the `version` (D-03-25). Nothing changes. _(GOAL-AC-29, GOAL-AC-40, BR-011, §2.3 item 3, §2.4, NFR-003, D-03-25)_
- **AC-5** Given the Project is archived by a concurrent request, then the edit never commits under it: it reads the Project `FOR SHARE` in its transaction, so it either commits before the Archive or is refused with `project_archived`. _(BR-011, GOAL-AC-40, NFR-003, D-03-14, C1)_
- **AC-6** Given a Goal of another Workspace, then `403 forbidden` (no detail); an unknown ID `404 goal_not_found`; no valid session `401`. A non-UUID `:id` is `400 validation_failed`. These are answered before any state check or write. _(GOAL-AC-39, NFR-002, ADR-011, ADR-005)_
- **AC-7** Given a repeated edit whose first attempt was applied, then `409 stale_write`; nothing is applied twice. _(ADR-016 §1, NFR-003 D30)_

## Out of scope

- Moving a Goal between Projects (epic §1.2); changing status, archive flag or progress.
- Goal lifecycle history (only Complete, Reopen, Archive, Restore are recorded: US-03-07/08); Weekly Focus plan versions (EPIC-06; §2.4 Priority and saved plans, nothing to do before then).
- Locking reads for the other later Goal mutations (decided at their own CLARIFICATION, D-03-14); the `module-map.md` line for the new lock method (at acceptance).
- The web Edit page (US-03-06-web). No new shared vector set (D-03-06, D-03-16: `storedNameVectors`, `descriptionVectors`, `deadlineVectors` already exist).

## Design — api

| Section        | Content                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoint       | `PATCH /api/v1/goals/:id`, `operationId: updateGoal`, `SessionGuard`, `200`. `:id` via `GoalIdParamDto` (UUID). Added to `GoalsController`; `@ApiResponse` with `ApiError` for 400, 401, 403, 404, 409 (codes below).                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Request DTO    | `UpdateGoalRequestDto`: `name` (string, `normalizeName`, `NoControlCharacters`, `MinUtf16Length(2)`, `MaxUtf16Length(100)`), `description?` (string or null, `trimToNull`, `NoControlCharactersExceptTabAndLineBreaks`, `MaxUtf16Length(1000)`), `priority` (`IsIn(PRIORITIES)`), `deadline?` (string or null, `IsCalendarDate`), `version` (`@IsInt @Min(1) @Max(2147483647)`, required). Field decorators are shared with `CreateGoalRequestDto`, not copied (it carries `projectId`, so it cannot be extended as is); the plan picks the mechanism. Global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`) rejects other keys. |
| Response DTO   | `GoalDetailsResponseDto` (D-03-17): `{ id, projectId, name, description\|null, priority, status, archived, progress, deadline\|null, version, createdAt, project: { id, name, archived } }`. No `name_key`. `project.archived` is `false` on success.                                                                                                                                                                                                                                                                                                                                                                                    |
| Errors         | ADR-008 format, no `message`. `400 validation_failed` (+ `fieldErrors`), `401 session_invalid`/`session_expired`, `403 forbidden`, `404 goal_not_found`, `409 project_archived`, `409 goal_archived`, `409 stale_write` (no `fieldErrors`), `409 goal_name_taken` (+ `fieldErrors.name`). New domain errors in `goals/domain/errors.ts`: `GoalArchivedError`, `GoalStaleWriteError`; `GoalProjectArchivedError` and `GoalNameTakenError` reused; controller maps each.                                                                                                                                                                   |
| Authorization  | Any signed-in user for their own Workspace's Goal (no Workspace ID from the client, ADR-011). Load by ID, then `assertWorkspaceResource('goal')`: no row 404, foreign 403, before any check or write.                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Domain rules   | Owned by `goals`. BR-010: Active and Completed editable; BR-011: archived Project blocks; §2.3 item 3: archived Goal blocks; BR-008/ADR-015: name uniqueness per Project incl. archived Goals; ADR-012: any successful write increments `version`.                                                                                                                                                                                                                                                                                                                                                                                       |
| Persistence    | No schema change or migration. `GoalRepository` gets an update method (port in `application/`, adapter in `PrismaGoalRepository`): one conditional raw `UPDATE … SET name, name_key, description, priority, deadline, updated_at = now(), version = version + 1 WHERE id AND version AND the Goal is not archived` returning the row, `deadline` kept as `YYYY-MM-DD` string; `name_key` from `nameKey(name)`; unique violation on `goals_project_id_name_key_key` maps to `GoalNameTakenError`. Zero rows returns null.                                                                                                                 |
| Side effects   | None (no outbox event, no email, no history row: epic §7).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Shared vectors | None new: the existing `storedNameVectors`, `descriptionVectors`, `deadlineVectors` are asserted against `UpdateGoalRequestDto` in a DTO spec, as US-03-01-api does for Create (ADR-004).                                                                                                                                                                                                                                                                                                                                                                                                                                                |

### Use case `UpdateGoal` (module `goals`, one Unit of Work, one transaction)

Order (D-03-25, C1):

1. Resolve the caller's Workspace; load the Goal by ID; `assertWorkspaceResource('goal')` → 404 / 403.
2. Lock the Goal's Project `FOR SHARE` through the `projects` contract (`ProjectReferences`; generalize `lockForNewChild` or add a sibling, the plan names it; no import of `projects` internals). Project archived → `GoalProjectArchivedError`.
3. The Goal is archived → `GoalArchivedError` (both archived checks are answered whatever the `version`).
4. Conditional write `WHERE id AND version` (and not archived). Unique violation → `GoalNameTakenError`. Zero rows → re-read the Goal: archived (archived by a concurrent request after step 3) → `GoalArchivedError`, otherwise `GoalStaleWriteError`.
5. Return the updated Goal with the Project summary (`archived: false`, name read in the same transaction) as `GoalDetailsView`.

No Name pre-check; a stale write matches no row, so the unique index cannot fire for it (R6).

## Tests (for the plan's AC → test matrix)

- Unit (`update-goal.spec.ts`): order for each combination of D-03-25 (project+goal archived, project only, goal only, stale only, none); 404/403 before state checks; Completed Goal edits; `nameKey` passed to the port.
- DTO spec: the three shared vector sets accept/reject; `version` bounds; unknown keys → `whitelist_validation`.
- Integration: adapter update (version + 1, `updated_at` set, `deadline` string, `NULL` clearing, own-name case/apostrophe change, duplicate in same Project → name taken, same name in another Project allowed, archived Goal's name reserved); race: edit vs concurrent Archive Project (precedent `create-goal.archive-race.int-spec.ts`) proves AC-5.
- E2E (`goals-update.e2e-spec.ts`, precedent `projects-update.e2e-spec.ts`, fixtures `goals-get.e2e-spec.ts`): 200 (Active and Completed), 400 (whitelist keys, field vectors, `version`), 409 each code incl. combinations, 403 other Workspace, 404, 401, repeated edit `stale_write`; status/progress/archive/Project unchanged after 200.
- OpenAPI/generated client consistency check for `updateGoal` (AGENTS.md §6).

## Open points

- The name of the generalized Project lock method and its `module-map.md` line: plan (C1); the line is promoted at acceptance.
- Whether the "not archived" guard sits in the `UPDATE` itself or only in the re-read is the plan's choice; the observable codes above are fixed.
