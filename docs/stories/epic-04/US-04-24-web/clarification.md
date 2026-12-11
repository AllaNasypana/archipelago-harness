---
artifact_type: clarification
story: US-04-24-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-11T15:50:29Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-24-web/story.md, version: 2 }
---

# US-04-24-web — Clarification

## Questions

### Q1 [design] — The muted Project line in the fixed Goal box

- **Status:** answered
- **Question:** Once the Project has its own read-only field, does the fixed Goal box keep the
  muted Project line under the Goal name (today in Edit and in Add from Goal Details), or show the
  Goal name only?
- **Why it matters:** with the line the Project is shown twice in each dialog; without it, three
  delivered expectations ("Health Plan" in the Goal box: `contribution-form-fixed.spec.tsx` AC-1,
  `edit-contribution-dialog.spec.tsx` AC-2, `use-contribution-form-fixed.spec.tsx`) change and the
  spec must list them as changed. Mockups 07 and 10 draw the line (no Project field yet, D-04-32).
- **Recommended:** Goal name only. The Project field is the one home of the Project, matching Add
  from the list, where the Goal shows its name and the Project is the select above it.
- **Answer:** "Goal name only (Recommended)"
- **Decision:** The fixed Goal box shows the Goal name only in Edit and in Add from Goal Details;
  the muted Project line is removed and the Project is shown once, in its own field.

### Q2 [design] — Look of the read-only Project

- **Status:** answered
- **Question:** How does the read-only Project look: the same `.readonly-field` box as the fixed
  Goal with a leading icon (`Layers`, as the read-only Project of Edit Goal), or the box without
  an icon?
- **Why it matters:** the mockups do not draw the field (D-04-32); the Goal box has the `Target`
  icon.
- **Recommended:** same box with the `Layers` icon (`aria-hidden`), so Project and Goal read as a
  pair and match Edit Goal's Project text.
- **Answer:** "Same box with Layers icon (Recommended)"
- **Decision:** The read-only Project is the `.readonly-field` box of the fixed Goal with a
  leading decorative `Layers` icon (`aria-hidden`).

### Q3 [copy] — A hint under the Project in Edit

- **Status:** answered
- **Question:** Does Edit get a hint under the Project, like the Goal's "A contribution's goal
  can't be changed."?
- **Why it matters:** a hint is a new `en`/`uk` key; the story names only the reused label.
- **Recommended:** no hint; the Goal hint already says the Goal is fixed and the Project follows
  from it (epic §2). Goal Details' Add has no hint today either.
- **Answer:** "No hint (Recommended)"
- **Decision:** The read-only Project has no hint in either dialog; no new `en`/`uk` key.

## Decisions

- C1 (Q1): The fixed Goal box shows the Goal name only; the muted Project line is removed in Edit
  and in Add from Goal Details. The three delivered expectations that look for the Project inside
  the Goal box change and are listed in the spec as changed expectations.
- C2 (Q2): The read-only Project is the `.readonly-field` box with a decorative `Layers` icon.
- C3 (Q3): No hint under the read-only Project; the only string is the reused label
  `contributions.form.project`.

## Assumptions

- None. R1–R10 of `context.md` → Answered by the repository were shown to the human and not
  vetoed.

## Out of scope

- Redrawing mockups 07 and 10 and the design README for the Project field (stories never write
  `docs/design/`; backlog → Open questions).
- The Project select of Add from the Contributions List (US-04-23-web, delivered).
- The real-browser keyboard re-run for the changed dialogs (US-04-26-ops, D-04-36 item 3).
- Any change to save bodies, the BFF, the api or OpenAPI: the Project is never sent.

## Needs an ADR

- None.

## Spec checklist

- The read-only Project in the shared form view: shown whenever the Goal is fixed (Edit, Add from
  Goal Details), above the fixed Goal, where Add from the list has its Project select (R3).
- Its markup and name: visible label from `contributions.form.project`, a `role="group"` box
  `aria-labelledby` the label, `.readonly-field`, `Layers` icon `aria-hidden`, the name wrapping
  at 320 px (R4, R8, C2); no hint (C3).
- Not focusable, not a Tab or Enter stop, not the first focus; first focus stays Date (Edit) and
  Hours (Goal Details); Tab-order tests unchanged (R5).
- Not a form value: not sent, not validated, does not count as a change for Unsaved Changes (R2,
  R6).
- The fixed Goal box shows the Goal name only (C1); the changed expectations named one by one:
  `contribution-form-fixed.spec.tsx` AC-1, `edit-contribution-dialog.spec.tsx` AC-2,
  `use-contribution-form-fixed.spec.tsx`.
- Data source: `FixedGoal.projectName`, already in state for both dialogs; no new read (R1).
- Where an extracted read-only box component goes, if one is extracted (R9, D-04-40).
- Locked, blocked and Completed states of Edit as delivered; name only, no badge (R7).
- `en` + `uk`: label reused, no new key.
- Manual checks: 320 px without horizontal page scroll for both dialogs, the real Tab order (R10).

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given Edit Contribution, then the dialog shows a Project field with the
  Contribution's Project, read-only like the Goal and in the same place as the Project select of
  Add; it cannot be changed and is not sent, and the Goal field shows the Goal name only.
  _(D-04-32 item 4, CON-AC-23, CON-AC-24)_
- AC-2 changed to: Given Add Contribution opened from Goal Details, then the dialog shows a
  Project field with that Goal's Project, fixed like the Goal there, and the Goal field shows the
  Goal name only. _(D-04-32 item 5, CF-02)_
- Notes: the sentence "Candidate question for CLARIFICATION: …" replaced by: "Clarified: the fixed
  Goal shows the Goal name only (the muted Project line is removed); the Project field is the
  read-only box with a `Layers` icon and no hint."
