---
artifact_type: implementation_plan
story: US-04-08-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-10T20:00:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-08-api/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-08-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-api/spec-review.md, version: 1 }
---

# US-04-08-api — Plan

## Approach

`DeleteContribution` copies the shape of `UpdateContribution` (spec → Domain rules): load by ID,
`assertWorkspaceResource`, then `ContributionGate.run` with `date: null`, `weekDates: [stored.date]`,
`goalState: 'existing'`, and inside the gate callback a repository `delete` conditional on id,
Workspace and the stored date. Zero rows → re-read in the same transaction: gone →
`WorkspaceResourceNotFoundError('contribution')`, present → `StaleContributionWriteError`. Both
errors and every gate error are already mapped by `toApiError` (D-04-20), so the controller only
gets one `204` route. No Prisma model, migration or new error. This is the simplest way: no new
abstraction, one port method, one use case, one route. F3 of the spec review: D-04-31 is
authoritative; a same-week date change by an Edit also gives `409 stale_write`.

## Changes

| #   | File (create / modify)                                                                                       | What and why                                                                                                                                                                                                                                                                                                                       | AC       |
| --- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| 1   | modify `apps/api/src/modules/contributions/application/contribution-repository.ts`                           | Add `DeleteContributionInput { id; workspaceId; expectedDate }` and `abstract delete(input: DeleteContributionInput, tx: TransactionContext): Promise<boolean>` (`true` when one row was removed), doc: conditional on the stored date, no `version` (D-04-03).                                                                    | 1, 3, 4  |
| 2   | create `apps/api/src/modules/contributions/application/delete-contribution.ts`                               | `class DeleteContribution` (ctor: `UnitOfWork`, `CallerWorkspace`, `ContributionGate`, `ContributionRepository`); `execute(command: { userId: string; contributionId: string }): Promise<void>`; steps 1–3 of spec → Domain rules; gate callback returns `undefined`, throws the two errors.                                       | 1–4      |
| 3   | modify `apps/api/src/modules/contributions/infrastructure/prisma-contribution-repository.ts`                 | `delete`: raw `DELETE FROM app.contributions WHERE id = …::uuid AND workspace_id = …::uuid AND date = …::date RETURNING id`; returns `rows.length === 1`. Same raw-SQL and date style as `update`.                                                                                                                                 | 1, 3, 4  |
| 4   | modify `apps/api/src/modules/contributions/contributions.module.ts`                                          | `provide(DeleteContribution, [UnitOfWork, CallerWorkspace, ContributionGate, ContributionRepository])` beside `UpdateContribution`.                                                                                                                                                                                                | 1–4      |
| 5   | modify `apps/api/src/modules/contributions/presentation/contributions.controller.ts`                         | Inject `DeleteContribution`; add `@Delete(':id')`, `SessionGuard`, `@HttpCode(204)`, `@ApiBearerAuth`, `@ApiOperation({ operationId: 'deleteContribution' })`, `@ApiNoContentResponse`, the `ApiError` responses of spec → OpenAPI; `remove(principal, @Param() ContributionIdParamDto): Promise<void>`, `try/catch → toApiError`. | 1–4      |
| 6   | regenerate `apps/api/` OpenAPI and `packages/api-client` (`pnpm --filter @archipelago/api openapi:generate`) | Never edited by hand; `openapi.json` and `src/generated` gain `deleteContribution`.                                                                                                                                                                                                                                                | contract |

## Impact

- The abstract `delete` breaks typecheck of the four existing `FakeContributionRepository extends
ContributionRepository` in `create-`, `get-contribution-total`, `list-contributions` and
  `update-contribution.spec.ts`: setup only (add a `delete` stub returning `false`), no expectation
  changes. TEST_FIRST adds the stub; listed here per "Existing tests". `test/support/contributions-test-module.ts` uses the real repository: no change.
- No existing response, error mapping or DTO changes. Create, Edit, List, Total unchanged.
- Out of scope per spec: Progress, Goal `version`, Progress Events (US-04-17-api, EPIC-05).

## Patterns

| §                   | Topic          | How the plan follows it (Changes #)                                                                                                                                                 |
| ------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01                  | Unit of Work   | One `unitOfWork.run`; week lock, then Project, Goal (ADR-014), then the conditional write; no retry, no second gate run: #2, #3.                                                    |
| 03                  | Tests          | Unit with fake ports, int against DB, race int with `waitsForLock`, e2e for status and `code` only; finalized week via `finalized_at` (D-04-10): AC → test matrix.                  |
| 07                  | HTTP errors    | Domain errors thrown by the use case, mapped once by the existing `toApiError`; ADR-008 codes, no new mapping: #2, #5.                                                              |
| 08                  | Authentication | `SessionGuard` + `CurrentPrincipal`; workspace via `CallerWorkspace.of`, never from the request: #2, #5.                                                                            |
| module-map / AGENTS | Boundaries     | Only `contributions` files; weeks and goals reached through the gate and their contracts; no Prisma types in the port; no `forwardRef`: #1–#5.                                      |
| helpers             | Reuse          | `assertWorkspaceResource`, `ContributionIdParamDto`, `ContributionGate`, `toApiError`, `insertContribution`, `contributionRowsOf`, `waitsForLock` reused; nothing new in `common/`. |

## Migration

None (no Prisma model, migration or index change; spec → Persistence).

## Decisions

None new: no library, no pattern. ADR-005, 008, 011, 012, 014, 016 applied as written (spec).
Deterministic race (spec-review F2): the Edit holds the row lock uncommitted (its `UPDATE` ran, date
moved) while Delete passes `findById` and the gate, then waits in its conditional `DELETE`
(`waitsForLock`); the Edit commits, the `DELETE` matches nothing and the re-read finds the row →
`StaleContributionWriteError`. Same shape as `update-contribution.race.int-spec.ts`.

## AC → test matrix

| AC       | Test level | Test file                                                                                                      | Cases (incl. boundaries)                                                                                                                                                                                                                                                                                                                        |
| -------- | ---------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1–4      | unit       | `apps/api/src/modules/contributions/application/delete-contribution.spec.ts`                                   | happy path (gate args `date: null`, `weekDates: [stored]`, `goalState: 'existing'`, delete input with stored date); foreign Workspace → `WorkspaceAccessDeniedError`, no gate, no delete; unknown ID → not found; gate refusals propagate, no delete; zero rows + row gone → not found; zero rows + row present → `StaleContributionWriteError` |
| 1, 3, 4  | int        | `apps/api/src/modules/contributions/infrastructure/prisma-contribution-repository.delete.int-spec.ts`          | removes only the row matching id + Workspace + date; wrong date → `false`, row stays; other Workspace → `false`, row stays; unknown id → `false`; other rows untouched                                                                                                                                                                          |
| 1, 2     | int        | `apps/api/src/modules/contributions/application/delete-contribution.int-spec.ts`                               | open week deletes; Completed Goal deletes; `week_finalized`; `project_archived`; `goal_archived`; both archived → project first; finalized week + archived Project/Goal → `week_finalized` (F1, CON-AC-28); each refusal leaves the row; foreign Workspace → 403 error, row stays                                                               |
| 3, 4     | race int   | `apps/api/src/modules/contributions/application/delete-contribution.race.int-spec.ts`                          | finalization waits for a running delete, then a later delete → `WeekFinalizedError`, row intact (CON-AC-41); delete vs Edit moving the date → `StaleContributionWriteError`, row stays at new date (F2); two concurrent deletes → one success, one not found                                                                                    |
| 1–4      | e2e        | `apps/api/test/contributions-delete.e2e-spec.ts`                                                               | `204` empty body, then list and `/total` exclude it; Completed Goal `204`; repeat → `404 contribution_not_found`; foreign → `403 forbidden` + row stays + one warn log; no/invalid session `401`; non-UUID → `400 validation_failed`; finalized `409 week_finalized`; archived Project/Goal `409`; order finalized over archived                |
| contract | e2e        | `apps/api/test/openapi.e2e-spec.ts` (modify: add a `deleteContribution` case, no existing expectation changes) | `DELETE /api/v1/contributions/{id}`: operationId, tag, bearer, `id` path param, `204` no content, `ApiError` schema on 400/401/403/404/409, codes `contribution_not_found`, `week_finalized`, `project_archived`, `goal_archived`, `stale_write`                                                                                                |

Existing-test setup edits (no expectation change): the four fakes in Impact.

## Checks

- `pnpm --filter @archipelago/api test`, `test:int`, `test:e2e` (DB up with `pnpm db:up`), `lint`, `typecheck`, `build`.
- `pnpm --filter @archipelago/api openapi:generate`, then `git diff --stat packages/api-client`: only `deleteContribution` additions; `pnpm --filter @archipelago/api-client typecheck`.
- `pnpm format:check` on the changed files.
