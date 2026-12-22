---
artifact_type: clarification
story: US-06-31-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-22T19:41:01Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-31-web/story.md, version: 2 }
---

# US-06-31-web — Clarification

## Questions

### Q1 [acceptance] — Which `isHeld()` assertions wait

- **Status:** answered
- **Question:** AC-2 makes an assertion wait when it "reads a change that can land later". Lines 206,
  209, 295, 859, 1355 and 1357 read a change made by a click or a re-render, not by an edit, and F10
  records no failure on them. Do they wait too, or only 1332 and 1335?
- **Why it matters:** it decides whether two or up to eight assertions change, and what the
  per-assertion record gives as the reason.
- **Recommended:** every row of kind "change" waits. The hold always moves in an effect after the
  action, Cancel also awaits `leave()`, and a wait still fails when the change never comes. "Still
  set" and "never set" rows stay as they are.
- **Answer:** "All 'change' rows wait (Recommended)"
- **Decision:** Every `isHeld()` assertion that reads a change of the hold made by a user action or a
  re-render waits for it (`waitFor`): lines 206, 209, 295, 859, 1332, 1335, 1355, 1357; 1345 already
  waits. "Still set" (278, 358, 385, 1362) and "never set" (818, 1352) assertions stay synchronous,
  and so do the four after the first render (152, 203, 589, 1329).

## Decisions

- C1 (Q1): all "change" assertions of `weekly-plan-create.spec.tsx` wait for the change; "still set",
  "never set" and first-render assertions stay as they are. Line numbers are those of `context.md`
  v1 (base commit 9eb48b2).

## Assumptions

- None.

## Out of scope

- `isHeld()` assertions in other test files (story, Out of scope).

## Needs an ADR

- None.

## Spec checklist

- The one file that changes, and that no product code changes.
- The per-assertion table for AC-2: line, expected value, kind, waits or stays, reason (C1).
- 1332 stays before the undo, so the wait at 1335 proves a release and not an untouched hold.
- How AC-1's negative case is shown (a local, uncommitted change that never releases the hold).
- AC-3: old and new version under the same load and number of runs, both counts recorded; the
  throwaway copy is not committed. AC-4: 10 uncached full runs, exit code and web counts per run.
- No case removed or skipped, no expected value changed; the test's name stays.
- Commit trailers `Story: US-06-09-web`, `Defect: escaped`.

## Story changes

Edits to story.md, applied after confirmation:

- AC-2 changed to: Given every other `isHeld()` assertion of `weekly-plan-create.spec.tsx` that
  follows an edit or another user action, then each is checked for the same early read and the result
  is recorded per assertion: one that reads a change of the hold made by an edit, a click or a
  re-render waits for it, one that reads a hold that is still set or was never set stays as it is. No
  case is removed or skipped and no expected value changes. _(epic review F10; clarification C1)_
