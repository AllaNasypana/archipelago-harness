---
artifact_type: context
story: US-04-23-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-11T13:47:42Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-23-web/story.md, version: 2 }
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

# US-04-23-web — Context

## Story in one line

Add Contribution opened from the Contributions List gets a Project `Select` above Goal. It
narrows the Goal choices, and it is filled from a chosen Goal. It is a pure UI aid: the save still
sends only the Goal (D-04-32, D-04-33, epic §2). No api change. Edit and Add from Goal Details are
US-04-24-web.

## Sources

### docs/stories/epic-04/decisions.md

#### D-04-32 — items 1–3

> 1. Choosing a Project narrows the Goal select to that Project's Goals.
> 2. Choosing a Goal while no Project is chosen fills the Project with that Goal's Project.
> 3. Changing the Project while a Goal is chosen keeps the Goal when it belongs to the new
>    Project; otherwise the Goal is cleared and the list shows the new Project's Goals.

#### D-04-32 — the stored data and the drawings

> A Contribution still stores only its Goal; the Project stays derived from it (epic §2), so the
> api contract does not change. Epic §6 Create dialog, CF-01, CF-02 and the design README →
> EPIC-04 → Form dialog / mockups 06, 07, 10 do not draw the field yet (backlog → Open
> questions).

#### D-04-33

> - **Decision:** Placement by backlog-sync, to be confirmed at HUMAN_BACKLOG_APPROVAL. The Project
>   select offers the Projects of the Goals the dialog already offers (Goals that can receive a
>   Contribution, from the delivered full Goals read), so every Project in it has at least one Goal
>   to choose; it is the shared `Select` (D-03-46) placed above Goal, and nothing is chosen when the
>   dialog opens from the list. Its order and whether the dialog's first focus moves to it
>   (D-04-05: "the first field that needs input") are left to the story's clarification.

#### D-04-41

> - **Decision:** The Project select of a Contribution dialog lists its Projects in the API Project
>   order (P1→P3, then name; ADR-018), restricted to the Projects it offers (D-04-33); the web does
>   not sort them. Add Contribution opened from the Contributions List starts with the focus on
>   Project, its first field (D-04-05). A chosen Project alone is a changed value: closing by Esc,
>   an outside click or the close control asks Stay on Page / Discard Changes (FR-050, D35).

#### D-04-05 — form dialog

> A dialog that holds a form is `max-w-lg`, has a close control in the title row, opens with the
> focus on its first field that needs input, and has 16 px padding below 360 px; first used by Add
> Contribution (US-04-04-web).

### docs/epics/EPIC-04_Contributions_Management.md

#### §2 — Project derived

> Project is derived through the Goal; the UI displays it but a Contribution does not change Project independently.

#### CON-AC-01, CON-AC-02

> - **CON-AC-01:** Authorized user can create a Contribution for an eligible Goal.
> - **CON-AC-02:** Goal, Date, and Duration are required.

#### CF-01 — Create from Contributions List

> 1. Open `/contributions`.
> 2. Select **Add Contribution**.
> 3. Choose eligible Goal, Date, Hours/Minutes, and optional Note.

#### §6 Create Contribution dialog

> - Required: Goal, Date, Duration (Hours and Minutes).

> - Closing the dialog with changed values (Esc, an outside click, the close control) asks Stay on Page / Discard Changes; Cancel closes it without a question (BRD FR-050). Enter moves between the fields and does not save (BRD FR-051).

#### Shared MVP mobile release gate

> Add Contribution (dialog and save) must be fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

### docs/product/archipelago-business-requirements.md

#### BR-008 — Goal name unique per Project

> - **Rule:** Project required and immutable; Name 2–100 trimmed, unique per Project (case-insensitive); Description ≤1,000; Priority required, no default; Deadline optional, not before today (profile timezone) when it is set or changed; an unchanged past Deadline stays on edit; initial state Active, not archived, 0%. Names of archived Goals stay reserved within their Project. The stored form and the comparison of names follow BR-007 (D29).

#### BR-014 — which Goals can receive a Contribution

> - **Rule:** Current Goal Active (not Completed, not Archived) and current Project Active; target week unfinalized; for dates on/after Goal creation the Goal must have been Active and not archived during part of that date; for dates before Goal creation the historical check is waived (approved exception).

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-022 — AC 1

> - Given an eligible Goal, when Goal/Date/Duration are entered in the dialog (from `/contributions` or Goal Details), then it is saved, the dialog closes, and aggregates refresh; no success notification (FR-049).

#### FR-049 — AC 1

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

#### FR-050 — every AC

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
> - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
> - Given the user presses **Cancel** on the form, then the form is left without a question.
> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.
> - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).

#### FR-051 — every AC

> - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
> - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
> - Given a multi-line text field, then Enter adds a new line.
> - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.
> - Sign in, registration and the password forms are not changed: Enter submits them.

#### NFR-005 — Forms, Dialogs

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### D33 (supersedes the width of D9)

> - **Decision:** D33 — NFR-006 reads 320 px: Login, Add Contribution, Dashboard and Reflection fully usable, no screen with horizontal page scroll. Supersedes the width of D9. Affects every epic's mobile gate, EPIC-10, EPIC-11, the design README; the pages delivered by EPIC-01 and EPIC-02 are checked at 320 px by a story of EPIC-03.

#### D35 (extends FR-050)

> - **Decision:** D35 — A dialog form with changed values asks Stay on Page / Discard Changes when it is closed by Esc, an outside click or the close control, or when the user leaves the page; Cancel closes it without a question. Extends FR-050. Affects EPIC-04, EPIC-05.

#### D37 (extends FR-051)

> - **Decision:** D37 — Enter in the last single-line field or group of options moves the focus to the submit button and does not submit. Extends FR-051.

### docs/design/README.md

#### Foundations → Dialogs — form dialog

> A dialog that holds a form
> (owner, 2026-12-07; first used by Add / Edit Contribution) is wider (`max-w-lg`), has a close
> control in the title row and opens with the focus on its first field that needs input; its
> padding is 16 px below 360 px.

#### Foundations → Forms — Select (D-03-37, D-03-46)

> Enter is left alone on a button and a
> link, and while an input method is composing text; Enter on a closed select opens its list and
> does not submit, in every browser (D-03-37). Sign in, registration and the password forms keep
> Enter as submit. A choice from a list is the shared `Select`, a listbox on
> `@radix-ui/react-select` (D-03-46), with the field surface.

#### Foundations → Mobile

> The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
> horizontal page scroll at 320 px on any screen.

#### EPIC-04 → Empty states — which Goals can receive a Contribution

> no Goal that can receive a Contribution (Active, not archived, in an
> Active Project): a block that says so, and Add Contribution is not offered.

#### EPIC-04 → Form dialog

> Add and Edit are one form in a dialog wider than a confirmation (`max-w-lg`),
> with a close control in the title row, one column, Cancel left of the one primary button; at
> 320 px it fills the width with a 16 px margin and scrolls inside. Goal is the shared Select of
> the Goals that can receive a Contribution, each with its Project;

> Errors appear on submit under
> their fields and the button is not disabled;

### docs/adr/ADR-018-name-ordering.md

#### Decision — Projects order, web

> Projects: `priority` ascending, then name, then `id`.

> - **Web.** The web shows the API order and never sorts again.

### docs/adr/ADR-019-list-reads.md

#### Amendment — server gate selects

> - **Still a server gate:** the Goals section of Project Details, the Project select of Create
>   Goal and the Project filter options of the Goals List (every row, changed only by navigation).

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> - pure functions and Zod schemas (valid and invalid cases, boundaries);
> - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;

## Existing code

All paths are under `apps/web/src/`. `fc/` = `features/contributions/`.

| What                                                                                                                                                                                                                                                                                   | Where                                                                                     | Use                                                                                                                                                                                                                                                       |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Server read of the dialog data: `requireToday` and `requireGoals(locale, { view: 'active', status: 'active' })`. Returns `ContributionFormData = { today, goals: GoalOption[] }`, or `null`                                                                                            | `fc/utils/require-contribution-form.ts`                                                   | Extend it with the Project choices. Called by `contribution-form-gate`, `contribution-add-action` and `contribution-list-empty-gate`.                                                                                                                     |
| `toGoalOptions(goals, template)` drops Goals of an archived Project. It maps to `GoalOption = { id, label }` with label `contributions.form.goalOption` "{goal} — {project}", **so the Project id is lost**                                                                            | `fc/utils/to-goal-options.ts`, `fc/types.ts`                                              | The option needs its `projectId`. `GoalOption` / `ContributionFormData` are also used by `to-goal-contribution-form.ts`, `goal-contributions/goal-contribution-dialog.tsx` and `src/test/contribution-form-harness.tsx`, `goal-contribution-harness.tsx`. |
| `Goal` (server type) carries `project: { id, name, archived }`, but no Project priority                                                                                                                                                                                                | `lib/api/get-goal.ts`                                                                     | The Goals read alone cannot give the ADR-018 Project order.                                                                                                                                                                                               |
| `requireAllProjects(locale)`: every Project in API order (P1→P3, then name). `react` `cache` makes it one read per request                                                                                                                                                             | `features/goals/utils/require-all-projects.ts` (exported from `@/features/goals`)         | The filter gate already reads it on `/contributions` (`contribution-filter-gate/index.tsx`), so a second call is free. Source for Q1 (b).                                                                                                                 |
| Goals API order: Goal `priority`, then name, then `id`, with no Project grouping                                                                                                                                                                                                       | `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.ts`                     | Q1 (a) would follow this.                                                                                                                                                                                                                                 |
| Filter-bar precedent: `toProjectOptions` and `toGoalOptions` (Goal options narrowed by `projectId`)                                                                                                                                                                                    | `fc/utils/to-filter-options.ts`                                                           | Same narrowing idea. The filters have an "All" `""` option, and the form has none today (Q4).                                                                                                                                                             |
| `useContributionForm(data, { fixedGoal, onSaved })`: RHF form `{ goalId, date, hours, minutes, note }`                                                                                                                                                                                 | `fc/hooks/use-contribution-form.ts`                                                       | Holds `handleGoalChange` and the refused-Goal logic (`refusedGoalId`, `isRefusedGoalGone`, `router.refresh()`). Its `hasChanges` (unsaved guard, D35) ignores any Project. `focusFirstFailing` follows `CREATE_CONTRIBUTION_FIELDS`.                      |
| `CREATE_CONTRIBUTION_FIELDS = ['goalId','date','durationMinutes','note']` (the BFF field errors) and `FIELD_FOCUS_TARGET`                                                                                                                                                              | `fc/constants.ts`                                                                         | The save body stays Goal-only (D-04-32). `createContributionRequestSchema` strips unknown keys.                                                                                                                                                           |
| `ContributionFormView`: the markup that **Add, Add from Goal Details (`fixedGoal`) and Edit** (`contribution-edit-gate`) share. Goal is a `Field` + `Controller` + `Select` with `goalPlaceholder`. It takes `initialFocus?`                                                           | `fc/components/contribution-form-view/index.tsx`                                          | Show the Project select only for Add without `fixedGoal`. Fixed and Edit are US-04-24-web.                                                                                                                                                                |
| `ContributionForm` → `ContributionFormView`; `AddContributionDialog` mounts it per opening                                                                                                                                                                                             | `fc/components/contribution-form/`, `contribution-form-gate/`                             | The Add path of this story.                                                                                                                                                                                                                               |
| `FormDialogContent` focuses `initialFocus`, or else `focusFirstField` (the first enabled input, textarea or `button[role="combobox"]`)                                                                                                                                                 | `components/ui/form-dialog/use-form-dialog-content.ts`, `lib/utils/focus-first-field.ts`  | A Project select above Goal **moves the first focus to Project** unless `initialFocus` targets Goal (Q2).                                                                                                                                                 |
| Tests that pin today's order: "puts the initial focus on Goal (AC-7)", "focuses the first failing field: Goal, then Duration, then Note (AC-2)", "tabs Close, Goal, Date, Hours, Minutes, Note, Cancel, Add Contribution (AC-7, NFR-005)", and the Ctrl/Cmd+Enter loop over the fields | `fc/components/contribution-form/index.spec.tsx`                                          | The story changes the tab order, and maybe the first focus. Plan and TEST_FIRST must name the new expectations; nothing is loosened.                                                                                                                      |
| Shared `Select` (pattern 10a): search field above 8 options (default `fields.selectSearch`), and a non-empty value with no option shows the muted placeholder. `useSelect` handles Enter, D-03-37                                                                                      | `components/ui/select/`, `src/hooks/use-select.ts`                                        | Reuse it. No new primitive.                                                                                                                                                                                                                               |
| Strings: `contributions.form.goal`, `goalPlaceholder`, `goalOption`; `goals.form.project` "Project", `projectPlaceholder` "Select a project" / "Оберіть проєкт", `projectSearch`                                                                                                       | `features/i18n/messages/en.json`, `uk.json`; key spec `contribution-form-strings.spec.ts` | New `contributions.form.*` keys go in both files (pattern 10).                                                                                                                                                                                            |
| Folder guard: a `.tsx` placed directly in `fc/components` fails `src/components/component-folders.spec.ts`. A part used by one folder sits flat in it                                                                                                                                  | pattern 08 (D-04-40)                                                                      | Any new part goes flat in its owner folder, for example `contribution-form-view/`.                                                                                                                                                                        |

## Answered by the repository

| #   | Question                                                         | Answer                                                                                                                      | Source                                                         |
| --- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| R1  | Is an api or BFF change needed?                                  | No. Each offered Goal already carries its Project's id and name, and the save body is unchanged.                            | D-04-32, `lib/api/get-goal.ts`, `require-contribution-form.ts` |
| R2  | Which Goals does the dialog offer?                               | Unchanged: Active and not archived, in an Active Project. The Project select only filters them.                             | BR-014, README Empty states, `toGoalOptions`                   |
| R3  | Can the Project select be empty, or list a Project with no Goal? | No. It lists only Projects of offered Goals. With no offered Goal, Add Contribution is not offered at all (existing block). | D-04-33, README Empty states                                   |
| R4  | Is the Project sent, validated or given its own error?           | No. Save sends `goalId`, date, duration and note. A missing Goal stays `goal_required` under Goal.                          | D-04-32, CON-AC-02, story AC-5, `contributionFormSchema`       |
| R5  | Is there a shared validation vector set (ADR-004)?               | No. The rule is not implemented in the api, so there is nothing to mirror.                                                  | ADR-004 scope; R4                                              |
| R6  | How do Enter, search and the surface behave?                     | As in the shared `Select`: Enter on the closed trigger opens it (D-03-37), search above 8 options, the field surface.       | pattern 10a, README Forms                                      |
| R7  | Do Edit and Add from Goal Details change?                        | No. They are US-04-24-web (D-04-32 items 4–5). `ContributionFormView` renders as today when `fixedGoal` is set and in Edit. | story Notes, D-04-32                                           |
| R8  | Where is the list read?                                          | It is a server gate read, like the Project select of Create Goal. There is no TanStack query and no new BFF route.          | ADR-019 amendment                                              |
| R9  | Is a real-browser check binding?                                 | ADR-021 is Proposed, so it is not binding. The keyboard re-run of the new fields is US-04-26-ops (D-04-36 item 3).          | ADR-021 status, decisions.md                                   |

## Questions for the human

### Q1 [design] — the order of the Projects (blocking)

- **Question:** In what order does the Project select list its Projects?
- **Why it matters:**
  - D-04-33 leaves this open.
  - ADR-018 says the web never sorts again.
  - The Goals read is ordered by Goal priority and has no Project priority, so it cannot give the Projects List order on its own.
- **Options:**
  - (a) The order in which each Project first appears in the Goals list. No extra read, but the order looks arbitrary.
  - (b) API Project order (P1→P3, then name; FR-013, ADR-018), restricted to the Projects of offered Goals. This uses `requireAllProjects`, which the filter bar already reads on the same page.
  - (c) Alphabetical in the web. ADR-018 forbids it.
- **Recommended:** (b). It matches the Project filter of the same page and the Projects List, and adds no NestJS call. If the Projects read fails, the dialog falls back to the no-data state it already has.

### Q2 [a11y] — the dialog's first focus (blocking)

- **Question:** When Add Contribution opens from the list, does the focus start on Project (the new first field) or stay on Goal?
- **Why it matters:**
  - D-04-05 and the README say "first field that needs input".
  - Mockup 06 says "The focus starts on Goal".
  - NFR-005 says the Tab order follows the visual order.
  - Today's AC-7 test asserts Goal.
- **Recommended:** Project. It is the first field, so the focus follows the visual and Tab order, and D-04-32 makes choosing a Project the first step. A returning user can still go straight to Goal with Tab, and Goal stays searchable. Alternative: keep Goal via `initialFocus`, as SC-6 favours speed.

### Q3 [states] — is a chosen Project alone an unsaved change?

- **Question:** If the user only chose a Project and then closes with Esc, an outside click or Close, do they get Stay on Page / Discard Changes?
- **Why it matters:** FR-050 and D35 ask when "values differ from the ones it opened with". Today's `hasChanges` ignores any Project.
- **Recommended:** Yes. The Project is a value of the form and it opened empty. Cancel still closes without a question.

### Q4 [states] — can the Project be cleared back to "every Goal"?

- **Question:** Once a Project is chosen (or filled from a Goal, AC-3), can the user return to no Project, for example with an "All projects" option as in the list filter?
- **Why it matters:** D-04-32 has no such item. Without one, the only way to the full list is to cancel and reopen the dialog.
- **Recommended:** No "All" option. D-04-32 items 1–3 cover the flow: changing the Project re-narrows the Goal choices. A placeholder-only select is simpler and matches AC-1–AC-4.

### Q5 [copy] — the Goal option label

- **Question:** Do the Goal options keep "{goal} — {project}" when a Project is chosen?
- **Why it matters:** BR-008 makes Goal names unique only per Project, so with no Project chosen two options can share a name. AC-1 says the Goal select offers its Goals "as before".
- **Recommended:** Keep the label unchanged in every state. It is one rule, and nothing changes for search or for screen-reader users.

### Q6 [states] — the chosen Project after a refused Goal

- **Question:** A save refused for the Goal (`goal_unavailable`) re-reads the Goals, and that Goal drops out. If it was its Project's last offered Goal, the chosen Project drops out of the options too (D-04-33). What does the Project select show?
- **Why it matters:**
  - Today the refused Goal counts as none chosen (`isRefusedGoalGone`).
  - `Select` shows the placeholder for a value with no option.
  - A stale Project would narrow the Goal select to nothing.
- **Recommended:** The Project counts as none chosen, as the Goal does. The Goal select then offers every Goal, and the Goal error stays under Goal.

### Q7 [copy] — label, required marker, placeholder, search text

- **Question:** What do the label, the required marker, the placeholder and the search field of the Project select say and show?
- **Why it matters:** The story asks for `en` + `uk` keys for the label and the placeholder. The Project is not required (R4), and Note marks itself "(optional)".
- **Recommended:**
  - New keys: `contributions.form.project` "Project" / "Проєкт" and `projectPlaceholder` "Select a project" / "Оберіть проєкт", as Create Goal words them.
  - No asterisk and no "(optional)" suffix, because the field narrows and is not a field the save needs.
  - The search field keeps the default `fields.selectSearch`, as the Goal select does.

## Needs an ADR

None.

## Drift

- Mockup 06 (`06-add-contribution.html`) and README → EPIC-04 → Form dialog draw no Project
  select, and the mockup's note says "The focus starts on Goal". D-04-32, the owner's decision of
  2026-12-11, adds the field and records that the drawings lag ("backlog → Open questions"). The
  decision wins, and the first focus is Q2.
- `D-04-33` is a placement "to be confirmed at HUMAN_BACKLOG_APPROVAL". The story's AC-1 relies on
  it. If the owner changes it at CLARIFICATION, the story is amended there.

## Mockups (web)

- `docs/design/mockups/epic-04-contributions/06-add-contribution.html`. Use states Default
  (layout, Goal select, focus note), Filled, Validation (Goal error under Goal), Goal changed
  meanwhile (`goal-unavailable`, for Q6) and Unsaved changes. Check each at 320 px. The Project
  select is not drawn: place it above Goal with the same `Field` + `Select` and the full width of
  the one column.
