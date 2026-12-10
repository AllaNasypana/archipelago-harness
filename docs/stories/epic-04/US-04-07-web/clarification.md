---
artifact_type: clarification
story: US-04-07-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-10T18:10:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-07-web/story.md, version: 2 }
---

# US-04-07-web — Clarification

## Questions

### Q1 [errors] — `week_finalized`: source or target week

- **Status:** answered
- **Question:** `409 week_finalized` is one code for the source or the destination week (D-04-30),
  and the web cannot tell which (ADR-014 → Web). What does this story show for it?
- **Why it matters:** the BFF mapping and an AC-4 test; with an unchanged Date, "Week finalized"
  under Date could mislead.
- **Recommended:** always under Date, as AC-4 and the design README → Refused dates say;
  US-04-13-web tells the source week apart ("No longer editable").
- **Answer:** "Under Date (Recommended)"
- **Decision:** `409 week_finalized` is always shown under Date ("Week finalized"), values kept; US-04-13-web separates the source-week case.

### Q2 [scope] — Codes left to US-04-13-web

- **Status:** answered
- **Question:** what does this story show for `409 stale_write`, `404 contribution_not_found`,
  `409 goal_archived`, `409 project_archived`, `403 forbidden`?
- **Why it matters:** generic banner vs the US-04-13-web states; the spec and tests depend on it.
- **Recommended:** the D-04-27 banner inside the dialog, values kept, `['contributions']`
  invalidated on settle; US-04-13-web replaces each with its own state. Until then a stale dialog
  is closed and reopened (the open dialog keeps its `version`).
- **Answer:** "Generic banner (Recommended)"
- **Decision:** `stale_write`, `contribution_not_found`, `goal_archived`, `project_archived`, `forbidden` show the D-04-27 banner inside the dialog, values kept, `['contributions']` invalidated on settle; after `stale_write` the user closes and reopens until US-04-13-web.

### Q3 [copy] — Failure banner text

- **Status:** answered
- **Question:** D-04-27 "Couldn't save the contribution. Try again." or mockup 10 "Couldn't save
  the changes. Try again."?
- **Why it matters:** a new message key or the existing `contributions.form.saveFailed`.
- **Recommended:** reuse `saveFailed`; D-04-27 is an owner decision and outranks the mockup.
- **Answer:** "Reuse D-04-27 (Recommended)"
- **Decision:** The banner reuses `contributions.form.saveFailed` ("Couldn't save the contribution. Try again."); no new key.

### Q4 [design] — Owner of the Edit dialog

- **Status:** answered
- **Question:** where does the Edit dialog live, given pattern 03's "one owner per page" and Add's
  `FormDialog` in the `(list)` layout?
- **Why it matters:** the component tree; whether a list re-read can unmount the open form.
- **Recommended:** a second owner `EditContribution` in the `(list)` layout holding the chosen row
  in local state, given to rows through a Context (pattern 05); the form mounts per opening.
- **Answer:** "Second owner (Recommended)"
- **Decision:** A second owner `EditContribution` in the `(list)` layout holds the chosen row in local state, given to the rows through a Context; the form mounts per opening.

### Q5 [a11y] — Focus on close when the Edit control is gone

- **Status:** answered
- **Question:** where does focus go on close when the row's Edit action no longer exists (the
  entry moved out of the range, or the row became read-only)?
- **Why it matters:** an AC-5 test and a manual check (NFR-005).
- **Recommended:** the page title (NFR-005 Dialogs, design README → Dialogs); otherwise the row's
  Edit action.
- **Answer:** "Page title (Recommended)"
- **Decision:** On close the focus returns to the row's Edit action, or to the page title when that action no longer exists.

## Decisions

- C1 (Q1): `week_finalized` → under Date, always.
- C2 (Q2): stale / not found / archived / forbidden → D-04-27 banner in the dialog until US-04-13-web.
- C3 (Q3): banner text = existing `contributions.form.saveFailed`.
- C4 (Q4): separate `EditContribution` dialog owner in the `(list)` layout, row passed via Context.
- C5 (Q5): focus on close → row's Edit action, else the page title.

## Assumptions

- A1 (Q2): after a `stale_write` in this story a second Save is stale again; the user closes and
  reopens the dialog. Accepted until US-04-13-web.

## Out of scope

- Cross-week status line, stale banner with reloaded values, "No longer editable", close-with-toast
  on a deleted entry (US-04-13-web); day-total warning in Edit (US-04-18-web); Delete
  (US-04-08-web); Restore buttons.

## Needs an ADR

- None.

## Spec checklist

- Route and component tree: `EditContribution` owner in the `(list)` layout, Context to rows, Edit
  icon action in the row actions cell with its accessible name (en/uk).
- Row eligibility: not `weekFinalized`, not `goal.archived`, not `project.archived`; widen
  `ContributionRow` with `version`, archived flags, `project.id`.
- Form reuse: Edit mode of `ContributionForm` / `useContributionForm` — stored-value baseline,
  Goal as fixed text with hint, Hours/Minutes prefill, no `requestId`, no day-total warning.
- BFF `PATCH /api/contributions/[id]` + `lib/api/update-contribution.ts`: same-origin, rebuilt
  body `{ date, durationMinutes, note, version }`, session failure, field mapping of
  `week_finalized` / `goal_not_active_on_date` / `date_in_future` to `date`.
- UI states: Default, Completed goal, refused dates, Saving, Server error banner (C2, C3), Unsaved
  changes; success closes and invalidates `['contributions']`, no toast.
- Focus return (C5), FR-050 / FR-051 behavior, 320 px manual check (ADR-021 Proposed).
- en + uk keys: title, Save Changes, row action label, Goal hint.
- Tests: AC → test matrix incl. the code-to-message mapping table.

## Story changes

- AC-4 changed to: Given the api refuses the new date (`week_finalized` — for the source or the
  target week, "Week finalized"; `goal_not_active_on_date`; `date_in_future`), then the message is
  under Date with the values kept and the stored entry unchanged; any other failure
  (`stale_write`, `contribution_not_found`, `goal_archived`, `project_archived`, `forbidden`,
  `5xx`, timeout, network) is the D-04-27 banner inside the dialog with the values kept.
  _(CON-AC-20, CON-AC-32, D-04-27)_
- AC-5: "the focus returns to the row's Edit action on close, or to the page title when that
  action no longer exists".
