---
artifact_type: implementation_report
story: US-00-42-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-25T16:36:57Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-42-api/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-42-api/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-42-api/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-42-api/tests.md, version: 1 }
---

# US-00-42-api — Implementation

## Changes

| File | Change | AC |
| --- | --- | --- |
| apps/api/src/modules/identity/domain/attempt-counter.ts | Module-private `hasStartedWait` (`waitUntil` later than `lastFailureAt`); `decide` refuses only on such a row; `release` also compares `waitUntil` before it restores the earlier state; doc comments say the rule. No signature changed | AC-1 to AC-5 |

The test and support files are TEST_FIRST's; their SHA-256 match `tests.md`. No migration, OpenAPI or client change.

## Deviations from the plan

none

## Green run

`pnpm db:up` and `pnpm --filter @archipelago/shared build` first.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm --filter @archipelago/api test:int` (whole) | 0 | 101 files, 1074 passed |
| `pnpm --filter @archipelago/api test:e2e` (whole) | 0 | 59 files, 1404 passed |
| `pnpm turbo run lint typecheck test --filter=@archipelago/api` | 0 | lint 0 warnings, 0 errors; 169 files, 3792 passed |
| `node scripts/pattern-check.mjs --gate` and `--width` | 0 | nothing found |

All four ran on the final file.

## Test repairs

None.

## Notes for review

- Two resets for one account in inverted order: the loser now gets `PasswordResetCooldownError`, not `ThrottledError`. Same `429 rate_limited` with `Retry-After`; the controller's throttle `warn` line is no longer written for it (plan, Impact).
- `Retry-After` in inverted order can still be 31 or 61 (spec, Open points).
- An admitted attempt with an earlier reading writes its own, slightly earlier `now` (plan, Impact).
- api-patterns §9 names no signature or rule that this change makes untrue.
