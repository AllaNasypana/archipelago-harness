---
artifact_type: clarification
story: US-04-13-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-10T19:18:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-13-web/story.md, version: 2 }
---

# US-04-13-web — Clarification

## Questions

### Q1 [states] — Which week a `409 week_finalized` refers to

- **Status:** answered
- **Question:** `409 week_finalized` does not say which week (D-04-30: "source or destination").
  The delivered code shows it under Date. AC-3 needs the locked state when the entry's own week was
  finalized. How does the dialog tell them apart?
- **Why it matters:** outcome mapping, a re-read, tests for both states.
- **Recommended:** (a) after `week_finalized`, re-read the list and look up the row:
  `weekFinalized: true` → locked state (AC-3); otherwise → under Date.
- **Answer:** "Re-read row (Recommended)"
- **Decision:** C1.

### Q2 [states/bff] — Source of the reloaded values after `stale_write`

- **Status:** answered
- **Question:** Where do the "reloaded saved values" (AC-2) come from, with no
  `GET /contributions/:id` and `useStaleEdit` doing only `router.refresh()`? What if the re-read
  list no longer holds the row?
- **Why it matters:** change to shared `src/hooks/use-stale-edit.ts` vs a feature hook; a new state.
- **Recommended:** extend `useStaleEdit` with an optional re-read (default `router.refresh()`),
  used with a refetch of `['contributions']`; take the fresh row by `id` from the list cache and key
  the form by its `version`. Row gone → close with the AC-4 toast; row not editable → locked state.
- **Answer:** "Extend hook (Recommended)"
- **Decision:** C2.

### Q3 [states] — Unsaved Changes in the locked state

- **Status:** answered
- **Question:** In the locked state, do Esc / outside click / close control ask Stay/Discard
  (FR-050, D35)?
- **Why it matters:** the guard in `useEditContributionForm`, tests.
- **Recommended:** no question; every close path closes at once, as Cancel.
- **Answer:** "No question (Recommended)"
- **Decision:** C3.

### Q4 [copy] — Toast text for a deleted entry

- **Status:** answered
- **Question:** AC-4 toast text (no mockup string, no `errors.contribution_not_found`).
- **Recommended:** "This contribution was deleted somewhere else." / "Цей внесок видалили в іншому
  місці." as `errors.contribution_not_found`.
- **Answer:** "Proposed text (Recommended)"
- **Decision:** C4.

### Q5 [a11y] — Focus in the locked state and after AC-4

- **Status:** answered
- **Question:** Focus (a) in the locked state, where Save is removed; (b) after AC-4 when the
  opener row disappears.
- **Recommended:** (a) Close, banner announced as alert; (b) the page title once the row is gone.
- **Answer:** "(a) Close, (b) title (Recommended)"
- **Decision:** C5.

### Q6 [states] — Order of notices; when the lock appears

- **Status:** answered
- **Question:** Order of notices above the actions; is the lock shown only after a Save refusal or
  also when a background refetch shows the row non-editable?
- **Recommended:** status line, then the one banner (locked replaces the rest; stale and
  save-failed exclusive), day-total warning first when it arrives (D-04-28). Lock only on a Save
  answer.
- **Answer:** "As proposed (Recommended)"
- **Decision:** C6.

## Decisions

- C1 (Q1): On `409 week_finalized` the dialog refetches `['contributions']` and looks up its row
  by `id`: `weekFinalized: true` → locked state (AC-3); otherwise (or row absent from the list)
  → the delivered "Week finalized" error under Date, values kept. No api change.
- C2 (Q2): `src/hooks/use-stale-edit.ts` gains an optional re-read function (default
  `router.refresh()`, so Edit Goal / Edit Project are unchanged). Edit Contribution passes a
  refetch of `['contributions']`; the fresh row is taken by `id` from the list cache, the form is
  reset to it (keyed by `version`) and the "changed somewhere else" banner is shown; the next save
  sends the new `version`. Re-read row absent → AC-4 behaviour (close, refresh, toast); present
  but not editable (`isEditableContribution` false) → locked state (AC-3). Save stays blocked
  until the re-read completes (ADR-012).
- C7 (Q1/Q2): `409 project_archived` / `409 goal_archived` on Edit → locked state (AC-3).
  `404 contribution_not_found` → AC-4.
- C3 (Q3): In the locked state no Unsaved Changes question is asked: Close, Esc, an outside click
  and the close control all close at once.
- C4 (Q4): `errors.contribution_not_found` — en "This contribution was deleted somewhere else.",
  uk "Цей внесок видалили в іншому місці."; shown with `showErrorToast` after the dialog closes.
- C5 (Q5): Locked state moves focus to Close; its warning banner is announced (`role="alert"`).
  After AC-4 the focus goes to the page title, since the opener row is gone.
- C6 (Q6): Above the actions: cross-week status line, then at most one banner — locked replaces
  every other; stale and save-failed are mutually exclusive; US-04-18-web's day-total warning
  goes first when it exists (D-04-28). The lock appears only as the answer to a Save, never from a
  background refetch.

## Assumptions

- A1 (C1/C2): A row filtered out of the current list (date range / filters) is treated as
  "absent": for `week_finalized` it falls back to the error under Date; for `stale_write` it is
  treated as deleted (AC-4). Edge case; challengeable at spec review.

## Out of scope

- A new api code distinguishing source vs destination week, or `GET /contributions/:id`.
- Locking the dialog from a background refetch without a Save.
- The day-total warning itself (US-04-18-web).

## Needs an ADR

- None.

## Spec checklist

- Outcome map additions in `to-update-contribution-outcome.ts`: `stale_write`,
  `project_archived`, `goal_archived`, `contribution_not_found`, and the `week_finalized` split (C1).
- BFF `GET` route + query hook for `GET /api/v1/weeks/of?date=` (R1–R3): session codes = no line,
  never blocks Save; status line shows both week ranges via `formatCalendarRange`; removed when
  back in the original week.
- `useStaleEdit` extension (C2) with unchanged default for existing users and tests for both.
- Dialog states: cross-week line, stale banner + reload, locked (fields disabled, Close only, no
  guard, focus on Close), deleted (close, invalidate list, toast, focus to page title).
- Order of notices (C6); `en` + `uk` keys under `contributions.edit` and
  `errors.contribution_not_found` (C4).
- Tests: Vitest + Testing Library for each AC, including the C1 branch both ways and the A1 edge.

## Story changes

Edits to story.md, applied after confirmation:

- AC-2 becomes: Given the save answers `409 stale_write`, then the dialog stays open, refetches
  the list, resets the form to the saved row and shows the "changed somewhere else" banner of Edit
  Goal; nothing is retried and a new save uses the new version. If the re-read row is gone it acts
  as AC-4; if it is no longer editable, as AC-3.
- AC-3 becomes: Given a save is refused because the entry stopped being editable (its own week
  finalized — `409 week_finalized` with the re-read row `weekFinalized` — or `409 goal_archived` /
  `409 project_archived`), then one warning is shown, the fields are disabled, Close is the only
  action and has the focus, and closing asks no Unsaved Changes question.
- AC-4 becomes: Given the save answers `404 contribution_not_found` (deleted in another tab), then
  the dialog closes, the list refreshes, the focus goes to the page title and the error toast says
  "This contribution was deleted somewhere else." (uk: "Цей внесок видалили в іншому місці.").
