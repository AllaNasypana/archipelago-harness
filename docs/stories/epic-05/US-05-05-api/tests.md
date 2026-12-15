---
artifact_type: test_report
story: US-05-05-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-12T15:27:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-05/US-05-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-05-api/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-05-api/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-04-api/spec.md, version: 3 }
---

# US-05-05-api — Test report

Test-only story (spec Summary, plan Approach): the behavior already holds (R1, R10), so the tests
pass on their first run. No production code or stub was added to force a red run.

## Tests

All in `apps/api/test/goals-progress-independence.e2e-spec.ts` (new), level e2e.

| AC | Test name | Level |
| --- | --- | --- |
| AC-1 | create (AC-1) | e2e |
| AC-1 | edit in the open week (AC-1) | e2e |
| AC-1 | delete in the open week (AC-1) | e2e |
| AC-1 | edit then delete on a Completed Goal at 100% (AC-1) | e2e |
| AC-1 | Update Progress leaves every Contribution and appends exactly one Event (AC-1, BR-017) | e2e |
| AC-2 | complete, then reopen, an Active Goal at 100% (AC-2) | e2e |
| AC-3 | Goal archive / restore / complete at 100% / reopen / edit (AC-3), 5 tests | e2e |
| AC-3 | Project archive / restore / edit (AC-3), 3 tests | e2e |
| AC-4 | finalizing the week leaves the Events and lists them as finalized (AC-4) | e2e |
| AC-4 | patch / delete of an Event answers 404 route_not_found and changes nothing (AC-4), `it.each` | e2e |
| AC-4 | the OpenAPI document offers only get on progress-events paths (AC-4) | e2e |

Support: `apps/api/test/support/goal-fixtures.ts` (additive: `ProgressEventFullRow`,
`progressEventFullRowsOf`), level `update`.

## Stubs

None.

## Red run

`pnpm --filter @archipelago/api exec vitest run --config ./vitest.config.e2e.ts
test/goals-progress-independence.e2e-spec.ts` (local PostgreSQL via `pnpm db:up`): exit 0,
18 passed, 0 failed. Expected: nothing is red because the story adds no behavior (spec Summary);
a failure would name a defect in the module that wrote the row (spec Open points).

Checks run: `pnpm --filter @archipelago/api lint` (no warnings), `typecheck` (clean), prettier
check on both files, `node scripts/pattern-check.mjs --width` (nothing found).

## Green on entry

All 18 tests, by design: AC-1 to AC-4 describe invariants the existing code already keeps
(US-04-xx Contribution, US-05-02/03/04/08 progress). Each test reaches its `expect` on whole-row
equality of `app.goal_progress_events`, so a regression in any operation turns it red.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| apps/api/test/goals-progress-independence.e2e-spec.ts | 8a27dde288c6ca4ca8147bbc0691510fd3eb22514116edac0a094fd8710badec |
| apps/api/test/support/goal-fixtures.ts | e0bec8dcea5aa47dc7b9a9b55e5cb05b5e0fec6ae446563dfa146e2f9251a69b |
