---
artifact_type: test_report
story: US-02-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-26T19:21:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-02/US-02-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-02-api/spec.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-02-api/plan.md, version: 2 }
---

# US-02-02-api — Tests

## Tests

Paths under `apps/api/`. Codes in `fieldErrors` are compared as sets (plan F6).

| AC                  | Test file                                                                        | Test names (summary)                                                                                                         | Level |
| ------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----- |
| AC-5, AC-6          | `src/common/cursor.spec.ts`                                                      | round trip incl. Unicode; unpadded base64url; null for empty, padded, `+/`, stray, bad JSON, non-array                       | unit  |
| AC-5, AC-6          | `src/modules/projects/application/project-cursor.spec.ts`                        | format/parse P1-P3; stored-name round trip; reject arity, priority, name `\p{Cc}`, id; null never throws                     | unit  |
| AC-1, AC-2, AC-4, 5 | `src/modules/projects/application/list-projects.spec.ts`                         | query args and `take = limit + 1`; Workspace from user; one UoW; null cursor at `limit`; cursor at `limit + 1`; empty        | unit  |
| AC-2, AC-6          | `src/modules/projects/presentation/list-projects.query.dto.spec.ts`              | `status`, `limit` (0, 1, 100, 101, 2.5, abc, 0x10, 1e1, empty), `cursor`, unknown key vectors                                | unit  |
| AC-1 to AC-5        | `src/modules/projects/infrastructure/prisma-project-repository.list.int-spec.ts` | status sets and shape; ICU order per status; P1-P3; other Workspace and cursor; page walks 1/2/5; boundaries; byte-identical | int   |
| AC-1 to AC-7        | `test/projects-list.e2e-spec.ts`                                                 | filters; 400 `is_in`/limit/`invalid_cursor`/`whitelist_validation`; order; scope; paging; 401 invalid and expired; OpenAPI   | e2e   |

Notes:

- The integration tests are in a new file next to the plan's `prisma-project-repository.int-spec.ts`, so the existing file stays untouched.
- The OpenAPI assertions (`listProjects`, `ProjectPageResponseDto` required `items`/`nextCursor`, nullable cursor, query parameters) sit in `projects-list.e2e-spec.ts`; the existing drift test in `test/openapi.e2e-spec.ts` is unchanged and will fail until `openapi:generate` runs (IMPLEMENTATION).
- Boundaries `Здоров'я`→`здоров’я`, `Якість`→`apple`, `apple`→`Apple` are page boundaries in the int test; the P1-P3 and cross-status cases also run through the use case.
- The `id` last key is tested through two byte-identical names (F5); the DTO spec builds its cursors locally so the stub codec does not break collection.

## Stubs

- `src/common/cursor.ts`: `encodeCursor`, `decodeCursor` throw `not implemented`.
- `src/common/page.ts`: the `Page<T>` type only; IMPLEMENTATION adds `pageOf`.
- `src/modules/projects/domain/project-status-filter.ts`: final content (constant and type).
- `src/modules/projects/application/project-cursor.ts`: `ProjectCursor`; `formatProjectCursor`, `parseProjectCursor` throw.
- `src/modules/projects/application/list-projects.ts`: `ListProjects.execute` rejects `not implemented`.
- `src/modules/projects/presentation/list-projects.query.dto.ts`: plain fields without decorators.
- `src/modules/projects/application/project-repository.ts`: abstract `list` added (final).
- `src/modules/projects/infrastructure/prisma-project-repository.ts`: `list` rejects `not implemented`.
- Existing `src/modules/projects/application/create-project.spec.ts`: the fake gains a `list` stub (plan Impact).
- Test support (final): `test/support/projects-test-module.ts` (`listProjects`), `test/support/project-fixtures.ts` (`insertProject`).

## Red run

- `pnpm --filter @archipelago/api test`: exit 1; 88 failed, 1311 passed; the only failing files are the four new unit specs. Cursor and use case tests fail with `not implemented`; DTO tests fail because the stub DTO has no rules (status, limit, cursor accepted vectors and rejection codes missing).
- `vitest run --config ./vitest.config.integration.ts` on the new int file: exit 1; 20/20 fail with `not implemented` (rows insert fine; `ListProjects` is the stub).
- `vitest run --config ./vitest.config.e2e.ts test/projects-list.e2e-spec.ts`: exit 1; 35/35 fail, `404` for `GET /api/v1/projects` (route missing), and `listProjects` absent from OpenAPI.
- Regression: `prisma-project-repository.int-spec.ts` and `create-project.int-spec.ts` 16 passed; `projects-create.e2e-spec.ts` 28 passed. `tsc --noEmit`, `oxlint src test` and `prettier --check src test` are clean.

## Green on entry

None (first run; the stubs are the only production change).

## Test file hashes

| Test file                                                                                 | SHA-256                                                            |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `apps/api/src/common/cursor.spec.ts`                                                      | `47417cd04e650f4c6d305f9c8f9fd8cea9bd051eb403abce3b4ae8765b1d0131` |
| `apps/api/src/modules/projects/application/project-cursor.spec.ts`                        | `5738714efb8cea87d4a9847f32de290e18faf55cfe8a00cbc2c78eeaa12d8bbf` |
| `apps/api/src/modules/projects/application/list-projects.spec.ts`                         | `e9acdbdb0728813cb2513d4d780c5e4a997e7a5258ca14938eca67fec3dece8c` |
| `apps/api/src/modules/projects/presentation/list-projects.query.dto.spec.ts`              | `e7d896f532adab6120764907661f359796541b936370143b3e0608725a5726f2` |
| `apps/api/src/modules/projects/infrastructure/prisma-project-repository.list.int-spec.ts` | `ad42aaee749f049a1ef8ab1103ae7b37242d8c63875cab2224811cdcb72340d6` |
| `apps/api/test/projects-list.e2e-spec.ts`                                                 | `68af3814293ca9ad6e1eb20b08224270519aca35b6b7f50afa77534228300538` |
| `apps/api/test/support/projects-test-module.ts`                                           | `1f8e93bcd691775fbd05796243827eed0872505164c8da9957a75a4c013c536f` |
| `apps/api/test/support/project-fixtures.ts`                                               | `f26f1dc6cb1084b49b8687ed72f4ba639e12df3c9983b142b791a69bbf0ed674` |
| `apps/api/src/modules/projects/application/create-project.spec.ts`                        | `9523e30eedbb29e68eaff61406231fe32ed84d734d8f8a465fe389939b4cbad3` |
