---
artifact_type: context
story: US-06-29-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-22T15:11:06Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-29-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: ad76d6fa7c15 }
  - { path: apps/api/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/api/docs/api-patterns.md, commit: d8ff700121af }
  - { path: apps/api/docs/patterns/03-tests.md, commit: f50d890b4edd }
  - { path: docs/architecture/module-map.md, commit: 7fb603e2697f }
---

# US-06-29-api — Context

## Story in one line

The exhaustive BR-023 unit test of 5 Goals passes within its time limit in uncached full runs (api
and web together), still proving the rule for every list; only the test file changes.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-023

> - **Rule:** Weight(i) = 0.4 × ProjectPriorityWeight(i) + 0.6 × GoalPriorityWeight(i); Expected(i) = Weight(i) / Σ Weight × 100%, over the currently selected Focus Goals; PriorityWeight P1=3, P2=2, P3=1; integer % by largest-remainder method summing to exactly 100, ties broken by Goal order in the plan; uses current priorities; advisory only, never auto-fills.

#### FR-031

> - Given selected Goals with (Project, Goal) priorities (P1,P1), (P2,P3), (P3,P2), then Expected shows 50 / 23 / 27 and Planned inputs are not changed.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### WF-AC-33

> - **WF-AC-33:** Expected Attention uses current Project and Goal Priorities, with 40%/60% weighting, normalized to 100% across selected Focus Goals.

#### §2.3 decision 31

> 31. Normalize Expected Attention recommendations to total 100% **among selected Focus Goals**.

#### Technical recommendations — tests

> - Test priority score mapping, rounding, timezone conversion, and snapshot serialization. The mapping and the rounding are approved, not open (BRD D3, §3).

### docs/stories/epic-06/decisions.md

#### D-06-07

> - **Decision:** Proposed placement. Expected (BR-023) is a business rule, so only the api
>   computes it (root AGENTS.md §3.2; apps/web AGENTS → Web code principles).

#### D-06-15

> It counts every selected Goal of the caller's
> Workspace whatever its state (Completed, archived, of an archived Project), with its current
> priorities;

#### D-06-37

> - **Decision:** BR-019 as changed by BRD D46 (v1.11, Q47): a weekly plan has at least 1 distinct
>   Focus Goal; the limit of 5 is removed and the upper limit follows from the total ≤ 100 with at
>   least 1 per Goal: at most 100.

### docs/stories/epic-06/epic-review.md

#### F7

> | F7 | blocking | Checks | `apps/api/src/modules/focus/domain/expected-attention.spec.ts`, "sums to exactly 100 … for every list of 5 Goals" (US-06-05-api, `10aecf9`) | The test exceeds Vitest's 5000 ms timeout in 4 of 4 uncached full runs. Alone it takes 3.5 to 3.7 s. The assertions did not fail; the exhaustive loop is too slow. The Turborepo cache hides it locally. CI runs `pnpm test` on pushes to `dev`, so the merge push is likely to fail. The US-00-38-ops review reported it and no story took it | **Add an api story**: make the exhaustive case fit the limit with margin (or give it an explicit timeout) and keep the property it proves. Done when `pnpm turbo run test --force` passes several times in a row. Trailers `Story: US-06-05-api`, `Defect: escaped` |

## Existing code

| What                                                                                                | Where                                                          | Use                                                                    |
| --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Exhaustive case `sums to exactly 100 … for every list of %i Goals`, sizes 1–5, one `it.each`        | `apps/api/src/modules/focus/domain/expected-attention.spec.ts` | the case to fix (size 5)                                               |
| `listsOf(size)`, `KINDS` (nine pairs), `weightOf`, `sum`                                            | same file                                                      | the list generator and the test's own weights                          |
| Equal-Goals case, sizes 2–5                                                                         | same file                                                      | stays (story Notes)                                                    |
| `expectedAttentionOf(goals): number[]`                                                              | `focus/domain/expected-attention.ts`                           | under test; does not change                                            |
| Unit test config: no `testTimeout`, so Vitest's 5000 ms default holds                               | `apps/api/vitest.config.ts` (Vitest 4.1.12)                    | the limit in force                                                     |
| A per-test limit as the last argument of `it` (`20_000`)                                            | `*.race.int-spec.ts` in `goals/application`                    | the form an explicit limit takes here; no api unit spec sets one today |
| The sweep the accepted story asked for (1–5 Goals, all priorities, sum 100, integers, none below 1) | US-06-05-api `spec.md` → Tests                                 | the property to keep                                                   |

**Measured at this stage** (2026-12-22, base 238699c, the file alone, 24 of 24 pass), a baseline and
not evidence for AC-1:

| Case                 | Lists  | Time    |
| -------------------- | ------ | ------- |
| sums to 100, 4 Goals | 6,561  | 328 ms  |
| sums to 100, 5 Goals | 59,049 | 3582 ms |
| equal Goals, 5 Goals | 59,049 | 360 ms  |

The 5-Goal case makes 22 `expect` calls per list (2, and 4 per Goal), about 1.3 million. The
equal-Goals case walks the same lists and calls the same function in a tenth of the time, so listing
and calculating cannot account for more than about a tenth; the rest is what the slow case does per
list, mostly `expect` calls. The choice of fix stays with `PLANNING`.

## Answered by the repository

| #   | Question                                                          | Answer                                                                                                                                                                                                      | Source                                                                 |
| --- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| R1  | Does production code, the endpoint, OpenAPI or the client change? | No, only the spec file. No database, so no `int` or `e2e` level                                                                                                                                             | story Notes; `03-tests.md`                                             |
| R2  | May equivalent lists be merged (same Goals in another order)?     | No. Lists are ordered, the order breaks ties, and AC-2 leaves none out                                                                                                                                      | AC-2; BR-023                                                           |
| R3  | How tight is the share check today?                               | `floor(exact) <= value <= ceil(exact)`. This is stricter than "within one" (a whole share must be met exactly); do not loosen it                                                                            | the spec file; AGENTS.md §6                                            |
| R4  | Does the 100-Goal limit extend the sweep?                         | No, more than 5 Goals is out of scope                                                                                                                                                                       | story Notes; D-06-37                                                   |
| R5  | What proves AC-1?                                                 | At least 4 recorded runs of its exact command. The file alone or a cached run proves nothing. Not a deferred manual check: a command makes it                                                               | AC-1; story Notes                                                      |
| R6  | A web test fails in one of the runs (F10)?                        | Reported, not fixed; AC-1 needs the api test task to pass. `--continue` lets the other package finish                                                                                                       | story Notes; AC-1                                                      |
| R7  | Is the time of the 5-Goal case printed by the run?                | Not for certain: Vitest's default reporter names a passing test only above `slowTestThreshold` (300 ms), and a fast case may fall below it. `PLANNING` says how the time is captured in the full run itself | `apps/api/node_modules/vitest/dist/chunks/defaults.*.js`, `index.*.js` |
| R8  | What is the red run?                                              | The timeout in an uncached full run; the file alone is green today. AC-2 keeps passing by design; no stub is added to force a red run (precedent: US-06-12-api, a test-only story)                          | F7; US-06-12-api `tests.md`                                            |
| R9  | How is AC-3 shown?                                                | A temporary local break of the calculation for some list of 5 Goals; the 5-Goal case fails on its assertion; the break is reverted and recorded, never committed                                            | AC-3                                                                   |
| R10 | Where does CI run this?                                           | `pnpm test` on `ubuntu-latest`, on pull requests and pushes to `dev` and `main`. Its time cannot be seen inside the story                                                                                   | `.github/workflows/ci.yml`                                             |

## Questions for the human

### Q1 [acceptance] — not blocking

- **Question:** AC-1 asks for no timeout in 4 runs, and the Notes say the margin must hold under
  load, without a number. Should the spec fix one?
- **Why it matters:** CI runs on another machine (R10). A case that passes 4 local runs just under
  its limit would meet AC-1 and could still fail on `dev`.
- **Recommended:** Yes: in every recorded run the 5-Goal case takes at most half of its limit. It
  uses the times AC-1 already records and leaves the fix to `PLANNING`.

## Needs an ADR

None.

## Drift

- D-06-15 and the US-06-05-api spec say 1–5 Goal IDs; D-06-37 (BRD D46) raised the limit to 100. The
  later decision wins; no effect here (R4).

## Mockups (web)

Not applicable.
