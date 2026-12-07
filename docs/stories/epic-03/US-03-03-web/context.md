---
artifact_type: context
story: US-03-03-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-03T14:01:36Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-03-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: e1f926e13c54 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: e1f926e13c54 }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: 837936b372a5 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 89d0ba7218f8 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: e1f926e13c54 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: e1f926e13c54 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 35dc2a9ee61f }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: e1f926e13c54 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: a520ad4a945a }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 8857df1c5fcb }
---

# US-03-03-web — Context

## Story in one line

The existing Create Goal page (`/goals/create`, US-03-01-web) learns the "from a Project" entry:
`?projectId=` of an Active Project preselects it and sends back link and Cancel to that Project;
an unusable `projectId` gives one neutral warning banner; no Active Project replaces the form by a
"Create a project first" block; a Project archived while the form was open becomes an error under
the Project field instead of today's toast. NestJS stays the authority on submit.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-016

> - **Acceptance criteria:** From `/goals/create` the Project is chosen manually; from Project Details `/goals/create?projectId=` preselects it; archived/foreign `projectId` never bypasses eligibility.

#### BR-009

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status/flags or Weekly Focus; restore is immediate and does not restore archived Goals.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### FR-049 — failures and successes

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).

#### FR-050 — opening values and Cancel

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.

> - Given the user presses **Cancel** on the form, then the form is left without a question.

> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

### docs/epics/EPIC-03_Goals_Management.md

#### §3 Navigation and URL Contract — Create rows

> | Create Goal | `/goals/create` | User selects Project manually when entered from Goals List. |
> | Create Goal from Project Details | `/goals/create?projectId=123` | Same Create route; preselect eligible parent Project. |

#### §3 — `projectId` is a UUID

> `123` and `[id]` are illustrative: real IDs are UUIDs (ADR-005), so `projectId` is validated as a UUID.

#### §3.2 Navigation Outcomes

> - Successful Create Goal → `/goals/[id]`.

> - A Project Details Create Goal action navigates to `/goals/create?projectId=<project-id>`.

#### §2.4 — creation under an archived Project

> - A Goal cannot be created under an archived Project.

#### GF-02 — steps 3 and 5

> 3. Preselect the referenced eligible Active Project; validate it server-side.

> 5. If the Project is archived, inaccessible or invalid, do not permit creation.

#### GOAL-AC-08

> - **GOAL-AC-08:** Successful creation navigates to `/goals/[id]`.

#### GOAL-AC-10

> - **GOAL-AC-10:** Create from Project Details uses `/goals/create?projectId=<id>` and preselects that eligible Project; Create from Goals List requires manual Project selection.

#### GOAL-AC-40

> - **GOAL-AC-40:** Backend rejects mutations prohibited by Goal or parent Project state even if a client bypasses UI restrictions.

#### GOAL-AC-42

> - **GOAL-AC-42:** Empty, Loading, Validation Error and Server Error states provide clear feedback and recovery paths.

#### GOAL-AC-44

> - **GOAL-AC-44:** Invalid `projectId` in Create URL never bypasses Project eligibility or Workspace authorization.

#### §6 screen inventory — row 7

> | 7 | Create Goal from Project | `/goals/create?projectId=123` | Project preselected; no additional nested route. |

#### §6.1 Mandatory Design Corrections — item 5

> 5. Create from Project Details uses `/goals/create?projectId=<id>`, not `/projects/[id]/goals/create`.

#### §8 QA checklist — projectId

> - Open Create with `?projectId=` referring to missing, archived or unauthorized Project.

#### Carried over from EPIC-01 — D-01-09

> the Create Goal form is built so the onboarding wizard (delivered with EPIC-06, D-01-01) reuses it — the step wraps it with the progress indicator and Skip Setup, and a successful save continues to the next step instead of the form's own navigation.

#### Shared MVP mobile release gate

> No screen of this epic has horizontal page scroll at 320 px width.

#### Shared MVP localization release gate

> UI text must be externalized/localization-ready from initial implementation.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — lists

> - **Lists and searches** always filter by `workspace_id`. They never return a row of another
>   Workspace and never answer `403`.

#### Decision — references in a request

> - **References in a request** (a `projectId` when creating a Goal, a `goalId` when adding a
>   Contribution) are resolved through the owning module's contract with the caller's `workspaceId`
>   and follow the same `404` / `403` rule.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;

### docs/stories/epic-03/decisions.md

#### D-03-01 — Enter in Goal forms

> 3. **Enter in create and edit forms** (FR-051, D36, D37): one shared behaviour, applied to the
>    delivered Create and Edit Project forms and reused by the Goal forms; sign in, registration
>    and password forms are not changed → US-00-14-web.

#### D-03-11 — focus ring of buttons and links

> - **Decision:** The focus ring of buttons and links (the `focus-ring` utility) stays 2px, its
>   offset becomes 1px (was 2px), and `--ring` becomes `#cf6a36`, a muted orange (was `#c2410c`);

#### D-03-12 — Priority option card

> - **Decision:** The focus ring of the Priority option card (`priority-field.tsx`) gets a 1px
>   offset (was 2px), the same as `focus-ring`; it takes the new `--ring` color through the token.

### docs/design/README.md

#### EPIC-03 — Create from a Project

> - **Create from a Project.** The Project is preselected and stays changeable; the back link and
>   Cancel return to that Project. An unusable `projectId` (not a UUID, missing, archived, foreign)
>   opens the form with no Project selected and one warning banner with the same text for every
>   reason. With no Active Project a block "Create a project first" replaces the form. A Project
>   archived while the form was open is an error under the Project field.

#### EPIC-03 — Create and Edit (errors)

> Errors appear on submit and the button is not disabled.

#### Foundations — Page header

> A page under a list (create, details,
> edit) has a **back link** above the title that names its parent; there are no breadcrumbs.

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;

#### Foundations — Messages (banner, state block)

> A banner reports a lasting state of the page and may carry one link
> under its text; a state block (icon, title, text, optional action) replaces the content for
> Empty and load Error, and skeleton rows for Loading.

#### Foundations — Forms (unsaved changes)

> - **Forms.** Leaving a changed create or edit form by anything but Cancel opens the Unsaved
>   Changes dialog, Stay on Page / Discard Changes (BRD FR-050, D-02-23…25).

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen.

## Existing code

| What                                                                                                                                                                                                                                                                               | Where                                                                                                                | Use / impact                                                                                                                                                                                                                       |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Create Goal page: static `PageHeader` (back link `/<locale>/goals`, label `appShell.nav.goals`) outside `<Suspense>`, `CreateGoalGate` inside; page awaits only `params`                                                                                                           | `app/[locale]/(protected)/goals/create/page.tsx`                                                                     | Changed: the back link depends on `projectId` and on the read (label = Project name); pattern 06 forbids awaiting `searchParams` in the page, so the promise goes to a Suspense-wrapped part                                       |
| Header-in-gate precedent: Edit Project reads `searchParams` in its gate and renders its own header with the return target                                                                                                                                                          | `features/projects/components/edit-project-gate.tsx`, `utils/edit-return-target.ts`, `schemas/edit-return-schema.ts` | Precedent for an origin parsed by Zod into fixed destinations; no query value becomes a path (pattern 04, last bullet)                                                                                                             |
| `CreateGoalGate` → `requireActiveProjects(locale)` (Workspace-scoped `GET /projects?status=active`, all pages, API order, `cache`d) → `ProjectOption[]` or `null` (load error)                                                                                                     | `features/goals/components/create-goal-gate.tsx`, `utils/require-active-projects.ts`, `lib/api/list-projects.ts`     | Reuse: the eligibility check of `projectId` is "is it the `id` of one of these options"; an empty list is the AC-3 state (today it renders the form with an empty select)                                                          |
| `CreateGoalForm({ projects, onCreated? })` and `GoalFields`; Project is a native `Select` with a `disabled hidden` placeholder                                                                                                                                                     | `features/goals/components/create-goal-form.tsx`, `goal-fields.tsx`                                                  | Changed: needs the preselected Project and the return target; new props stay optional (D-01-09 onboarding reuse)                                                                                                                   |
| `useCreateGoalForm`: `defaultValues.projectId: ''`; `hasChanges = [...values].some(Boolean)`; Cancel `handleCancel` → `router.push('/<locale>/goals')`; Cancel `href` `/<locale>/goals`                                                                                            | `features/goals/hooks/use-create-goal-form.ts`                                                                       | Changed: a preselected Project would count as a change under `some(Boolean)`; FR-050 needs a comparison with the opening values. Cancel targets become the origin                                                                  |
| `project_archived` today: outcome `{ kind: 'project_archived' }` → focus Name + **error toast** `errors.project_archived`                                                                                                                                                          | `use-create-goal-form.ts` (l. 120–130), `utils/to-create-goal-outcome.ts`                                            | Changed by AC-4 (FR-049 "field errors stay under their fields", README): an error under Project, no toast. This changes US-03-01-web's tested behaviour on the `/goals/create` path too — a requirement change, not test tampering |
| `lib/api/create-goal.ts` expects `[409, 'project_archived']`, `fields` = the five form fields; `POST /api/goals` passes the code through                                                                                                                                           | `lib/api/create-goal.ts`, `app/api/goals/route.ts`                                                                   | Where `fieldErrors.projectId` comes from is the spec's choice: the adapter adds it (precedent `lib/api/register.ts`, pattern 07) or the hook maps the existing outcome                                                             |
| `errors.project_archived` (en "This project was archived. Choose another project." / uk "Цей проєкт заархівували. Оберіть інший проєкт.")                                                                                                                                          | `features/i18n/messages/en.json`, `uk.json`                                                                          | Reuse as the field error text (matches mockup `errorText.projectArchived`)                                                                                                                                                         |
| `Banner` (`tone="warning"` → `role="alert"`, `wrap-anywhere`), `StateBlock` (icon, tone, title, text, action), `ButtonLink`, `PageHeader` (`backHref`, `backLabel`)                                                                                                                | `components/ui/`                                                                                                     | Reuse for AC-2 banner, AC-3 block and its action                                                                                                                                                                                   |
| `searchParamsRecord`                                                                                                                                                                                                                                                               | `lib/utils/search-params-record.ts`                                                                                  | A repeated key is an array — relevant to Q2                                                                                                                                                                                        |
| Create Goal fallback: form-card skeleton only; "the page header stays outside Suspense"                                                                                                                                                                                            | `features/goals/components/create-goal-fallback.tsx`                                                                 | May change with the header (pattern 06)                                                                                                                                                                                            |
| US-03-01-api `POST /api/v1/goals`: refusals in order `400 validation_failed` (`projectId` `is_uuid`), `404 project_not_found`, `403 forbidden`, `409 project_archived` (no `fieldErrors`), then `409 goal_name_taken`; Project row locked `FOR SHARE` against a concurrent Archive | `docs/stories/epic-03/US-03-01-api/spec.md` AC-5, AC-6, Errors                                                       | The server half of GOAL-AC-44 / AC-4; the web only consumes `project_archived`                                                                                                                                                     |
| Next.js: page `searchParams` is a `Promise`, a request-time API                                                                                                                                                                                                                    | `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md` → `searchParams`          | Cite where the page passes it on                                                                                                                                                                                                   |

## Answered by the repository

| #   | Question                                                              | Answer                                                                                                                                                                                                                                                                                                                                                                                                          | Source                                                                                         |
| --- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| R1  | How is a `projectId` checked without leaking the reason?              | Usable only if it equals the `id` of one of the Active Projects the gate already reads (Workspace-scoped list). No `GET /projects/:id` is called, so not-a-UUID, unknown, archived and foreign are indistinguishable by construction; the submit is still checked by NestJS                                                                                                                                     | ADR-011 Lists, NFR-002, GOAL-AC-44, GF-02 step 3, US-03-01-api AC-5                            |
| R2  | Back link and Cancel when the Project is usable?                      | Both go to `/<locale>/projects/<id>`; the back link label is the Project's name (escaped text)                                                                                                                                                                                                                                                                                                                  | README Create from a Project, Foundations Page header; mockup 06 `origin` for `from-project`   |
| R3  | Back link, Cancel and Discard when `projectId` is unusable or absent? | `/<locale>/goals` with label Goals, as today; the mockup uses the Goals origin for every state except `from-project` (`discardHref = origin.href`)                                                                                                                                                                                                                                                              | mockup 06                                                                                      |
| R4  | Empty `?projectId=`, a repeated key?                                  | Present but not an Active Project's id → the banner (AC-2: "not a UUID"); absent → no banner (GF-01). Pattern 04's silent `.catch(undefined)` drop is for filters and does not apply: this parameter is not a filter and AC-2 requires the banner                                                                                                                                                               | story AC-2, README Create from a Project, pattern 04                                           |
| R5  | Is the preselected Project changeable?                                | Yes, it stays a normal choice in the select                                                                                                                                                                                                                                                                                                                                                                     | README Create from a Project; mockup 06 note "07 From Project"                                 |
| R6  | Where does a successful create go from a Project?                     | Goal Details `/goals/[id]`, as from the list (mockup note: "a successful create opens Goal Details either way")                                                                                                                                                                                                                                                                                                 | GOAL-AC-08, §3.2                                                                               |
| R7  | AC-4 shape                                                            | Error text `errors.project_archived` under Project; the refused Project is no longer in the list and the select shows no Project; Name, Priority, Description and Deadline stay; no toast; focus on Project (first failing field, pattern 10a/07). No re-read is implied                                                                                                                                        | mockup 06 state "Project archived meanwhile" (approved 2026-11-28), README, FR-049, story AC-4 |
| R8  | Does a preselected Project make the form "changed"?                   | No: it is an opening value. Changing it, or any other field, is a change; Cancel never asks                                                                                                                                                                                                                                                                                                                     | FR-050 bullets 1, 3, 4                                                                         |
| R9  | Banner copy and look                                                  | `tone="warning"`, no link. en title "This project is not available", text "Goals can be created only in your active projects. Choose one below."; uk "Цей проєкт недоступний", "Цілі можна створювати лише у ваших активних проєктах. Оберіть один із них нижче." Placed above the form card, inside the `max-w-3xl` column                                                                                     | mockup 06 `project-unavailable`                                                                |
| R10 | "Create a project first" block                                        | Replaces the form card; icon `layers` (lucide `Layers`), tone `bg-primary-soft text-primary`; en "Create a project first" / "Every goal belongs to an active project, and you have none yet."; uk "Спочатку створіть проєкт" / "Кожна ціль належить до активного проєкту, а у вас поки немає жодного."; one primary action with a plus icon, "Create Project" / "Створити проєкт" → `/<locale>/projects/create` | mockup 06 `no-projects`; Foundations Actions, Messages                                         |
| R11 | New strings                                                           | Every new text gets `en` and `uk` keys in both files (parity test); user-authored Project names are shown as stored                                                                                                                                                                                                                                                                                             | BR-032, pattern 10                                                                             |
| R12 | 320 px                                                                | `Banner` and `StateBlock` wrap long text (`wrap-anywhere`); the back link with a long Project name already wraps (`PageHeader`). AC-5 is checked like the other Goal pages                                                                                                                                                                                                                                      | NFR-006, mobile gate, Foundations Mobile                                                       |
| R13 | Onboarding reuse                                                      | `CreateGoalForm` keeps working with only `projects` and `onCreated`; the new inputs are optional                                                                                                                                                                                                                                                                                                                | D-01-09                                                                                        |
| R14 | The Create Goal button on Project Details                             | Not this story (US-03-10-web); this story only accepts the URL                                                                                                                                                                                                                                                                                                                                                  | story Notes, §3.2                                                                              |
| R15 | Buttons, links and the Priority card                                  | Already on the D-03-11 / D-03-12 ring through the shared variants; new buttons and links use `Button` / `ButtonLink` / `GuardedLink`, no own focus styles                                                                                                                                                                                                                                                       | D-03-11, D-03-12, pattern 09a                                                                  |

## Questions for the human

### Q1 [states] — `projectId` given and no Active Project at all

- **Question:** AC-2 (banner + form) and AC-3 (block instead of form) both apply. What shows?
- **Why it matters:** the banner says "Choose one below" with nothing below; one test and one render branch.
- **Recommended:** the AC-3 block only, no banner: the block already explains why no Goal can be created.

### Q2 [states] — AC-4 when the refused Project was the last Active one

- **Question:** after removing the archived Project from the list, none is left. Keep the form with an empty select and the error, or swap in the AC-3 block?
- **Why it matters:** AC-3 ("no Active Project → block") and AC-4 ("values are kept") conflict here; swapping loses the typed values.
- **Recommended:** keep the form with the error under Project and the empty select; the values stay (AC-4). The block appears on the next load of the page. No re-read after the refusal.

### Q3 [states] — Does the AC-2 banner stay after a Project is chosen?

- **Question:** the user reads the banner and picks a Project from the list. Does the banner disappear?
- **Why it matters:** one more piece of client state and a test, or none.
- **Recommended:** it stays until the page is left: a banner reports a lasting state of the page (Foundations Messages), it comes from the server read, and it does not block the form.

## Needs an ADR

None.

## Drift

None. The story's AC-4 "my values are kept" and the mockup's cleared Project select agree once
read as "the other values stay" (mockup note), which R7 records; the human may veto R7 at
`CLARIFICATION`. The US-03-01-web toast for `project_archived` is not a source: AC-4 and the
README replace it.

## Mockups (web)

- `docs/design/mockups/epic-03-goals/06-create-goal.html` (+ `goals.js` `form`, `errorText`;
  `../epic-02-projects/projects.js` sample Projects): states **07 From Project** (preselected
  Project, back link = Project name → Project Details), **Project archived meanwhile** (error
  under Project, Project removed from the list, other values kept), **07 Project not available**
  (warning banner above the card, no Project selected, Goals origin), **No active project** (the
  block replaces the form). **06 Default**, **Unsaved changes** and **Error** show the unchanged
  rest of the page.
