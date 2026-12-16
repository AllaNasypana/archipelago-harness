---
artifact_type: implementation_report
story: US-06-10-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-16T08:51:07Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-10-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-10-api/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-07-api/spec.md, version: 3 }
feedback:
  - { at: 2026-12-16T08:37:20Z, from: REVIEW, key: implementation_issues }
  - { at: 2026-12-16T08:49:36Z, from: REVIEW, key: implementation_issues }
---

# US-06-10-api — Implementation

## Changes

Paths under `apps/api/src/modules/focus/` unless noted.

| File | Change | AC |
| --- | --- | --- |
| `infrastructure/prisma-weekly-plan-repository.ts` | `findVersions`: one `$queryRaw` over all versions, `ORDER BY v.number DESC, pos.position`, grouped by `number` in code; no row → `null` | AC-1..3 |
| `application/weekly-plan-assembler.ts` | `assembleVersions` (zone, one `summariesOf` over distinct IDs, flags, totals); Goal row built by one shared `rowOf`, used by `assemble` too | AC-1..3, 5 |
| `application/list-weekly-plan-versions.ts` | use case: Unit of Work → Workspace → `findVersions` → `assembleVersions`; stub removed | AC-1..5 |
| `presentation/weekly-plan-versions.response.dto.ts` | item DTO `extends PickType(WeeklyPlanVersionResponseDto, SNAPSHOT_FIELDS)` plus `number`, `original`, `current`; `from` spreads `snapshotOf` | AC-1, 2 |
| `presentation/weekly-plan.response.dto.ts` | exports `SNAPSHOT_FIELDS` and `snapshotOf` (ISO `confirmedAt`, private `rowOf` goals, totals), used by both `from`s | AC-1, 2 |
| `presentation/focus.controller.ts` | `GET plans/:week/versions`, `listWeeklyPlanVersions`, guard, `no-store` | AC-1..4 |
| `focus.module.ts` | provider `ListWeeklyPlanVersions` | AC-1 |
| `packages/api-client` | regenerated with `openapi:generate` (openapi.json, types) | contract |

`application/weekly-plan-repository.ts` already carried its final form from TEST_FIRST.

## Deviations from the plan

None.

## Green run

After the F4 fix (last edit):

- `node scripts/pattern-check.mjs --gate` and `--width`: 0 lines to fix.
- `pnpm turbo run lint typecheck test --filter=@archipelago/api`: 4 tasks successful, lint 0
  warnings, 3528 passed (154 files).
- `pnpm --filter @archipelago/api test:e2e`: exit 0, 1258 passed (53 files), OpenAPI drift case
  included.
- `test:int` not rerun this round: the change only drops an `export` keyword; round 2 had
  957 passed (95 files) after one unidentified transient failure.
- Client not regenerated: no contract change.

## Test repairs

None.

## Notes for review

- `findVersions` issues one `$queryRaw` that also returns `p.version` (spec → Persistence).
- `assemble` output is unchanged; only the row mapping moved into the shared `rowOf`.
- No priority key is built anywhere in the response; the DTO key lists are tested.
- Deferred manual checks: none.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F4 | `rowOf` in `presentation/weekly-plan.response.dto.ts` is private again (base form); only `snapshotOf` in the same file calls it. No test or contract change. |
| F1, F2 | Non-blocking naming notes for the owner; left as they are. |
