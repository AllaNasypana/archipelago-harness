---
artifact_type: test_report
story: US-03-06-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T20:00:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-06-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-06-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-06-api/plan.md, version: 1 }
---

# US-03-06-api — Tests

Paths under `apps/api/`.

## Tests

| AC | Test file | Test name (describe) | Level |
| -- | --------- | -------------------- | ----- |
| 1, 3 | `src/modules/goals/application/update-goal.spec.ts` | `UpdateGoal (AC-1, AC-3)`: Active and Completed edit with Project summary; `nameKey`, null Description/Deadline to the port; one UoW order; lock for the Goal's Project, same tx; name-taken rethrown | unit |
| 4, 7 | same | `UpdateGoal refusal order (AC-4, D-03-25)`: project+goal, project only, goal only, each with right and older `version`, never writes; stale; concurrent archive (null + re-read archived); null + Goal gone; replay is stale; lock failure rethrown | unit |
| 6 | same | `UpdateGoal authorization (AC-6)`: 404 / 403 before lock and write; no Membership | unit |
| 4, 5 | `src/modules/projects/application/project-references.spec.ts` (extended) | `ProjectReferences.lockOfChild`: archived true/false via `findForShare` in the caller tx; missing is plain `Error`; foreign 403; failure rethrown | unit |
| 2, 3 | `src/modules/goals/presentation/update-goal.request.dto.spec.ts` | `UpdateGoalRequestDto`: `storedNameVectors`, `descriptionVectors`, `deadlineVectors` (ADR-004); priority P1–P3, `P0`, absent; `version` 1, 2, 2147483647 vs absent, null, 0, -1, 2147483648, 1.5, `"1"`; unknown keys `projectId`, `status`, `progress`, `archived`, `workspaceId`, `id` → `whitelist_validation`; absent/null Description and Deadline | unit (DTO) |
| 1, 3, 4, 7 | `src/modules/goals/infrastructure/prisma-goal-repository.update.int-spec.ts` | `PrismaGoalRepository.update`: four fields + `name_key` + version + 1; `updated_at` moves; unchanged values; project/status/progress/archive untouched (Active, Completed); NULL clearing; Deadline string under two TZ; own-name case/apostrophe; duplicate in same Project; archived Goal's name reserved; same name in another Project; older version → null (no name check); archived row → null; CHECK violation rethrown | int |
| 5 | `src/modules/goals/application/update-goal.archive-race.int-spec.ts` | `UpdateGoal against a concurrent Archive Project`: (a) edit first, Archive waits then archives; (b) Archive first, edit waits, `GoalProjectArchivedError`, Goal unchanged | int |
| 1–7 | `test/goals-update.e2e-spec.ts` | `PATCH /api/v1/goals/:id`: 200 (Active, Completed, unchanged save, NULL clearing + GET agrees, siblings untouched); 400 fields, whitelist keys, `version`, non-UUID id; 409 `goal_name_taken` + `fieldErrors.name` (repeat, archived Goal's name), `project_archived`, `goal_archived`, `stale_write` (no `fieldErrors`) incl. combinations with older `version`; replay; 403 (+ warn log, no leak, archived foreign Goal), 404, 401 | e2e |
| contract | none (command) | `pnpm --filter @archipelago/api openapi:generate`: `updateGoal` in `openapi.json` and the client, no drift on a second run. Not a test file; IMPLEMENTATION runs it. Status: not met | check |

## Stubs

Only so tests compile (IMPLEMENTATION fills or replaces them):

- `src/modules/goals/application/update-goal.ts`: `UpdateGoal` with the planned constructor and `execute` signature, rejects `not implemented`.
- `src/modules/goals/presentation/update-goal.request.dto.ts`: `UpdateGoalRequestDto` with typed fields and no decorators.
- `src/modules/goals/domain/errors.ts`: `GoalArchivedError`, `GoalStaleWriteError` (final, as planned).
- `src/modules/goals/application/goal-repository.ts`: `UpdateGoalFields` (final). The abstract `update` is not added: IMPLEMENTATION adds it and an `update` stub to the existing fakes (`create-goal.spec.ts`, `get-goal.spec.ts`, `list-goals.spec.ts`).
- `src/modules/goals/infrastructure/prisma-goal-repository.ts`: `update`, rejects `not implemented`.
- `src/modules/projects/application/project-references.ts`: `lockOfChild`, rejects `not implemented`.
- `test/support/goals-test-module.ts` (test support, not a stub): adds `updateGoal`.

Not covered by a new controller test: the controller is exercised by the e2e file; the `GoalsController` PATCH route does not exist yet, so e2e fails with `404 route_not_found`.

## Red run

- `pnpm exec vitest run` (apps/api, unit): exit 1; 137 failed, all new: 19 in `update-goal.spec.ts` (`not implemented` / wrong error class), 112 in `update-goal.request.dto.spec.ts` (undecorated stub DTO: every body is rejected or lacks field rules), 6 in `project-references.spec.ts` (`lockOfChild` not implemented). 1780 existing tests pass; the 10 existing `project-references.spec.ts` tests still pass.
- `pnpm --filter @archipelago/api test:int`: exit 1; 16 failed, all new: 14 in `prisma-goal-repository.update.int-spec.ts` (`update` not implemented), 2 in `update-goal.archive-race.int-spec.ts` ((a) `lockOfChild` not implemented, (b) the edit does not wait for the Archive lock). 451 pass.
- `pnpm --filter @archipelago/api test:e2e`: exit 1; 39 failed, all in `goals-update.e2e-spec.ts`: `PATCH /goals/:id` answers `404 route_not_found` (expected 200/400/401/403/409). 545 pass.
- `pnpm typecheck` and `pnpm lint` (apps/api): exit 0. Files formatted with prettier.
- Environment: `pnpm db:up` running; `@archipelago/shared` built for the vector imports.

## Green on entry

None (first entry).

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| `apps/api/src/modules/goals/application/update-goal.spec.ts` | bad1a068e00d6fd918981288772322e3f1fda4f14f70f9effceeec31c768b092 |
| `apps/api/src/modules/goals/application/update-goal.archive-race.int-spec.ts` | ad0b677db7a2d8170f61e0bae79f03e13d604109e74d818ccce6cd28e01a0ab2 |
| `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.update.int-spec.ts` | b2fa1471aeda1277ec171cd6e8bc9009aaad3b3f57d04a90b7895d568df6317b |
| `apps/api/src/modules/goals/presentation/update-goal.request.dto.spec.ts` | 699811b67e30ac44a7ad0bc9ab898e76716f569a47f90eceba53ad1497c8dd3d |
| `apps/api/src/modules/projects/application/project-references.spec.ts` | 5c4921c9b691c804502e9e9c2d650e00d1c52fa48b911550d2c7515b66356f8a |
| `apps/api/test/goals-update.e2e-spec.ts` | 2967b5f5b08df60b9b7e73e883e46074149b9f828a3ff14d9d8e1e260943b56e |
| `apps/api/test/support/goals-test-module.ts` | 2a62681fac0468de52112969232d0a474133c505deb084320346cc30cf28b712 |
