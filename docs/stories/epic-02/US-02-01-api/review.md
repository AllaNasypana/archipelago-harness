---
artifact_type: review
story: US-02-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-26T13:29:26Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-02/US-02-01-api/story.md, version: 3 }
  - { path: docs/stories/epic-02/US-02-01-api/context.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-01-api/plan.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-01-api/tests.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-01-api/implementation.md, version: 1 }
verdict: PASS
---

# US-02-01-api — Review

## Verdict

PASS. Every check passes, all 7 spec ACs have a passing test, the test file hashes match `tests.md`, and there are no blocking findings.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | ok |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | ok |
| `pnpm format:check` | 0 | all files match Prettier |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 1311 tests (71 files), web 2481 (171 files) |
| `pnpm --filter @archipelago/api test:int` | 0 | 308 passed (30 files) |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 338 passed (20 files), including the `openapi.e2e-spec.ts` drift check |
| Test file SHA-256 vs `tests.md` | — | all 14 match; no test repairs |
| plan Checks: `projects` imports | — | only `identity/contracts`, `workspaces/contracts` and the two `*.module.ts` (as `RegistrationModule` does); `domain/` imports nothing |

I did not re-run `openapi:generate` because it would write outside my output. The e2e drift test covers it.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | e2e `create (AC-1)`; int `create-project.int-spec` (own Workspace, no membership), `prisma-workspace-repository.int-spec`, `prisma-project-repository.int-spec`; unit `caller-workspace.spec`, `create-project.spec`, `priority-column.spec`; e2e OpenAPI | yes |
| AC-2 | unit `name.spec`, DTO spec × `storedNameVectors`; e2e `validation` (min/max, Cc, missing, non-string, non-object body) | yes |
| AC-3 | DTO spec × `descriptionVectors`, priority cases; e2e trim/null and 400 rows | yes |
| AC-4 | int parallel creates, apostrophes, case, other Workspace; e2e `name uniqueness` (incl. concurrent, second Workspace) | yes |
| AC-5 | e2e `authentication` (no header, garbage bearer → `401 session_invalid`, no row) | yes |
| AC-6 | DTO spec `unknown properties`; e2e `workspaceId` / unknown property → 400, no row | yes |
| AC-7 | DTO spec description Cc vectors; e2e U+0000 → 400 `control_characters` | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `projects/presentation/projects.controller.ts:28` | `@HttpCode(201)` repeats the `@Post()` default | Drop it, or keep it for explicitness |
| F2 | non-blocking | Readability | `projects/infrastructure/prisma-project-repository.ts:14-28` | `isNameKeyConflict` copies `isEmailNormalizedConflict`, as the plan requires. This is now the second use, and Goals will add a third | Follow-up: a `common/` or `infrastructure/database` helper `isUniqueViolationOn(error, index)` (see "For the human") |

Spec, plan and diff agree. The plan deviation (`updated_at @default(now())`) is justified by spec C1. Boundaries hold: `app` schema only, one `UnitOfWork.run`, no pre-check (ADR-015), FK `RESTRICT` with a schema-only back-relation (§6), and no Prisma type in a DTO. Security holds: `SessionGuard` + `@CurrentPrincipal()` (§8), the Workspace comes only from the principal (ADR-011), `forbidNonWhitelisted` rejects `workspaceId`, there is no log call, and no secrets are in the diff. The generated client was regenerated, not edited.

## Promote

- `P1`: `apps/api/docs/patterns/06-persistence-logging.md`, new bullet. "A unique name (ADR-015) uses `normalizeName` / `nameKey` from `src/common/name.ts`: the request DTO normalizes in `@Transform` before validation, and the adapter writes `name` and `name_key` in one insert, with no pre-check. A P2002 on that index (under `@prisma/adapter-pg` the constraint is in `meta.driverAdapterError.cause.constraint`) becomes the module's `…NameTakenError`, mapped to `409 …_name_taken` with `fieldErrors.name` in `presentation/` (US-02-01-api)." Index: in api-patterns §4, move the "Unique names" row out of "not implemented yet" and point it to §6.
- `P2`: `apps/api/docs/patterns/08-authentication.md`, new bullet. "A use case that touches Workspace data resolves it inside its Unit of Work with `CallerWorkspace.of(principal.userId, tx)` from `workspaces/contracts`. No Workspace id is accepted from the request. A missing membership is `MembershipMissingError` → `500` (ADR-011, US-02-01-api)." Index: the human decides whether ADR-011's §4 row moves now or after the US-02-03-api helper (spec Open points).

## For the human

- **ADR edit (D-02-09):** the shared vector shape now has an optional `stored` field (`NormalizedVectorSet` in `validation-vectors/stored-name.ts`). Apply this to ADR-004 at acceptance.
- **Module map:** set `projects` to "delivered", and note that `workspaces` now publishes `CallerWorkspace`.
- **Process note:** `implementation.md` → Deviations says the implementor dropped its own new, uncommitted `app.projects` table and its `_prisma_migrations` row in the local dev and test databases to regenerate the migration. This is a destructive DB command, which stages must not run. Nothing outside the story was affected, and the committed migration applies cleanly (int and e2e green). Reset local DBs (`pnpm db:reset`) if in doubt.
- **Cross-module validator:** `projects` imports `NoControlCharacters` from `identity/contracts` (plan Decisions). Move it to `common/` when Goal names need it (D-02-08).
- **F2 follow-up:** extract the unique-violation detector when `goals` adds the third copy.
- **Residual risk:** an expired session (`session_expired`) is not exercised on this route. The guard covers it (§8, tested in `identity`).
