---
artifact_type: implementation_report
story: US-00-23-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T08:50:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-23-api/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-23-api/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-23-api/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-23-api/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-23-api/tests.md, version: 2 }
---

# US-00-23-api — Implementation

## Changes

| File | Change | AC |
| ---- | ------ | -- |
| `apps/api/src/modules/identity/infrastructure/prisma-attempt-counter-repository.ts` | `deleteExpired`: `IN (subquery)` replaced by `WITH due AS MATERIALIZED (... ORDER BY expires_at LIMIT ... FOR UPDATE SKIP LOCKED) DELETE ... USING due`; doc comment keeps the `SKIP LOCKED` reason and adds the `MATERIALIZED` one. Signature, parameters, no SQL `now()` unchanged | AC-1, AC-2, AC-3 |
| `apps/api/src/modules/identity/infrastructure/prisma-attempt-counter-repository.int-spec.ts` | Tests from TEST_FIRST (not edited by this stage) | AC-1..AC-3 |

No port, fake, `AttemptThrottle`, `schema.prisma` or migration touched (AC-4).

## Deviations from the plan

None. The adapter change was already in the working tree when this stage started; its diff was read against spec "Statement" and matches it.

## Green run

| Command | Result |
| ------- | ------ |
| `pnpm --filter @archipelago/api test:int -- prisma-attempt-counter-repository` | exit 0; 56 files, 540 tests passed (whole int suite ran) |
| `pnpm --filter @archipelago/api test` | exit 0; 102 files, 2088 tests passed |
| `pnpm --filter @archipelago/api lint` | exit 0 |
| `pnpm --filter @archipelago/api typecheck` | exit 0 |
| `prettier --check` on both changed files | clean |

`test:e2e` not run: no endpoint or HTTP flow changed.

## Test repairs

None.

## Notes for review

- AC-1a did not reproduce the overrun on the old statement (`tests.md` → Red run, C1); AC-1 rests on the exact-count tests plus review of the `MATERIALIZED` CTE.
- All new tests passed before the change too; they are regression guards for D-03-49.
- AC-4: check `git diff` scope (only the adapter and its int-spec in `apps/`).
- Pattern self-check (01, 03, 09): adapter stays in `identity/infrastructure/`, uses `prismaClientOf(tx)`, `now` and `limit` are parameters. Pattern 09 wording is a Promote at HUMAN_ACCEPTANCE (R8).
