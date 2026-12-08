---
artifact_type: specification_review
story: US-00-24-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-08T09:06:48Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-24-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-24-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-24-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-24-web/spec.md, version: 2 }
verdict: PASS
---

# US-00-24-web — Spec review

## Verdict

PASS. Spec v2 resolves both blocking findings of v1. Clear now sets the mark from `onClick` with
`isModifiedClick`, as `PillLink` does, so jsdom specs can drive it. The effect moved into a feature
hook. Every story AC, D-04-15 decision, C1 and Spec-checklist item is covered and testable.

## Previous findings (v1)

| #   | Status   | Note                                                                                                                                                                        |
| --- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved | Mechanism, `goal-clear-filters-link.tsx` row, AC-1 tests and the modified-click Out-of-scope line now all use `onClick` + `isModifiedClick` (`components/ui/pill-link.tsx`) |
| F2  | resolved | `hooks/use-no-goals-yet-focus.ts` owns the `useMountEffect`. `GoalListEmptyFocus` makes one hook call and renders `null` (pattern §8)                                       |
| F3  | resolved | The open point keeps a fallback that holds in either order and asks planning for a transition spec                                                                          |
| F4  | resolved | AC-1 now says "does not scroll to the top (`scroll={false}`)", and the test asserts that `scroll: false` reaches `Link`                                                     |

## Findings

| #   | Severity     | Area               | Spec location                                                  | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Fix                                                                                                                                                                                                                                |
| --- | ------------ | ------------------ | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F5  | non-blocking | Testability / Size | Mechanism ("the bar stays mounted"); Open points, first bullet | The Mechanism says the bar "stays mounted across the navigation". Nothing establishes that: the page segment may remount when the search params change. AC-1 holds either way, because the `[href]` effect also runs on mount and takes the mark. The fallback for the case where the bar takes the mark first (`lastGoalFilterFocus()` plus a body-focus check) changes `pending-goal-filter-focus.ts`, but the Components table lists that file as "No change". | Planning writes the filtered → No-goals-yet transition spec first. It adds the fallback, and lists the util under Changes, only if that spec shows the bar can take the mark first. It does not rely on the "stays mounted" claim. |
| F6  | non-blocking | Testability        | Tests, AC-2 row                                                | AC-2 says Tab goes on to "the list". The jsdom row checks only Status → Project → Priority. The step from the bar into the list is left to the keyboard pass (pattern 12 "Keyboard rules"), but the spec does not say so in that row.                                                                                                                                                                                                                             | The plan's AC → test matrix names the keyboard pass (US-04-15-ops) for the step from the bar into the list.                                                                                                                        |

## Checked

- **Coverage: OK.** The spec covers story AC-1 to AC-4, C1, D-04-15 (Q1–Q4) and every
  Spec-checklist item: both triggers, the landing, the fallback, the mark semantics,
  `scroll={false}`, the Tab order, no strings, and the tests.
- **Testability: F5, F6.** Every AC has its own spec row. The modified click is out of scope with
  a reason, and a spec checks that it sets no mark.
- **Context: OK.** I compared these quotes with their sources, and they match:
  - D-03-48 (epic-03 `decisions.md`)
  - D-04-01 item 2 and D-04-15 (epic-04 `decisions.md`)
  - NFR-005 (BRD §9)
  - GOAL-AC-16/17/18 (EPIC-03)
  - pattern 9a (page-title landing) and pattern 12 "Keyboard rules"

  D-04-15 postdates `context.md` v1, and `clarification.md` carries it. No binding rule is missing
  from the packet.

- **Faithfulness: OK.** The destination, Back/Forward, the strings and the visuals are unchanged.
  Nothing is added beyond the ACs and D-04-15.
- **Boundaries: OK.** The new parts follow the §8 file roles. A component holds one trivial inline
  handler or one hook call, and the hook owns the effect. The code stays in `features/goals`
  (D-04-15). There is no BFF call, no api call and no schema use.
- **Security: OK.** There is no session, cookie or data effect, and no logging.
- **Contract: OK (n/a).** There is no api call and no mirrored field.
- **Design: OK.**
  - The mockup states 02 → 01, 03 Empty · Archived / filtered and Empty · no goals are named.
  - There are no corrections, and the variants (`ghost`, `outline`) are unchanged.
  - The existing `en`/`uk` keys are reused.
  - The landing uses `focus-ring`, and `h1` has `tabIndex={-1}` (`page-header.tsx`).
- **Conventions: OK.** No new project-wide convention.
- **Size and quality: OK.** Three new UI or hook files and three changed components make a small
  story. The open-point fallback is conditional (F5).
- **Risk: OK.** Both the story and the spec say `normal`.
