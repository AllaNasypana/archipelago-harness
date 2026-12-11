---
artifact_type: specification
story: US-04-23-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-11T15:04:33Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-04/US-04-23-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-23-web/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-23-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-22-web/spec.md, version: 1 }
risk: normal
feedback:
  - {
      at: 2026-12-11T14:31:23Z,
      from: HUMAN_ACCEPTANCE,
      comment: 'Owner decision (2026-12-11), replaces C2: in Add Contribution the Goal options show only the Goal name, in every state; Edit and Add from Goal Details unchanged.',
    }
  - {
      at: 2026-12-11T15:02:40Z,
      from: HUMAN_ACCEPTANCE,
      comment: 'In the form for creating a new Contribution, in the Goal select: when Goal names coincide for several Projects, show GOAL NAME - PROJECT NAME.',
    }
---

# US-04-23-web — Choose a Project to narrow the Goals in Add Contribution

## Summary

Add Contribution opened from the Contributions List gets a Project `Select` above Goal. Choosing a
Project narrows the Goal choices, and choosing a Goal first fills the Project. The Project is a
UI aid only: it is held by the form hook, never sent, and the save body, the api and the BFF do
not change (D-04-32, epic §2). Add from Goal Details and Edit render as today
(US-04-24-web).

**O2** (owner, HUMAN_ACCEPTANCE 2026-12-11 15:02; replaces O1 and C2):
in Add Contribution a Goal option is labelled by the Goal name; when another offered Goal has the
same name (another Project's, BR-008), each Goal of that name is labelled
"{goal} — {project}". The label is fixed per dialog data, so it does not change when a Project is
chosen. Edit and Add from Goal Details are not changed.

## Acceptance criteria

- **AC-1** Given Add Contribution opened from the Contributions List, then a Project select sits
  above Goal and offers exactly the Projects of the offered Goals, in the order of the Projects
  read (P1→P3, then name; the web does not sort); no Project is chosen; the focus starts on
  Project; the Goal select offers every offered Goal, labelled per O2: a Goal whose name no other
  offered Goal has shows its name ("Run"); two offered Goals named "Run" in Health Plan and Work
  show "Run — Health Plan" and "Run — Work", also after a Project is chosen.
  Given the Projects read fails, then the dialog data is `null`, as for a failed Goals read
  (Add Contribution is not offered). _(D-04-32, D-04-33, D-04-41, D-04-05, ADR-018, BR-014,
  CF-01, O2, A1)_
- **AC-2** Given no Goal chosen, when I choose a Project, then the Goal select offers only that
  Project's Goals, in their existing order. _(D-04-32 item 1)_
- **AC-3** Given no Project chosen, when I choose a Goal, then the Project select shows that
  Goal's Project, the Goal trigger shows the Goal's label (O2), and the Goal select offers that
  Project's Goals, the chosen Goal among them. _(D-04-32 item 2, O2)_
- **AC-4** Given a Goal chosen, when I choose another Project, then the Goal and its error stay
  when the Goal belongs to the new Project; otherwise the Goal is cleared (placeholder shown),
  its error is removed, and the Goal select offers the new Project's Goals. There is no "All
  projects" option and no way to clear the Project. _(D-04-32 item 3, C1, pattern 10a)_
- **AC-5** Given a save refused for the Goal (`goal_unavailable`), when the re-read no longer
  offers the chosen Project, then no Project is chosen (placeholder shown), the Goal select
  offers every offered Goal and the Goal error stays under Goal; when the chosen Project is still
  offered, it stays chosen and the Goal select offers its Goals. _(D-04-32, D-04-33, C3)_
- **AC-6** Given the Project select, then it is the shared `Select` with the field surface, label
  "Project" / "Проєкт", placeholder "Select a project" / "Оберіть проєкт", no asterisk and no
  "(optional)", and the default search text above 8 options; Enter on it closed opens its list
  and does not save; Ctrl/Cmd+Enter on it saves; Tab goes Close, Project, Goal, Date, Hours,
  Minutes, Note, Cancel, Add Contribution; at 320 px the dialog has no horizontal page scroll.
  _(D-03-46, D-03-37, FR-051, D37, NFR-005, NFR-006, D33, BR-032, C4)_
- **AC-7** Given only a Project chosen, when I close by Esc, an outside click or the close
  control, then Stay on Page / Discard Changes is asked; Cancel closes without a question. Given
  Save, then the body is `{ goalId, date, durationMinutes, note, requestId }` with no Project
  key; a missing Goal is still `goal_required` under Goal, and the first failing field is still
  Goal. _(FR-050, D35, D-04-41, CON-AC-01, CON-AC-02, FR-022, R4)_

## Out of scope

- The Project select in Add from Goal Details (`fixedGoal`) and in Edit (US-04-24-web, D-04-32
  items 4–5); both render exactly as today.
- An "All projects" option or any other way to clear the Project (C1).
- Any api, BFF route, OpenAPI or shared-vector change: the Project is not sent, validated or
  given an error (R1, R4, R5); no ADR-004 vector set.
- Which Goals are offered (BR-014, BR-013): unchanged, the Project select only filters them.
- Goal name uniqueness (BR-008): only read, to tell same-named Goals apart (O2); no check.
- The Goal shown in Edit and in Add from Goal Details (name and Project name, fixed): unchanged (O2).
- FR-049 toasts and the success path (FR-022): unchanged, covered by the delivered specs.
- Redrawing mockup 06 and the README Form dialog text (D-04-32, backlog → Open questions).
- The real-browser keyboard re-run of the new field (US-04-26-ops, R9; ADR-021 is Proposed).

## Design — web

### Route

None. No `app/` file, route handler, Next.js API, file convention or config flag is added or
changed. The read stays a server gate read (ADR-019 amendment, R8): no TanStack query, no new
BFF route.

### Data

- `types.ts`: `GoalOption` = `{ id: string; label: string; projectId: string }`; new
  `ProjectOption` = `{ id: string; name: string }`; `ContributionFormData` gains
  `projects: ProjectOption[]`.
- `utils/to-goal-options.ts`: `toGoalOptions(goals: Goal[], template: string): GoalOption[]`
  (the delivered signature); also maps `projectId: project.id`; filter and order unchanged.
  Label (O2): after the archived-Project filter, a Goal whose `name` equals the `name` of another
  remaining Goal gets `formatMessage(template, { goal, project })`; any other Goal gets its
  `name`. A same-named Goal that is not offered (archived Project) adds no suffix. "Equal" is
  exact string equality of the stored name, already NFC with collapsed whitespace (ADR-015
  "Stored name"); `nameKey` folding serves uniqueness, not display. The `GoalOption` doc comment (`types.ts`) and the
  `toGoalOptions` doc comment state this rule.
- `utils/offered-projects.ts` (new, pure): `offeredProjects(projects, goals)` →
  `ProjectOption[]` (`projects: ProjectFilterOption[]`, `goals: GoalOption[]`): the Projects whose `id` is a `projectId` of `goals`, in
  the order of `projects`, mapped to `{ id, name }`. Not `toProjectOptions` (taken by
  `to-filter-options.ts`).
- `utils/require-contribution-form.ts`: `Promise.all` adds `requireAllProjects(locale)`
  (`@/features/goals`, `cache`d per request, already read by the filter gate). Any `null` read →
  `null` (A1); a session redirect propagates. Returns `projects` =
  `offeredProjects(projects, goals)` beside `today` and `goals`; the doc comment names the three
  reads. It passes `getMessages(locale).contributions.form.goalOption` as today (O2).
- `components/goal-contributions/goal-contribution-dialog.tsx`: the fixed-Goal data becomes
  `{ today, goals: [], projects: [] }`; nothing else.

`ContributionAddAction` and `ContributionListEmptyGate` keep their code (a `null` hides Add, A1).
Archived Projects from `requireAllProjects` never survive: their Goals are already dropped.

### Components

Feature `features/contributions` (pattern 08; folders per US-04-22-web).

- `hooks/use-contribution-form.ts` (hook): holds the Project (Form, below); returns `projects`,
  `projectId` and `handleProjectChange` only without `fixedGoal`; the returned `goals` are
  already narrowed.
- `types.ts` `ContributionFormState`: adds optional `projects?: ProjectOption[]`,
  `projectId?: string`, `handleProjectChange?: (value: string) => void`.
- `components/contribution-form-view/index.tsx` (UI): when `state.projects` is defined, a `Field`
  (`label={texts.project}`, no `required`) + `Select` (`options` = `projects` as
  `{ value: id, label: name }`, `value={projectId}`, `placeholder={texts.projectPlaceholder}`,
  `onValueChange={handleProjectChange}`) before the Goal field; otherwise as today.

No new component, folder or `components/ui` primitive. No `initialFocus` prop: `FormDialogContent`
→ `focusFirstField` already focuses the first `button[role="combobox"]`, which is Project. Edit
(`use-edit-contribution-form.ts`) returns no `projects`, so its markup is unchanged.

### Form

The Project is **not** a react-hook-form field: `ContributionFormInput`,
`contributionFormSchema`, `CREATE_CONTRIBUTION_FIELDS`, `FIELD_FOCUS_TARGET` and the BFF body are
unchanged, so the save sends only the Goal by construction (R4). No Zod rule and no shared
vectors (R5).

In `useContributionForm`:

- `chosenProjectId` (`useState('')`): the Project the user chose, or the one filled from a Goal.
- `projectId` (derived): `chosenProjectId` when `data.projects` has it, else `''` (C3, AC-5).
- `goals` (returned): every offered Goal when `projectId === ''`, else those with
  `goal.projectId === projectId`, order kept (AC-2).
- `handleProjectChange(value)`: sets `chosenProjectId`; when `goalId` is set and its Goal's
  `projectId !== value`, `setValue('goalId', '')` and `clearErrors('goalId')` (AC-4; pattern 10a:
  an edited field loses its error).
- `handleGoalChange(value, onChange)`: as today; when `projectId === ''` it also sets
  `chosenProjectId` to the chosen Goal's `projectId` (AC-3).
- `hasChanges`: today's expression, or `projectId !== ''` (opens with none; D-04-41, AC-7).
- `isRefusedGoalGone`, `onSubmit`, `focusFirstFailing`: unchanged, reading the full
  `data.goals`; the first failing field is still Goal.

Submit behaviour, the double-submit lock and `isBusy` are unchanged (pattern 10a → Submit).

### UI states

| State                  | Shows                                                                  |
| ---------------------- | ---------------------------------------------------------------------- |
| Default (open)         | Project placeholder, focused; Goal placeholder with every offered Goal |
| Project chosen         | Its name in the trigger; Goal offers its Goals                         |
| Filled                 | Project name and the Goal label (O2)                                   |
| Validation             | No error under Project; `goal_required` under Goal; focus on Goal      |
| Goal changed meanwhile | Goal error under Goal; Project per AC-5                                |
| No data (`null`)       | As today: no Add; an open dialog offers no Project and no Goal         |
| Saving                 | As today; Esc, outside click, close and Cancel do nothing              |

### Design

- Mockup `docs/design/mockups/epic-04-contributions/06-add-contribution.html`, states Default,
  Filled, Validation, Goal changed meanwhile, Unsaved changes. The Project select is not drawn:
  it is the same `Field` + `Select` as Goal, full width of the one column, directly above Goal
  (D-04-32, D-04-33).
- Override: the mockup note "The focus starts on Goal" yields to D-04-41 (focus on Project).
- Override: README → EPIC-04 → Form dialog "each with its Project" and the mockup's
  "Goal — Project" options apply only to same-named Goals (O2).
- Form dialog (D-04-05, README → EPIC-04 → Form dialog): `max-w-lg`, one column, 16 px padding
  below 360 px — unchanged; epic §6 Create dialog fields and closing rules hold. Light theme (NFR-007): no new token or class; the trigger reuses
  `fieldSurface` + `field-focus` through `Select` (patterns 9, 9a).

### Strings

New keys in `features/i18n/messages/en.json` and `uk.json`, and in `EXPECTED` of
`features/i18n/messages/contribution-form-strings.spec.ts` (pattern 10, C4):

| Key                                     | en               | uk             |
| --------------------------------------- | ---------------- | -------------- |
| `contributions.form.project`            | Project          | Проєкт         |
| `contributions.form.projectPlaceholder` | Select a project | Оберіть проєкт |

Kept key (O2): `contributions.form.goalOption` "{goal} — {project}" in `en` and `uk` (delivered,
unchanged; stays in `EXPECTED`).

The search field keeps `fields.selectSearch` (no `searchPlaceholder`); the Goal search matches
the option label, so a same-named Goal is also found by its Project name. Goal and Project names are user-authored and never translated (BR-032).

### BFF and data

No BFF call is added. The Projects read is the server gate read above (`lib/api/list-projects`
through `requireAllProjects`, one NestJS call per request). Api errors and the session ending:
as today (a session-ended Projects read redirects through `requireAllProjects`). The refused
Goal path (`goal_unavailable`, re-read of the page data) is unchanged; the re-read now also
carries `projects`, which drives AC-5.

### Accessibility

- Label by `Field` (`id`, `aria-describedby`); not required, so no `required` attribute.
- Keyboard: Enter on the closed trigger opens the list, Enter in its search picks the first
  match, Ctrl/Cmd+Enter bubbles to `handleFormEnterKeyDown` and submits (`useSelect`, D-03-37,
  FR-051); Tab order follows the visual order (NFR-005).
- Focus trap and return unchanged; only the first focus moves (D-04-41; pattern 12 re-asserts it
  and the Tab wrap).
- 320 px: the trigger is full width with the label ellipsis of `Select`; no horizontal page
  scroll (NFR-006, D33, epic mobile gate).

### Tests (for PLANNING / TEST_FIRST)

Levels per ADR-001: pure functions (`offeredProjects`, `toGoalOptions`), the hook through the
harness, the dialog by role and accessible name. Delivered expectations that change (none
loosened):

- `components/contribution-form/index.spec.tsx`: "puts the initial focus on Goal" → Project;
  "tabs Close, Goal, …" → Close, Project, Goal, Date, Hours, Minutes, Note, Cancel, Add; the
  Ctrl/Cmd+Enter loop adds Project.
- `utils/to-goal-options.spec.ts` (O2): every option carries `projectId`; a unique name → the
  name; two offered same-named Goals → both "{goal} — {project}" with the template given ("uses
  the template it is given" returns); a same-named Goal of an archived Project → no suffix on the
  offered one; names differing only in case → no suffix.
- Labels follow O2 in `components/contribution-form/index.spec.tsx` (unique-name fixtures show
  the name, e.g. "Run"), `utils/require-contribution-form.spec.ts` (a collision gives the `en`
  and the `uk` template; unique names are equal in both) and the fixtures of
  `src/test/contribution-form-harness.tsx`, `contribution-add-action/index.spec.tsx`,
  `contribution-list-empty-gate/index.spec.tsx`, `utils/offered-projects.spec.ts`.
- Form case (AC-1, AC-2, AC-3, O2): two offered Goals named "Run" in two Projects are listed as
  "Run — <Project>" each; choosing a Project lists only its one, still suffixed; choosing it
  first shows the suffixed label in the trigger.
- `utils/require-contribution-form.spec.ts`: mocks `requireAllProjects`; results carry
  `projects`; new cases: Projects `null` → `null`, its redirect propagates, the order follows
  the Projects read, not the Goals read, and unoffered or archived Projects are absent.
- `features/i18n/messages/contribution-form-strings.spec.ts`: `EXPECTED` gains the two keys and
  keeps `contributions.form.goalOption` (O2).

Fixture shape only: the harness `FORM` (Goals gain `projectId`, plus `projects`; `L` gains
`project` and `projectField`) and the `reread({ today, goals })` calls of
`hooks/use-contribution-form.spec.tsx`, whose `projects` are those of their `goals` (D-04-33).
New cases cover AC-1–AC-7, incl. `offeredProjects` and `sentBody` with no Project key. "First
failing field: Goal, then Duration, then Note" is unchanged.

## Open points

- A1: a failed Projects read also hides Add Contribution, as a failed Goals read does (accepted).
- The refused-Goal re-read in `use-contribution-form.spec.tsx` ("drops the refused Goal …")
  fills Project from the chosen Goal; its re-read must drop that Project with the Goal, or the
  narrowed Goal list would hide the remaining Goal (AC-5). This is the fixture rule above, not a
  changed expectation.
- O2 makes README → EPIC-04 → Form dialog and mockup 06 ("Goal — Project" on every option)
  true only for same-named Goals: add to backlog → Open questions with the Project select redraw.
- Promote nothing: a feature detail (the module map row names the Add dialog).

## Feedback addressed

- Owner comment (15:02), same-named Goals show "Goal — Project": O2 replaces O1 in
  Summary, AC-1, AC-3, Out of scope, Data, Design override, Strings, Tests and Open points.
  Choices made, open to the owner's objection:
  1. Collisions are checked among the offered Goals only (after the archived-Project filter).
  2. The label is computed once on the server, so it stays suffixed after a Project is chosen and
     in the trigger.
  3. "Same name" is exact equality of the stored name (ADR-015 stored form); a difference in case
     or apostrophe counts as different.
  4. The separator is the delivered `goalOption` key "{goal} — {project}" (em dash, same in `en`
     and `uk`), not the plain "-" of the comment.
- Review F1: the `GoalOption` doc comment states O2 (Data).
