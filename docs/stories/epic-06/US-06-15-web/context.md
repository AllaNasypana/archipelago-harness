---
artifact_type: context
story: US-06-15-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T19:31:43Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-15-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 399f2b1e58f7 }
  - { path: apps/web/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/web/docs/web-patterns.md, commit: 103ee8ea68fd }
  - { path: docs/architecture/module-map.md, commit: 0445f23993c9 }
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
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 0445f23993c9 }
---

# US-06-15-web — Context

## Story in one line

Step 3 of the optional onboarding wizard (`/onboarding/weekly-focus?project=<p>&goal=<g>`): the
Weekly Focus plan form for the current week, opened with the Goal of step 2 as a row with an empty
field, Confirm and Finish stores Original v1 (`POST /focus/plans/{week}`, `version: 0`) and opens
the Dashboard; the step is not reopened afterwards. Back reopens step 2 as the EPIC-03 Edit Goal
form of the saved Goal ("Review your first goal", Save and Continue), which never creates a second
Goal (FR-007 D42, D-06-04). Skip Setup and Back with a changed form ask Unsaved Changes first.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-007

> - **Description:** Welcome → Create First Project → Create First Goal → Set Weekly Focus → Dashboard; every step skippable.

> - Given any onboarding step, when Skip Setup is chosen, then the user lands on Dashboard and already-saved records remain.

> - Weekly Focus step follows EPIC-06 (1–5 Goals); no "up to 3" limit.
> - Given the user leaves onboarding, then it is not offered again on later sign-ins.
> - Given a step whose record is already saved, when the user goes Back to it, then the step shows that record for editing and saving it updates the record; no second Project or Goal is created (D42).

#### FR-018

> - **Acceptance criteria:** Active or Completed Goal; Name/Description/Priority/Deadline only; Project read-only; no progress control on this page.

#### FR-028

> - **Acceptance criteria:** Given 1–5 eligible Goals with valid allocations, when Confirm is pressed for a current/future week, then Original v1 = Current v1 is stored; total >100 disables confirmation; total <100 confirms as Needs Review.

> - Given two or more Focus Goals, then the user can change their order by dragging and from the keyboard (D41).

#### BR-008 (not in the epic packet)

> - **Rule:** Project required and immutable; Name 2–100 trimmed, unique per Project (case-insensitive); Description ≤1,000; Priority required, no default; Deadline optional, not before today (profile timezone) when it is set or changed; an unchanged past Deadline stays on edit; initial state Active, not archived, 0%. Names of archived Goals stay reserved within their Project. The stored form and the comparison of names follow BR-007 (D29).

#### BR-019

> - **Rule:** 1–5 unique Focus Goals; each Planned Attention integer 1–100; total ≤100 (above blocks confirm/save); total <100 is valid and marked **Needs Review** with the unallocated % shown.

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.

#### BR-022

> - **Rule:** Newly added Goals must be Active in an Active Project; Goals already in a confirmed plan that later become Completed/Archived may be retained in later versions with a warning; the plan stays marked Needs Review under BR-019 (D44).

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

#### NFR-005 Tables

> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### D42

> - **Decision:** D42 — Every onboarding step has Back; a step whose record is saved is shown as the edit form of that record, and saving it updates the record. Affects FR-007, EPIC-01 (ONB-03), EPIC-06 (the carried-over wizard stories), EPIC-02 and EPIC-03 (their edit forms are reused).

#### D41

> - **Decision:** D41 — The user orders the Focus Goals; the order belongs to the plan of the week, not to a version, and a new order alone is saved without a new version. Affects BR-020, BR-023 (the tie-break order), FR-028, FR-030, EPIC-06.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §4.1 Plan Creation and Validation

> - Allow selection of 1–5 unique Goals, each Active in an Active Project when newly selected.
> - Provide integer percentage inputs, each 1–100 inclusive, and continuously display total allocation.
> - Reject fractional, missing, nonnumeric, zero, negative and >100 per-Goal values; reject totals above 100.
> - Total = 100%: valid fully allocated plan. Total < 100%: valid plan, show `100 - total` unallocated and `Needs Review` upon confirmation.
> - The first valid confirmation creates Original v1 and Current v1 atomically. Do not auto-confirm from a carried draft or a week boundary.
> - Validate all business rules on the server regardless of client UI state.

#### WF-AC-04…10

> - **WF-AC-04:** A confirmed plan must contain 1–5 unique Focus Goals.
> - **WF-AC-05:** Newly selected Goals must be Active and belong to Active Projects.
> - **WF-AC-06:** Planned Attention is an integer from 1 to 100 for each Goal.
> - **WF-AC-07:** Total Planned Attention cannot exceed 100%.
> - **WF-AC-08:** Confirm and Save are blocked when allocation exceeds 100%.
> - **WF-AC-09:** A plan below 100% can be confirmed with Needs Review.
> - **WF-AC-10:** Unallocated Attention is displayed when total is below 100%.

#### WF-AC-11

> - **WF-AC-11:** First explicit Confirm creates Original Plan v1.

#### WF-AC-34

> - **WF-AC-34:** Recommendations never automatically populate Planned Attention.

#### Carried over from EPIC-01 — steps, form, Back

> - one web story per step — Create First Project, Create First Goal, Set Weekly Focus — each reusing the create form of EPIC-02, EPIC-03 and this epic inside the wizard, with the shared progress indicator and Skip Setup (EPIC-01 ONB-AC-07…22, 24, UI-AC-08, UI-15…17);
> - the Weekly Focus form of this epic is built reusable for that step; the "up to 3" limit of the onboarding mockup is not a rule (EPIC-01 ONB-05) — the 1–5 range of §4.1 applies;
> - every step has **Back** (BRD D42, FR-007): to Welcome from the first step, and from a later step to the step before, which then shows the record this wizard saved as the edit form of EPIC-02 or EPIC-03 — saving updates that record and never creates a second one. This extends D-01-09 from the create forms to those edit forms;

### docs/epics/EPIC-01_Authentication_and_User_Onboarding.md

#### ONB-02 (end), ONB-03, ONB-05, ONB-07

> Successfully persisted Project, Goal, and Weekly Focus data remain intact; unfinished forms are not considered saved.

> **ONB-03.** Guided sequence: Welcome → Create First Project → Create First Goal → Set Weekly Focus → Dashboard. Each completed creation is an independent committed operation, not a single multi-step transaction.

> **ONB-05.** Weekly Focus follows EPIC-06 rules. The illustrated **“up to 3”** limit is **not approved** and must not be implemented based on the mockup.

> **ONB-07.** Onboarding is offered only immediately after registration. Leaving it (Skip, navigation or sign-out) ends it; it is not resumed or re-offered on later sign-ins (D11).

#### ONB-AC-15…22, 24

> - **ONB-AC-15:** Weekly Focus follows EPIC-06 business rules, without an invented item limit.
> - **ONB-AC-16:** Weekly Focus may be skipped.
> - **ONB-AC-17:** Successfully saved Weekly Focus persists after exit.
> - **ONB-AC-18:** Skip Setup is available at every onboarding step.
> - **ONB-AC-19:** Skip Setup navigates directly to Dashboard, not the next step.
> - **ONB-AC-20:** Skip does not auto-create Project, Goal, or Weekly Focus.
> - **ONB-AC-21:** Skip does not delete saved records.
> - **ONB-AC-22:** Skip does not roll back committed creations.

> - **ONB-AC-24:** Unsaved form drafts are not treated as created entities.

#### UI-AC-08

> - **UI-AC-08:** Onboarding screens use shared progress indicator and Skip Setup.

#### UI-17

> | UI-17 | Set Weekly Focus | Select/configure, saving, finish, Skip Setup | EPIC-06 owns rules; no unapproved “up to 3” constraint |

### docs/epics/EPIC-03_Goals_Management.md

#### GOAL-AC-20, 21

> - **GOAL-AC-20:** Eligible Active and Completed Goals allow metadata edits to Name, Description, Priority and Deadline.
> - **GOAL-AC-21:** Edit uses `/goals/[id]/edit`; Project is read-only and Progress is not editable on this page.

### docs/design/README.md

#### Precedence of the HTML mockups

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
>   component choice, spacing and copy where those documents are silent. A note marked
>   **PROPOSAL** is not approved until the story's clarification confirms it.

#### App shell — no sidebar on onboarding

> - Auth pages and Welcome/onboarding have no sidebar (EPIC-01 UI-AC-06).

#### Foundations — Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is
>   shown inside its dialog. A banner reports a lasting state of the page and may carry one link
>   under its text; a state block (icon, title, text, optional action) replaces the content for
>   Empty and load Error, and skeleton rows for Loading.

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

#### EPIC-06 — screen table UI-16, UI-17

> | UI-16 | [ui-16-create-first-goal.html](mockups/epic-06-weekly-focus/ui-16-create-first-goal.html) | `/onboarding/goal` | Default, Validation, Deadline calendar, Saving, Save failed, Skip Setup with unsaved changes |
> | UI-17 | [ui-17-set-weekly-focus.html](mockups/epic-06-weekly-focus/ui-17-set-weekly-focus.html) | `/onboarding/weekly-focus` | Default, Allocation 100%, Needs Review, Invalid value, No goals, Saving, Save failed, Skip Setup with unsaved changes |

#### EPIC-06 — Plan form

> - **Plan form** (Create, Carry Forward Draft, Edit, onboarding step 3 — one form): a table of
>   the chosen Goals with a drag handle, Expected and a Planned Attention text field ("%" suffix,
>   numeric keyboard); a Goal is added with the shared Select, which lists only eligible Goals not
>   yet in the plan; Remove is an icon button. At five Goals, or when no eligible Goal is left,
>   the Select gives way to a hint. Below `sm` a row stacks: handle, Goal and Remove on the first
>   line, the field with its label under the Goal.

#### EPIC-06 — Reordering

> - **Reordering.** The handle is a button named "Reorder: <goal>". Pointer and touch drag it;
>   from the keyboard Space or Enter picks the row up, the arrow keys move it, Space or Enter
>   drops it, Esc cancels; every step is announced in a live region and shown in a line under the
>   table. With one Goal the handle is disabled.

#### EPIC-06 — Validation

> - **Validation.** One field message, "Enter a whole number from 1 to 100.", while typing; the
>   Total is a live status; one line under the table says what blocks or qualifies the plan
>   (missing value, over 100%, ineligible Goals, Needs Review, fully allocated). Confirm and Save
>   are `aria-disabled` when blocked.

#### EPIC-06 — No success notification

> - **No success notification.** §7 state 10 asks for "confirmation feedback"; BRD FR-049 forbids a
>   success toast, so the feedback is the page itself with the focus on the page title.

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

#### D-06-09

> - **Decision:** The confirm of a week's first plan and every later save use one request shape with
>   `version` (ADR-012 One name): the plan's latest confirmed version number, `0` when none exists.
>   The first confirm accepts only `0`; if the week already has a plan the answer is
>   `409 stale_write`, and the unique `(workspace_id, week_start)` index of the plan decides a race
>   with the same `409`. A save of a later version carries the `version` it read (≥ 1).

#### D-06-32

> - **Decision:** US-06-08-web measures a changed plan form against the rows the form opened with
>   (Create: none; Edit: the opened version) and adds no input for pre-filled rows. US-06-09-web
>   (Carry Forward) passes the carried rows as that opening and delivers and tests that an untouched
>   carried draft asks nothing on leaving (FR-050; README → Carry Forward).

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

## Existing code

Paths under `apps/web/src/`; `onb/` = `features/onboarding/`.

- Wizard frame, `WizardProgress` (`step` 3), Skip Setup `GuardedLink`, `WizardBackLink` (`href`), `WizardFormFallback` — `onb/components/`, `app/[locale]/(onboarding)/onboarding/layout.tsx`. **Use:** reuse as is.
- `wizardProjectParam`, `WizardQuery`; hrefs `projectStepHref(l, id?)`, `goalStepHref(l, p, g?)`, `weeklyFocusHref(l, p, g)`, `welcomeHref(l, p?)` — `onb/utils/wizard-project-param.ts`, `wizard-hrefs.ts`, `onb/types.ts`. **Use:** reuse; a `goal` parser and `goal` in `projectStepHref` / `welcomeHref` are new (Q2).
- `markEntryForReload(href)` (`replaceState({ _N: true })`, §13 exception named in US-06-14-web) — `onb/utils/mark-entry-for-reload.ts`. **Use:** D-06-35 for step 2 reopened.
- Step 2: `FirstGoalStepGate` (Active Projects + today, Dashboard redirect), `FirstGoalStep` over `CreateGoalForm`, `useFirstGoalStep` (marks `…/goal?project&goal`, pushes step 3) — `onb/components/first-goal-step-gate/`, `onb/hooks/use-first-goal-step.ts`. **Use:** change: `goal` present → edit mode (AC-4).
- Step 1 reopened: `ReviewProjectStep`, `useReviewProjectStep` (pushes `goalStepHref(l, p)` without `goal`; Back `welcomeHref(l, p)`) — `onb/components/first-project-step-gate/`, `onb/hooks/use-review-project-step.ts`. **Use:** change by Q2: carry `goal`.
- `CreateFirstProjectLink` (Welcome reads `project` only) — `onb/components/create-first-project-link/`. **Use:** change by Q2.
- `requireWizardProject` (archived / `forbidden` / `project_not_found` / `validation_failed` → Dashboard replace; other failure `null`) — `onb/utils/require-wizard-project.ts`. **Use:** precedent for a `goal` read (D-06-36).
- `EditGoalForm` + `useEditGoalForm` (PATCH with `version` even when unchanged; `updated` → `router.replace(returnHref)`; `archived` → warning toast, Goal Details; `stale` → `onStale`; Cancel link; `Check` icon); `EditGoal` page wrapper with `useEditPage` — `features/goals/components/edit-goal-gate/`, `goals/hooks/use-edit-goal-form.ts`. **Use:** reuse with the wizard options `EditProjectForm` got in US-06-14-web (`backAction`, `submitLabels`, `onSaved`, `archivedHref`, no PATCH when unchanged); not in `goals/client.ts` yet.
- `requireGoal` (`notFound()` / `forbidden()`), `getGoal` → `Goal` (`status`, `archived`, `version`, `project { id, name, archived }`) — `goals/utils/require-goal.ts`, `lib/api/get-goal.ts`. **Use:** not for the wizard: it never reaches the D-06-36 redirect.
- `PlanForm` + `usePlanForm` (rows, Add a goal `Select` of eligible Goals, max 5 hint / `noGoalsLeft` hint, Expected via `useExpectedAttention`, reorder, status line, `POST` with `version: 0`, refusals mapped, leave guard: Create without `opening` is dirty with any row) — `features/focus/components/week-tab-gate/plan-form.tsx`, `focus/hooks/use-plan-form.ts`, `focus/types.ts` (`PlanFormProps`). **Use:** reuse (D-01-09); not exported (`focus/index.ts` has gates only, no `client.ts`); fixed Cancel and "Confirm Weekly Plan"; mount focus on Add a goal / Cancel; table `aria-labelledby={WEEK_TAB_TITLE_ID}` (absent in the wizard); `opening: PlanGoal[]` has numeric allocations, so "Goal row, empty field" as the untouched opening is new (D-06-32).
- `plan_exists` → warning toast `focus.plan.form.planExists` / `planExistsText` ("…shown instead of your draft") then `onPlanExists` — `use-plan-form.ts`. **Use:** text fits the page, not the wizard (Q1).
- `requireTodayWeek` (`today`, `weekStart`, `weekEnd`), `requireEligibleGoals`, `requireWeeklyPlan` (`GET /focus/plans/{week}`, `plan` or `null`) — `goals/utils/require-today.ts`, `focus/utils/require-eligible-goals.ts`, `require-weekly-plan.ts`. **Use:** reads of the step-3 gate.
- `formatCalendarRange` — `features/i18n`. **Use:** the week line (ADR-020).
- BFF `POST /api/focus/plans/[week]`, `GET /api/focus/expected-attention`, `PATCH /api/goals/[id]` — `app/api/`. **Use:** as is: no new handler, adapter or api change.
- Dashboard `/<locale>/dashboard` (placeholder until EPIC-07) — `app/[locale]/(protected)/dashboard/page.tsx`. **Use:** target of Confirm, Skip, redirects.
- Messages `onboarding.*`, `focus.plan.form.*`, `goals.edit.*`, `unsavedChanges.*` — `features/i18n/messages/{en,uk}.json`. **Use:** reuse; new keys under `onboarding`.

Dependency `US-06-02-api` (read whole by later stages): `POST /focus/plans/{week}` with `version: 0`
→ `201` plan DTO (D-06-13), `409 stale_write` when the week has a plan; refusals of US-06-04-api
(`422 week_in_past` / `week_beyond_planning_range`, `409 week_finalized`, `409 project_archived` /
`goal_archived` / `goal_completed`), already mapped by `PlanForm`; vectors `weeklyPlanVectors`
(`@archipelago/shared/validation-vectors`), already used by `plannedAttentionSchema`. No new rule.

## Answered by the repository

- **R1** Step 3 without `goal` or `project`; `goal` unknown, foreign, malformed, archived? Dashboard (replace); a failed read (5xx, network) → Load error with Try again. _(D-06-05 (c), D-06-36)_
- **R2** Which week, how named? The current week from the api (`GET /weeks/today`: `weekStart`, `weekEnd`), "This week: <range>" under the subtitle; not changeable here. _(README Onboarding wizard, ADR-014 Web, UI-17 Default)_
- **R3** Form? The `PlanForm` of the page: 1–5 Goals, integer 1–100, total ≤ 100, Needs Review under 100, Expected from the api, reorder handle disabled with one row; no "up to 3". _(ONB-05, ONB-AC-15, FR-007, BR-019, README Plan form / Reordering / Validation)_
- **R4** Opening? The Goal of step 2 as one row with an empty Planned field (Expected never fills it); focus starts in that field. _(WF-AC-34, UI-17 Default note)_
- **R5** Add a goal? Eligible Goals not in the plan; with none left the hint "This is your only goal so far. You can add more goals to the plan later in Weekly Focus." / uk from the mockup; at five Goals the form's max hint. _(README Plan form, Precedence, UI-17)_
- **R6** Untouched? Opening row with an empty field: Skip Setup and Back leave at once; an entered number, a removed or added row asks Unsaved Changes. _(D-06-32, FR-050, UI-17 Skip/Back · unsaved)_
- **R7** Buttons? Back (outline, first, `GuardedLink` to `/onboarding/goal?project=<p>&goal=<g>`) replaces Cancel; **Confirm and Finish** / uk "Підтвердити й завершити" last, `aria-disabled` while blocked. _(README Onboarding wizard, Validation; UI-17)_
- **R8** Success? One `POST` with `version: 0`, Saving state, then `/<locale>/dashboard`; no toast; no `router.refresh` of D-06-25 (page only). _(WF-AC-11, ONB-AC-17, FR-049, D-01-09, UI-17 Saving)_
- **R9** Failure? Destructive toast "Couldn't save the weekly plan" / "Your numbers are kept. Try again." (mockup), values kept, no retry; refusals as the page form. _(FR-049, ADR-016 §6, UI-17 Save failed)_
- **R10** Reopened step 2? Heading "Review your first goal" / "Перегляньте свою першу ціль", subtitle "Your goal is saved. Change anything you need, then continue." / "Вашу ціль збережено. Змініть, що потрібно, і продовжуйте."; Edit Goal form (Project as text, no Progress, Deadline rule of today); Back first, Save and Continue last. _(UI-16 Edit · after Back, GOAL-AC-20, 21, FR-018, BR-008)_
- **R11** Reopened step 2 unchanged / changed / stale? Unchanged: no request, step 3. Changed: one `PATCH` with the read `version`, step 3 (marks its own entry first, D-06-35). `409 stale_write`: as Edit Goal (banner, re-read, no retry). _(US-06-14-web R9, R10 precedent; ADR-012)_
- **R12** Back from reopened step 2? Reopened step 1 (`?project=<p>`, plus `goal` by Q2); a changed form asks first. _(README Onboarding wizard, UI-16 Edit · after Back)_
- **R13** Skip Setup? Dashboard; Project and Goal kept; no plan created. _(FR-007, ONB-AC-16, 18…22, 24)_
- **R14** Strings? `en` + `uk`, mockup copy; heading "Set your weekly focus" / "Задайте свій тижневий фокус", subtitle "Decide how much of your attention this goal gets this week." / "Визначте, скільки уваги отримає ця ціль цього тижня.". _(BR-032, UI-17, Precedence)_

## Questions for the human

### Q1 [navigation] — blocking

- **Question:** "Not reopened after Confirm" (README) with no onboarding state (D-01-23). After
  Confirm and Finish, browser Back would restore step 3 (Next.js keeps the page), and a stale step 3
  could confirm again (`409 stale_write`). (a) Confirm leaves by `router.replace` to the Dashboard,
  and the step-3 gate also reads the current week's plan: a plan exists → Dashboard (replace); a
  `409 stale_write` on Confirm → the same Dashboard, with the warning toast `planExists` and a
  wizard text (not "shown instead of your draft"); (b) push the Dashboard; step 3 keeps its entry
  and the gate redirects; (c) no gate check: step 3 opens again and only the `409` stops it.
- **Why it matters:** the gate's reads, the history call after Confirm, the `plan_exists` branch
  and a deferred browser-Back row.
- **Recommended:** (a): Back from the Dashboard then lands on reopened step 2, and a plan is never
  offered twice.

### Q2 [navigation] — blocking

- **Question:** Once a Goal is saved, reopened step 1 pushes step 2 without `goal`, and its Back
  opens `/welcome?project=<p>` (C1 of US-06-14-web): either path reaches the create form of step
  2 and a second Goal (FR-007 D42). (a) carry `goal` through: reopened step 1 and Welcome take
  `?project=<p>&goal=<g>` and pass it on, so step 2 opens in edit mode; step 1 and Welcome do not
  check `goal`, step 2 does (D-06-36); (b) step 1 only, Welcome drops `goal`; (c) neither.
- **Why it matters:** hrefs and hooks of step 1 and Welcome, their tests.
- **Recommended:** (a), as C1 for `project`.

### Q3 [states] — blocking

- **Question:** D-06-36 does not name a `goal` that is Completed (editable, FR-018, but not
  plannable, BR-022) or whose Project is not `project`. (a) Steps 2 (edit) and 3 take only an
  Active Goal of the Active Project `project` (step 3: among `GET /focus/eligible-goals`);
  anything else → Dashboard; (b) step 2 also edits a Completed Goal, step 3 redirects it.
- **Why it matters:** the gates of both steps and their tests.
- **Recommended:** (a): one rule, and a Goal step 3 cannot plan never reaches it.

### Q4 [errors]

- **Question:** Save and Continue on reopened step 2 answers `409 goal_archived` or
  `project_archived`. Edit Goal shows its warning toast and opens Goal Details. (a) the same toast,
  then the Dashboard (as C2 of US-06-14-web for the Project); (b) Goal Details.
- **Why it matters:** one branch of the edit hook and its test.
- **Recommended:** (a).

### Q5 [states]

- **Question:** Confirm refused for the Goal (`goal_archived` …, changed in another tab). The page
  form marks the row and re-reads; in the wizard a re-read would redirect (D-06-36). (a) mark the
  row, no re-read: the user removes it or skips; (b) warning toast, then the Dashboard.
- **Why it matters:** `onGoalsRefused` of the step and its test.
- **Recommended:** (a): the form's behaviour, nothing new.

### Q6 [copy]

- **Question:** Page `<title>`s; the mockups have none. Recommended: step 3 `Set your weekly focus ·
Archipelago` / `Задайте свій тижневий фокус · Archipelago`; reopened step 2 `Review your first
goal · Archipelago` / `Перегляньте свою першу ціль · Archipelago` (as C3 of US-06-14-web).
- **Why it matters:** message keys, `generateMetadata` of step 2 by query.
- **Recommended:** as above.

## Needs an ADR

None.

## Drift

- `docs/design/README.md` → Onboarding wizard still ends "A step opened outside a fresh
  registration redirects to the Dashboard (ONB-07)"; D-06-05 (c) and D-06-36 win. Owner edits it.
- README screen table: UI-17 omits "Back · unsaved"; UI-16 omits "Edit · after Back", "Edit ·
  saving", "Back · unsaved". The mockup files are the reference.
- Story AC-1 names `/onboarding/weekly-focus` without ids; D-06-05 (c) requires both
  (`weeklyFocusHref`).
- Inside the wizard the form's own landings (Goal Details, the refreshed Weekly Focus page) give way
  to the next step or the Dashboard (D-01-09, epic → Carried over from EPIC-01).

## Mockups (web)

- `docs/design/mockups/epic-06-weekly-focus/ui-17-set-weekly-focus.html`: Default, Allocation 100%,
  Needs Review, Invalid value, No goals, Saving, Save failed, Skip Setup · unsaved, Back · unsaved.
- `…/ui-16-create-first-goal.html`: Edit · after Back, Edit · saving (create states: US-06-14-web).
- `…/01-plan-draft.html`: the plan form states the step reuses.
- `…/onboarding.js`: `frame`, `progress`, `back`, `NOTES.back`, `NOTES.edit`, `NOTES.skip`.
