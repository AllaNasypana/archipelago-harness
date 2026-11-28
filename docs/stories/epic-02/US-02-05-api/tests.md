---
artifact_type: test_report
story: US-02-05-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-27T19:55:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-02/US-02-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-05-api/spec.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-api/plan.md, version: 1 }
---

# US-02-05-api — Tests

Paths below are relative to `apps/api/`.

## Tests

| AC      | Test file                                                                    | Test name (summary)                                                                                                       | Level |
| ------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ----- |
| 1, 3, 5 | `src/modules/projects/application/archive-project.spec.ts`                   | written view; order + `Clock` instant + one tx; null write re-read (repeat); C3 race; unknown ID; other Workspace         | unit  |
| 2, 3, 5 | `src/modules/projects/application/restore-project.spec.ts`                   | same six cases for Restore                                                                                                | unit  |
| 1-3     | `src/modules/projects/infrastructure/prisma-project-repository.archive.int-spec.ts` | archive: view, `version`+1, exact `archived_at`, other rows untouched, repeat/unknown → `null` unchanged; restore: same | int   |
| 1-3, 5  | `src/modules/projects/application/archive-project.int-spec.ts`               | round trip with `FakeClock`; repeat unchanged; two concurrent archives bump once; 403/404 (both use cases), row unchanged | int   |
| 1, 3    | `test/projects-archive.e2e-spec.ts`                                          | 200 body + `archived_at` = Clock; GET agrees, other rows unchanged; body ignored; repeat 200 unchanged                    | e2e   |
| 4       | `test/projects-archive.e2e-spec.ts`                                          | create `"  health "` / `"HEALTH"` and rename to `HEALTH` after Archive endpoint → 409 `project_name_taken` + fieldErrors  | e2e   |
| 2, 3    | `test/projects-restore.e2e-spec.ts`                                          | 200 body, `archived_at` NULL; PATCH with returned version → 200 (R7); other rows unchanged; repeat 200 unchanged          | e2e   |
| 5       | both e2e files                                                               | 403 + one warn line, row unchanged; 404; 400 `is_uuid`; 401                                                               | e2e   |
| 1, 2    | `test/openapi.e2e-spec.ts` (modified)                                        | `archiveProject`/`restoreProject`: tag, no body, 200 `ProjectResponseDto`, 400/401/403/404 `ApiError`, no 409, security   | e2e   |

The existing drift test (`equals the committed packages/api-client/openapi.json`) stays as is; it is green now and must stay green after IMPLEMENTATION regenerates the client. No manual checks; no shared vectors (spec: none).

## Stubs

| File                                                                    | What                                                                               |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `src/modules/projects/application/project-repository.ts`                | real: two abstract methods `archive`, `restore` (the planned port change, row 1)   |
| `src/modules/projects/application/archive-project.ts`                   | stub `ArchiveProject(unitOfWork, callerWorkspace, projects, clock)`, throws `not implemented` |
| `src/modules/projects/application/restore-project.ts`                   | stub `RestoreProject(...)`, throws `not implemented`                               |
| `src/modules/projects/infrastructure/prisma-project-repository.ts`      | stub `archive`/`restore`, reject `not implemented`                                 |
| `create/get/list/update-project.spec.ts` (fakes)                        | fake repositories gain throwing `archive`/`restore` (plan Impact)                  |
| `test/support/projects-test-module.ts`                                  | plan row 8: `options.clock`, `archiveProject`, `restoreProject` (test support)     |

No controller route, module provider or OpenAPI change: the e2e specs fail on the missing routes.

## Red run

- `pnpm --filter @archipelago/api typecheck` exit 0; `lint` 0 warnings.
- `pnpm --filter @archipelago/api test` exit 1: 12 failed, 1493 passed. All 12 are in the two new unit specs, `Error: not implemented` (use case stubs). Earlier tests unchanged.
- `pnpm --filter @archipelago/api test:int` exit 1: 14 failed, 361 passed. All 14 are in the two new int-specs, `not implemented` (repository and use case stubs).
- `pnpm --filter @archipelago/api test:e2e` exit 1: 22 failed, 416 passed. 20 in the two new e2e files: archive/restore routes answer 404 (route missing), so 200/409/403/400/401 expectations fail (the 401 case gets 404, not 401). 2 in `openapi.e2e-spec.ts`: operation absent from the document.

## Green on entry

None (first entry).

## Test file hashes

| Test file                                                                           | SHA-256                                                            |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `src/modules/projects/application/archive-project.spec.ts`                          | 171416dbdf01f4e0cb85af44e1afb464a0250415d6a365a97d2c3b27996ec9a7 |
| `src/modules/projects/application/restore-project.spec.ts`                          | 0053ed3c85a1414b54dc2bc18021c9f3e603cf9a5eb0458895447c08079ffcd1 |
| `src/modules/projects/application/archive-project.int-spec.ts`                      | ef6a302079265825644c6048d30f79c461241c2bf080b00f5fb52dd6c7d00c63 |
| `src/modules/projects/infrastructure/prisma-project-repository.archive.int-spec.ts` | ee3a184d2e80282af8419f962cd59a6dae8d7ec43641dff16dace3c8f0bb70e0 |
| `test/projects-archive.e2e-spec.ts`                                                 | 5cf9dd6eb8b24be545e7f75008ab08743d54cfab7546024cd5b24964f783b494 |
| `test/projects-restore.e2e-spec.ts`                                                 | affa5c9963660eb52a10dd449a0d94d78f4c45cd9e065ac6712d0a7f9ba60e27 |
| `test/openapi.e2e-spec.ts`                                                          | 38753069757342739bf9541474e3c2856f21e4f0698ce8fef368e474285d5fc2 |
| `test/support/projects-test-module.ts`                                              | bf6bdb8aec63e993ac90274f3ff3d72b6b6665a6ab60492bb0e9afd49c29d0f8 |
| `src/modules/projects/application/create-project.spec.ts`                           | 094c3f30581f54a02eda03377bb9491daf2a161b985db3651af5bea2991dbcd5  |
| `src/modules/projects/application/get-project.spec.ts`                              | b130c7d59e0aa4d36978978e230899ff793b79b143601622dc5ddbbad845423f |
| `src/modules/projects/application/list-projects.spec.ts`                            | ab2d684e98cc6b30e9de4ffc44ba81a2a8e6458680a84d1a3e0eb3799573067e |
| `src/modules/projects/application/update-project.spec.ts`                           | a9482844a964d8d957307a7de1bc411900e8535ea61de61575f99a5dcb7b78d6 |
