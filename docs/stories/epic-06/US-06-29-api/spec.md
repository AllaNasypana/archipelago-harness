---
artifact_type: specification
story: US-06-29-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-22T15:14:11Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-29-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-29-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-29-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-05-api/spec.md, version: 2 }
---

# US-06-29-api — Make the exhaustive Expected Attention test fit its time limit

## Summary

The exhaustive unit test of `expectedAttentionOf` for lists of 5 Goals times out in uncached full
runs (epic review F7), so CI on `dev` can fail with no defect. It must finish within half of its time
limit and still prove BR-023 for every list. Only the test file changes.

## Acceptance criteria

- **AC-1** Given no Turborepo cache is used, when `pnpm turbo run test --force --continue` runs at
  least 4 times in a row from the repository root (api and web
  together), then in every run the api `test` task passes and no
  case of `expected-attention.spec.ts` times out. For each run the time of the 5-Goal case and the
  limit in force for it are recorded, and the time is at most half of that limit. _(EPIC_REVIEW F7;
  C1)_
- **AC-2** Given every ordered list of 1 to 5 Goals over the nine (Project, Goal) priority pairs, then
  the tests prove for each list: one whole percent per Goal, each at least 1,
  `floor(exact) <= value <= ceil(exact)` of that Goal's exact share, and a sum of exactly 100. No list
  is sampled, merged with another order of the same Goals, or left out. _(BR-023, WF-AC-33, epic §2.3 decision 31)_
- **AC-3** Given a local, uncommitted change that makes the calculation break AC-2 for some list of 5
  Goals, then the 5-Goal case fails on its assertion, not on time. _(AGENTS.md §5.2, Tests)_

## Out of scope

| Item                                                                                    | Why                                                                             |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| FR-031 example (50 / 23 / 27)                                                           | Already covered by the BR-023 example case of the same file; unchanged          |
| Reading current priorities (WF-AC-33, BR-023); advisory only, never auto-fills (BR-023) | The read and the form are unchanged (US-06-05-api and the web stories)          |
| D-06-07, D-06-15 (who computes; which Goals count)                                      | No production code changes                                                      |
| Epic technical recommendation: timezone, snapshot tests                                 | Other behaviour; its priority mapping and rounding tests are the ones kept here |
| Lists of more than 5 Goals                                                              | Story Notes; D-06-37 raised the plan limit, the sweep stays at 1–5              |
| The web test of epic review F10                                                         | Story Notes: a web failure in a run is reported, not fixed                      |

## Design — api

| Section                                                       | Content                                                                      |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| File changed                                                  | `apps/api/src/modules/focus/domain/expected-attention.spec.ts`, nothing else |
| Endpoints, Request DTO, Response DTO, Errors, OpenAPI, client | None, unchanged                                                              |
| Authorization, Persistence, Side effects, Shared vectors      | None                                                                         |
| Domain rules                                                  | BR-023, owned by `focus`; `expected-attention.ts` does not change            |

- **Fix:** `PLANNING` chooses between a faster loop and an explicit limit on the case (story Notes).
  An explicit limit is set in the spec file, not in `apps/api/vitest.config.ts` or a package script.
- **The 5-Goal case:** the size-5 instance of the `it.each` case titled `sums to exactly 100, with
whole percents of at least 1 and within one of the exact share, for every list of %i Goals (AC-2)`.
  It stays identifiable as that case in the run's records.
- **Kept:** the equal-Goals case (`gives equal Goals of %i the same share or one more to the earlier
one (AC-2)`) and the example cases of the file keep their inputs and expectations.
- **Limit in force:** Vitest's 5000 ms default (no `testTimeout` in `apps/api/vitest.config.ts`)
  unless the case sets its own.

## Tests

| Case | Level | The test asserts                                                                                                           |
| ---- | ----- | -------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | unit  | Recorded uncached full runs: api `test` task passes, no timeout in the file, 5-Goal time at most half its limit in each    |
| AC-2 | unit  | The sweep over sizes 1–5 asserts the AC-2 property for every list                                                          |
| AC-3 | unit  | With the temporary break, the 5-Goal case reports an assertion failure; the break is then reverted and the result recorded |

- AC-1 and AC-3 are command runs made and recorded inside the story, not deferred manual checks. A
  run of the file alone or one replayed from the cache is not evidence for AC-1.
- AC-1 is judged on the api `test` task: with `--continue`, a web failure (F10) still makes the whole
  command exit non-zero and is reported.
- Red run: the timeout of the 5-Goal case in an uncached full run, before the change (F7). No stub
  forces it; the file alone passes today and AC-2 holds by design.

## Open points

- **Capturing the time (AC-1).** Vitest's default reporter is not certain to name a passing case below
  `slowTestThreshold` (300 ms), so a faster case may print no time. `PLANNING` says how the time and
  limit are captured from the full run itself and checks that the method works through Turborepo.
- **Who edits the file.** The deliverable is itself a test file, so the plan says at which of
  `TEST_FIRST` and `IMPLEMENTATION` it changes, keeping the red run before the change and within the
  stage contract's "Test repairs".
- **CI** runs `pnpm test` on another machine; its timing cannot be observed inside the story. The
  half-limit margin (C1) is what covers it.
- **Commit trailers:** `Story: US-06-05-api`, `Defect: escaped`; no `Missed-by`.
