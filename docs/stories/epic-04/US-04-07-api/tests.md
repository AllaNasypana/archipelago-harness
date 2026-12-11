---
artifact_type: test_report
story: US-04-07-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-10T17:30:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-07-api/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-07-api/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-07-api/plan.md, version: 1 }
feedback:
  - { at: 2026-12-10T17:15:26Z, from: IMPLEMENTATION, key: test_gap }
  - { at: 2026-12-10T17:24:04Z, from: REVIEW, key: test_gap }
---

# US-04-07-api — Tests

All paths are under `apps/api/`. The shared vectors (`contributionVectors`, `deadlineVectors`) are imported, not copied (ADR-004); no new vector set.

## Tests

- **AC-1..5, unit** `src/modules/contributions/application/update-contribution.spec.ts`: UoW order; gate args (`existing`, both dates, stored `goalId`); write input with `expectedDate`, no `goalId`; view with gate `projectId`, version+1; unchanged values written; null note; `404`/`403` before gate; gate refusal before any write; 0 rows → stale vs `404`.
- **AC-3, unit** `src/modules/contributions/presentation/update-contribution.request.dto.spec.ts`: duration, note and date vectors; `version` 1/2/2147483647 ok, missing/0/-1/1.5/2147483648/"1"/null rejected; `goalId`/`requestId` whitelist rejected; all errors at once.
- **AC-3, unit** `src/modules/contributions/presentation/contribution-id.param.dto.spec.ts`: non-UUID → `{ id: [is_uuid] }`; v4 and nil accepted.
- **AC-1, 4, 5, int** `src/modules/contributions/infrastructure/prisma-contribution-repository.update.int-spec.ts`: match → row, version+1, `updated_at` moved, `goal_id`/`request_id` kept, null note, date under TZ Auckland/LA; wrong version, wrong `expectedDate`, other workspace, unknown id → `null`; two edits one version; `findById` with `workspaceId`.
- **AC-1, 2, 4, 5, int** `src/modules/contributions/application/update-contribution.int-spec.ts`: cross-week move; same-week unchanged write; source / destination / same week finalized → `WeekFinalizedError`, row unchanged; stale; archived Goal beats stale; other Workspace; unknown id.
- **AC-2, 4, 5, int** `src/modules/contributions/application/update-contribution.race.int-spec.ts`: finalize holding destination / source week; finalize starting during an edit waits; edit racing a delete → `contribution_not_found`; concurrent date move → `StaleContributionWriteError`, nothing written.
- **AC-1..5, e2e** `test/contributions-update.e2e-spec.ts`: 200 body and row; unchanged values; Completed Goal; `goalId`/`requestId` → 400; open weeks; `week_finalized` (source, destination, same week); `date_in_future`, today, `goal_not_active_on_date`, pre-creation date; 13 `400` field cases, non-UUID `:id`; note and duration cases; `stale_write`; `project_archived`; `goal_archived`; restore keeps finalized week; `403` + one warn log; `404`; `401` x2; D-04-30 pairs.
- **AC-1, 3..5, e2e** `test/openapi.e2e-spec.ts`: `updateContribution` operation (id param, bearer, ApiError 400/401/403/404/409/422, codes); `UpdateContributionRequestDto` (3 required, `note` nullable max 500, duration 1..1440, no `goalId`). Two new `it`, no expectation changed.
- **Support, no AC**: `create-contribution.spec.ts`, `get-contribution-total.spec.ts`, `list-contributions.spec.ts` (`src/modules/contributions/application/`) only gain `findById`/`update` stubs; `test/support/contributions-test-module.ts` wires `updateContribution`.

## Stubs

- `src/modules/workspaces/application/workspace-resource-access.ts`: `WorkspaceResourceType` gains `'contribution'` (plan #1, final).
- `src/modules/contributions/domain/errors.ts`: `StaleContributionWriteError` (plan #2, final).
- `src/modules/contributions/application/contribution-repository.ts`: `StoredContributionOwned`, `UpdatedContribution`, abstract `findById`, `update` (plan #3, final).
- `src/modules/contributions/infrastructure/prisma-contribution-repository.ts`: `findById`, `update` throw `not implemented`.
- `src/modules/contributions/application/update-contribution.ts`: `execute` throws `not implemented`.
- `src/modules/contributions/presentation/contribution-id.param.dto.ts`, `update-contribution.request.dto.ts`: empty DTO classes, no decorators.

Not stubbed (the e2e reds are `route_not_found`): controller route, `contributions.module.ts` provider, `toApiError` branches, generated client.

## Red run

Database up (`pnpm db:up`); lint, `tsc --noEmit` and prettier clean on the changed files.

- `pnpm --filter @archipelago/api test` → exit 1, 94 failed (all new), 2762 passed. Unit spec 12 fail at the stub or the expected error class; DTO specs 82 fail on accept (stub DTO rejects every field) or on reject expectations.
- `pnpm --filter @archipelago/api test:int` → exit 1, 27 failed (all new), 657 passed. Repository (12) and use-case (9) specs fail at the stub or `toBeInstanceOf`; race specs (6) fail at "must wait for the uncommitted writer", one at the stub.
- `pnpm --filter @archipelago/api test:e2e` → exit 1, 53 failed (all new), 881 passed. 51 update cases fail at status or `{ code }` (`404 route_not_found`); 2 openapi cases fail (operation and schema absent).
- Existing tests unchanged and green. The openapi drift check goes red once the route exists until `openapi:generate` is run and committed (plan #11).

Re-entry (2026-12-10T17:24Z, REVIEW F1): `vitest run --config vitest.config.e2e.ts test/contributions-update.e2e-spec.ts` → exit 0, 51/51 (the edited cases check behavior already implemented). `pnpm lint` (api) exit 0; prettier clean.

## Green on entry

e2e `precedence of refusals (D-04-30)` → "%s wins over date_in_future" (2 cases): behavior implemented; only a no-op assertion was removed.

## Feedback addressed

- F1 (REVIEW, `test/contributions-update.e2e-spec.ts:558`): `it.each` label `what` → `_what`; `expect(what).toBeTruthy()` deleted. No expectation changed.
- F2, F3 (non-blocking): not changed.
- Size (this re-entry): report shortened to the limit; no test file touched, hashes unchanged.

## Test file hashes

| Test file                                                                                    | SHA-256                                                          |
| -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `src/modules/contributions/application/update-contribution.spec.ts`                          | a118a6dc7a65a712012a2047f278f6bd05c336f65744205b5dadc3111f8ddad5 |
| `src/modules/contributions/presentation/update-contribution.request.dto.spec.ts`             | fb79557ece44f78839ce8ac892e2766df63886a792ddfb7d629a9a6dabe95413 |
| `src/modules/contributions/presentation/contribution-id.param.dto.spec.ts`                   | e5272dae3e0338339fb309f57fd09ccd24501b375c64e6ada323f3741108e446 |
| `src/modules/contributions/infrastructure/prisma-contribution-repository.update.int-spec.ts` | 79ffdeb4d7edb610e443a9824425438cdc70982d053658500fb8ef355d8d5e5d |
| `src/modules/contributions/application/update-contribution.int-spec.ts`                      | 5723d72686b27a3657d81d7a443ee796fc9eb340349fd0cca9d52045538dfe1e |
| `src/modules/contributions/application/update-contribution.race.int-spec.ts`                 | 8042280a0e7aed7fae7a4aa0feac090f407212c15a8bea610326b720c71b7dcb |
| `test/contributions-update.e2e-spec.ts`                                                      | 6f61bcc96eeb7df4a49120dac0a193f2b1cda3912bd0cf8b584fa55e451eccc2 |
| `test/openapi.e2e-spec.ts`                                                                   | 2f754eda4b9249ca5ffbe6b9e21bec148900157193583b7c9ef26484607f2eef |
| `src/modules/contributions/application/create-contribution.spec.ts`                          | fa6505896ec19ca6ff750cf9ecd4489c3c66afde9a8eac75d53c065cdb82d53e |
| `src/modules/contributions/application/get-contribution-total.spec.ts`                       | 36cd2bff02be316a868657b3696087b318008f777a6abe5540734ff111100791 |
| `src/modules/contributions/application/list-contributions.spec.ts`                           | 869d4333c83a7fea3d2848ab0bddf46318e5fd8e4a49e17725b97123ccbfb6e5 |
| `test/support/contributions-test-module.ts`                                                  | a8df2bc42970562babb33376670d2d6549c24b121234caa730c4b7ceaae45483 |
