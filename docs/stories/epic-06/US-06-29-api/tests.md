---
artifact_type: test_report
story: US-06-29-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-22T15:21:10Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-29-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-29-api/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-29-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-05-api/spec.md, version: 2 }
---

# US-06-29-api — Tests

## Tests

All three rows are the same case: the `it.each` sweep of `expectedAttentionOf` (sizes 1–5), title
`sums to exactly 100, with whole percents of at least 1 and within one of the exact share, for every list of %i Goals (AC-2)`.
File: `apps/api/src/modules/focus/domain/expected-attention.spec.ts`.

| AC   | Test file                    | Test name                  | Level        |
| ---- | ---------------------------- | -------------------------- | ------------ |
| AC-1 | `expected-attention.spec.ts` | the sweep, 5-Goal instance | unit, update |
| AC-2 | `expected-attention.spec.ts` | the sweep, sizes 1–5       | unit, update |
| AC-3 | `expected-attention.spec.ts` | the sweep, 5-Goal instance | unit, update |

The change is in the sweep's body only: the per-list and per-Goal `expect` calls became one boolean
of plain comparisons (length, sum 100, and per Goal integer, `>= 1`, `>= floor(exact)`,
`<= ceil(exact)`); the first list that does not hold is kept, the loop stops, and one
`expect(broken).toBeUndefined()` reports it. Title, sizes, helpers and other cases are unchanged.

## Stubs

None.

## Red run

Made on the **unchanged** test file at `238699c`, from the repository root:
`pnpm turbo run test --force --continue -- --reporter=verbose` (0 cached), exit code 1.

- `sums to exactly 100, … for every list of 5 Goals (AC-2)`: `Test timed out in 5000ms`, 7019 ms
  (limit 5000 ms; AC-1 allows 2500 ms).
- api: 1 failed, 3744 passed (3745); 1 of 166 files failed. web: 13839 passed, no failure.

## Green on entry

The plan (TEST_FIRST, step 2) makes this a test-only story: the fix is the test itself, so the updated
case passes once edited. No stub and no forced failure.

- The updated sweep: the file alone, 24 of 24 passed, the 5-Goal case 35 ms. This is not AC-1 evidence.

**The new assertion can fail** (preparation only, not the AC-3 record): on a copy of the spec and the
calculation outside the repository, the copy returning `[21, 19, 20, 20, 20]` for five P3/P3, the
5-Goal case failed in 38 ms on `expect(broken).toBeUndefined()`, printing the five Goals and that
result; the equal-Goals case of size 5 failed too, as the plan expects.

**Left for IMPLEMENTATION** (plan → IMPLEMENTATION; recorded in `implementation.md`): AC-1's four or
more uncached full runs, and AC-3's temporary break of `expected-attention.ts` with its revert.

## Checks

`pnpm --filter @archipelago/api typecheck` and `lint`: no finding.
`node scripts/pattern-check.mjs --gate`: 0 lines to fix.

## Test file hashes

| Test file                                                      | SHA-256                                                          |
| -------------------------------------------------------------- | ---------------------------------------------------------------- |
| `apps/api/src/modules/focus/domain/expected-attention.spec.ts` | 9d7b33a75b42532b774da8845b6aa0cfbe62b08acc030019b59559d461d2bd35 |
