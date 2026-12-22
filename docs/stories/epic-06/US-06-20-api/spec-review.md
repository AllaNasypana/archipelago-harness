---
artifact_type: specification_review
story: US-06-20-api
layer: api
version: 4
status: APPROVED
updated_at: 2026-12-17T12:46:42Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-06/US-06-20-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-api/context.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-20-api/spec.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-10-api/spec.md, version: 2 }
---

# US-06-20-api — Spec review

## Verdict

PASS — spec v4 applies the owner's R1 and R2 and stays consistent with AC-2, C1 and the code;
no blocking finding.

## Previous findings

| #     | Status   | Note                                                                                       |
| ----- | -------- | ------------------------------------------------------------------------------------------ |
| F1–F4 | resolved | Text unchanged since v2.                                                                   |
| F5    | resolved | Still under Open points for the owner and EPIC_REVIEW (non-blocking).                      |
| F6    | resolved | The carry-forward, read and plans e2e deep-equals are unchanged from v3.                   |
| F7    | resolved | Non-blocking; conditional `dayBounds` reads kept.                                          |
| F8    | resolved | Non-blocking; the generic key-list line still covers `focus-plan-read` `Object.keys`.      |

## Rerun check (spec v4: R1, R2)

- **R1**: `planTotalsOf` loses `needsReview`; `needsReviewOf` is the only place of the rule,
  the total reason included. Checked with grep: `planTotalsOf` is called only by
  `weekly-plan-assembler.ts` (two calls, two `ReturnType` uses), and the spec retypes both as
  `planTotalsOf & needsReviewOf`. The `weekly-plan.spec.ts` "planTotalsOf" `it.each`
  (totals 90, 100 ×3, 1, 99) loses its `needsReview` column. `needsReviewOf` takes the total,
  so the cases for 1, 90, 99 and 100 in `needs-review.spec.ts` keep every expectation. This is
  a move, not a loosening (stage contract, Test repairs).
- **R2**: AC-4 now clears the mark after a restore or reopen only for a Goal that is Active in a
  Project that is not archived. It agrees with AC-2 (completed in the week stays exempt) and with
  C1 (no completion stays a cause). Checked against the code: `RestoreGoal` (`restore-goal.ts`)
  keeps the status (BR-010), so a restored Goal completed before the week is still Completed, and
  the domain rule marks it. The new int case can use `app.restoreGoal` from
  `goals-test-module.ts` with `insertGoalTransition`. The domain unit case covers the restored
  Project. Story AC-4 is refined, not contradicted: the owner gave the wording.

## Findings

None new.

## Checked

- Coverage: OK. Every story AC, D-06-30, C1, C2 and the Spec checklist are covered. The R1/R2
  test changes are listed.
- Testability: OK. AC-4 now names each restore and reopen outcome.
- Context: OK. Context v2 is unchanged. BR-019 D44, FR-028, WF-AC-09/41–43 and D-06-30 were
  verified in v1.
- Faithfulness: OK. R2 follows BR-010 (status kept on restore) and adds no rule.
- Boundaries: OK. The rule is in `focus/domain`, completions come through `goals/contracts`,
  and week bounds come from `weeks`.
- Security: OK. Guards are unchanged, the completion read is scoped by Workspace, and nothing is
  logged.
- Contract: OK. OpenAPI and the client are regenerated. No validation rule is added, so there are
  no shared vectors.
- Conventions: OK.
- Size and quality: OK.
- Risk: `normal` matches the story.
