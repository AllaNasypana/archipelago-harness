---
artifact_type: specification_review
story: US-00-23-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T08:24:07Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-23-api/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-23-api/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-23-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-23-api/spec.md, version: 1 }
verdict: PASS
---

# US-00-23-api — Spec review

## Verdict

PASS. The spec covers story AC-1..AC-3, decision C1 and every item of the Spec checklist. It keeps
the change to one adapter method and its int-spec, and adds nothing that D-03-49 / D-04-01 do not
support.

## Findings

| #   | Severity     | Area        | Spec location     | Finding                                                                                                                                                                                                                  | Fix                                                                                                                                                                              |
| --- | ------------ | ----------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Testability | AC-4; Tests AC-4  | "`git diff` touches only the adapter and its int-spec" is a review check, not a test. The rest of AC-4 is proven by suites that already exist and that the story leaves alone.                                           | PLANNING lists AC-4 in the AC → test matrix as "existing suites green + REVIEW checks the diff scope". No spec change is needed.                                                  |
| F2  | non-blocking | Testability | Tests AC-1a       | "the 3-row/limit-2 (and 150/100) scenario" leaves open whether the forced-plan test needs one scenario or both. For `SET LOCAL`, Open points leaves the choice of transaction handle to PLANNING.                          | PLANNING picks the scenario or scenarios that reproduce the overrun on the old statement. Under C1, TEST_FIRST records in `tests.md` whether the overrun reproduced.            |
| F3  | non-blocking | Testability | AC-3; Tests AC-3  | The first cleanup must hold the locks of the rows it deleted while its transaction stays open. `holdTransaction` does this as is: `work(tx)` runs `deleteExpired` and the transaction stays open until `release()`. The open point is therefore already settled. | No change. The test should check that the second call does not delete a row the first call selected (`counterRow` checks), and should not rely on the sum alone.                   |

## Checked

- Coverage: OK. Story AC-1 → AC-1. C1 → AC-1a. Story AC-2 → AC-2. Story AC-3 → AC-3. The story
  Notes (NFR-008 unchanged) → AC-4 and Out of scope. Spec checklist: the statement shape, the
  unchanged port, caller and fake, the absence of a schema change, the int tests per AC and the
  doc comment are all present.
- Testability: OK (F1, F2, F3). The edge cases have their own assertions: the boundary
  `expires_at = now`, a live row kept, another policy, fewer rows than the limit, and the
  remainder on a second call.
- Context: OK. D-04-01 item 1 and its Affects line, and D-03-49 Decision and Hands off to, match
  the source word for word: `docs/stories/epic-04/decisions.md` and
  `docs/stories/epic-03/decisions.md` §D-03-49. NFR-011 D26 matches the BRD. Its first line (user
  data kept until account deletion) does not bind counters. The spec handles R1 correctly as Out of
  scope. Neither source section holds another binding rule. NFR-008 and ADR-006 are met: the
  throttle is unchanged, and `now` is a parameter.
- Faithfulness: OK. The spec adds nothing beyond D-03-49, C1, R1–R7. Order `expires_at` (R2) is
  the existing behaviour.
- Boundaries: OK. The work stays in module `identity` in `infrastructure/` only, through
  `prismaClientOf(tx)`, the `app` schema and the existing index. There is no migration, no new
  dependency and no cross-module import.
- Security: OK. This is an internal adapter call, so no endpoint needs authorization. There are no
  logs and no personal data. All values go in as tagged-template parameters, with no SQL injection
  surface.
- Contract: OK. The story mirrors no validation rule, so it needs no Shared vectors.
- Conventions: OK. ADR-006 (`now` from the caller) applies. The story invents no convention, and
  the pattern 09 wording is left for Promote (R8).
- Size and quality: OK. It is one method, its doc comment and int tests. The SQL block is the shape
  the clarification checklist asked for, not a method body to copy.
- Risk: OK. `normal` matches the story.
