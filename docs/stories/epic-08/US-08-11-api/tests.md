---
artifact_type: test_report
story: US-08-11-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T21:23:10Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-08/US-08-11-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-11-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-11-api/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-10-api/spec.md, version: 2 }
---

# US-08-11-api — Test report

Test-only story (spec Summary, plan Impact): the behaviour is delivered, so the tests pass on their first
run. No stub or production change was made to force a red run. IMPLEMENTATION only runs the checks.

## Tests

All e2e, in the new `apps/api/test/reflections-week-locked.e2e-spec.ts` (17 cases). Each case builds a
fresh account with W and W0 finalized through Finalize (spec, "Order of the setup"). Every refusal asserts
the exact status and body `{ code }`, with the account rows and the previous-week Dashboard unchanged.

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | reflections-week-locked | refuses to `add` / `edit inside` / `delete` / `move out` / `move in` a Contribution of the finalized week (5) | e2e |
| AC-1 | reflections-week-locked | refuses to `edit inside` / `delete` after its Goal was archived and restored (2) | e2e |
| AC-2 | reflections-week-locked | keeps the Progress Events and reads them as finalized | e2e |
| AC-2 | reflections-week-locked | accepts a progress update in the current week, beside the Events of W | e2e |
| AC-3 | reflections-week-locked | refuses to create or change a plan of a finalized week and keeps its versions | e2e |
| AC-4 | reflections-week-locked | changes only finalization on the Dashboard across Finalize | e2e |
| AC-4 | reflections-week-locked | changes only allTimeMinutes and progress of a Goal after current-week activity | e2e |
| AC-5 | reflections-week-locked | refuses to save the answers of the finalized Reflection | e2e |
| AC-5 | reflections-week-locked | answers the first finalizedAt to Finalize repeated, also with an outdated confirmation | e2e |
| AC-5 | reflections-week-locked | has no DELETE of the week, its answers or finalize | e2e |
| AC-5 | reflections-week-locked | offers no other operation under /reflections | e2e |
| AC-5 | reflections-week-locked | keeps the review, the answers and finalizedAt after all requests | e2e |

## Stubs

None.

## Red run

None possible without breaking delivered code. Green run of the final file, local PostgreSQL:
`pnpm --filter @archipelago/api exec vitest run --config ./vitest.config.e2e.ts
test/reflections-week-locked.e2e-spec.ts`: exit 0, 17 passed, 0 failed.

Discrimination check (temporary edit of the test file, then restored to the hash below): with the Finalize
of W left out of the builder, and its two finalized-state guards removed, 12 cases fail at their AC
assertion (e.g. `post /contributions: expected 201 to be 409`; answers save `200` instead of `409`;
Events and Dashboard not finalized). The 5 that still pass assert what holds with or without finalization:
the current-week progress update, plan refusals (`422 week_in_past`, spec E2 / A1), live Dashboard
fields, absent `DELETE` routes and the OpenAPI operations.

Checks: `pnpm turbo run lint typecheck test --filter=@archipelago/api` (4 tasks successful, lint 0
warnings, 3994 unit tests passed), `node scripts/pattern-check.mjs --gate` (0 lines to fix), prettier
`--check` on the file. The whole e2e suite was not run here (plan, Checks).

## Green on entry

All 17 cases, by design: AC-1 to AC-5 state refusals and reads that the delivered Contribution gate, plan
use cases, `SaveWeekAnswers`, `FinalizeWeek` and the Dashboard already keep. Every delivered request
answered as spec E1 to E4 and the accepted-requests table state.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| apps/api/test/reflections-week-locked.e2e-spec.ts | 7f53b04158b909c1cd5f9b4b3e57e7faa54044487ba08b66b53ce887fd0ab48b |
