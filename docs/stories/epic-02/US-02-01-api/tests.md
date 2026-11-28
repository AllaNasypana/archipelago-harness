---
artifact_type: test_report
story: US-02-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-26T13:40:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-02/US-02-01-api/story.md, version: 3 }
  - { path: docs/stories/epic-02/US-02-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-01-api/plan.md, version: 1 }
---

# US-02-01-api — Tests

`S/` = `apps/api/src/`, `T/` = `apps/api/test/`, `V/` = `packages/shared/src/validation-vectors/`.

## Tests

| AC | Test file | Test name (summary) | Level |
| --- | --- | --- | --- |
| 2, 4 | `S/common/name.spec.ts` | `normalizeName` (NFC, `\s` runs, BOM/NBSP, NEL kept) and `nameKey` (case, four apostrophes, equivalence) | unit |
| 2 | `V/stored-name.ts` | `storedNameVectors` fixture (15 accept with `stored`, 11 reject) | fixture |
| 3, 7 | `V/description.ts` | `descriptionVectors` fixture (12 accept with `stored`, 8 reject) | fixture |
| 2, 3, 6, 7 | `S/modules/projects/presentation/create-project.request.dto.spec.ts` | each vector accepts to its `stored` / rejects on its field; codes `control_characters`, `min_length`, `max_length`, `is_string`, `is_in`; `workspaceId`/`status`/`version` -> `whitelist_validation`; absent/null description | unit |
| 1 | `S/modules/projects/infrastructure/priority-column.spec.ts` | P1/P2/P3 <-> 1/2/3; 0 and 4 throw (after a mapping check) | unit |
| 1, 4 | `S/modules/projects/application/create-project.spec.ts` | `workspaceId` and `nameKey` passed; one transaction, order lookup -> create; `ProjectNameTakenError` and `MembershipMissingError` rethrown | unit |
| 1 | `S/modules/workspaces/application/caller-workspace.spec.ts` | found in the given tx; `null` -> `MembershipMissingError` | unit |
| 1 | `S/modules/workspaces/infrastructure/prisma-workspace-repository.int-spec.ts` | registered user -> own Workspace; unknown user -> `null` | int |
| 1, 3, 4 | `S/modules/projects/infrastructure/prisma-project-repository.int-spec.ts` | row (key, version 1, `archived_at` null); P1-P3 -> 1-3; raw 0/4 hit `projects_priority_check`; duplicate key -> `ProjectNameTakenError`; other Workspace ok; unknown Workspace rethrown (`P2003`) | int |
| 1, 4 | `S/modules/projects/application/create-project.int-spec.ts` | own Workspace only; two parallel creates -> one wins; three apostrophes -> one row; case; other Workspace; no membership | int |
| 1-7 | `T/projects-create.e2e-spec.ts` | 201 shape and row; normalized name, `null` description (`""`, blank, `null`); 10 `400` cases incl. U+0000 description; non-object body; `409` (case, spaces, NBSP, apostrophes, concurrent); second Workspace `201`; `workspaceId` and unknown property `400`; no/garbage bearer `401`; OpenAPI operation `createProject` and schemas | e2e |
| 1 | `T/openapi.e2e-spec.ts` (existing, unchanged) | drift: plan Checks (`openapi:generate`); this story's operation is asserted in `projects-create.e2e-spec.ts` | e2e |

Support: `T/support/project-fixtures.ts`, `T/support/projects-test-module.ts` (real adapters wired by hand), `T/support/identity-fixtures.ts` (`cleanIdentity()` deletes the Workspaces' projects first, guarded). Vectors `index.ts` re-exports both sets.

## Stubs

| File | Content |
| --- | --- |
| `S/common/name.ts` | `normalizeName`, `nameKey` throw `not implemented` |
| `S/modules/workspaces/application/caller-workspace.ts` | `CallerWorkspace.of` rejects; `MembershipMissingError` |
| `S/modules/workspaces/application/workspace-repository.ts`, `.../infrastructure/prisma-workspace-repository.ts` | abstract `findWorkspaceIdOf` (final signature); Prisma method rejects |
| `S/modules/projects/domain/priority.ts`, `errors.ts` | final content |
| `S/modules/projects/application/project-repository.ts` | final port, `NewProject`, `ProjectView` |
| `S/modules/projects/application/create-project.ts` | `execute` rejects |
| `S/modules/projects/infrastructure/priority-column.ts` | both functions throw |
| `S/modules/projects/infrastructure/prisma-project-repository.ts` | `create` rejects (no Prisma model yet) |
| `S/modules/projects/presentation/create-project.request.dto.ts` | fields without decorators |

The `.gitkeep` files of `application/`, `domain/`, `infrastructure/`, `presentation/` of `projects` are deleted (the directories now hold files). No controller, module, Prisma model or migration exists.

Existing tests changed (plan Impact said casts would still compile; they do not, `TS2352`): `S/workflows/registration/continue-with-google.int-spec.ts` and `register-account.int-spec.ts` each gained `findWorkspaceIdOf: async () => null,` in the one failing-membership fake. 

## Red run

- `pnpm --filter @archipelago/shared build`: exit 0.
- `pnpm test` (api): exit 1; 111 failed, 1200 passed (all 111 are new: name 18, create-project 6, caller-workspace 2, priority-column 3, DTO 82). Reasons: `not implemented` from stubs; DTO tests fail because the stub has no rules (accepts return no normalized value, rejects get no `fieldErrors`, `workspaceId` is not reported as `whitelist_validation`).
- `vitest.config.integration.ts`: exit 1; 18 failed, 290 passed (all 18 new): `not implemented` from the repository/use case stubs; the `CHECK` and raw-insert tests fail because `app.projects` does not exist; the parallel/apostrophe tests find no row.
- `vitest.config.e2e.ts`: exit 1; 28 failed (all in `projects-create.e2e-spec.ts`), 310 passed. Sign-in works; every request fails with `404` (no route) instead of `201`/`400`/`401`/`409`; the OpenAPI test finds no `createProject` operation.
- `tsc --noEmit` (api) exit 0; `pnpm lint` (api) 0 warnings; `pnpm format:check` clean.

## Green on entry

None. The existing `openapi.e2e-spec.ts` stays green (no controller yet); its drift is guarded by the plan's `openapi:generate` check.

## Notes for IMPLEMENTATION

- The FK test expects Prisma `code: 'P2003'`; if the pg adapter reports it differently, repair that assertion and record it.
- Raw SQL fixtures write `workspaces` / `memberships`, so only the `projects` migration is needed.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `packages/shared/src/validation-vectors/stored-name.ts` | e13b0b1dec31332ff27644b7f9a7071c6ce4417a28f9f1addee91d4b03666858 |
| `packages/shared/src/validation-vectors/description.ts` | 4d1e272e29b5f7c0c42f0dc90a25e672ec6d8f2bb981de2dfc6e359640201daf |
| `apps/api/src/common/name.spec.ts` | 40528eaf3f8451c37f17063d23e9c89c35745d116c44cc0e9540ee670134a9be |
| `apps/api/src/modules/projects/presentation/create-project.request.dto.spec.ts` | cb523243f82321691eb742d2c5e048ef3ccb019092be3902593d05bc45695316 |
| `apps/api/src/modules/projects/infrastructure/priority-column.spec.ts` | 9b646c127bffb59f3c29fa86653d33e25a564955192377155936866ed66bd21d |
| `apps/api/src/modules/projects/application/create-project.spec.ts` | a6d88f4000facb81d2c13337dfd6e16e124edd98188f0245af2d0b2e6eec3e6c |
| `apps/api/src/modules/workspaces/application/caller-workspace.spec.ts` | 27b0352270c6a446543d1a7753c048448617d68a68f5876ad6cbfb1ce76a1612 |
| `apps/api/src/modules/workspaces/infrastructure/prisma-workspace-repository.int-spec.ts` | a128660fc84c62d74ee4e718ef1022be4541aa0a1625bc0cc496b45803750694 |
| `apps/api/src/modules/projects/infrastructure/prisma-project-repository.int-spec.ts` | 1cc09ed493ad1cb319a15b0160e91568a70f26fffe64ca15f6a94131df3f133f |
| `apps/api/src/modules/projects/application/create-project.int-spec.ts` | ad5628e1cf6ee245c611563fb2891e530efe06a5ade8ce8abf74e9849eb7e02b |
| `apps/api/test/projects-create.e2e-spec.ts` | c5ec101b18842ba870d5909a0814bbc17b4eb690ff5bd2d006bb9e6ba444ca47 |
| `apps/api/test/support/project-fixtures.ts` | f77c33c8ffef58b52bd759dc6b02f1d6c0ebe8310ece8d5ec2de1bd3363b4c54 |
| `apps/api/test/support/projects-test-module.ts` | 619053c0ab6a5ceec20d809913a6e62bc096f0d58eca11413a3db1a2a1fb9a67 |
| `apps/api/test/support/identity-fixtures.ts` | f87100b270a29b54ffe6ef9c51ca9064e891dba4063eae2693bb35d1f158d291 |
