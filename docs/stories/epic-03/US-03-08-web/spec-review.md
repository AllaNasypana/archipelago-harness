---
artifact_type: specification_review
story: US-03-08-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-03T21:43:36Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-08-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-08-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-08-web/spec.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-08-api/spec.md, version: 1 }
verdict: PASS
---

# US-03-08-web — Spec review

## Verdict

PASS: spec v2 fixes the blocking finding of round 1. Complete's refusal toasts now wait until the dialog has closed. One non-blocking finding remains for the planner.

## Previous findings (v1)

- **F1** (blocking): **resolved**. The `useGoalState` judging bullet now shows `project_archived` / `goal_changed` / `unexpected` toasts for `complete` only after `closeByHook()` on the re-read edge. AC-7 states the order (close, focus on title, then the toast; never while the modal is open). Test rows 7 and 8 assert it. Reopen keeps its toast in `run()`, as Restore does.
- **F2** (non-blocking): resolved. `post-goal-transition.ts` produces `goal_changed` only for `complete` / `reopen`, and a test covers it.
- **F3** (non-blocking): resolved. Test rows 2 and 3 name the full pattern 12 dialog set.

## Findings

- **F4** non-blocking · Design / Testability · Components → `GoalStateActions` (Reopen Goal `isLoading={isBusy}`)
  - Finding: `isBusy` is shared by every call (`mutation.isPending || isRefreshing`). Until now only Restore used it, and Restore is never rendered next to Archive. A Completed Goal renders Reopen Goal and Archive together. During an Archive call and its re-read, Reopen Goal would therefore show the spinner and "Loading" and would be `aria-busy` and `aria-disabled` (`button.tsx`), even though Reopen is not pending.
  - Fix (planner): show Reopen's `isLoading` only while a `reopen` call or its re-read is pending, for example by tracking the current action. The second-press lock can stay on `isBusy`. Add one assertion: Archive pending on a Completed Goal → Reopen Goal is not `aria-busy`.

## Checked

- **Coverage:** OK. Story AC-1 to AC-5 map to spec AC-1 to AC-10. D-03-30, C1, C2 and every Spec-checklist item are in the spec: the routes, the `expected` list per endpoint, the outcome kinds, judging by status, the dialog, Reopen, the lock, the hints, the strings, the tests and the SQL acceptance note.
- **Testability:** OK, plus F4. Errors, refusals and pending each have their own AC (AC-6 to AC-8). The 320 px check is a manual check at `HUMAN_ACCEPTANCE`, and automated specs cover the other part of AC-10.
- **Context:** OK. I opened BRD BR-010 (l.198), FR-019 (l.471), decisions.md D-03-30 and README → Foundations "Dialogs" (l.83). Each matches the packet's quote, and nothing next to them binds the story beyond the packet. Out-of-scope items (GOAL-AC-22/25/29, D-03-05) are named.
- **Faithfulness:** OK. Every behavior traces to a rule ID, D-03-28, D-03-30 or R1–R15. The dialog copy and the action labels match mockup 09 (`dialog.complete`, actions block) word for word in `en` and `uk`. The Archive-like handling of an `unexpected` Complete whose re-read no longer offers Complete follows the approved US-03-07-web precedent.
- **Boundaries:** OK. `canCompleteGoal` and `canReopenGoal` only read the state the api returns (§3.2). The file roles follow pattern 08. 409 codes are mapped once, in `lib/api` (pattern 07). `withSameOrigin` is used, and the body is never read (pattern 11). The api-client stays server-only. The `bff` schema is untouched.
- **Security:** OK. Same-origin guard; bearer token server-side only; no log, no body forwarded; no retry (ADR-016 §6).
- **Contract:** OK. `CompleteGoalData` / `ReopenGoalData` exist. The 200 body is D-03-17 (`isGoalBody`). The 409 codes per endpoint match the api spec's Errors table: Complete has three, Reopen has two. There is no mirrored field, so no vector set.
- **Design (web):** OK, plus F4. Order and variants match the README → EPIC-03 "Details" and mockup 09: the lifecycle action, then Edit, then Archive, with one primary. All mockup 09 states are listed, and every new key has `en` and `uk` with no collision in `goals.details`. The app shell is untouched.
- **Conventions:** OK. Percent goes through `formatPercent` (ADR-020). No manual memoization (ADR-003). No new convention.
- **Size and quality:** OK. The story widens the US-03-07-web machinery without duplicating it.
- **Risk:** OK. `normal` in the story and in the spec.
