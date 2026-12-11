---
artifact_type: clarification
story: US-04-08-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-10T20:50:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-08-web/story.md, version: 2 }
---

# US-04-08-web — Clarification

## Questions

### Q1 [states] — Delete refused because the row is no longer deletable

- **Status:** open
- **Question:** What does the dialog show for `409 week_finalized`, `project_archived` or
  `goal_archived` (the row stopped being deletable while the dialog was open)?
- **Why it matters:** AC-4 says every failure stays in the dialog, but mockup 13 draws only the
  generic "Couldn't delete … Try again." and a repeat can never succeed; D-04-20 says web stories
  show the matching messages, and the existing `errors.*` texts are worded for form fields. Decides
  banner copy and tone, whether Delete stays, the focus, and the tests of three codes.
- **Recommended:** as Edit's locked state (US-04-13-web): a `warning` banner "This contribution can
  no longer be deleted" / "Its week was finalized, or its goal or project was archived." (with
  `uk`), Delete removed so Cancel is the only action and takes the focus, and the list re-read so
  the row loses its actions; one text for the three codes.
- **Answer:** "Locked state (Recommended)"
- **Decision:** C1 — the three `409` codes show one `warning` banner (can no longer be deleted;
  week finalized or Goal / Project archived, `en` + `uk`), Delete is removed, Cancel takes the
  focus, and the list is re-read.

### Q2 [states] — Delete refused with `409 stale_write`

- **Status:** open
- **Question:** What does the dialog show for `409 stale_write` (an Edit elsewhere moved the entry
  to another date after the dialog opened)?
- **Why it matters:** D-04-31 says "reload the list"; AC-4 says the dialog stays open; the dialog's
  sentence then names the old date. Decides whether the dialog re-reads its entry, the banner copy,
  and whether a second Delete is offered.
- **Recommended:** the dialog stays open, the list is re-read, the sentence names the entry as the
  re-read row shows it, and a `warning` banner says "This contribution was changed somewhere else.
  Check it before you delete it."; Delete stays. A re-read without the row is "deleted" (R8); a
  re-read row that is no longer deletable is Q1's state.
- **Answer:** "Refresh and keep (Recommended)"
- **Decision:** C2 — on `409 stale_write` the dialog stays open, the list is re-read, the sentence
  names the entry as re-read, a `warning` banner "changed somewhere else — check it before you
  delete it" shows, and Delete stays; re-read without the row → deleted (R8); re-read row not
  deletable → C1's state.

### Q3 [states] — Delete while the api's today is unreadable

- **Status:** open
- **Question:** Edit is hidden while the api's today is unreadable (`open` is `null`); Delete does
  not need today. Is Delete shown then?
- **Why it matters:** where the Delete owner sits and one test.
- **Recommended:** yes, Delete depends only on the row's eligibility (R1).
- **Answer:** "Show Delete (Recommended)"
- **Decision:** C3 — Delete is shown on every eligible row (R1) whether or not the api's today
  could be read.

## Decisions

- C1 (Q1): `409 week_finalized` / `project_archived` / `goal_archived` → locked state: one
  `warning` banner text for the three codes, Delete removed, focus on Cancel, list re-read.
- C2 (Q2): `409 stale_write` → dialog stays open, list re-read, the sentence shows the entry as
  re-read, `warning` banner "changed somewhere else", Delete stays; the re-read decides deleted
  (no row) or locked (row no longer eligible).
- C3 (Q3): Delete does not depend on the api's today; only on row eligibility.

## Assumptions

- A1 (Q2): The dialog takes the entry it names from the re-read list by `id`; no separate
  single-entry read is added.

## Out of scope

- Delete from Goal Details (R13).
- Real-browser checks (ADR-021 is `Proposed`): 320 px and the keyboard path are manual checks at
  `HUMAN_ACCEPTANCE`; the dialog joins the keyboard pass of US-04-15-ops (D-04-11).

## Needs an ADR

- None.

## Spec checklist

- Route and placement: the row's `ghost` `icon` Delete beside Edit in `contribution-table.tsx`,
  accessible name "Delete: {duration}, {date}, {goal}" (R4), shown by `isEditableContribution`
  only, independent of the api's today (C3).
- Dialog owner that outlives the deleted row; `ConfirmDialog` reuse; focus on open (Cancel), on
  cancel (row's Delete button), after delete / `404` (page title), in the locked state (Cancel).
- Copy `en` + `uk` in a `contributions.delete` namespace: title, sentence, consequence list,
  buttons, generic failure banner (R3), locked banner (C1), changed-elsewhere banner (C2).
- `destructive` button variant in `button-variants.ts` (R5) and the token pairs in
  `theme.spec.ts`.
- UI states: Confirmation, Deleting (R6), Delete error (R9), Locked (C1), Changed elsewhere (C2),
  Deleted (R7/R8); session end (R10).
- BFF `DELETE /api/contributions/[id]` (R12), adapter `lib/api/delete-contribution.ts`, error
  mapping of every api code; browser request + outcome type; `CONTRIBUTIONS_QUERY_KEY`
  invalidation (no retry, ADR-016 §6).
- 320 px fit with `wrap-anywhere` on the Goal name (R14, AC-5).
- Tests per ADR-001: route handler mapping, outcome mapping, the dialog's states by role and
  name, the row action's visibility.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given a row in an open week whose Goal and Project are not archived, then it
  has a Delete action (icon button with an accessible name naming duration, date and Goal), also
  while the api's today cannot be read; other rows have none. _(CON-AC-18, CON-AC-26)_
- AC-4 changed to: Given a failure, then the dialog stays open: a `404` is treated as deleted; a
  `409 week_finalized` / `project_archived` / `goal_archived` shows a "can no longer be deleted"
  warning, removes Delete, focuses Cancel and re-reads the list; a `409 stale_write` re-reads the
  list, names the entry as it is now and warns it changed somewhere else, keeping Delete; any other
  failure shows the error inside the dialog. _(CON-AC-32, ADR-016 §5–6, D-04-20, D-04-31)_
- `epic_refs` gains D-04-20, D-04-31.
