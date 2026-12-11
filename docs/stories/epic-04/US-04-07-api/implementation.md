---
artifact_type: implementation_report
story: US-04-07-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-10T17:34:26Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-07-api/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-07-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-api/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-07-api/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-api/tests.md, version: 3 }
feedback:
  - { at: 2026-12-10T17:18:03Z, from: TEST_FIRST, key: test_gap }
  - { at: 2026-12-10T17:24:04Z, from: REVIEW, key: test_gap }
---

# US-04-07-api — Implementation

Paths under `apps/api/` unless noted.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `src/modules/contributions/application/update-contribution.ts` | stub replaced: load-check (`assertWorkspaceResource 'contribution'`), `gate.run` (`existing`, `[stored.date, new date]`), conditional `update`, 0 rows → re-read → `404` or `StaleContributionWriteError` | AC-1..5 |
| `src/modules/contributions/infrastructure/prisma-contribution-repository.ts` | `findById` (no lock, `workspace_id`), `update` (one raw conditional `UPDATE … RETURNING`) | AC-1, 4, 5 |
| `src/modules/contributions/presentation/contribution-id.param.dto.ts` | `@IsUUID()` `id` | AC-3 |
| `src/modules/contributions/presentation/update-contribution.request.dto.ts` | `PickType(Create…, date, durationMinutes, note)` + `version` | AC-1, 3 |
| `src/modules/contributions/presentation/contributions.controller.ts` | `PATCH :id` `updateContribution`; `toApiError`: `contribution_not_found` by `resourceType`, `StaleContributionWriteError` → `409 stale_write` | AC-1..5 |
| `src/modules/contributions/contributions.module.ts` | provides `UpdateContribution` | AC-1 |
| `packages/api-client/openapi.json`, `src/generated/{index,types.gen}.ts` | regenerated with `openapi:generate` | AC-1 |

Already in place from TEST_FIRST (final, unchanged): `WorkspaceResourceType` + `'contribution'`, `StaleContributionWriteError`, repository abstract methods, test module wiring.

## Deviations from the plan

None. No migration, no new dependency.

## Green run

- `pnpm --filter @archipelago/api test` → exit 0, 2856 passed (125 files).
- `pnpm --filter @archipelago/api test:int` → exit 0, 684 passed (68 files).
- `pnpm --filter @archipelago/api test:e2e` → exit 0, 934 passed (40 files); openapi drift check green.
- `lint` → exit 0, 0 warnings; `typecheck` → exit 0. `pnpm build` not run.

## Test repairs

None. Test hashes of `tests.md` are unchanged.

## Notes for review

- Re-entry: REVIEW F1 (a no-op assertion in the e2e file) was fixed by TEST_FIRST (`tests.md` v3); no production change was needed. All 12 test hashes match `tests.md`; checks re-run green.
- `findById` returns `null` explicitly for no row.
- The stale write is checked after the gate (D-04-30): an archived Goal with a stale `version` answers `goal_archived`.
- Self-check against patterns 01, 03, 06, 07, 08: no Prisma type crosses a layer, the use case imports only `common/` and `workspaces/contracts` plus its own module, one Unit of Work, no outbox needed.
