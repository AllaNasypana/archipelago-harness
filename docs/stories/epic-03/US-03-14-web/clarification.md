---
artifact_type: clarification
story: US-03-14-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-05T21:03:21Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-14-web/story.md, version: 2 }
---

# US-03-14-web — Clarification

## Questions

### Q1 [states] — The locked Project archived while the form is open (D-03-38)

- **Status:** answered
- **Question:** The locked Project was archived after the form opened and the submit answers
  `409 project_archived`: (a) error at the Project, values kept, the field becomes the select of
  the remaining Active Projects (none selected; empty if none left, error stays), or (b) the
  Project stays locked text with the error, the only way on is the back link or Cancel?
- **Why it matters:** it decides AC-4's design, the hook (`refusedProjectIds`, unlock state), the
  focus target (a text has no focusable control: under (b) the error must be announced without
  focus), and whether `errors.project_archived` ("… Choose another project.") still fits — under
  (b) it does not and new `en`/`uk` text is needed.
- **Recommended:** (a). It keeps the delivered refusal flow (US-03-03-web AC-4), the focus target
  and the existing string; the typed Goal is not lost (GF-01 step 6).
- **Answer:** "(a) Unlock to a select (Recommended)"
- **Decision:** On `409 project_archived` the error is shown at the Project, the other values are
  kept and the locked text becomes the select of the remaining Active Projects, none selected
  (empty with the error if none are left); `errors.project_archived` is reused. D-03-38 DECIDED.

### Q2 [copy] — Hint under the locked Project

- **Status:** answered
- **Question:** Under the locked Project, show Edit's hint "A goal's project can't be changed." /
  "Проєкт цілі змінити не можна." unchanged, or a Create-specific hint?
- **Why it matters:** AC-1 says "the same way Edit Goal shows it"; a new hint needs `en` + `uk`
  keys and a prop on `GoalProjectText`.
- **Recommended:** reuse the Edit hint as is: true on Create too (GOAL-AC-09), no new string.
- **Answer:** "Reuse Edit's hint (Recommended)"
- **Decision:** The locked Project shows `goals.edit.projectHint` unchanged; no new key and no new
  prop on `GoalProjectText`.

### Q3 [navigation] — Back link and Cancel after the refusal (only if Q1 = (a))

- **Status:** answered
- **Question:** After the refusal unlocks the field, do the back link and Cancel keep returning to
  the (now archived) Project, and does its name stay as the back link label?
- **Why it matters:** the header is rendered by the Server gate from the origin; changing it needs
  client state or a re-read (US-03-03-web C2: no re-read).
- **Recommended:** keep them: the origin did not change, and Project Details shows the Project as
  archived.
- **Answer:** "Keep the archived Project (Recommended)"
- **Decision:** After the refusal the back link (labelled with the Project's name) and Cancel still
  return to that Project's Details; the header is not re-rendered and nothing is re-read.

## Decisions

- D-03-38 (Q1): option (a), the refusal unlocks the Project into the select of the remaining
  Active Projects — recorded in the epic's decisions.md.
- C1 (Q2): the locked Project reuses Edit's hint `goals.edit.projectHint` as is.
- C2 (Q3): after the `project_archived` refusal the back link and Cancel keep returning to the
  origin Project.

## Assumptions

- None.

## Out of scope

- Enter on a closed select (D-03-37, US-00-21-web).
- Runbook rows GF-1 and GP-2 (US-03-15-ops); design README and mockup 06 (D-03-36 Promote at
  HUMAN_ACCEPTANCE).
- Any api or BFF change.

## Needs an ADR

- None.

## Spec checklist

- Lock condition: `resolveCreateGoalOrigin` → `kind: 'project'` only; `goals` and `unavailable`
  keep the select (AC-3 states unchanged).
- Locked Project: `GoalProjectText` with Edit's hint, no focusable element, long names wrap; the
  Progress 0% of Create still shown (context R8).
- The Project id still reaches the submit and is validated by `createGoalSchema` (context R3).
- Enter in Name → Priority on the locked form; Tab order; `hasChanges` with only the lock = false.
- Refusal `409 project_archived` (D-03-38 (a)): error at the Project with focus, no toast, values
  kept, text → select of the remaining Active Projects, none selected; the case with none left;
  resubmit with another Project; back link and Cancel unchanged (C2); leaving asks (context R12).
- UI states at 320 px; strings: none new expected, `en`/`uk` parity if any appears.
- Tests of US-03-03-web that assert "can be changed" and its AC-4 select flow, changed on purpose.

## Story changes

Edits to story.md, applied after confirmation:

- AC-4 changed to: Given the locked Project is archived while the form is open, when I submit,
  then no Goal is created, the refusal is shown at the Project, my other values are kept and the
  Project becomes a select of my remaining Active Projects with none selected (empty, with the
  refusal, if none are left); the back link and Cancel still return to that Project.
  _(GOAL-AC-40, BR-009, D-03-38)_
