---
artifact_type: clarification
story: US-06-07-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-16T20:45:54Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-07-web/story.md, version: 2 }
---

# US-06-07-web — Clarification

## Questions

### Q1 [bff] — Where the eligible Goals for Edit are read

- **Status:** answered
- **Question:** The form's Add a goal Select needs the eligible Goals. Today the gate reads them
  only when the week has no plan. Where are they read for Edit, and what does a failed read show?
- **Why it matters:** An extra gate read on every confirmed plannable week, or a new BFF `GET` with
  a loading state (ADR-019 one list, one place).
- **Recommended:** The gate also reads them when a plan exists and `canPlan`; a failed read shows
  `WeekLoadError`, as Create does. One place, the same helper, no new route.
- **Answer:** "With the page (Recommended)"
- **Decision:** The server gate also reads the eligible Goals when a plan exists and
  `canPlan`, and passes them as props; a failed read shows `WeekLoadError`, as Create does.

### Q2 [navigation] — What the page does after a successful save

- **Status:** answered
- **Question:** After `200`, does the page re-read from the server as D-06-25 decided for the
  confirm, or render the `200` body (D-06-13)?
- **Why it matters:** The badges, time and Edit Plan come from the server gate; D-06-25 is scoped to
  the confirm.
- **Recommended:** Refresh, as D-06-25; the BFF `PUT` answers `200` with no body.
- **Answer:** "Re-read, as Confirm (Recommended)"
- **Decision:** After `200` the page runs `router.refresh()` in a transition, the form stays in
  Saving until it lands, then the focus goes to the page title; the BFF `PUT` answers `200` with no
  body.

### Q3 [states] — Conflict state and Reload Current Plan

- **Status:** answered
- **Question:** On `409 stale_write`: (a) is the page re-read at once while the form keeps the
  warning; (b) what does Reload show and where does the focus go; (c) which controls stay enabled;
  (d) does a refused order-only save get the same state?
- **Why it matters:** AC-5 tests, the focus target, and whether Cancel returns to a stale read view.
- **Recommended:** (a) yes; (b) Reload closes the form, shows the new Current version, focus on the
  page title; (c) Cancel enabled, Add a goal disabled with the fields; (d) yes.
- **Answer:** "Yes, all four (Recommended)"
- **Decision:** On `409 stale_write`, for any save including an order-only one, the page
  re-reads at once and the form stays mounted, disabled, with the warning; Reload Current Plan
  closes it and shows the new Current version with the focus on the page title; Cancel stays
  enabled and Add a goal is disabled with the fields.

### Q4 [copy] — Edit wording for refused Goals

- **Status:** answered
- **Question:** The `refused` status line and the refused-row text say "to confirm the plan". What
  do they say in Edit?
- **Why it matters:** The mockup has "save" variants for the `over` and `needsReview` lines only.
- **Recommended:** The same sentences with "to save the plan" / "щоб зберегти план".
- **Answer:** "Yes, "save" wording (Recommended)"
- **Decision:** In Edit the refused status line and row text end "to save the plan" / "щоб зберегти
  план"; the full strings are in `context.md` Q4.

### Q5 [states] — Where Edit lives, and Cancel

- **Status:** answered
- **Question:** Is Edit page state or in the URL, and where does Cancel put the focus?
- **Why it matters:** Reload and Back behaviour, focus tests.
- **Recommended:** Page state, as Create; Cancel returns to the read view with the focus on Edit
  Plan.
- **Answer:** "Yes, like Create (Recommended)"
- **Decision:** Edit is page state, not in the URL; Cancel returns to the read view with the focus on
  Edit Plan, without a question.

## Decisions

- C1 (Q1): the gate reads the eligible Goals for a plan that can be edited; a failed read shows
  `WeekLoadError`.
- D-06-25, extended (Q2): after a save the page re-reads the plan from the server, as after the
  confirm — recorded in the epic's decisions.md.
- C2 (Q3): a conflict re-reads the page at once; the form stays disabled with the warning; Reload
  Current Plan → read view of the new Current version, focus on the page title; Cancel enabled, Add
  a goal disabled; the same for an order-only save.
- C3 (Q4): Edit uses the "save" wording for refused newly added Goals.
- C4 (Q5): Edit is page state; Cancel → read view, focus on Edit Plan.

## Assumptions

- None.

## Out of scope

- The leave guard (US-06-08-web); the 320 px check of the edit form (US-06-16-ops).

## Needs an ADR

- None.

## Spec checklist

- `WeekTabGate`: eligible Goals read for an editable plan, failed read (C1); Edit Plan visibility.
- Edit switch: page state, re-read hold, Cancel and focus (C4).
- `PlanForm` in edit mode: initial rows in plan order, `version`, retained Goals, submit label,
  hints; draft comparison unchanged / order-only / substantive, against the version the form opened
  with, also after the background re-read of a conflict.
- BFF `PUT /api/focus/plans/[week]`: same origin, body parsing (`version` ≥ 1), `200` with no body,
  error mapping; the `lib/api` adapter for `saveWeeklyPlan`.
- Outcomes: saved, order-only saved, stale (C2), newly added Goal refused (C3), week refusals,
  ambiguous failure with the draft kept and no retry.
- `en` + `uk` keys from `context.md` R6 and Q4.

## Story changes

- AC-5 changed to: Given `409 stale_write`, also for a new order alone, then one warning with Reload
  Current Plan appears and the form is disabled except Cancel; Reload closes the form and shows the
  new Current version with the focus on the page title; the unsaved numbers are lost; nothing
  retries.
- Notes added: Edit is page state, not in the URL; Cancel returns the focus to Edit Plan.
