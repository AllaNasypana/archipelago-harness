---
artifact_type: implementation_report
story: US-06-25-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-20T16:49:30Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-25-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-25-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-25-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-25-api/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-17-api/spec.md, version: 2 }
---

# US-06-25-api — Implementation

## Changes

| File (under apps/api/src/modules/focus/) | Change | AC |
| --- | --- | --- |
| domain/weekly-plan.ts | `planLimitsRefusalOf` implemented (stub removed): count first, then total, else `null`; reuses the constants and `planTotalsOf`; the stub had split the `planTotalsOf` doc comment, restored | AC-1 |
| domain/errors.ts | `PlanLimitsBrokenError` (already complete from TEST_FIRST) | AC-2, AC-3 |
| application/confirm-first-plan.ts | `execute` is `async`; the check and throw come before `unitOfWork.run` | AC-2, AC-4 |
| application/save-plan-changes.ts | same | AC-3, AC-4 |

DTOs, controller, `toApiError`, OpenAPI and `packages/api-client` untouched (AC-4; `git status` shows none changed).

## Deviations from the plan

None.

## Green run

- `pnpm turbo run lint typecheck test --filter=@archipelago/api`: exit 0; 166 files, 3732 tests passed.
- `pnpm --filter @archipelago/api test:int`: 101 files, 1059 passed.
- `pnpm --filter @archipelago/api test:e2e`: 58 files, 1377 passed (includes the AC-4 suites and openapi).
- `node scripts/pattern-check.mjs --gate` and `--width`: 0 lines to fix. Prettier run on the three changed source files.

## Test repairs

None.

## Notes for review

- The new error has no HTTP mapping (spec → Errors); unreachable over HTTP because the DTO answers first.
- The int and e2e suites ran whole; no existing fixture broke a limit.
