---
artifact_type: test_report
story: US-02-03-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-26T20:11:40Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-02/US-02-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-03-api/spec.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-03-api/plan.md, version: 1 }
---

# US-02-03-api — Tests

Paths are under `apps/api/`.

## Tests

| AC      | Test file                                                                              | Test name (summary)                                                                                                                     | Level |
| ------- | -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| AC-2, 3 | `src/modules/workspaces/application/workspace-resource-access.spec.ts`                 | not found + no warn; other Workspace: one warn, exact fields, no Workspace ID; same: no warn                                            | unit  |
| AC-1..3 | `src/modules/projects/application/get-project.spec.ts`                                 | view (active, archived); call order and one tx; user ID only; 404/403 errors; membership                                                | unit  |
| AC-4    | `src/modules/projects/presentation/project-id.param.dto.spec.ts`                       | 4 reject vectors `{ id: ['is_uuid'] }`; v4, v7, nil, uppercase accepted; extra key                                                      | unit  |
| AC-1..3 | `src/modules/projects/infrastructure/prisma-project-repository.find-by-id.int-spec.ts` | Active, Archived, null description, unknown → null, uppercase ID, foreign row found                                                     | int   |
| AC-1..3 | `src/modules/projects/application/get-project.int-spec.ts`                             | own → view; foreign → denied; unknown → not found (two real Workspaces)                                                                 | int   |
| AC-1..6 | `test/projects-get.e2e-spec.ts`                                                        | 200 exact body, archived, uppercase; 404 (v4, nil) no log; 403 + one warn, no leaks; 400 x3; 401 x2 (valid and non-UUID ID); DELETE 404 | e2e   |
| AC-6    | `test/openapi.e2e-spec.ts` (extended)                                                  | `getProject` 200/400/401/403/404, `id` path param, bearer, no `delete` on Project paths                                                 | e2e   |

The drift check of `openapi.e2e-spec.ts` is existing and green until the route exists; it turns red when the implementation adds `getProject` without regenerating (plan step 9).

## Stubs

- `src/modules/workspaces/application/workspace-resource-access.ts`: error classes, `assertWorkspaceResource` throws `not implemented`.
- `src/modules/workspaces/contracts/index.ts`: re-exports of the four names (final form).
- `src/modules/projects/application/get-project.ts`: `GetProject.execute` rejects `not implemented`.
- `src/modules/projects/presentation/project-id.param.dto.ts`: `ProjectIdParamDto { id }` without decorators.
- `src/modules/projects/application/project-repository.ts`: abstract `findById` added (final form).
- `src/modules/projects/infrastructure/prisma-project-repository.ts`: `findById` rejects `not implemented`.
- `create-project.spec.ts`, `list-projects.spec.ts`: `findById` stub (`'unused'`) on the in-file fakes; no assertion changed.
- `test/support/projects-test-module.ts`: `getProject: GetProject` on `ProjectsTestApp`.

The controller route and the `ProjectsModule` provider are not stubbed: the e2e tests fail on the missing route.

## Red run

- `pnpm exec vitest run src` (unit), exit 1: 19 failed, 1391 passed. `pnpm --filter @archipelago/api exec tsc --noEmit`: clean.
  - `workspace-resource-access.spec.ts` (3): `not implemented` thrown instead of the helper's errors / no throw.
  - `get-project.spec.ts` (7): use case rejects `not implemented`.
  - `project-id.param.dto.spec.ts` (9): the stub DTO has no rules (no `fieldErrors`, nothing rejected or whitelisted).
- `pnpm test:int`, exit 1: 9 failed, 328 passed: `findById` (6) and `GetProject` (3) reject `not implemented`.
- `pnpm test:e2e`, exit 1: 13 failed, 373 passed.
  - `projects-get.e2e-spec.ts` (12): `GET /projects/:id` answers `404 route_not_found` (expected 200/403/400/401, or `project_not_found`); the DELETE test fails on its closing read (`404` instead of `200`).
  - `openapi.e2e-spec.ts` (1): `operationId` is `undefined` (path missing).

## Test file hashes

| Test file                                                                              | SHA-256                                                          |
| -------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `src/modules/workspaces/application/workspace-resource-access.spec.ts`                 | b517ba10be03e2529b5ce03a022a9c3eaee4ea3b0822ebfc84b4485ea3a0cf87 |
| `src/modules/projects/application/get-project.spec.ts`                                 | 3ed47bc3515ec2ddb5e0661c75128d15d7a07d3cfad3348f8efd76b29855bec3 |
| `src/modules/projects/presentation/project-id.param.dto.spec.ts`                       | 340c1404f94e944915c3a3f3a07ff288b5abc82986a85f9ec2b6bcad5d5b98e3 |
| `src/modules/projects/infrastructure/prisma-project-repository.find-by-id.int-spec.ts` | b0e255df2fb33bbf6d33a7c146f0f1540ab858082d7331e1b011f85cdca0d099 |
| `src/modules/projects/application/get-project.int-spec.ts`                             | 4c7d5d27cb0818a063962b6705ce9bada6e13ae4d2c9da2f98d758574306dcaf |
| `test/projects-get.e2e-spec.ts`                                                        | 1c0e8c9be955b84d19a3192c6df1ec15353ea08f6bd980f9ab748f715a5d78ca |
| `test/openapi.e2e-spec.ts`                                                             | 8e6f1de56334fd4b2fc14e15f57d0748b92c41f0b3f00dd3af5b0b3fd9828d43 |
| `test/support/projects-test-module.ts`                                                 | ceacd44279b2e442532f6a4a137582c4f4f393f3aeb40e3672f6c64391e11e3e |
| `src/modules/projects/application/create-project.spec.ts`                              | 6e18ad947a1f0f45920c7248585950f41641f3c8f1e60a041639aa601ce00f69 |
| `src/modules/projects/application/list-projects.spec.ts`                               | 5a54c34ef142bfc3b1517ab825a8a2bdfb7a23f56b0f97b514f32f5c802263e5 |
