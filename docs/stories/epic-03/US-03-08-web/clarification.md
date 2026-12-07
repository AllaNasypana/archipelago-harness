---
artifact_type: clarification
story: US-03-08-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-03T21:40:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-08-web/story.md, version: 2 }
---

# US-03-08-web — Clarification

## Questions

### Q1 [bff] — `409 goal_archived` / `goal_progress_below_100` on Goal Details

- **Status:** answered
- **Question:** Complete can be refused with `409 goal_archived` (Goal archived in another tab) or
  `409 goal_progress_below_100` (progress lowered elsewhere, from EPIC-05 on), Reopen with
  `409 goal_archived`. D-03-28 covers only `project_archived`; today `callGoalTransition` maps both
  to `unexpected`. How does Goal Details show them?
- **Why it matters:** as `unexpected`, the archive precedent keeps the dialog open with "Try again"
  while the re-read page no longer offers the action — a retry gets the same `409`. Decides the BFF
  `expected` list, the outcome kinds, the dialog close rule and new strings.
- **Recommended:** list `[409,'goal_archived']` and `[409,'goal_progress_below_100']` as expected;
  handle them like D-03-28: re-read, close the dialog (focus to title) / immediate-action focus
  rule, one `warning` toast, no "try again"; the re-read page shows what is possible now.
- **Answer:** "Like D-03-28 (Recommended)"
- **Decision:** D-03-30 — both codes are expected in the BFF; re-read, dialog closes (focus to
  title) / immediate-action focus rule, one `warning` toast "changed elsewhere", no "try again".

### Q2 [copy] — Warning toast wording for Complete and Reopen

- **Status:** answered
- **Question:** D-03-28 and D-03-30 need `warning` toasts for Complete and Reopen refused by an
  archived Project or by the Goal's own state. Wording?
- **Why it matters:** new `en` / `uk` keys.
- **Recommended:** the four strings below, after `archiveProjectArchived` /
  `restoreProjectArchived`.
- **Answer:** "Use as proposed (Recommended)"
- **Decision:** C1 — keys in `goals.details`:
  `completeProjectArchived` "This goal's project was archived, so the goal wasn't marked as
  completed." / "Проєкт цієї цілі заархівували, тому ціль не позначено виконаною.";
  `reopenProjectArchived` "This goal's project was archived, so the goal wasn't reopened." /
  "Проєкт цієї цілі заархівували, тому ціль не відкрито знову.";
  `goalChangedNotCompleted` "This goal was changed elsewhere, so it wasn't marked as completed." /
  "Цю ціль змінили в іншому місці, тому її не позначено виконаною.";
  `goalChangedNotReopened` "This goal was changed elsewhere, so it wasn't reopened." /
  "Цю ціль змінили в іншому місці, тому її не відкрито знову."

### Q3 [acceptance] — Reaching a Goal at 100% at HUMAN_ACCEPTANCE

- **Status:** answered
- **Question:** No UI sets progress before EPIC-05. How does the human reach a Goal at 100% at
  acceptance?
- **Why it matters:** AC-1, AC-2 and AC-4 are otherwise only proven by specs with mocked reads.
- **Recommended:** `implementation.md` records one SQL statement for the local dev database
  (`UPDATE app.goals SET progress = 100 WHERE id = '<id>'`), run by the human on their own Goal;
  specs stay on mocked reads; no seed script or test-only endpoint.
- **Answer:** "SQL in implementation.md (Recommended)"
- **Decision:** C2 — as recommended.

## Decisions

- D-03-30 (Q1): `409 goal_archived` / `goal_progress_below_100` on Complete or Reopen are expected
  BFF outcomes, handled like D-03-28 with a "changed elsewhere" `warning` toast — recorded in the
  epic's decisions.md.
- C1 (Q2): four new `goals.details` keys with the `en` / `uk` wording above.
- C2 (Q3): acceptance at 100% via one SQL statement in `implementation.md` for the local dev DB;
  specs on mocked reads; no seed script, no test-only endpoint.

## Assumptions

- None beyond the repository answers R1–R15 in `context.md`, which the human did not veto.

## Out of scope

- Any control that sets progress, Progress Events, Progress History (EPIC-05, D-03-05).
- A seed script or test-only endpoint for a Goal at 100%.

## Needs an ADR

- None.

## Spec checklist

- Route `/goals/[id]`: the action sets by state (R1–R3): Active at 100% (Mark as Completed
  primary, Edit, Archive), Completed (Reopen Goal, Edit, Archive, all `outline`), none under an
  archived Project, Restore only for an archived Goal.
- BFF routes `POST /api/goals/[id]/complete` and `/reopen`: same-origin guard, body never read,
  adapters `complete-goal.ts` / `reopen-goal.ts` on `callGoalTransition`; `expected`: 401s,
  `[409,'project_archived']`, `[409,'goal_archived']`, and for Complete
  `[409,'goal_progress_below_100']`; mapping of every response to the browser.
- Outcome kinds in `features/goals` (widen `GoalTransition` and `GoalTransitionOutcome`); the hook
  judges Complete / Reopen by `status`, not only `archived`.
- Completion dialog: title, intro, four consequence bullets (percent through `formatPercent`),
  focus on Cancel, Cancel / Escape / outside click → no change and focus back to the trigger;
  pending (confirm `isLoading`, Cancel disabled, Escape / outside ignored); failure banner inside;
  close rule on success (focus to page title) and on D-03-28 / D-03-30 refusals.
- Reopen: immediate, pending `isLoading`, success → focus to page title, failure → `errors.unexpected`
  toast; D-03-28 / D-03-30 refusals → `warning` toast.
- Double-press lock until the re-read ends; no automatic retry (ADR-016 §6); re-read via
  `router.refresh()`.
- Progress hint: `at-max` for Active at 100%, `locked` for Completed.
- `en` + `uk` keys (R12, C1); no horizontal scroll at 320 px.
- Test matrix: route handler specs (mapping, same-origin), component / hook specs for every state
  above, queried by role and name; mocked reads at 100%.
- Acceptance note: the SQL statement of C2.

## Story changes

- AC-2 adds: a refusal because the Project was archived or the Goal changed elsewhere closes the
  dialog, re-reads the page and shows a `warning` toast with no "try again" (D-03-28, D-03-30).
- AC-4 adds: a refusal because the Project was archived or the Goal changed elsewhere re-reads the
  page and shows a `warning` toast (D-03-28, D-03-30).
- Notes: acceptance at 100% uses one SQL statement recorded in `implementation.md` (C2).
