---
artifact_type: context
story: US-06-14-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-20T18:31:00Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-14-web/story.md, version: 2 }
feedback:
  - { at: 2026-12-20T18:24:56Z, from: CONTEXT, key: rework }
rules:
  - { path: AGENTS.md, commit: 399f2b1e58f7 }
  - { path: apps/web/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/web/docs/web-patterns.md, commit: 103ee8ea68fd }
  - { path: docs/architecture/module-map.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/02-proxy.md, commit: 71854e74160a }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: 8ad4a19722af }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 4f2f2c7ce779 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 5d671e277f00 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: a57a1cc18dac }
  - { path: apps/web/docs/patterns/10-localization.md, commit: f329dd99eb78 }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: f8554d983c04 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 9e2719f2fb3e }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: e6c8eaa86fed }
---

# US-06-14-web — Context

## Story in one line

Step 2 of the optional onboarding wizard (`/onboarding/goal?project=<id>`): the EPIC-03 Create
Goal form with the Project of step 1 locked, inside the wizard frame of US-06-13-web; a create
opens step 3 with both ids in the URL. Back from step 2 reopens step 1 as the EPIC-02 Edit
Project form of the saved Project ("Review your first project", Save and Continue), which never
creates a second Project (FR-007 D42, D-06-04). Skip Setup and Back with a changed form ask
Unsaved Changes first (FR-050, D-02-23).

## Feedback addressed

- REWORK, 8 quotes not verbatim (FR-007, FR-049, NFR-005 Forms/Dialogs, ONB-02…07, ONB-AC-10…24,
  PRJ-AC-016…045, GOAL-AC-06…10, ADR-012 Refusal/Web): each joined bullets that are not adjacent
  in the source into one block quote. Each bullet is now its own block quote under the same
  label; no word changed, and every quote of the Sources section was re-checked against its file.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-007

> - **Description:** Welcome → Create First Project → Create First Goal → Set Weekly Focus → Dashboard; every step skippable.

> - Given any onboarding step, when Skip Setup is chosen, then the user lands on Dashboard and already-saved records remain.

> - Given the user leaves onboarding, then it is not offered again on later sign-ins.

> - Given a step whose record is already saved, when the user goes Back to it, then the step shows that record for editing and saving it updates the record; no second Project or Goal is created (D42).

#### FR-014

> - **Acceptance criteria:** Only Active Projects; Priority change updates recommendations but not saved plan versions; archived-meanwhile update is rejected.

#### FR-016

> - **Acceptance criteria:** From `/goals/create` the Project is chosen manually; from Project Details `/goals/create?projectId=` preselects it; archived/foreign `projectId` never bypasses eligibility.

#### FR-045 — no sidebar on onboarding

> - Given a Visitor or the Welcome/onboarding screens, then no sidebar is shown.

#### FR-049

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).

#### FR-050

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.

> - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.

> - Given the user presses **Cancel** on the form, then the form is left without a question.

> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.

#### FR-051

> - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.

> - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).

> - Given a multi-line text field, then Enter adds a new line.

> - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.

#### NFR-005 Forms, Dialogs

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### BR-008 (not in the epic packet)

> - **Rule:** Project required and immutable; Name 2–100 trimmed, unique per Project (case-insensitive); Description ≤1,000; Priority required, no default; Deadline optional, not before today (profile timezone) when it is set or changed; an unchanged past Deadline stays on edit; initial state Active, not archived, 0%. Names of archived Goals stay reserved within their Project. The stored form and the comparison of names follow BR-007 (D29).

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### D42

> - **Decision:** D42 — Every onboarding step has Back; a step whose record is saved is shown as the edit form of that record, and saving it updates the record. Affects FR-007, EPIC-01 (ONB-03), EPIC-06 (the carried-over wizard stories), EPIC-02 and EPIC-03 (their edit forms are reused).

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### Carried over from EPIC-01 — steps

> - one web story per step — Create First Project, Create First Goal, Set Weekly Focus — each reusing the create form of EPIC-02, EPIC-03 and this epic inside the wizard, with the shared progress indicator and Skip Setup (EPIC-01 ONB-AC-07…22, 24, UI-AC-08, UI-15…17);

#### Carried over from EPIC-01 — Back

> - every step has **Back** (BRD D42, FR-007): to Welcome from the first step, and from a later step to the step before, which then shows the record this wizard saved as the edit form of EPIC-02 or EPIC-03 — saving updates that record and never creates a second one. This extends D-01-09 from the create forms to those edit forms;

#### Shared MVP mobile release gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width. Desktop mockups stay the visual reference; no separate mobile mockups are required.

### docs/epics/EPIC-01_Authentication_and_User_Onboarding.md

#### ONB-02 (end), ONB-03, ONB-04, ONB-07

> Successfully persisted Project, Goal, and Weekly Focus data remain intact; unfinished forms are not considered saved.

> **ONB-03.** Guided sequence: Welcome → Create First Project → Create First Goal → Set Weekly Focus → Dashboard. Each completed creation is an independent committed operation, not a single multi-step transaction.

> **ONB-04.** Project form: required Name and Priority (P1–P3); optional Description. Goal form: required Name, Project, Priority (P1–P3); optional Description and Deadline. Follow the authoritative EPIC-02/03 validation rules.

> **ONB-07.** Onboarding is offered only immediately after registration. Leaving it (Skip, navigation or sign-out) ends it; it is not resumed or re-offered on later sign-ins (D11).

#### ONB-AC-10…14, 18…22, 24

> - **ONB-AC-10:** User can proceed to Goal creation.

> - **ONB-AC-11:** Goal is associated with selected Project.

> - **ONB-AC-12:** Goal form follows EPIC-03 validation.

> - **ONB-AC-13:** Successfully created Goal persists independently.

> - **ONB-AC-14:** User can proceed to Weekly Focus after Goal creation.

> - **ONB-AC-18:** Skip Setup is available at every onboarding step.

> - **ONB-AC-19:** Skip Setup navigates directly to Dashboard, not the next step.

> - **ONB-AC-20:** Skip does not auto-create Project, Goal, or Weekly Focus.

> - **ONB-AC-21:** Skip does not delete saved records.

> - **ONB-AC-22:** Skip does not roll back committed creations.

> - **ONB-AC-24:** Unsaved form drafts are not treated as created entities.

#### UI-AC-08

> - **UI-AC-08:** Onboarding screens use shared progress indicator and Skip Setup.

#### UI-16

> | UI-16 | Create First Goal | Default, validation, saving, saved, Skip Setup | Required Name/Project/Priority P1–P3; optional Description/Deadline |

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-AC-016, 017, 019, 020, 043, 045

> - **PRJ-AC-016:** Name, Description and Priority can be edited while Project is Active.

> - **PRJ-AC-017:** Editing applies the same name, description, uniqueness and priority rules as creation.

> - **PRJ-AC-019:** On success, navigate to Details; no success notification is shown.

> - **PRJ-AC-020:** An Archived Project cannot be edited, including by direct API request.

> - **PRJ-AC-043:** Leaving Create or Edit Project with changed values by an in-app navigation (link, navigation, browser Back, language toggle, Log out) shows the Unsaved Changes dialog: Stay on Page keeps the edits, Discard Changes leaves.

> - **PRJ-AC-045:** Cancel, an unchanged form and a saved form leave without a question.

### docs/epics/EPIC-03_Goals_Management.md

#### GOAL-AC-06, 08, 10

> - **GOAL-AC-06:** Deadline is optional and accepts today and future dates; a date before today is rejected when the Deadline is set or changed, and an unchanged past Deadline is kept on edit.

> - **GOAL-AC-08:** Successful creation navigates to `/goals/[id]`.

> - **GOAL-AC-10:** Create from Project Details uses `/goals/create?projectId=<id>` and preselects that eligible Project; Create from Goals List requires manual Project selection.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Refusal, Web

> - **Refusal.** A stale write is `409 stale_write` in the ADR-008 format, with no `fieldErrors`
>   and no copy of the current state. The client reads the resource again and shows the conflict.
>   Where an epic requires the conflict to show the current value (EPIC-05 PRG-AC-37) the web
>   layer satisfies it by that re-read; the save stays blocked until it completes.

> - **Web.** A `409 stale_write` never auto-retries. The hook invalidates the resource's query, the
>   form or dialog shows the conflict state the epic defines, and a new save uses the new `version`.

### docs/adr/ADR-016-idempotent-mutations.md

#### Decision §6 Web

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.

> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays
>   open with the entered values and shows the error; the queries of the affected resource are
>   invalidated so the user sees the authoritative state; the user repeats the action. The repeat
>   is safe by rules 1–5.

### docs/adr/ADR-014-weeks-module.md

#### Decision — Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-001-web-testing.md

#### Decision 2

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;
>    - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/design/README.md

#### EPIC-06 — Onboarding wizard

> - **Onboarding wizard.** No sidebar; a card wider than AuthFrame (`max-w-2xl`) with the logo,
>   Skip Setup, the progress indicator of three steps and the step heading around the form the
>   product uses elsewhere; no illustrations. Routes `/onboarding/project`, `/onboarding/goal`,
>   `/onboarding/weekly-focus`, with the ids of the saved records in the URL so that Back,
>   Forward and a reload keep the step. Back stands at the left of the actions in place of the
>   form's Cancel (to Welcome from step 1). A reopened step reads "Review your first …" with Save
>   and Continue, which only moves on when nothing changed. Back and Skip Setup with a changed
>   form ask Unsaved Changes first. Step 3 names the current week, has the Goal of step 2 as a
>   row with an empty field and the button Confirm and Finish, and is not reopened after Confirm.
>   A step opened outside a fresh registration redirects to the Dashboard (ONB-07).

#### EPIC-06 — screen table UI-15, UI-16

> | UI-15 | [ui-15-create-first-project.html](mockups/epic-06-weekly-focus/ui-15-create-first-project.html) | `/onboarding/project` | Default, Validation, Saving, Save failed, Skip Setup with unsaved changes |

> | UI-16 | [ui-16-create-first-goal.html](mockups/epic-06-weekly-focus/ui-16-create-first-goal.html) | `/onboarding/goal` | Default, Validation, Deadline calendar, Saving, Save failed, Skip Setup with unsaved changes |

#### Foundations — Forms

> - **Forms.** Leaving a changed create or edit form by anything but Cancel opens the Unsaved
>   Changes dialog, Stay on Page / Discard Changes (BRD FR-050, D-02-23…25). Enter in a single-line
>   field or a group of options moves the focus to the next field and does not submit (from a
>   group of options it leaves the group; arrows choose inside it); with no field after it, the
>   focus moves to the submit button (D37); in a multi-line field it is a new line; the form is
>   submitted by its button or Ctrl/Cmd+Enter (BRD FR-051). Enter is left alone on a button and a
>   link, and while an input method is composing text; Enter on a closed select opens its list and
>   does not submit, in every browser (D-03-37). Sign in, registration and the password forms keep
>   Enter as submit. A choice from a list is the shared `Select`, a listbox on
>   `@radix-ui/react-select` (D-03-46), with the field surface.

#### Foundations — Dialogs

> - **Dialogs** (BRD NFR-005, D39). The focus stays inside an open dialog and the page behind it
>   is inert (the Radix modal behaviour; no `inert` attribute, D-03-08). A confirmation opens with the focus on Cancel. On close the focus returns to the
>   control that opened the dialog, or to the page title when the action removed that control;
>   Unsaved Changes opened over a dialog form returns it to that form. A dialog that holds a form
>   (owner, 2026-12-07; first used by Add / Edit Contribution) is wider (`max-w-lg`), has a close
>   control in the title row and opens with the focus on its first field that needs input; its
>   padding is 16 px below 360 px.

#### Foundations — Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is
>   shown inside its dialog. A banner reports a lasting state of the page and may carry one link
>   under its text; a state block (icon, title, text, optional action) replaces the content for
>   Empty and load Error, and skeleton rows for Loading.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### EPIC-03 — Create and Edit

> - **Create and Edit.** One column in the form card, as the Project forms: Name, Project, Priority
>   (the cards of the Project form), Description with its counter, Deadline; Create ends with the
>   read-only Progress 0% (GF-01), Edit shows the Project as text that cannot be changed and has no
>   Progress. Errors appear on submit and the button is not disabled. The Unsaved Changes dialog
>   and Enter follow Foundations → Forms.

### docs/stories/epic-06/decisions.md

#### D-06-04

> - **Decision:** Proposed placement of D-01-01, D-01-09 and BRD D42. One web story per step
>   (US-06-13-web, US-06-14-web, US-06-15-web), after the plan form and its checks. The Welcome
>   Create First Project button and the wizard frame (progress indicator, Skip Setup) come with
>   step 1. Back to a saved step (D42) belongs to the story of the step after it, which is the
>   first that can reach it: the reopened Project with step 2, the reopened Goal with step 3. Back
>   and Skip Setup with a changed form ask Unsaved Changes (README → EPIC-06 → Onboarding wizard;
>   D-02-23). ONB-AC-25…28 stay with EPIC-07 (D-01-02).

#### D-06-05

> - **Decision:** Option (c). No onboarding state is stored (as D-01-23). Step 1
>   (`/onboarding/project`) renders on any visit by a signed-in user; steps 2 and 3 redirect to
>   the Dashboard when the id of the earlier saved record is missing from their URL. The README
>   note "A step opened outside a fresh registration redirects to the Dashboard (ONB-07)" is
>   corrected by the owner to this rule.

#### D-06-35

> - **Decision:** When a step of the onboarding wizard saves its record, it replaces its own history
>   entry with the URL that carries the saved id (step 1: `/onboarding/project?project=<id>`), then
>   pushes the next step. Browser Back from the next step therefore opens the reopened step with
>   the saved record, never an empty create form (FR-007 D42). The same holds for step 2 → step 3
>   with `goal=`.

#### D-06-36

> - **Decision:** Extends D-06-05 (c) from a missing id to one that cannot be used: a wizard step
>   whose `project` (or `goal`) id is unknown, belongs to another Workspace, is malformed or names
>   an archived record redirects to the Dashboard. A read that fails (5xx, network) keeps the Load
>   error with Try again.

### docs/stories/epic-01/decisions.md

#### D-01-01

> - **Decision:** Not in the EPIC-01 backlog. The EPIC-06 backlog carries them over: one web story per step (Project, Goal, Weekly Focus), each depending on the create API it calls (EPIC-02/03/06), plus the Welcome "Create First Project" button. Covers ONB-AC-04 (button), 07…22, 24, UI-AC-08. EPIC-01 becomes `DONE` without them and is not reopened for them. See D-01-09 for the forms.

#### D-01-09

> - **Decision:** The Project (EPIC-02), Goal (EPIC-03) and Weekly Focus (EPIC-06) create forms are built so the onboarding steps of D-01-01 reuse the same form inside the wizard: the step adds the shared progress indicator and Skip Setup around it, and a successful save continues to the next step instead of the form's own navigation (UI-AC-08, ONB-AC-10, 14, 18, 19). How this is achieved is decided in those stories' SPECIFICATION and PLANNING.

#### D-01-23

> - **Decision:** No onboarding state is stored. Welcome is offered only by the redirect after registration (US-01-03-web, REG-04) and after a Google sign-up that creates an account (US-01-11-web, GOOG-06); normal sign-in opens Dashboard (LOGIN-02) and no page, menu or link points to `/<locale>/welcome`. A direct visit to the URL still renders Welcome; it creates nothing and Skip for Now opens Dashboard.

### docs/stories/epic-02/decisions.md

#### D-02-23

> - **Decision:** A create or edit page form whose values differ from the ones it opened with asks
>   before an in-app exit (a link, the navigation, browser Back, the language toggle, Log out): the
>   Unsaved Changes dialog with **Stay on Page** (keeps the edits) and **Discard Changes** (leaves
>   and drops them), no Save action. Closing or reloading the tab shows the browser's own
>   confirmation. Cancel, an unchanged form and a just-saved form leave without a question. The
>   guard is one reusable piece outside any feature folder, built by US-02-07-web for Create
>   Project and reused by US-02-08-web (Edit Project) and the later create and edit page forms.
>   Forms in dialogs are not covered (BRD §14, open before EPIC-04).

## Existing code

- Wizard frame, indicator (`step` 2 shows step 1 done with the check), Skip Setup `GuardedLink` — `features/onboarding/components/wizard-frame/`, `wizard-progress/`, `onboarding/layout.tsx`. **Use:** reuse as is (US-06-13-web).
- `WizardBackLink` (`GuardedLink`, outline, `sm:mr-auto`, href fixed to `/<locale>/welcome`) — `features/onboarding/components/first-project-step/wizard-back-link.tsx`. **Use:** second user now: takes an `href` and moves to its own folder (§8; US-06-13-web spec → Open points).
- Step 1 page and `FirstProjectStep` / `useFirstProjectStep` (`router.push` to `/onboarding/goal?project=<id>`) — `app/[locale]/(onboarding)/onboarding/project/page.tsx`, `features/onboarding/`. **Use:** change: reads `?project=` for the reopened mode (AC-3); history of the success may change (Q1).
- `CreateGoalForm` (`projects`, `initialProjectId` → Project shown as text, `today`, `returnHref`, `onCreated`), `useCreateGoalForm` (`leave()` before `onCreated`, submit lock, `project_archived` unlocks the select) — `features/goals/components/create-goal-form/`, `hooks/use-create-goal-form.ts`. **Use:** reuse; needs the `backAction` / `submitLabels` / name-focus options `CreateProjectForm` got in US-06-13-web; no `client.ts` in `goals` yet (`projects/client.ts` precedent).
- `CreateGoalGate` reads `requireActiveProjects` + `requireToday` (Load error `CreateGoalLoadError` with Try again) — `features/goals/components/create-goal-gate/`, `utils/require-active-projects.ts`, `utils/require-today.ts`. **Use:** the step-2 gate reads the same; `requireToday` is exported, `requireActiveProjects` is not.
- `EditProjectForm` + `useEditProjectForm` (PATCH with `version` even when unchanged; success `router.replace(returnHref)`; `stale` → `useEditPage` banner and remount; `archived` → warning toast, Project Details); `hasChanges` already computed — `features/projects/components/edit-project-gate/edit-project-form.tsx`, `hooks/use-edit-project-form.ts`, `hooks/use-edit-page.ts`. **Use:** reuse with wizard options (Back, Save and Continue, no PATCH when unchanged, next step instead of `returnHref`); not exported from `projects/client.ts` yet.
- `requireProject` (`notFound` on `project_not_found`/`validation_failed`, `forbidden` on `forbidden`), `getProject` → `Project` with `version`, `status` — `features/projects/utils/require-project.ts`, `lib/api/get-project.ts`. **Use:** read of the reopened Project (Q3 decides the refusals).
- BFF `POST /api/goals`, `PATCH /api/projects/[id]` (`withSameOrigin`), requests `postCreateGoal`, `patchUpdateProject` — `app/api/goals/route.ts`, `app/api/projects/[id]/route.ts`. **Use:** as is; no new route handler, adapter or api change.
- Leave guard: `useUnsavedChangesGuard`, `useLeaveGuard`, `GuardedLink`, `UnsavedChangesDialog` — `hooks/`, `components/ui/guarded-link`, `providers/leave-guard-provider`. **Use:** as is (D-02-23).
- Messages `onboarding.*` (skipSetup, back, progress, project.*), `goals.form.*` (submitting "Creating…"), `projects.edit.submitting` ("Saving…"), `projects.edit.stale.*`, `projects.edit.archivedNotSaved` — `features/i18n/messages/{en,uk}.json`. **Use:** reuse; new keys under `onboarding`.
- Proxy: `/onboarding/*` is in neither `PUBLIC_PATHS` nor `AUTH_PATHS` — `features/auth/constants.ts`. **Use:** no proxy change.

Dependency `US-06-13-web` (spec v2 APPROVED, commit 103ee8e) is read whole by later stages; no
vector set: the Goal and Project forms add no rule (ONB-AC-12, PRJ-AC-017).

## Answered by the repository

- **R1** Step 2 without `project` in its URL? Redirect to the Dashboard; this story delivers it for step 2. _(D-06-05 (c))_
- **R2** Project of step 2? Locked, shown as text, not chosen (`initialProjectId` among the Active Projects). _(ONB-AC-11, GOAL-AC-10, UI-16 "Default" note)_
- **R3** Goal fields, validation, Deadline calendar? EPIC-03 form unchanged: today from the api (`requireToday`), no day before it. _(ONB-AC-12, BR-008, GOAL-AC-06, ADR-014 Web)_
- **R4** Focus on opening step 2? Goal name. _(UI-16 "Default" note; step 1 precedent `isNameFocusedOnOpen`)_
- **R5** Step 2 buttons? Back (outline, in Cancel's place, first) and Continue / "Creating…" with `ArrowRight`. _(README Onboarding wizard; UI-16 mockup)_
- **R6** Where does a created Goal lead? Step 3 `/onboarding/weekly-focus?project=<p>&goal=<g>`, no toast; Not Found until US-06-15-web exists (no placeholder, US-06-13-web C1). _(D-01-09, ONB-AC-14, FR-049, UI-16 edit URL)_
- **R7** Back on step 2? `GuardedLink` to `/onboarding/project?project=<id>`; changed form asks first; Discard opens it, no Goal created. _(README Onboarding wizard; UI-16 "Back · unsaved"; ONB-AC-24)_
- **R8** Reopened step 1: heading, button? "Review your first project" / "Your project is saved. Change anything you need, then continue."; Save and Continue / "Saving…"; indicator step 1 current, later steps not checked. _(UI-15 "Edit · after Back"; README → "Review your first …")_
- **R9** Reopened step 1 unchanged? Save and Continue sends nothing and opens step 2; never disabled. _(story AC-3; README Onboarding wizard; onboarding.js NOTES.edit)_
- **R10** Reopened step 1 changed? PATCH with the read `version`, then step 2 (create mode: no Goal saved in this story); `409 stale_write` as Edit Project (banner, re-read, new `version`, no retry). _(AC-3, ADR-012 Refusal/Web, ADR-016 §6)_
- **R11** Reopened step 1 when a Goal is saved (`goal=` from step 3)? US-06-15-web (reopened Goal, `goal` kept, step 2 as edit). _(D-06-04)_
- **R12** Back on the reopened step 1? To Welcome; changed form asks first. _(README Onboarding wizard; UI-15 "Back · unsaved")_
- **R13** Skip Setup on step 2 or the reopened step 1? Dashboard; untouched form leaves at once; changed form asks; saved records stay. _(FR-007, ONB-AC-18…22, D-02-23)_
- **R14** A failed save? Error toast, values kept, button idle, user repeats; no retry. _(FR-049, ADR-016 §6, UI-16 "Save failed")_
- **R15** Data reads on step 2 and the reopened step 1? In a gate inside `<Suspense>`; no `loading.tsx`; `session_*` → `redirectIfSessionEnded`. _(§6)_
- **R16** Strings? `en` + `uk`, mockup copy (README precedence). _(BR-032, `docs/design/README.md` precedence)_

## Questions for the human

### Q1 [navigation] — blocking

- **Question:** Step 1 opens step 2 with `router.push` from `/onboarding/project` (no id). Browser
  Back from step 2 then shows an empty Create Project form, and a second Project can be created.
  FR-007 (D42) says Back shows the saved record and no second Project is created; the README says
  the ids in the URL let Back, Forward and a reload keep the step; NOTES.back says "browser Back
  does the same". How does history work? (a) on success step 1 replaces its own entry with
  `/onboarding/project?project=<id>`, then pushes step 2: browser Back opens the reopened step 1;
  (b) step 1 replaces itself with step 2: browser Back goes to Welcome, only the wizard's Back
  reopens step 1; (c) keep push (US-06-13-web): browser Back shows an empty create form.
- **Why it matters:** the hook of step 1, the AC-3 tests and the deferred browser-Back check. The
  same choice applies later to step 2 → step 3 (`&goal=`, US-06-15-web).
- **Recommended:** (a): it is the only option where browser Back matches FR-007 D42 and the README.
  US-06-13-web left this to this story (its spec → Out of scope).

### Q2 [navigation] — blocking

- **Question:** UI-15 "Edit · after Back": "Back from here returns to Welcome; its Create First
  Project then opens this edit form again, not an empty one." No onboarding state is stored
  (D-01-23, D-06-05 (c)), so Welcome cannot know the Project. (a) Back from the reopened step 1
  opens `/welcome?project=<id>`, and Welcome's Create First Project then links to
  `/onboarding/project?project=<id>` (Welcome reads the query, stores nothing); (b) out of
  scope: Welcome always opens the empty form, and a second Project is possible; (c) no Back on the
  reopened step 1.
- **Why it matters:** Welcome changes (US-06-13-web left "Welcome's button leading to it" here),
  and a second Project is possible against FR-007 D42.
- **Recommended:** (a).

### Q3 [states] — blocking

- **Question:** A `project` in the URL that cannot be used: unknown, another Workspace's (403),
  malformed, or archived. D-06-05 covers only a missing id. Today Create Goal shows the
  "unavailable" banner and a Project select (FR-016), and Edit Project calls Not Found / Forbidden or
  redirects an archived Project to its Details. (a) step 2 and the reopened step 1 redirect to the
  Dashboard, as a missing id; (b) step 2 behaves as Create Goal (banner + select of the Active
  Projects) and step 1 shows the empty create form; (c) the Not Found / Forbidden pages.
- **Why it matters:** the gates, their tests and the redirect rule of D-06-05.
- **Recommended:** (a): the wizard runs only from its own links, and one rule covers a bad id and a
  missing id. A read that fails (5xx, network) keeps the Load error with Try again (R15).

### Q4 [errors]

- **Question:** Save and Continue on the reopened step 1 answers `409 project_archived` (the Project
  was archived elsewhere). Edit Project shows the warning toast `projects.edit.archivedNotSaved`
  and opens Project Details, which is outside the wizard. (a) the same toast, then the Dashboard;
  (b) as Edit Project: Project Details.
- **Why it matters:** one branch of the edit hook in the wizard and its test.
- **Recommended:** (a): the wizard cannot continue with an archived Project (PRJ-AC-020), and the
  Dashboard is where Skip Setup leads. Step 2's `project_archived` keeps the Create Goal behaviour
  (R3).

### Q5 [copy]

- **Question:** What is the page `<title>` for step 2 and for the reopened step 1? The mockups have
  no title. Recommended: `Set your first goal · Archipelago` / `Поставте свою першу ціль ·
Archipelago`, and for the reopened step 1 `Review your first project · Archipelago` /
  `Перегляньте свій перший проєкт · Archipelago`, as step 1 (`onboarding.project.pageTitle`).
- **Why it matters:** the message keys and `generateMetadata` (which reads `searchParams` for
  the reopened mode).
- **Recommended:** as above.

## Needs an ADR

None.

## Drift

- `docs/design/README.md` → EPIC-06 → Onboarding wizard still ends "A step opened outside a fresh
  registration redirects to the Dashboard (ONB-07)". D-06-05 (c) supersedes it (step 1 renders on
  any visit; steps 2 and 3 redirect only without the earlier id). The owner still has to correct the
  README; the decision wins.
- EPIC-03 GOAL-AC-08 and EPIC-02 PRJ-AC-019 (the form's own landing) give way inside the wizard to
  the next step (D-01-09, extended to the edit forms by EPIC-06 → Carried over from EPIC-01).
- The UI-15 / UI-16 rows of the README screen table do not list the "Edit · after Back",
  "Edit · saving" and "Back · unsaved" states that the mockup files draw; the files are the reference.

## Mockups (web)

- `docs/design/mockups/epic-06-weekly-focus/ui-16-create-first-goal.html`: Default, Validation, Deadline calendar, Saving, Save failed, Back · unsaved, Skip Setup · unsaved. "Edit · after Back" and "Edit · saving" are US-06-15-web.
- `docs/design/mockups/epic-06-weekly-focus/ui-15-create-first-project.html`: Edit · after Back, Edit · saving, Back · unsaved (create states: US-06-13-web).
- `docs/design/mockups/epic-06-weekly-focus/onboarding.js`: `frame`, `progress`, `back`, `NOTES.back`, `NOTES.edit`, `NOTES.skip`, `NOTES.routes` (its "redirects" sentence: Drift).
