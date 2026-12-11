---
artifact_type: clarification
story: US-04-23-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-11T13:47:42Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-23-web/story.md, version: 2 }
---

# US-04-23-web — Clarification

## Questions

### Q1 [design] — the order of the Projects (blocking)

- **Status:** answered
- **Question:** In what order does the Project select list its Projects?
- **Why it matters:** D-04-33 leaves it open; ADR-018 says the web never sorts again; the Goals read has no Project priority, so it cannot give the Projects List order alone.
- **Recommended:** API Project order (P1→P3, then name; ADR-018) through `requireAllProjects`, restricted to the Projects of offered Goals. It matches the Project filter of the same page and adds no NestJS call.
- **Answer:** "API Project order (Recommended)"
- **Decision:** The Projects are listed in the API Project order (P1→P3, then name; ADR-018) from `requireAllProjects`, restricted to the Projects of offered Goals; the web does not sort (D-04-41).

### Q2 [a11y] — the dialog's first focus (blocking)

- **Status:** answered
- **Question:** When Add Contribution opens from the list, does the focus start on Project (the new first field) or stay on Goal?
- **Why it matters:** D-04-05 says "first field that needs input"; mockup 06 says the focus starts on Goal; NFR-005 says Tab follows the visual order; the delivered AC-7 test asserts Goal.
- **Recommended:** Project: it is the first field and D-04-32 makes it the first step. Alternative: keep Goal through `initialFocus`.
- **Answer:** "Project (Recommended)"
- **Decision:** The dialog opens with the focus on Project; the delivered first-focus expectation changes from Goal to Project and the Tab order becomes Close, Project, Goal, Date, … (D-04-41).

### Q3 [states] — is a chosen Project alone an unsaved change?

- **Status:** answered
- **Question:** If the user only chose a Project and closes with Esc, an outside click or Close, are they asked Stay on Page / Discard Changes?
- **Why it matters:** FR-050 and D35 ask when values differ from the ones the form opened with; today's `hasChanges` ignores any Project.
- **Recommended:** Yes. The Project is a value of the form and it opened empty. Cancel still closes without a question.
- **Answer:** "Yes, ask (Recommended)"
- **Decision:** A chosen Project counts in `hasChanges`: Esc, an outside click and the close control ask Stay on Page / Discard Changes; Cancel closes without a question (D-04-41).

### Q4 [states] — can the Project be cleared back to "every Goal"?

- **Status:** answered
- **Question:** Once a Project is chosen (or filled from a Goal), can the user return to no Project, for example with an "All projects" option?
- **Why it matters:** D-04-32 has no such item; without one the only way to the full Goal list is to cancel and reopen the dialog.
- **Recommended:** No "All" option: changing the Project re-narrows the Goal choices, which covers D-04-32 items 1–3.
- **Answer:** "No clearing (Recommended)"
- **Decision:** C1: the Project select has no "All projects" option and cannot be cleared; another Project re-narrows the Goal choices.

### Q5 [copy] — the Goal option label

- **Status:** answered
- **Question:** Do the Goal options keep "{goal} — {project}" when a Project is chosen?
- **Why it matters:** BR-008 makes Goal names unique only per Project, so with no Project chosen two options can share a name; AC-1 says "as before".
- **Recommended:** Keep the label unchanged in every state: one rule, nothing changes for search or screen readers.
- **Answer:** "Keep it always (Recommended)"
- **Decision:** C2: the Goal options keep "{goal} — {project}" (`contributions.form.goalOption`) in every state.

### Q6 [states] — the chosen Project after a refused Goal

- **Status:** answered
- **Question:** A save refused with `goal_unavailable` re-reads the Goals. If that Goal was its Project's last offered Goal, the chosen Project leaves the options too. What does the Project select show?
- **Why it matters:** Today the refused Goal counts as none chosen; a stale Project would narrow the Goal select to nothing.
- **Recommended:** The Project counts as none chosen, as the Goal does; the Goal select offers every Goal and the Goal error stays under Goal.
- **Answer:** "Nothing chosen (Recommended)"
- **Decision:** C3: a chosen Project that is no longer among the options after the Goals are re-read counts as none chosen: the placeholder shows, the Goal select offers every Goal, the error stays under Goal.

### Q7 [copy] — label, required marker, placeholder, search text

- **Status:** answered
- **Question:** What do the label, the required marker, the placeholder and the search field of the Project select say and show?
- **Why it matters:** The story asks for `en` + `uk` keys; the Project is not required, and Note marks itself "(optional)".
- **Recommended:** `contributions.form.project` "Project" / "Проєкт", `projectPlaceholder` "Select a project" / "Оберіть проєкт"; no asterisk and no "(optional)"; the search keeps `fields.selectSearch`.
- **Answer:** "As proposed (Recommended)"
- **Decision:** C4: `contributions.form.project` "Project" / "Проєкт" and `contributions.form.projectPlaceholder` "Select a project" / "Оберіть проєкт"; no asterisk, no "(optional)"; the search field keeps `fields.selectSearch`.

## Decisions

- D-04-41 (Q1–Q3): order of the Projects, first focus on Project, a chosen Project is an unsaved
  change — recorded in the epic's decisions.md.
- C1 (Q4): no "All projects" option; the Project cannot be cleared.
- C2 (Q5): the Goal option label stays "{goal} — {project}" in every state.
- C3 (Q6): a chosen Project that left the options counts as none chosen.
- C4 (Q7): label and placeholder as Create Goal words them, no required or optional marker,
  default search text.

## Assumptions

- A1 (Q1): if the Projects read fails, the dialog shows the no-data state it already has for a
  failed Goals read (the packet's recommendation, not asked separately).

## Out of scope

- The Project select in Add from Goal Details and in Edit Contribution (US-04-24-web).
- An "All projects" option or any other way to clear the Project (C1).
- Any api or BFF change; the Project is not sent, validated or given an error (R1, R4).
- Redrawing mockup 06 and the README Form dialog text (backlog → Open questions).
- The real-browser keyboard re-run of the new field (US-04-26-ops).

## Needs an ADR

- None.

## Spec checklist

- Data: `requireContributionForm` gives the Project options in API order from `requireAllProjects`
  restricted to the Projects of offered Goals; each `GoalOption` carries its `projectId`; the
  result when either read fails (A1); the callers and harnesses that share these types.
- Form state: where the chosen Project lives (not in the save body), the three rules of D-04-32
  (narrow, fill from Goal, keep or clear the Goal on a Project change), and C3 after a refused
  Goal.
- `hasChanges` counts a chosen Project (Q3); Cancel stays silent.
- View: the Project `Field` + `Select` above Goal, only for Add without `fixedGoal`; Add from Goal
  Details and Edit render as today.
- Focus and keyboard: first focus on Project; Tab order Close, Project, Goal, Date, Hours,
  Minutes, Note, Cancel, Add Contribution; Enter on the closed Project select opens it and does
  not save; Ctrl/Cmd+Enter saves from it; the first failing field is still Goal.
- Delivered tests whose expectations change (first focus, Tab order, the Ctrl/Cmd+Enter loop):
  named with the new expectation, none loosened.
- Strings: the two new keys in `en` and `uk` (C4) and the key spec.
- Layout at 320 px: one column, full width, no horizontal page scroll.
- Goal option label unchanged (C2); the save body and the Goal error unchanged (R4).

## Story changes

Edits to story.md, applied after confirmation:

- `epic_refs`: add D-04-41, D-04-05.
- AC-1 changed to: Given Add Contribution opened from the Contributions List, then the dialog has a
  Project select above Goal that offers the Projects of the Goals the dialog offers (D-04-33) in
  the API Project order (D-04-41); no Project is chosen, the focus starts on Project, and the Goal
  select offers every Goal that can receive a Contribution, labelled as before. _(D-04-32,
  D-04-33, D-04-41, D-04-05, CF-01)_
- AC-4 changed to: Given a Goal chosen, when I change the Project, then the Goal stays when it
  belongs to the new Project; otherwise the Goal is cleared and the Goal select offers the new
  Project's Goals. Given a refused save after which the chosen Project is no longer offered, then
  no Project is chosen and the Goal select offers every Goal. _(D-04-32 item 3)_
- AC-5 changed to: Given the Project select, then it is the shared `Select` with the field surface,
  label "Project" and placeholder "Select a project" in `en` and `uk`, no required marker; Enter
  on it closed opens its list and does not save (D-03-37, FR-051); a chosen Project alone makes
  Esc, an outside click and the close control ask Stay on Page / Discard Changes (FR-050,
  D-04-41); the dialog fits at 320 px without horizontal page scroll; Save sends only the Goal,
  as before, and a missing Goal is still the Goal's error (CON-AC-02). _(D-03-46, FR-050, FR-051,
  BR-032, NFR-006, CON-AC-02)_
- Notes: the "Candidate questions for CLARIFICATION" sentence is replaced by: "Settled at
  CLARIFICATION: D-04-41 (order, first focus, unsaved change); no "All projects" option; the Goal
  option label is unchanged."
