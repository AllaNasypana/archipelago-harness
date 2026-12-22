---
artifact_type: specification_review
story: US-06-31-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-22T19:51:13Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-31-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-31-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-31-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-31-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-09-web/spec.md, version: 6 }
verdict: PASS
---

## Verdict

PASS: F1, F2 and F3 are fixed in `spec.md` v2, and the fixes broke nothing next to them.

## Findings

No open finding. The findings of v1:

| # | Severity | Area | Spec location | State | Checked against |
| --- | --- | --- | --- | --- | --- |
| F1 | blocking | Faithfulness | Assertions → Reasons, "Owners of the hold", "No false release" | resolved | The code: `syncHold`, `disarm`, `leave` and `popSentinel` in `use-leave-guard-state.ts`; the layout effect of `useUnsavedChangesGuard`; `useRereadHold`. Both owners, who sets first and what each release waits for are right. The order "guard last" is marked as not proven under load |
| F2 | blocking | Testability | Out of scope; Tests, "A failure in the test file" | resolved | Out of scope now covers tests of other files only. A failure in the test file breaks the row of runs, and each cause has one outcome; none widens the diff without a revised spec, so AC-2 and AC-4 agree |
| F3 | non-blocking | Tests | Tests, "AC-1: release lands late" | resolved | The row names the AC-3 comparison as its evidence |

## Evidence (F1)

A throwaway copy of the hold-release test, outside the repository, logged every `setRereadHold` call
with its caller. Three runs, not under load, gave the same order after the undo:

1. guard `false`, then guard `true` (`leave()` pending); the block still holds.
2. block `false`; the hold stays `true`, because the guard has it.
3. guard `false`; only now is the hold released.

In run 3 the old assertion point came between steps 2 and 3 and read `true`: the failure of F10. The
release followed 0.6 ms later. On the first edit the guard set the hold about 4 ms before the block.

It is not a product defect: the guard holds on purpose while its leave steps back (comment on
`syncHold`, D-05-19).

## Checked

- **Coverage:** OK. Story AC-1 to AC-4, C1 and every Spec checklist item are present.
- **Testability:** OK. AC-1's negative case works whichever owner keeps the hold.
- **Tests:** OK. The table matches the 15 assertions made after an action, in kind and in waits / stays
  (C1); the four first-render ones are named. New claim in v2, that no leave guard is armed when the
  other "change" rows are read: true. Those forms are untouched, or `leave()` has already run after
  the `201` (confirmed-view test).
- **No false release:** OK. On the undo the guard drops and retakes its hold within one commit, and the
  block lets go only in a later effect, so the wait cannot pass early.
- **Context:** OK. The v1 review opened BR-021, FR-029, WF-AC-21, ADR-001 Decisions 1 and 2, D-05-19,
  D-06-32 and F10 with its Probe at the source; `context.md` is still v1. WF-AC-21 and F10 were
  opened again.
- **Faithfulness:** OK. The outcomes per cause use existing loop-back keys and add no requirement.
- **Boundaries:** OK, one test file and no product code.
- **Security, Contract, Design (web), Ops:** not applicable.
- **Conventions:** OK. The wait idiom exists in the file; no helper, `retry` or timeout.
- **Size and quality:** OK.
- **Risk:** `normal` is right.

## For the human

- `epic-review.md` F10 and the story Notes name only one of the two owners of the hold. The remedy
  they ask for is still right, and no AC changes; the spec has the full cause.
- The three probe runs under Evidence were made for the v1 review. This review read the code again and
  ran no test.
