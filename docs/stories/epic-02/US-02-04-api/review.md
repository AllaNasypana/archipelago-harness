---
artifact_type: review
story: US-02-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-27T11:22:46Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-02/US-02-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-04-api/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-04-api/spec.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-04-api/plan.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-04-api/tests.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-04-api/implementation.md, version: 1 }
---

# US-02-04-api — Review

## Verdict

PASS. Every check is green, every AC has a passing test at the planned level, the test files are byte-identical to TEST_FIRST, and there are no blocking findings.

## Checks

Base `7c6612f`, run from the repo root in this order.

| Command                                                    | Exit       | Result                                                                                                                                                                                                                                                                                           |
| ---------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm db:up`                                               | 0          | up                                                                                                                                                                                                                                                                                               |
| `pnpm --filter @archipelago/api prisma:generate`           | 0          | generated                                                                                                                                                                                                                                                                                        |
| `pnpm --filter @archipelago/web prisma:generate`           | 0          | generated                                                                                                                                                                                                                                                                                        |
| `pnpm format:check`                                        | 0          | clean                                                                                                                                                                                                                                                                                            |
| `pnpm turbo run lint typecheck test build`                 | 0          | 12/12 tasks; api 80 files / 1493 tests, web 215 files / 3130 tests                                                                                                                                                                                                                               |
| `pnpm --filter @archipelago/api test:int`                  | 0          | 35 files / 361 tests                                                                                                                                                                                                                                                                             |
| `pnpm --filter @archipelago/api test:e2e`                  | 0          | 23 files / 416 tests, including the `openapi.e2e-spec.ts` drift check                                                                                                                                                                                                                            |
| `pnpm test:int` (in `apps/api`), repeated as a flake probe | 0 ×7, 1 ×1 | 7 runs 361/361. Run 6 failed 2 tests on a 5 s timeout, both pre-existing and outside `projects`: `register-account.int-spec.ts` "rolls everything back…", which ran 932 s, a host stall, and `password-reset-requested.handler.int-spec.ts` "mails a uk link…". None of the story's tests failed |

## AC coverage

All test files are under `apps/api/`. Every SHA-256 matches `tests.md`, so there were no test repairs.

| AC   | Test                                                                                                                                                                                                                                                    | Passing |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | `test/projects-update.e2e-spec.ts` "edit (AC-1)": 200 shape, GET agrees, unchanged save +1, siblings unchanged; `prisma-project-repository.update.int-spec.ts` "current version"; `update-project.spec.ts` order/one UoW                                | yes     |
| AC-2 | DTO spec iterates `storedNameVectors` / `descriptionVectors` (accept asserts `stored`), priority, `whitelist_validation`; int "name key (AC-2)": Active/Archived taken, own key, other Workspace, concurrent rename; e2e 400s, 409 + `fieldErrors.name` | yes     |
| AC-3 | DTO `version` 1 / 2147483647 accepted; absent, `null`, `"1"`, 1.5, 0, -1, 2147483648 rejected; int stale lower/higher and stale + taken → `null`; use-case int concurrent same-version → one `ProjectStaleWriteError`; e2e `stale_write`, replay, 400s  | yes     |
| AC-4 | int Archived with current/stale version → `null`, row unchanged; use-case unit + int → `ProjectArchivedError`; e2e `409 project_archived`, no `fieldErrors`, row unchanged                                                                              | yes     |
| AC-5 | e2e 403 with one warn line and the row unchanged, 404 `project_not_found`, `is_uuid`, 401 (also before a 400); use-case unit + int: denied and not-found write nothing                                                                                  | yes     |

## Findings

| #   | Severity     | Part        | File:line                                                                       | Finding                                                                                                                                                                                                                               | Fix                                                                                                                       |
| --- | ------------ | ----------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Readability | `apps/api/src/modules/projects/infrastructure/prisma-project-repository.ts:162` | The seven-field `select` for a `ProjectView` is now copied a third time (it is also at `:44` and `:122`)                                                                                                                              | When this adapter is next touched (US-02-05-api Archive/Restore), pull the `select` into one `projectViewSelect` constant |
| F2  | non-blocking | Patterns    | same file, `update`                                                             | Pattern 01 gives `UPDATE … RETURNING` as its example. The plan (Decisions) chose `updateMany` + `findUniqueOrThrow` in the same `tx` instead, which keeps `@updatedAt` and the P2002 shape. The write is still conditional and atomic | None. The deviation is justified; P1 records the form that later stories should follow                                    |

Boundaries were checked: `update-project.ts` imports only `projects`, `common/` and `workspaces/contracts`; the domain errors have no HTTP types; no Prisma type reaches the port or the DTO; only `app.projects` is touched; no outbox is needed.

Security was checked: the ADR-011 load-then-check runs inside the write's Unit of Work before the write; no Workspace ID is taken from the request (`forbidNonWhitelisted`); the only log call is the helper's `403` warn (`resourceType`, `resourceId`); no name, description or body is logged; no secrets.

The contract was checked: `openapi.json` and `src/generated` were regenerated (the drift test is green); `updateProject` is `PATCH`, and `version` has `minimum` 1 and `maximum` 2147483647.

## Promote

- **P1** — `apps/api/docs/patterns/01-unit-of-work.md`, append as a new bullet after "Slow work …":

  - An edit of a resource with a `version` (ADR-012) is one conditional write in the use case's transaction: `updateMany({ where: { id, version, archivedAt: null }, data: { …, version: { increment: 1 } } })`. Count 0 → the port returns `null`, and the use case re-reads in the same `tx`: a row in a blocking state (e.g. Archived) → that resource's own `409` code (ADR-016 §4), which wins over a stale version (D-02-17); otherwise `409 stale_write` with no `fieldErrors`. The name is never pre-checked: a stale write matches no row, so the unique index cannot fire. The request DTO bounds `version` with `@IsInt @Min(1) @Max(2147483647)` (PostgreSQL `integer`) (US-02-04-api).

  Index `apps/api/docs/api-patterns.md` §4: add "optimistic concurrency ([ADR-012](../../../docs/adr/ADR-012-optimistic-concurrency.md), §1)" to the "Decided:" list and remove the "Optimistic concurrency" row from the "not implemented yet" table. Topic 1 keeps its index line, so no new row is needed.

## For the human

- **Look at:** `UpdateProject.execute`, which re-reads after a zero-row write (Archived beats stale, D-02-17), and the adapter's `update` (`prisma-project-repository.ts`).
- **Residual risk:** the implementation report mentions one uncaptured `test:int` failure. This review reproduced one in 8 repeated runs. Both failures were timeouts in pre-existing identity and registration tests (see Checks), and none was in this story's tests. A 932 s run against a 5 s timeout means the process was frozen, which points to a host flake outside this story, not to the new update path. A follow-up outside this story could raise those tests' timeout or find the stall.
- **Follow-ups:** US-02-05-api (Archive/Restore) should reuse the P1 conditional write and bump `version` (ADR-012 "State transitions"). US-02-04-web handles `stale_write` and `project_archived` (web-patterns §7 gains `stale_write` handling, per ADR-012 Consequences).
