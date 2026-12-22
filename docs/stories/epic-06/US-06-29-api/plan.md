---
artifact_type: implementation_plan
story: US-06-29-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-22T15:18:56Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-29-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-29-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-29-api/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-29-api/spec-review.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-05-api/spec.md, version: 2 }
---

# US-06-29-api — Implementation plan

## Approach

Make the sweep's loop faster; set no explicit limit, so Vitest's 5000 ms default stays in force and
AC-1's threshold is 2500 ms. The time goes into about 1.3 million `expect` calls, not into listing or
calculating: each list is checked with plain comparisons, and one assertion reports the first list that
breaks the rule. A trial copy outside the repository, file alone, took the 5-Goal case from 3364 ms to
26 ms with the same checks. Only the spec file changes.

## Changes

| #   | File (create / modify)                                                                 | What and why                                                                                                 | AC               |
| --- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------- |
| 1   | `apps/api/src/modules/focus/domain/expected-attention.spec.ts` (modify, at TEST_FIRST) | In the `it.each` sweep of sizes 1–5 only: replace the per-list and per-Goal `expect` calls by the loop below | AC-1, AC-2, AC-3 |

The loop of #1:

- For every list of `listsOf(size)`, compute the result and test one boolean made of all the checks:
  (a) length equals `size`; (b) sum is exactly 100; and for each Goal (c) integer, (d) `>= 1`,
  (e) `>= floor(exact)`, (f) `<= ceil(exact)`, with `exact` from the test's own `weightOf` as today.
  Write them as "holds" conditions, so `NaN` or `undefined` fails.
- Stop at the first list that does not hold and keep its `{ goals, result }`. After the loop, one
  assertion expects that value to be `undefined`, so the failure prints the list and the result.
- No collecting of all broken lists (a break of every list would build a huge diff) and no `expect`
  inside a condition.
- Unchanged: the title, sizes 1–5, `listsOf`, `KINDS`, `weightOf`, `sum`, the equal-Goals case and the
  example cases.

## Impact

- Production code, OpenAPI, client, Vitest config and package scripts do not change.
- The case count of the file and of the api suite does not change (24 and 3745).
- CI's timing cannot be observed inside the story; the margin under the limit covers it.
- Commit trailers: `Story: US-06-05-api`, `Defect: escaped`; no `Missed-by`.

## Patterns

| §   | Topic                 | How the plan follows it (Changes #)                                |
| --- | --------------------- | ------------------------------------------------------------------ |
| 3   | Test levels and files | A database-free unit test next to the code, run by `pnpm test`: #1 |

## Migration

None.

## Decisions

| Decision                                  | Choice and why                                                                                                                                                                                                                                                                                                                                    |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fix                                       | Faster loop, not an explicit limit: the slow case already overran 5000 ms under load (7062 ms), and a raised limit would only move the margin                                                                                                                                                                                                     |
| Capturing the time (AC-1; spec-review F2) | `pnpm turbo run test --force --continue -- --reporter=verbose`. **Deviation from the literal command:** the argument after `--` only changes the report; the default reporter need not name a case under 300 ms. Checked on the full run: both api and web accept it and the 5-Goal line carries its time. No config, script or log line is added |
| Reading a run                             | Redirect to a file outside the repository (about 19,000 lines), then read the line of `expected-attention.spec.ts` ending `for every list of 5 Goals (AC-2)` (colour codes included) and the api `Test Files` / `Tests` lines                                                                                                                     |
| Who does what                             | TEST_FIRST edits the test file (IMPLEMENTATION may not change a test's assertions); IMPLEMENTATION changes no file of the repository except its artifact                                                                                                                                                                                          |

### TEST_FIRST

1. **Red first, on the unchanged file:** one run of the command above. Red means the 5-Goal case times
   out **or** takes more than 2500 ms (it need not time out in every run). Seen at PLANNING on base
   `238699c`: `Test timed out in 5000ms`, 7062 ms; api 1 failed, 3744 passed; web 13839 passed.
2. Then apply #1 and record the file's hash. The case is green on entry by design (a test-only story,
   as US-06-12-api): record it under **Green on entry**; no stub, no forced failure.

### IMPLEMENTATION

No production change. Both proofs below are made here and recorded in `implementation.md`; neither is a
deferred manual check.

- **AC-1:** at least 4 runs in a row of the command above. Record per run: the 5-Goal time, the limit
  (5000 ms), the api `Tests` counts and whether any case of the file timed out. Each time is at most
  2500 ms. Judge the `@archipelago/api:test` task, not the overall exit code; a web failure (F10) is
  reported, not fixed. A run of the file alone or from the cache does not count.
- **AC-3:** temporarily make `expected-attention.ts` return `[21, 19, 20, 20, 20]` for five Goals all
  of weight 10 (five P3/P3), the last list of `listsOf(5)`. The sum stays 100, so only the share bound
  catches it, and reaching it proves the sweep runs to the end; no example case uses that list. Run
  `pnpm --filter @archipelago/api exec vitest run src/modules/focus/domain/expected-attention.spec.ts`.
  Expected: the 5-Goal sweep fails on its assertion showing that list and result, with no timeout (the
  equal-Goals case of size 5 fails too, which is expected). Undo by editing the file back (no
  `git restore` or `checkout`) and record that
  `git diff -- apps/api/src/modules/focus/domain/expected-attention.ts` is empty. Do this before the
  AC-1 runs, or rerun the file after the undo.

## AC → test matrix

| AC   | Test level | Test file                                                             | Cases (incl. boundaries)                                                                                      |
| ---- | ---------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| AC-1 | unit       | update `apps/api/src/modules/focus/domain/expected-attention.spec.ts` | the 5-Goal sweep: at most 2500 ms of 5000 ms in each of at least 4 uncached full runs; no timeout in the file |
| AC-2 | unit       | update `apps/api/src/modules/focus/domain/expected-attention.spec.ts` | sweep of sizes 1–5, every ordered list, checks (a)–(f); expectation unchanged, only how it is asserted        |
| AC-3 | unit       | update `apps/api/src/modules/focus/domain/expected-attention.spec.ts` | temporary break of the last 5-Goal list: assertion failure, not a timeout; reverted                           |

## Checks

- Baseline, plus at least one uncached `pnpm turbo run test --force --continue -- --reporter=verbose`
  with the 5-Goal time read from it (a cached replay proves nothing).
- REVIEW compares the new loop with AC-2 check by check, (a)–(f) (spec-review F1).
- `git diff 238699c -- apps/` lists only the spec file.
