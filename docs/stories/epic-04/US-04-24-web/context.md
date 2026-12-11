---
artifact_type: context
story: US-04-24-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T15:41:07Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-24-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-23-web/spec.md, version: 3 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 700953901e46 }
  - { path: docs/architecture/module-map.md, commit: 50121c065dd6 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 700953901e46 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 7a400c55fabc }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 7a400c55fabc }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 7a400c55fabc }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
---

# US-04-24-web — Context

## Story in one line

A view-only change in `features/contributions`: Edit Contribution and Add Contribution opened from
Goal Details show the Goal's Project as its own read-only field (label "Project" / "Проєкт",
above the fixed Goal, where Add from the list has its Project select), never sent and never
editable; the data is already in both dialogs (D-04-32 items 4–5, epic §2).

## Sources

### docs/stories/epic-04/decisions.md

#### D-04-32 — A Project select narrows the Goals of Add Contribution

> - **Decision:** The Add Contribution form gets a Project select:
>   1. Choosing a Project narrows the Goal select to that Project's Goals.
>   2. Choosing a Goal while no Project is chosen fills the Project with that Goal's Project.
>   3. Changing the Project while a Goal is chosen keeps the Goal when it belongs to the new
>      Project; otherwise the Goal is cleared and the list shows the new Project's Goals.
>   4. Edit Contribution shows the Project read-only, like the Goal.
>   5. Add Contribution opened from Goal Details shows the Project fixed, like the Goal there.
>      A Contribution still stores only its Goal; the Project stays derived from it (epic §2), so the
>      api contract does not change. Epic §6 Create dialog, CF-01, CF-02 and the design README →
>      EPIC-04 → Form dialog / mockups 06, 07, 10 do not draw the field yet (backlog → Open
>      questions).

#### D-04-41 — Order, first focus and unsaved change of the Project select

> - **Decision:** The Project select of a Contribution dialog lists its Projects in the API Project
>   order (P1→P3, then name; ADR-018), restricted to the Projects it offers (D-04-33); the web does
>   not sort them. Add Contribution opened from the Contributions List starts with the focus on
>   Project, its first field (D-04-05). A chosen Project alone is a changed value: closing by Esc,
>   an outside click or the close control asks Stay on Page / Discard Changes (FR-050, D35).

#### D-04-05 — A filled `destructive` button and a form dialog

> A dialog that holds a form is
>   `max-w-lg`, has a close control in the title row, opens with the focus on its first field that
>   needs input, and has 16 px padding below 360 px

#### D-04-36 item 3 — keyboard re-run

> 3. As D-04-11, the keyboard pass is re-run for the rows the new Project fields change (Add,
>      Edit, Add from Goal Details, the filters from Goal Details) by one ops story,
>      US-04-26-ops, after the last web story.

#### D-04-40 — Parts of a component folder are flat

> - **Decision:** Under `features/<feature>/components`, a component whose only importers are in one
>   component folder is a part of that folder and sits flat in it, also when it is a part of a
>   part (`goal-contributions/` holds its gate, view and table side by side): no nested
>   sub-folders. A component imported from two or more component folders gets its own top-level
>   folder (the `dialog-overlay` precedent of US-00-27-web). Test harnesses in `src/test/` do not
>   count as importers.

### docs/epics/EPIC-04_Contributions_Management.md

#### §1 Out of scope

> - Moving an existing Contribution to a different Goal.

#### §2 Project derived from the Goal

> Project is derived through the Goal; the UI displays it but a Contribution does not change Project independently.

#### §3 Edit

> - Goal ID is immutable; only Date, Duration, and Note may change.

#### §6 Create Contribution dialog — from Goal Details

> - From Goal Details, Goal is preselected.

#### §6 Edit Contribution dialog

> - Prepopulate existing Goal (read-only), Date, Hours, Minutes, Note.

#### CF-02 — Create from Goal Details

> 1. Open `/goals/[id]`.
> 2. Select **Add Contribution**.
> 3. Dialog opens with Goal preselected.
> 4. Enter remaining fields and Save.
> 5. Remain on Goal Details; refresh relevant aggregates.

#### CF-04 — Edit Contribution

> 1. Select an editable Contribution.
> 2. Open prefilled Edit dialog.
> 3. Change Date, Duration, or Note; Goal remains locked.

#### CON-AC-23, CON-AC-24

> - **CON-AC-23:** Edit dialog is prefilled with stored values.
> - **CON-AC-24:** Goal is immutable after Contribution creation.

#### §10 EPIC-03 integration

> - Goal ID is fixed for each Contribution; Project is derived from Goal.

#### Shared MVP mobile release gate

> Responsive web, no native app. Add Contribution (dialog and save) must be fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### Shared MVP localization release gate

> UI text must be externalized/localization-ready from initial implementation. User-authored Project/Goal names and Contribution descriptions are not translated automatically.

### docs/product/archipelago-business-requirements.md

#### FR-022 — Add Contribution (dialog from Goal Details)

> - Given an eligible Goal, when Goal/Date/Duration are entered in the dialog (from `/contributions` or Goal Details), then it is saved, the dialog closes, and aggregates refresh; no success notification (FR-049).

#### FR-024 — Edit Contribution

> - **Acceptance criteria:** Goal locked; Date/Duration/Note editable; cross-week move only if both weeks open, else whole update rejected.

#### BR-032 — Localization

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-050 — Unsaved changes in create and edit forms

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
> - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
> - Given the user presses **Cancel** on the form, then the form is left without a question.
> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.
> - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).

#### FR-051 — Enter in create and edit forms

> - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
> - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
> - Given a multi-line text field, then Enter adds a new line.
> - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.
> - Sign in, registration and the password forms are not changed: Enter submits them.

#### NFR-005 — Accessibility

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — Forms

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

#### NFR-005 — Dialogs

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### NFR-006 — Devices

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007 — Visual direction

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/design/README.md

#### Foundations → Dialogs

> - **Dialogs** (BRD NFR-005, D39). The focus stays inside an open dialog and the page behind it
>   is inert (the Radix modal behaviour; no `inert` attribute, D-03-08). A confirmation opens with the focus on Cancel. On close the focus returns to the
>   control that opened the dialog, or to the page title when the action removed that control;
>   Unsaved Changes opened over a dialog form returns it to that form. A dialog that holds a form
>   (owner, 2026-12-07; first used by Add / Edit Contribution) is wider (`max-w-lg`), has a close
>   control in the title row and opens with the focus on its first field that needs input; its
>   padding is 16 px below 360 px.

#### Foundations → Mobile

> The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen.

#### EPIC-04 → Form dialog

> Add and Edit are one form in a dialog wider than a confirmation (`max-w-lg`),
>   with a close control in the title row, one column, Cancel left of the one primary button; at
>   320 px it fills the width with a 16 px margin and scrolls inside.

#### EPIC-04 → From Goal Details

> Add Contribution is an `outline` button in the section heading; in its dialog the
>   Goal is text that cannot be changed.

#### EPIC-04 → Edit

> - **Edit.** The Goal is text that cannot be changed.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;

## Existing code

All paths under `apps/web/src/features/contributions/` unless named.

| What | Where | Use |
| --- | --- | --- |
| Shared dialog markup of Add and Edit; renders the Project `Select` only when `state.projects` is set, then either the fixed-Goal box (`fixedGoal`) or the Goal `Select` | `components/contribution-form-view/index.tsx` | the one file the read-only Project goes into |
| Fixed-Goal box: `<p id>` label `texts.goal` + `div role="group" aria-labelledby` the label, `tabIndex={-1}` (`fixedGoalRef`, the focus target of a Goal error), `focus-ring readonly-field`, `Target` icon, name + muted `fixedGoal.projectName` line; Edit adds `goalHint` | same file | the naming pattern AC-3 asks for ("as the Goal field is named") |
| `FixedGoal = { id, name, projectName }`; `ContributionFormState.fixedGoal`, `projects?` (Add from list only) | `types.ts` | Project name already in state for both dialogs; no new read |
| Edit: `fixedGoal: { id: row.goal.id, name: row.goal.name, projectName: row.project.name }`; returns no `projects` | `hooks/use-edit-contribution-form.ts` | Project of the Contribution, from the list row (also after a stale reload) |
| Goal Details: `toGoalContributionForm` → `goal: { …, projectName: goal.project.name }`; `GoalContributionDialog` passes `{ today, goals: [], projects: [] }` + `fixedGoal` | `utils/to-goal-contribution-form.ts`, `components/goal-contributions/goal-contribution-dialog.tsx` | Project of the Goal; hook adds no `projects` with `fixedGoal` (`hooks/use-contribution-form.ts` l. 196) |
| First focus: Edit `initialFocus="[data-date-picker-trigger]"`; Goal Details lands on Hours | `components/contribution-edit-gate/edit-contribution-form.tsx`; `FormDialogContent` → `focusFirstField` | a read-only Project must not take the first focus |
| `.readonly-field` (`flex gap-2 rounded-md bg-muted px-3 py-2 text-sm`) | `src/styles/components.css` | reuse; no new class (pattern 9) |
| Read-only Project of Edit Goal: `GoalProjectText` (`role="group"`, label, `Layers` icon, hint) | `src/features/goals/components/goal-project-text.tsx` | visual precedent only: not exported by `@/features/goals`, so not importable (AGENTS.md → feature imports) |
| Keys `contributions.form.project` "Project" / "Проєкт" (US-04-23-web), `contributions.form.goal`, `contributions.edit.goalHint` | `src/features/i18n/messages/en.json`, `uk.json`; `EXPECTED` in `features/i18n/messages/contribution-form-strings.spec.ts` | reuse; no new key unless Q3 adds a hint |
| Enter skips read-only fields (`nextFormField`: "disabled, hidden and read-only fields are skipped") | `src/lib/utils/form-enter-keydown` (pattern 10a l. 60) | a read-only box is no Enter stop; FR-051 holds unchanged |
| Tests that assert the Project inside the Goal box ("Health Plan") | `components/contribution-form/contribution-form-fixed.spec.tsx` (AC-1 "shows the Goal and its Project…"), `components/contribution-edit-gate/edit-contribution-dialog.spec.tsx` (AC-2), `hooks/use-contribution-form-fixed.spec.tsx` l. 100 | change only if Q1 drops the muted line: then a listed changed expectation, never silent |
| Tab-order tests of both dialogs (Close, Date, Hours…; Goal box skipped) | `contribution-form-fixed.spec.tsx`, `edit-contribution-dialog.spec.tsx` | must stay green: the Project box is no Tab stop |

**Dependency (US-04-23-web, spec v3, read whole by later stages):** consumed — the Project field's
label key, its place above Goal, and the rule that the Project is never sent (save bodies
unchanged: Add `{ goalId, date, durationMinutes, note, requestId }`; Edit as delivered with
`version`). Its Out of scope names this story for Edit and Add from Goal Details. No endpoint,
error code or vector set is consumed; no BFF, api or OpenAPI change.

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Where does the Project name come from? | Already in state: Edit from `row.project.name`, Goal Details from `goal.project.name` via `FixedGoal.projectName`; no new read, no BFF call | `use-edit-contribution-form.ts`, `to-goal-contribution-form.ts` |
| R2 | Is the Project sent or validated? | No: not a form field, save bodies unchanged, no Zod rule, no ADR-004 vectors | D-04-32 item 5, epic §2, US-04-23-web spec → Form |
| R3 | Where does it sit in Goal Details' Add? | Above the fixed Goal, the same place as in Add (story AC-1) and Edit; one column | D-04-32 items 4–5, story AC-1 |
| R4 | How is it named for assistive technology? | Like the fixed Goal: a visible label `<p id>` and a `role="group"` box `aria-labelledby` it; label key `contributions.form.project` | `contribution-form-view/index.tsx`, story AC-3 |
| R5 | Is it a Tab or Enter stop, or the first focus? | No: not focusable (it never carries an error, so no `tabIndex`, no ref); first focus stays Date (Edit) / Hours (Goal Details); Tab orders unchanged | D-04-05, NFR-005 Forms, pattern 10a (`nextFormField`), delivered tab-order tests |
| R6 | Does it count as a changed value (FR-050)? | No: fixed, never changes, so `hasChanges` is untouched; D-04-41's "a chosen Project alone is a changed value" is the Add-from-list select only | FR-050, D-04-41 |
| R7 | Archived or Completed Goal / Project? | Unchanged: Goal Details offers no Add then; Edit locked/blocked states as delivered; the field shows the name only, no badge | design README → From Goal Details, Edit; epic §3 |
| R8 | Look? | The `.readonly-field` surface of the fixed Goal, `min-h-10`, `wrap-anywhere` on the name so a long name wraps at 320 px; icon per Q2 | pattern 9, `components.css`, NFR-006, NFR-007 |
| R9 | Where does new code go if a component is extracted (e.g. one read-only box for Goal and Project)? | Flat in `components/contribution-form-view/` (its only importer), no sub-folder | D-04-40, pattern 08 |
| R10 | Browser checks? | ADR-021 is **Proposed**, not binding: 320 px and the real Tab order are manual checks (stage contract → Manual checks); the real-browser keyboard re-run is US-04-26-ops | ADR-021 status, D-04-36 item 3, pattern 12 |

## Questions for the human

### Q1 [design] — blocking

- **Question:** Once the Project has its own read-only field, does the fixed Goal box keep the
  muted Project line under the Goal name (today in Edit and in Add from Goal Details), or show the
  Goal name only?
- **Why it matters:** with the line the Project is shown twice in each dialog; without it, three
  delivered expectations ("Health Plan" in the Goal box: `contribution-form-fixed.spec.tsx` AC-1,
  `edit-contribution-dialog.spec.tsx` AC-2, `use-contribution-form-fixed.spec.tsx`) change and the
  spec must list them as changed. Mockups 07 and 10 draw the line (no Project field yet, D-04-32).
- **Recommended:** Goal name only. The Project field is the one home of the Project (one fact
  once), matching Add from the list, where the Goal shows its name and the Project is the select
  above it (US-04-23-web O2).

### Q2 [design] — non-blocking

- **Question:** How does the read-only Project look: the same `.readonly-field` box as the fixed
  Goal with a leading icon (`Layers`, as the read-only Project of Edit Goal), or the box without
  an icon?
- **Why it matters:** the mockups do not draw the field (D-04-32); the Goal box has the `Target`
  icon.
- **Recommended:** same box with the `Layers` icon (`aria-hidden`), so Project and Goal read as a
  pair and match Edit Goal's Project text.

### Q3 [copy] — non-blocking

- **Question:** Does Edit get a hint under the Project, like the Goal's "A contribution's goal
  can't be changed." (and Edit Goal's "A goal's project can't be changed.")?
- **Why it matters:** a hint is a new `en`/`uk` key; the story names only the reused label.
- **Recommended:** no hint; the Goal hint already says the Goal is fixed and the Project follows
  from it (epic §2). Goal Details' Add has no hint today either.

## Needs an ADR

None.

## Drift

- Epic §6 (Create and Edit dialogs), CF-02, the design README → EPIC-04 → Form dialog / From Goal
  Details / Edit and mockups 07, 10 describe the fixed Goal without a Project field. D-04-32 (owner,
  HUMAN_EPIC_ACCEPTANCE) adds it and notes the documents do not draw it yet (backlog → Open
  questions); nothing contradicts it — the field only adds a display of the derived Project (epic
  §2). Redrawing is not this story's (stories never write `docs/design/`).
- ADR-021 (browser checks) is Proposed: not binding (R10).

## Mockups (web)

- `docs/design/mockups/epic-04-contributions/10-edit-contribution.html` — state Default (the fixed
  Goal box with the muted Project line and the Goal hint; Date first focus); also Completed goal,
  No longer editable, Changed elsewhere for the box in other states.
- `docs/design/mockups/epic-04-contributions/07-goal-details.html` — state Add Contribution (goal
  preselected): the fixed Goal box without a hint.
- `docs/design/mockups/epic-04-contributions/06-add-contribution.html` — state Default, for the
  place of the Project above Goal (the select itself is US-04-23-web's, not drawn there either).
- Neither draws the Project field (D-04-32); its form comes from R3, R4, R8 and Q2.
