---
artifact_type: test_report
story: US-02-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-27T10:58:37Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-02/US-02-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-04-api/spec.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-04-api/plan.md, version: 1 }
---

# US-02-04-api — Tests

Paths under `apps/api/`. No manual check is planned.

## Tests

| AC     | Test file                                                                          | Test name (summary)                                                                                                                                                                                         | Level |
| ------ | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| AC-1…3 | `src/modules/projects/presentation/update-project.request.dto.spec.ts`             | `storedNameVectors` / `descriptionVectors` accept (stored) and reject; description null/absent/blank; priority; `version` 1, 2147483647 accepted, absent/null/`"1"`/1.5/0/-1/2147483648 rejected; unknown keys | unit  |
| AC-1…5 | `src/modules/projects/application/update-project.spec.ts`                          | view returned; one UoW and order; written change incl. `nameKey`; not-found / denied write nothing; null + Archived → archived; null + Active → stale; name taken propagates without re-read                | unit  |
| AC-1   | `src/modules/projects/infrastructure/prisma-project-repository.update.int-spec.ts` | columns + `name_key` + version+1 + `updated_at`; unchanged → +1; priority map; NULL description; siblings untouched                                                                                         | int   |
| AC-2   | same file                                                                          | taken key (Active/Archived) → `ProjectNameTakenError`; own key other case/apostrophe; other Workspace; concurrent rename to one key                                                                          | int   |
| AC-3,4 | same file                                                                          | lower/higher version → `null`; stale + taken name → `null`; Archived current/stale → `null`; rows unchanged                                                                                                 | int   |
| AC-1…5 | `src/modules/projects/application/update-project.int-spec.ts`                      | own edit; concurrent same-version edits (one stale); Archived + stale → archived; stale; name taken rolls back; foreign → denied; unknown → not-found                                                        | int   |
| AC-1…5 | `test/projects-update.e2e-spec.ts`                                                 | 200 body/GET agree/unchanged +1/siblings; 400 fields + `whitelist_validation`; 409 name taken (Active/Archived); own-key rename; stale (+taken, replay); version 400s; archived; 403 + warn; 404; `is_uuid`; 401 | e2e   |

`test/openapi.e2e-spec.ts` is not extended: it lists no Projects operation (plan: "only if it lists operations").

## Stubs

- `src/modules/projects/domain/errors.ts`: `ProjectArchivedError`, `ProjectStaleWriteError` (final form).
- `src/modules/projects/application/project-repository.ts`: `ProjectChange`, abstract `update` (final form).
- `src/modules/projects/infrastructure/prisma-project-repository.ts`: `update` rejects `not implemented`.
- `src/modules/projects/application/update-project.ts`: `UpdateProject`, `execute` rejects `not implemented`.
- `src/modules/projects/presentation/update-project.request.dto.ts`: `UpdateProjectRequestDto extends CreateProjectRequestDto` with an undecorated `version!: number`.
- Fakes: rejecting `update` added to `create-project.spec.ts`, `get-project.spec.ts`, `list-projects.spec.ts` (cases unchanged).
- Support: `test/support/project-fixtures.ts` (`projectRowOf`), `test/support/projects-test-module.ts` (`updateProject`).

## Red run

- `pnpm --filter @archipelago/api typecheck` and `lint`: exit 0.
- `pnpm test`: exit 1; 72 failed, 1421 passed. `update-project.spec.ts` (8): `execute` rejects `not implemented`. `update-project.request.dto.spec.ts` (64): `version` is not whitelisted (undecorated), so every case with a `version` fails; the DTO cannot yet accept or validate it.
- `pnpm test:int`: exit 1; 24 failed, 337 passed (existing tests green). `prisma-project-repository.update.int-spec.ts` (17) and `update-project.int-spec.ts` (7): `update`/`execute` rejects `not implemented`.
- `pnpm test:e2e`: exit 1; 29 failed, all of `projects-update.e2e-spec.ts`: no `PATCH /projects/:id` route (`route_not_found` 404 / 401 expectation unmet).

## Green on entry

None.

## Test file hashes

| Test file                                                                          | SHA-256                                                          |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `src/modules/projects/presentation/update-project.request.dto.spec.ts`             | 266b0971da3006c2dcb9cee94aafea0c40ca586fcdd53334f6c9b043eb488aae |
| `src/modules/projects/application/update-project.spec.ts`                          | cc851407ee3bd729c78e0208cb579c0b04971449980395ff4e10033c04be2e88 |
| `src/modules/projects/infrastructure/prisma-project-repository.update.int-spec.ts` | 4750e1642612bed6e4449f77d434b2c62ce631a8a6e5e6b3bd63285c54c59aff |
| `src/modules/projects/application/update-project.int-spec.ts`                      | 6bb5c74d6ec9e634cb3f165007d474be0c7b71fcdd58a7352ea216bbc81187ed |
| `test/projects-update.e2e-spec.ts`                                                 | f6edb09d004e3365d50d9afa6115a2f3f0f19991076490cd1806f1d50306377f |
