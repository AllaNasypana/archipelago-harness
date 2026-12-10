---
artifact_type: implementation_plan
story: US-04-07-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-10T17:10:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-07-api/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-07-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-api/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-07-api/spec-review.md, version: 2 }
---

# US-04-07-api — Plan

## Approach

`PATCH /api/v1/contributions/:id` is one new use case, `UpdateContribution`, that reuses Create's `ContributionGate` (spec Use case): load-then-check the row, `gate.run` with `weekDates: [stored.date, command.date]` and `goalState: 'existing'`, then one conditional raw `UPDATE` on `id, workspace_id, version, date`. The refusal order of D-04-30 comes from the call order, so no new precedence code is needed. The DTO is a `PickType` of Create's, so no new vectors. The only domain addition is `StaleContributionWriteError`; the only contract change is `'contribution'` in `WorkspaceResourceType`. No migration, no new module, no new dependency.

## Changes

| #   | File (create / modify)                                                                       | What and why                                                                                                                                                                                                                                              | AC               |
| --- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| 1   | modify `src/modules/workspaces/application/workspace-resource-access.ts`                     | `WorkspaceResourceType` = `'project' \| 'goal' \| 'contribution'` (pattern 08); `contracts/index.ts` re-exports the type already, no change.                                                                                                               | AC-5             |
| 2   | modify `src/modules/contributions/domain/errors.ts`                                          | add `class StaleContributionWriteError extends Error {}` (the version or stored date no longer matches).                                                                                                                                                  | AC-4             |
| 3   | modify `src/modules/contributions/application/contribution-repository.ts`                    | add `StoredContributionOwned = StoredContribution & { workspaceId: string }`; abstract `findById(id, tx): Promise<StoredContributionOwned \| null>` and `update(input: UpdatedContribution, tx): Promise<StoredContribution \| null>` (fields: spec Persistence). | AC-1, 4, 5       |
| 4   | create `src/modules/contributions/application/update-contribution.ts`                        | `class UpdateContribution`, `execute(command): Promise<ContributionView>` with steps 1-5 of the spec's Use case; `assertWorkspaceResource({ resourceType: 'contribution', resource: stored && { id, ownerWorkspaceId: stored.workspaceId }, caller })`.       | AC-1..5          |
| 5   | modify `src/modules/contributions/infrastructure/prisma-contribution-repository.ts`          | implement `findById` (`SELECT … workspace_id::text`, no lock, `to_char(date…)`) and `update` (one raw `UPDATE … WHERE id AND workspace_id AND version AND date = $::date RETURNING …`, `updated_at = now()`, `version + 1`); reuse `toStored`.            | AC-1, 4          |
| 6   | create `src/modules/contributions/presentation/contribution-id.param.dto.ts`                 | `ContributionIdParamDto { id: string }` with `@IsUUID()` and `@ApiProperty`, as `GoalIdParamDto`.                                                                                                                                                          | AC-3             |
| 7   | create `src/modules/contributions/presentation/update-contribution.request.dto.ts`          | `UpdateContributionRequestDto extends PickType(CreateContributionRequestDto, ['date','durationMinutes','note'] as const)` plus `version` (`@IsInt @Min(1) @Max(2147483647)`), as `UpdateGoalRequestDto`.                                                   | AC-1, 3          |
| 8   | modify `src/modules/contributions/presentation/contributions.controller.ts`                  | inject `UpdateContribution`; `@Patch(':id')` `update(principal, @Param() ContributionIdParamDto, @Body() UpdateContributionRequestDto)`, operationId `updateContribution`, decorators per spec Endpoints; `toApiError`: `WorkspaceResourceNotFoundError` → `contribution_not_found` when `resourceType === 'contribution'` else `goal_not_found`; `StaleContributionWriteError` → `409 stale_write`. `note ?? null`. | AC-1..5          |
| 9   | modify `src/modules/contributions/contributions.module.ts`                                   | `provide(UpdateContribution, [UnitOfWork, CallerWorkspace, ContributionGate, ContributionRepository])`.                                                                                                                                                    | AC-1             |
| 10  | modify `test/support/contributions-test-module.ts`                                           | add `updateContribution: UpdateContribution` to `ContributionsTestApp` and wire it (test support, TEST_FIRST owns it).                                                                                                                                     | AC-1..5          |
| 11  | regenerate `packages/api-client/openapi.json`, `packages/api-client/src/generated`           | `pnpm --filter @archipelago/api openapi:generate`; never hand-edited (pattern 07).                                                                                                                                                                         | AC-1             |

Rows 3 and 4 add the use-case file with no other imports than `common/`, `goals/contracts`, `workspaces/contracts` and its own module (as `create-contribution.ts`).

## Impact

- Three existing fakes extend the now larger abstract repository: `create-contribution.spec.ts`, `get-contribution-total.spec.ts`, `list-contributions.spec.ts` (`FakeContributionRepository`) need stub `findById`/`update` that throw, or `typecheck` fails. This is new setup, not a changed expectation; TEST_FIRST adds the stubs.
- `toApiError` branch on `resourceType` leaves Create's `goal_not_found` unchanged (goal resource type); `create` e2e must stay green.
- `ContributionResponseDto.from` takes `ContributionView` from `create-contribution.ts`; reused as is (the type stays there, not moved).
- Behaviour that must not change: Create, List, Total, the gate order, `GoalReferences`.
- Migration: none; `version` and `updated_at` exist.
- Module map row `contributions` is updated at acceptance (spec Open points), not in this stage.

## Patterns

| §  | Topic                | How the plan follows it (Changes #)                                                                                                                            |
| -- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01 | unit of work         | One `UnitOfWork.run`; cross-module locking inside the gate; `version` token `@Min(1) @Max(2147483647)`; conditional update in the one transaction: #4, #5, #7. |
| 03 | tests                | Unit with fakes for order and branches; integration for the raw `UPDATE` and the races; e2e for HTTP codes; matrix below.                                        |
| 06 | Prisma/raw `date`    | `date` stays a `YYYY-MM-DD` string; raw SQL with `::date` and `to_char`: #5.                                                                                    |
| 07 | http errors / client | Errors through `ApiErrorException` in the module's one `toApiError`; Swagger decorators for each code; client regenerated and committed: #8, #11.               |
| 08 | authentication       | `SessionGuard`, `CurrentPrincipal`; load-then-check via `assertWorkspaceResource`, no Workspace ID in the request: #1, #4, #8.                                |

Existing helpers: `trimToNull`, `MaxUtf16Length`, `IsCalendarDate` come through Create's DTO (#7); no new helper in `src/common/`.

## Migration

None.

## Decisions

No library, ADR or convention is introduced. The `PickType` DTO follows `UpdateGoalRequestDto`; the conditional write follows `prisma-goal-repository`; `stale_write` follows ADR-012 and D-04-30. `StaleContributionWriteError` lives in the module's domain (the Goal one is analogous), not in a contract, because no other module raises or reads it.

## AC → test matrix

| AC   | Test level  | Test file                                                                                  | Cases (incl. boundaries)                                                                                                                                                                                                                                                                                                        |
| ---- | ----------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | unit        | `src/modules/contributions/application/update-contribution.spec.ts`                        | applies and returns `version`+1 with `projectId` of the gate's `GoalRef`; unchanged values still written; gate gets `goalState: 'existing'`, `weekDates: [stored.date, new date]`, stored `goalId`; write input carries `expectedDate`; no `goalId` in the update input                                                          |
| AC-1 | e2e         | `test/contributions-update.e2e-spec.ts`                                                    | 200 new values, `version`+1, same `id`/`goalId`/`projectId`; Completed Goal 200; pre-creation date 200; `goalId` or `requestId` in body → 400; unchanged values → version+1                                                                                                                                                         |
| AC-1 | e2e         | `test/openapi.e2e-spec.ts` (new `it`; no expectation changed) | PATCH `/api/v1/contributions/{id}` is `updateContribution`, `ContributionResponseDto`, bearer, ApiError on 400, 401, 403, 404, 409, 422; `UpdateContributionRequestDto` has four required fields; generated client in sync                                                                                                       |
| AC-2 | unit        | `update-contribution.spec.ts`                                                              | same week → one entry deduplicated by the gate call args; other week → both dates passed                                                                                                                                                                                                                                       |
| AC-2 | integration | `src/modules/contributions/application/update-contribution.int-spec.ts`                    | source week finalized → `WeekFinalizedError`, row unchanged; destination week finalized → same; both open → moved; same week → one lock                                                                                                                                                                                         |
| AC-2 | e2e         | `contributions-update.e2e-spec.ts`                                                         | finalized source week → 409 `week_finalized`, row unchanged; finalized destination week → 409, row unchanged; both open 200                                                                                                                                                                                                       |
| AC-3 | unit        | `src/modules/contributions/presentation/update-contribution.request.dto.spec.ts`           | `contributionVectors.durationMinutes` and `.note` accept/reject through `UpdateContributionRequestDto`; `version` missing, 0, 1.5, 2147483648, 2147483647 ok; `date` missing, `2026-02-30`, `20260101`; `goalId`/`requestId` unknown key rejected                                                                                |
| AC-3 | unit        | `src/modules/contributions/presentation/contribution-id.param.dto.spec.ts`                 | UUID ok, non-UUID rejected                                                                                                                                                                                                                                                                                                       |
| AC-3 | e2e         | `contributions-update.e2e-spec.ts`                                                         | future date 422 `date_in_future`; Goal not active on a day after creation 422 `goal_not_active_on_date`; date before creation 200; duration 0, 1441, 1.5 → 400 with `fieldErrors`; note 501 UTF-16 units, control char → 400; blank note → stored null; absent/`null` note clears; bad `version`, bad `date`, non-UUID `:id` → 400   |
| AC-4 | unit        | `update-contribution.spec.ts`                                                              | 0 rows and re-read finds row → `StaleContributionWriteError`; 0 rows and re-read none → `WorkspaceResourceNotFoundError('contribution')`; gate refusal propagates before any `update`; stale version with archived Goal → archived error, not stale                                                                              |
| AC-4 | integration | `src/modules/contributions/infrastructure/prisma-contribution-repository.update.int-spec.ts` | match → row, `version`+1, `updated_at` moved, `goal_id`/`request_id` untouched; wrong `version` → null; wrong `workspaceId` → null; wrong `expectedDate` → null; `findById` returns `workspaceId`, null for unknown                                                                                                              |
| AC-4 | integration | `src/modules/contributions/application/update-contribution.race.int-spec.ts`               | concurrent finalize of the destination or source week → `week_finalized`, row unchanged (CON-AC-41, precedent `create-contribution.race.int-spec.ts`); edit racing a delete → `contribution_not_found`; concurrent edit that moved the date to another week between load and locks → `StaleContributionWriteError`, nothing written; same with `version` set to the moved row's version |
| AC-4 | e2e         | `contributions-update.e2e-spec.ts`                                                         | stale `version` 409 `stale_write` without `fieldErrors`; repeat of an applied edit 409 `stale_write`; Goal archived 409 `goal_archived`; Project archived 409 `project_archived`; finalized stored week 409; restore of the Goal does not unlock a finalized week (CON-AC-28)                                                    |
| AC-5 | unit        | `update-contribution.spec.ts`                                                              | unknown id → `WorkspaceResourceNotFoundError('contribution')` before the gate; other Workspace → `WorkspaceAccessDeniedError` before the gate; no lock before the check                                                                                                                                                          |
| AC-5 | e2e         | `contributions-update.e2e-spec.ts`                                                         | other Workspace 403 `forbidden` (one warn with `userId`, `contribution`, id); unknown id 404 `contribution_not_found`; no session 401; precedence pairs D-04-30 (400 > 404/403 > date_in_future > week_finalized > project_archived > goal_archived > goal_not_active_on_date > stale_write)                                      |

Notes: no existing test expectation changes (no `update` rows); the fakes of Impact need stubs only. The `toApiError` mapping is asserted through the e2e file (no controller spec exists).

## Checks

- `pnpm --filter @archipelago/api prisma:generate`, then `pnpm --filter @archipelago/api lint`, `typecheck`, `test`, `test:int`, `test:e2e` (DB up with `pnpm db:up`).
- `pnpm --filter @archipelago/api openapi:generate` leaves no diff (`openapi.e2e-spec.ts`); `pnpm build`.
- Module dependency check (the existing architecture test in `pnpm test`): `contributions` imports only contracts of `goals`, `weeks`, `workspaces`.
