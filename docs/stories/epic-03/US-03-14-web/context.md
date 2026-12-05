---
artifact_type: context
story: US-03-14-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-05T20:57:42Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-14-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: 55684421d422 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: ca319d638b02 }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 10a8acb5dfe4 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 58fa49787783 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: df58c4f11dba }
  - { path: apps/web/docs/patterns/10-localization.md, commit: e507ecb59c1f }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 81c57bb3e253 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: a520ad4a945a }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 8857df1c5fcb }
---

# US-03-14-web — Context

## Story in one line

On `/goals/create?projectId=<id>` with a usable id (one of the caller's Active Projects), the
Project field stops being a changeable select and becomes the read-only Project text of Edit Goal
(D-03-36); everything else US-03-03-web delivered (unusable id banner, "Create a project first",
origin-based back link and Cancel, server authority) stays, and the one state the lock breaks —
the Project archived meanwhile (US-03-03-web AC-4) — follows the still-OPEN D-03-38.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-008 (Project required and immutable)

> - **Rule:** Project required and immutable; Name 2–100 trimmed, unique per Project (case-insensitive); Description ≤1,000; Priority required, no default; Deadline optional (past allowed); initial state Active, not archived, 0%.

#### BR-009

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status/flags or Weekly Focus; restore is immediate and does not restore archived Goals.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-016

> - **Acceptance criteria:** From `/goals/create` the Project is chosen manually; from Project Details `/goals/create?projectId=` preselects it; archived/foreign `projectId` never bypasses eligibility.

#### FR-049 (failure toast; success without notification)

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).

#### FR-050

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.

> - Given the user presses **Cancel** on the form, then the form is left without a question.

> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.

#### FR-051

> - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.

> - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-005 (forms)

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

### docs/epics/EPIC-03_Goals_Management.md

#### §2.1 Project field

> | Project | Required on creation; cannot change after creation. Must be an eligible Active Project. |

#### §3 Create Goal from Project Details

> | Create Goal from Project Details | `/goals/create?projectId=123` | Same Create route; preselect eligible parent Project. |

> `123` and `[id]` are illustrative: real IDs are UUIDs (ADR-005), so `projectId` is validated as a UUID.

#### §3.2 Navigation outcomes

> - Successful Create Goal → `/goals/[id]`.

> - A Project Details Create Goal action navigates to `/goals/create?projectId=<project-id>`.

#### GF-02

> 3. Preselect the referenced eligible Active Project; validate it server-side.
> 4. Complete remaining fields, submit and navigate to Goal Details.
> 5. If the Project is archived, inaccessible or invalid, do not permit creation.

#### GOAL-AC-08

> - **GOAL-AC-08:** Successful creation navigates to `/goals/[id]`.

#### GOAL-AC-09

> - **GOAL-AC-09:** Project is immutable after Goal creation.

#### GOAL-AC-10

> - **GOAL-AC-10:** Create from Project Details uses `/goals/create?projectId=<id>` and preselects that eligible Project; Create from Goals List requires manual Project selection.

#### GOAL-AC-11

> - **GOAL-AC-11:** Frontend validation and backend validation enforce the same field constraints; server remains authoritative.

#### GOAL-AC-40

> - **GOAL-AC-40:** Backend rejects mutations prohibited by Goal or parent Project state even if a client bypasses UI restrictions.

#### GOAL-AC-42

> - **GOAL-AC-42:** Empty, Loading, Validation Error and Server Error states provide clear feedback and recovery paths.

#### GOAL-AC-44

> - **GOAL-AC-44:** Invalid `projectId` in Create URL never bypasses Project eligibility or Workspace authorization.

#### §6.1 correction 5

> 5. Create from Project Details uses `/goals/create?projectId=<id>`, not `/projects/[id]/goals/create`.

#### Carried over from EPIC-01 (D-01-09)

> D-01-09 ([`docs/stories/epic-01/decisions.md`](../stories/epic-01/decisions.md)): the Create Goal form is built so the onboarding wizard (delivered with EPIC-06, D-01-01) reuses it — the step wraps it with the progress indicator and Skip Setup, and a successful save continues to the next step instead of the form's own navigation.

#### Mobile gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width.

#### Localization gate

> UI text must be externalized/localization-ready from initial implementation. User-authored Project/Goal names and Contribution descriptions are not translated automatically.

### docs/adr/ADR-008-api-error-format.md

#### Decision — body and codes

> No `message`, no translated text, no stack trace, no internal detail. The HTTP status keeps its
> meaning.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — references in a request

> - **References in a request** (a `projectId` when creating a Goal, a `goalId` when adding a
>   Contribution) are resolved through the owning module's contract with the caller's `workspaceId`
>   and follow the same `404` / `403` rule.

### docs/adr/ADR-019-list-reads.md

#### Amendment — still a server gate

> - **Still a server gate:** the Goals section of Project Details, the Project select of Create
>   Goal and the Project filter options of the Goals List (every row, changed only by navigation).

### docs/adr/ADR-001-web-testing.md

#### Decision — what a web story tests

> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;

### docs/stories/epic-03/decisions.md

#### D-03-36

> - **Decision:** When Create Goal is opened with a usable `?projectId=` (from the Create Goal button
>   of Project Details or by loading `goals/create?projectId=` directly), that Project is
>   preselected and locked: it is shown as text, the same way Edit Goal shows the Project, and
>   cannot be changed. Replaces "preselected and changeable" (US-03-03-web AC-1, design README →
>   EPIC-03 "Create from a Project", runbook GF-1 and GP-2). An unusable `projectId` and "No active
>   project" stay as delivered (US-03-03-web AC-2, AC-3). GOAL-AC-10 ("preselects") is met either
>   way; the epic is not changed.

> - **Promote at US-03-14-web HUMAN_ACCEPTANCE:** design README → EPIC-03 "Create from a Project":
>   "The Project is preselected and shown as text that cannot be changed, as on Edit Goal"; mockup
>   `06-create-goal.html` From Project state shows the Project as text (design README → "Preparing
>   an epic's mockups"; stories never write `docs/design/`).

#### D-03-38 (OPEN)

> - **Question:** With the Project locked (D-03-36), what does Create Goal offer when the submit is
>   refused with `409 project_archived` because that Project was archived after the form opened?
>   US-03-03-web AC-4 shows the error under the Project select and no longer offers that Project,
>   which a locked Project cannot do.
>   - (a) **Recommended:** the error is shown at the Project, the values are kept and the Project
>     field becomes the select of the remaining Active Projects (none selected), as delivered for
>     the open-select case; with none left, the select is empty and the error stays. The user keeps
>     the typed Goal and may create it elsewhere.
>   - (b) The Project stays locked text with the error; the only way on is the back link or Cancel
>     to the (now archived) Project; the typed values are lost on leaving.

#### D-03-38 (DECIDED at this story's CLARIFICATION, Q1)

> - **Decision:** (a). When the submit is refused with `409 project_archived`, the error is shown at
>   the Project, the other values are kept and the Project field becomes the select of the
>   remaining Active Projects with none selected; with none left the select is empty and the error
>   stays.

#### D-03-39 (other readers stay unpaged)

> Other readers of the same
> endpoints stay unpaged: the Create Goal Project select, the Goals List Project filter options,
> the Goals section of Project Details, `hasAnyGoal` and the Projects List Goals counts.

#### D-03-14 (server order of a create under a Project being archived)

> A concurrent Archive
> Project then either waits for the Goal to commit, or the create waits for the archive and
> answers `409 project_archived`; a Goal is never committed under a Project archived before it
> (BR-009, GOAL-AC-40, NFR-003).

### docs/design/README.md

#### Foundations — Page header

> A page under a list (create, details,
> edit) has a **back link** above the title that names its parent; there are no breadcrumbs.

#### Foundations — Messages

> A banner reports a lasting state of the page and may carry one link
> under its text; a state block (icon, title, text, optional action) replaces the content for
> Empty and load Error, and skeleton rows for Loading.

#### Foundations — Forms

> **Forms.** Leaving a changed create or edit form by anything but Cancel opens the Unsaved
> Changes dialog, Stay on Page / Discard Changes (BRD FR-050, D-02-23…25). Enter in a single-line
> field or a group of options moves the focus to the next field and does not submit (from a
> group of options it leaves the group; arrows choose inside it); with no field after it, the
> focus moves to the submit button (D37);

#### Foundations — Mobile

> **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
> horizontal page scroll at 320 px on any screen.

#### EPIC-03 — Create and Edit

> **Create and Edit.** One column in the form card, as the Project forms: Name, Project, Priority
> (the cards of the Project form), Description with its counter, Deadline; Create ends with the
> read-only Progress 0% (GF-01), Edit shows the Project as text that cannot be changed and has no
> Progress. Errors appear on submit and the button is not disabled.

#### EPIC-03 — Create from a Project

> the back link and
> Cancel return to that Project. An unusable `projectId` (not a UUID, missing, archived, foreign)
> opens the form with no Project selected and one warning banner with the same text for every
> reason. With no Active Project a block "Create a project first" replaces the form. A Project
> archived while the form was open is an error under the Project field.

## Existing code

Delivered by US-03-01-web (form, D-01-09 `onCreated`) and US-03-03-web (origin, banner, block,
refusal); paths under `apps/web/src/features/goals/` unless stated.

| What                                                       | Where                                                                                                    | Use                                                                                                                                                                                                                                                                                                                       |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CreateGoalGate` (Server)                                  | `components/create-goal-gate.tsx`                                                                        | branches load error / no projects / origin; passes `initialProjectId` and `returnHref` to the form, `key={initialProjectId ?? ''}`; banner for `unavailable`. Change point.                                                                                                                                               |
| `resolveCreateGoalOrigin`, `CreateGoalOrigin`              | `utils/create-goal-origin.ts`, `types.ts`                                                                | `kind: 'project'` = usable id (exact match against the Active Projects) → the lock condition; reuse, do not re-derive                                                                                                                                                                                                     |
| `createGoalQuerySchema`                                    | `schemas/create-goal-query-schema.ts`                                                                    | parses `projectId`; unchanged                                                                                                                                                                                                                                                                                             |
| `CreateGoalForm` (Client)                                  | `components/create-goal-form.tsx`                                                                        | passes `project: { kind: 'select', … }` to `GoalFields` today; props `projects`, `initialProjectId?`, `returnHref?`, `onCreated?` (keep for D-01-09)                                                                                                                                                                      |
| `useCreateGoalForm`                                        | `hooks/use-create-goal-form.ts`                                                                          | `defaultValues.projectId = initialProjectId ?? ''`; `hasChanges` compares `projectId` with the opening one; `project_archived` → `refusedProjectIds`, `setValue('projectId','')`, field error with focus, no toast; `offeredProjects`; `cancelHref`                                                                       |
| `GoalFields`                                               | `components/goal-fields.tsx`                                                                             | `project` union `{ kind: 'select'; projects; initialId?; error? }` / `{ kind: 'text'; name }`; `projectId` is registered only for `select`; Progress 0% shown only for `select` (Create) — a locked Create must still show Progress (GF-01)                                                                               |
| `GoalProjectText`                                          | `components/goal-project-text.tsx`                                                                       | the Edit Goal read-only Project: `role="group"` named "Project", hint `goals.edit.projectHint`, no focusable element (`goal-project-text.spec.tsx` asserts it), `wrap-anywhere`                                                                                                                                           |
| `EditGoalForm`                                             | `components/edit-goal-form.tsx`                                                                          | reference for `project: { kind: 'text', name }`                                                                                                                                                                                                                                                                           |
| `createGoalSchema`                                         | `schemas/create-goal-schema.ts`                                                                          | `projectId` required UUID (`is_uuid`); unchanged                                                                                                                                                                                                                                                                          |
| `handleFormEnterKeyDown`, `nextFormField`                  | `apps/web/src/lib/utils/form-enter-keydown.ts`, `next-form-field.ts`                                     | Enter moves to the next enabled visible field; with the Project as text, Name → Priority group                                                                                                                                                                                                                            |
| `toCreateGoalOutcome`, `postCreateGoal`, `POST /api/goals` | `utils/to-create-goal-outcome.ts`, `requests/post-create-goal.ts`, `apps/web/src/app/api/goals/route.ts` | `409 project_archived` → `{ kind: 'project_archived' }`; unchanged (no BFF change)                                                                                                                                                                                                                                        |
| `createGoalHref`                                           | `apps/web/src/features/projects/utils/create-goal-href.ts`                                               | Project Details Create Goal → `/<locale>/goals/create?projectId=<id>`; unchanged                                                                                                                                                                                                                                          |
| Strings                                                    | `apps/web/src/features/i18n/messages/{en,uk}.json`                                                       | `goals.form.project` "Project"/"Проєкт"; `goals.edit.projectHint` "A goal's project can't be changed." / "Проєкт цілі змінити не можна."; `errors.project_archived` "This project was archived. Choose another project." / "Цей проєкт заархівували. Оберіть інший проєкт."; `goals.create.unavailable.*`, `noProjects.*` |
| Spec of the replaced behaviour                             | `docs/stories/epic-03/US-03-03-web/spec.md` (AC-1, AC-4)                                                 | tests asserting "can be changed" and the AC-4 select flow change on purpose (D-03-36 is a requirement change)                                                                                                                                                                                                             |

## Answered by the repository

| #   | Question                                                  | Answer                                                                                                                                                                                                                                                          | Source                                                    |
| --- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| R1  | When is the Project locked?                               | Exactly when `resolveCreateGoalOrigin` returns `kind: 'project'`; `goals` and `unavailable` keep the select (AC-3).                                                                                                                                             | D-03-36, US-03-03-web spec → `resolveCreateGoalOrigin`    |
| R2  | How is the locked Project drawn?                          | Reuse `GoalProjectText` (via `GoalFields` `kind: 'text'`), the Edit Goal markup: no focusable element, so not a Tab stop; long names wrap (`wrap-anywhere`).                                                                                                    | D-03-36, story AC-1, `goal-project-text.tsx`              |
| R3  | Is the Project still sent to the BFF?                     | Yes: the id stays in the form value (`defaultValues.projectId`) and `createGoalSchema` still requires it; the server checks it (US-03-01-api). How the value reaches the submit with no registered Project control is a planning detail, proved by a hook test. | GOAL-AC-11, GOAL-AC-40, NFR-002                           |
| R4  | Back link and Cancel target?                              | Unchanged: `origin.href` = `/<locale>/projects/<id>`, back link label = the Project name.                                                                                                                                                                       | README "Create from a Project", US-03-03-web AC-1         |
| R5  | Does the locked Project alone count as a change (FR-050)? | No: `hasChanges` compares against `initialProjectId`; unchanged.                                                                                                                                                                                                | FR-050, `use-create-goal-form.ts`                         |
| R6  | Enter in Name → ?                                         | Priority (the next field; the text is no field). `handleFormEnterKeyDown` already does it; a test proves it on the locked form.                                                                                                                                 | FR-051, NFR-005, story AC-2                               |
| R7  | Success navigation?                                       | Unchanged: `router.replace('/<locale>/goals/<id>')`, or `onCreated` (D-01-09).                                                                                                                                                                                  | GOAL-AC-08, D-01-09                                       |
| R8  | Does Progress 0% still show on a locked Create?           | It must (GF-01, README "Create ends with the read-only Progress 0%"); today `GoalFields` ties Progress to `kind: 'select'`, so the plan separates "Create" from "how the Project is shown".                                                                     | README EPIC-03 "Create and Edit"                          |
| R9  | New strings?                                              | None if the Edit hint and `errors.project_archived` are reused (Q2, and Q1 option (a)); any new text gets `en` + `uk` keys and the parity test.                                                                                                                 | BR-032, pattern 10                                        |
| R10 | Api or BFF change?                                        | None; `depends_on: null`.                                                                                                                                                                                                                                       | story Notes, ADR-019 amendment (select stays a gate read) |
| R11 | Enter on a select (D-03-37)?                              | Not this story (US-00-21-web); it applies to the select kept for AC-3 / D-03-38 (a) once that story lands.                                                                                                                                                      | D-03-37, backlog amend                                    |
| R12 | Leaving after a refusal (FR-050)?                         | Asks, as delivered: Name is required, so a submitted form already differs from its opening values whatever the Project holds.                                                                                                                                   | FR-050, `use-create-goal-form.ts`                         |
| R13 | Runbook GF-1 / GP-2, README and mockup 06?                | Not written here: US-03-15-ops rewrites the rows; README and mockup are the D-03-36 Promote at HUMAN_ACCEPTANCE (stories never write `docs/design/`).                                                                                                           | D-03-36, story Notes                                      |

## Questions for the human

### Q1 [states] — blocking (D-03-38)

- **Question:** The locked Project was archived after the form opened and the submit answers
  `409 project_archived`: (a) error at the Project, values kept, the field becomes the select of
  the remaining Active Projects (none selected; empty if none left, error stays), or (b) the
  Project stays locked text with the error, the only way on is the back link or Cancel?
- **Why it matters:** it decides AC-4's design, the hook (`refusedProjectIds`, unlock state), the
  focus target (a text has no focusable control: under (b) the error must be announced without
  focus, e.g. a live region), and whether `errors.project_archived` ("… Choose another project.")
  still fits — under (b) it does not and new `en`/`uk` text is needed.
- **Recommended:** (a). It keeps the delivered refusal flow (US-03-03-web AC-4), the focus target
  and the existing string; the typed Goal is not lost (GF-01 step 6 "preserve entered values").
  Record the answer as D-03-38 DECIDED.

### Q2 [copy] — non-blocking

- **Question:** Under the locked Project, show Edit's hint "A goal's project can't be changed." /
  "Проєкт цілі змінити не можна." unchanged, or a Create-specific hint (e.g. "The goal is created
  in this project.")?
- **Why it matters:** AC-1 says "the same way Edit Goal shows it"; a new hint needs `en` + `uk`
  keys and a prop on `GoalProjectText`.
- **Recommended:** reuse the Edit hint as is: true on Create too (GOAL-AC-09), no new string.

### Q3 [navigation] — non-blocking (only if Q1 = (a))

- **Question:** After the refusal unlocks the field, do the back link and Cancel keep returning to
  the (now archived) Project, and does its name stay as the back link label?
- **Why it matters:** the header is rendered by the Server gate from the origin; changing it needs
  client state or a re-read (US-03-03-web C2: no re-read).
- **Recommended:** keep them: the origin did not change, and Project Details shows the Project as
  archived (FR-049: the page is the result).

## Needs an ADR

None.

## Drift

- `design README → EPIC-03 "Create from a Project"` ("The Project is preselected and stays
  changeable") and mockup `06-create-goal.html` From Project note ("the Project stays changeable")
  vs **D-03-36** (owner, 2026-12-05): D-03-36 wins (it names them as replaced); the rest of that
  README bullet stands. Their text is changed by the D-03-36 Promote at this story's
  HUMAN_ACCEPTANCE.
- `README → "A Project archived while the form was open is an error under the Project field"` and
  mockup 06 "Project archived meanwhile" (the Project removed from the list) assume a select; with
  the lock they hold only under D-03-38 (a) (Q1).

## Mockups (web)

- `docs/design/mockups/epic-03-goals/13-edit-goal.html` — state Default: the read-only Project
  (label, muted box with icon, hint) = the reference for the locked Project.
- `docs/design/mockups/epic-03-goals/06-create-goal.html` — states **From Project** (header back
  link and Cancel to the Project; its select is superseded by D-03-36), **Project archived
  meanwhile** (error under Project, other values kept), **Project not available** (banner, empty
  select — unchanged), **No active project** (block — unchanged), **Default** (Progress 0% at the
  end of the form).
