---
artifact_type: test_report
story: US-05-08-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-12T14:10:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-05/US-05-08-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-08-api/spec.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-08-api/plan.md, version: 1 }
---

# US-05-08-api — Tests

## Tests

Int file: `apps/api/src/modules/goals/infrastructure/goal-progress-events-immutability.int-spec.ts` (new).

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | int file | UPDATE: refuses a same-value write / a changed progress that passes every CHECK / a changed occurred_at / a changed id, and leaves the row as it was (4 cases) | int |
| AC-2 | int file | DELETE: refuses a DELETE by id / by workspace_id and the rows remain (2 cases) | int |
| AC-5 | int file | refuses a whole-table clear and every row remains (savepoint) | int |
| AC-4 | int file | removes only the given Workspace Events and the row trigger is on again | int |
| AC-4 | int file | rejects on a lock wait past its timeout, both triggers stay on, nothing is removed | int |
| AC-4 | int file | touches no trigger when there is nothing to delete, even under a lock (`[C]` and `[]`) | int |
| AC-4 | int file | puts the trigger back and removes nothing when the DELETE fails after the switch | int |
| AC-4 | int file | leaves no Event, Goal or Workspace of the tracked users after cleanIdentity | int |
| AC-4 | `apps/api/test/support/identity-fixtures.ts` | `deleteProgressEventsOf` helper + `cleanIdentity()` calls it (steps 1-8, guarded) | update (support) |
| AC-3 | four US-05-02-api files | run unedited (plan matrix); not touched | regression |
| AC-4 | Bypass checks 1, 2 | review check, no test reads source (root §8.7) | review |

## Stubs

None. The helper is test support and lives in `identity-fixtures.ts`; no production code.

## Red run

`pnpm --filter @archipelago/api test:int src/modules/goals/infrastructure/goal-progress-events-immutability.int-spec.ts`:
exit 1, 11 failed, 1 passed (before the migration).

- AC-1 x4: `error.code` undefined → `'23001'` (UPDATE runs; no trigger).
- AC-2 x2: `error.code` undefined → `'23001'`.
- AC-5: `error.code` undefined → `'23001'` (run in a savepoint, rolled back).
- AC-4 scope: `triggerStates()` `{}` → both `'O'` (no trigger yet).
- AC-4 stuck lock: rejection undefined → `55P03` (no trigger, so no `ALTER`, so no wait).
- AC-4 skip: `triggerStates()` `{}` → both `'O'`.
- AC-4 failure after switch: `triggerStates()` `{}` → both `'O'`.
- Passes on entry (spec "At TEST_FIRST"): the `cleanIdentity()` test (the helper goes through its guard).

Checks: `pnpm --filter @archipelago/api lint` (no warnings), `typecheck` clean;
`node scripts/pattern-check.mjs --width` rewraps 0 lines; Bypass checks 1 prints nothing, 2 prints
only the int file.

## Green on entry

Not a re-entry.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| apps/api/src/modules/goals/infrastructure/goal-progress-events-immutability.int-spec.ts | ad9a295a012e27ce5cbb5aa282fd20fad899ac4866709f701fb2a50b93f31b61 |
| apps/api/test/support/identity-fixtures.ts | a84425a4ca1331f35840a1e628a94baa04f140d3a3646694f071349fe4c35ed1 |
