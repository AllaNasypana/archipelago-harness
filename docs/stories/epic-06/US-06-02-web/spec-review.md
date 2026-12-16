---
artifact_type: specification_review
story: US-06-02-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-16T16:20:05Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-web/context.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-02-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-02-web — Specification review

## Verdict

PASS — spec v2 fixes all four blocking findings of v1 (F1–F4). Nothing new is blocking. Two
points go to the owner at `HUMAN_SPEC_APPROVAL`: the row stacking below `sm` (F8) and the copy for
an empty eligible list (F7).

## Previous findings

| # | Status | How v2 fixed it |
| --- | --- | --- |
| F1 | resolved | Option (b): while saving, Cancel is `keepFocus disabled`, as in `complete-goal-dialog.tsx` (l. 46–47). This is stated in AC-3, the hook and UI states, and tested in `plan-form.spec.tsx`. The claim about the poll is gone. The lock holds until the form unmounts after `confirmed`/`plan_exists`, so `handleStored` can no longer run after Cancel. |
| F2 | resolved | Design → Table: three columns at every width and the table display is kept (README Foundations → Tables). The conflict with README Plan form is named under Open points and Out of scope (see F8). |
| F3 | resolved | `confirmWeeklyPlan` encodes `week` with `encodeURIComponent`, as `get-weekly-plan.ts` l. 99 does. The `confirm-weekly-plan.spec.ts` case mirrors `get-weekly-plan.spec.ts` l. 84. |
| F4 | resolved | AC-1 has the zero-eligible case (the `noGoalsLeft` hint, focus on Cancel). Tests are in `weekly-plan-create.spec.tsx` and `plan-form.spec.tsx`. |
| F5 | resolved | The header uses `columns.goal`, so no duplicate key is added. |
| F6 | resolved | A `201` with `plan: null` is `unexpected` (D-06-13), and a test covers it. |
| F7 | open (owner) | Still an Open point and not blocking. |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F7 | non-blocking | Design | Open points → "No eligible Goal at all" | Carried from v1. The empty form shows "All your active goals are in the plan." No copy may be invented. | Owner: keep the mockup text, or give new copy in a later story. |
| F8 | non-blocking | Design / Mobile | Design → Table; Open points "Row stacking"; Out of scope | README EPIC-06 Plan form ("Below `sm` a row stacks") cannot be met together with Foundations → Tables (table `display` kept). v2 keeps the table and leaves the stacking unbuilt until the owner decides. The table also has a cost at 320 px. `section-card` is `p-6`, and the existing `plan-table.tsx` cells are `px-4`. With a `w-20` field and the icon-button column, the Goal column keeps only a few dozen pixels of text. That holds NFR-006 (no horizontal scroll) but reads poorly. The spec states no cell padding below `sm`. | Owner, at approval: (a) accept the three-column table, and the planner then sets a smaller cell padding below `sm` so the Goal column stays readable at 320 px (checked in US-06-16-ops AC-3); or (b) amend one of the two README corrections. |
| F9 | non-blocking | States | AC-3 / AC-5 (Saving until the refresh lands) | After `confirmed` or `plan_exists` the form stays in Saving with Cancel disabled until the gate renders the plan. If that `router.refresh()` itself fails (a network loss right after the `201`), nothing releases Saving. The page recovers on the next re-read (D-05-18), which the hold lets through once nothing else is pending. | Optional, for the planner: a test that the hold does not block the form's own refresh (A1), or a note that recovery is the D-05-18 re-read. |

## Checked

- **Coverage: OK.** Story AC-1…5 map to spec AC-1…7. C1–C4 and A1 are covered, and so is every Spec-checklist item (the layout below `sm`: F8).
- **Testability: OK.** The zero-eligible focus case (F4) and Cancel while saving (F1) each have a test row.
- **Context: OK.** README Plan form (l. 595) and Foundations → Tables (l. 83), D-06-25 (decisions.md l. 339) and FR-051 (BRD l. 673) were re-checked against their sources. The quotes are faithful and no binding rule is missing.
- **Faithfulness: OK.** The AC-5 `warning` tone fits C3 ("toast") and existing stale-state toasts (`use-edit-goal-form.ts` l. 149). `MAX_PLAN_GOALS` is the README UI limit.
- **Boundaries: OK.** The work uses `withSameOrigin`, `sessionFailureResponse` and a `server.ts` entry, follows the pattern 08 roles, and is placed flat in `week-tab-gate/`. No business rule moves to the web.
- **Security: OK.** `week` is encoded (F3), the body is rebuilt from parsed keys, tokens stay server-side, and `session_*` redirects.
- **Contract: OK.** `ConfirmWeeklyPlanData`, `ListEligibleGoalsData` and the `201` `WeeklyPlanResponseDto` are in `packages/api-client`. No field is mirrored yet (C2).
- **Design (web): F8.** All UI states are covered, every key has `en` + `uk`, and the copy matches `weekly-focus.js`.
- **Conventions: OK.** The spec follows ADR-012, 013, 014, 016 §6 and 019, and D-05-19 (`useRereadHold` exists). The cited Next.js docs exist.
- **Size and quality: OK.** **Risk: OK** (`normal`).
