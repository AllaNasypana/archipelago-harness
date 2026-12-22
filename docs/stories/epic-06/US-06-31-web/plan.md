---
artifact_type: implementation_plan
story: US-06-31-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-22T19:58:22Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-31-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-31-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-31-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-31-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-09-web/spec.md, version: 6 }
---

# US-06-31-web — Implementation plan

## Approach

Eight `isHeld()` assertions of one test file become `await waitFor(…)`, the idiom the file already
has; nothing else changes. The deliverable is test code, so TEST_FIRST makes the edit and
IMPLEMENTATION only measures. The load comparison runs the one test by name in many parallel
processes, on the real file before and after the edit, so no throwaway copy is needed.

Seen at PLANNING on base 9eb48b2 (18 cores; 400 runs, 32 parallel; the new version and the local
change were applied in memory, no file changed): old, 342 runs failed, all at line 1335; new, 400
passed; with the block's release disabled the new test failed at line 1335 only. One forced full run
took 50 s, exit 0.

## Changes

| #   | File (create / modify)                                                                                     | What and why                                                                                                                                                                                                                                                                                                                                                                        | AC         |
| --- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1   | `apps/web/src/features/focus/components/week-tab-gate/weekly-plan-create.spec.tsx` (modify, at TEST_FIRST) | The assertions at lines 206, 209, 295, 859, 1332, 1335, 1355 and 1357 become `await waitFor(() => expect(isHeld()).toBe(…));` with the same expected value (spec → Assertions, rows "waits"). Line 1345 already waits. Every other `isHeld()` assertion stays synchronous. No helper, timeout, `retry`, title, order or case change; each edit stays one line, so line numbers hold | AC-1, AC-2 |

## Impact

- No product code, config, script, dependency, string or contract changes. The hold (pattern §13,
  D-05-19) is consumed unchanged; the US-06-30-ops results stay valid.
- The case counts stay: 84 in the file; web 13839 and api 3745 at PLANNING.
- The load figures belong to this machine. If the old version does not fail, raise the runs or the
  parallel count and run **both** versions again with the new values (spec → Tests).
- A failure in the test file or in another file: route it as spec → Tests, "A failure in the test
  file", and spec → Out of scope say.
- Commit trailers: `Story: US-06-09-web`, `Defect: escaped`; no `Missed-by`.

## Patterns

| §   | Topic      | How the plan follows it (Changes #)                       |
| --- | ---------- | --------------------------------------------------------- |
| 8   | File roles | The spec stays next to its component: #1                  |
| 12  | Tests      | Component test in jsdom; no new mock, helper or setup: #1 |

## Migration (api `app` / web `bff`, if any)

None.

## Decisions

No library, pattern or Next.js API is introduced.

| Decision            | Choice and why                                                                                                                                                                                                                                                                                                       |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Load (AC-3)         | 400 runs, 32 parallel processes, one test per process (the command under Checks). A fresh process per run fails the old version far more often than F10's 153 of 2400, in about a minute                                                                                                                             |
| Local change (AC-1) | In `apps/web/src/hooks/use-reread-hold.ts`, the effect calls `setRereadHold(owner, true)` only when `isActive` and returns no cleanup: the block keeps its hold, the two earlier assertions still pass. Edited by hand, undone by hand; proof: `git diff --exit-code -- apps/web/src/hooks apps/web/src/lib` exits 0 |
| Who does what       | See below. IMPLEMENTATION may not change what a test does beyond a technical repair                                                                                                                                                                                                                                  |

### TEST_FIRST

1. **Red first, on the unchanged file:** the load command. Record the three counts; at least one
   failure at line 1335.
2. Apply #1.
3. The same load command on the new file: 400 passed, 0 failures.
4. AC-1 negative: apply the local change, run the one test (the `vitest run … -t …` of the command,
   once); it fails at line 1335 and nowhere earlier. Undo, run the proof.
5. Run the whole file once. In `tests.md`: the counts of steps 1 and 3, the AC-2 record (one row per
   `isHeld()` assertion of the file: line, result waits / stays / already waits, reason from spec →
   Assertions; first-render rows included), the file hash. Every case is green after step 2 by
   design (a test-only story): record that under **Green on entry**; no stub, no forced failure.

### IMPLEMENTATION

No file changes except `implementation.md`. Run AC-4: 10 runs in a row of
`pnpm turbo run test --force --continue`, nothing else loading the machine, each redirected to its own
file outside the repository. About 9 minutes in all: await each run separately, not one loop under the
10-minute default. Per run record the exit code and the `web:test` `Test Files` and `Tests` lines.

## AC → test matrix

| AC   | Test level                                | Test file                                                                                 | Cases (incl. boundaries)                                                                                                                                      |
| ---- | ----------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | component                                 | update `apps/web/src/features/focus/components/week-tab-gate/weekly-plan-create.spec.tsx` | "holds it after the first edit and releases it when the edit is undone": late release passes (evidence: AC-3); wait only, expected values unchanged           |
| AC-1 | component, run once with the local change | same file, not committed                                                                  | the same test alone: fails on the release only                                                                                                                |
| AC-2 | component                                 | update `apps/web/src/features/focus/components/week-tab-gate/weekly-plan-create.spec.tsx` | "change" rows pass with a wait and the same expected value (lines in #1); "still set", "never set", first render unchanged; the diff touches only the 8 lines |
| AC-3 | component, repeated by command            | same file                                                                                 | old version ≥ 1 failure at line 1335; new version 0 failures; same 400 runs × 32                                                                              |
| AC-4 | full unit run, by command                 | whole repository                                                                          | 10 runs in a row, no failure in the test file; exit code and web counts per run                                                                               |

No deferred manual check.

## Checks

The load command, from `apps/web`, `OUT` a new empty directory outside the repository (`mkdir` it
first):

```sh
seq 1 400 | xargs -P 32 -n 1 sh -c './node_modules/.bin/vitest run src/features/focus/components/week-tab-gate/weekly-plan-create.spec.tsx -t "releases it when the edit is undone" > "$0/$1.log" 2>&1' "$OUT"
grep -l '1 passed | 83 skipped' "$OUT"/*.log | wc -l                                             # passed
grep -l 'spec.tsx:1335:' "$OUT"/*.log | wc -l                                                    # release failed
grep -L '1 passed | 83 skipped' "$OUT"/*.log | xargs grep -L 'spec.tsx:1335:' | wc -l            # other
```

The three counts add up to 400 and "other" is 0; otherwise read those logs. A name that matches no
test would show 0 passed, not a success. Keep `xargs -n 1`: macOS `-I` rejects a command this long.

REVIEW, beyond the baseline: the load command once on the new file (400 passed); the diff of the
test file is the 8 lines; `apps/web/src/hooks` and `lib` have no diff; the AC-3 old counts and the
AC-4 table are read from the artifacts, not repeated.
