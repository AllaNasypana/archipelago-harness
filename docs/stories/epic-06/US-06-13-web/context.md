---
artifact_type: context
story: US-06-13-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T17:02:00Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-13-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 399f2b1e58f7 }
  - { path: apps/web/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/web/docs/web-patterns.md, commit: ebd7a4510479 }
  - { path: docs/architecture/module-map.md, commit: 027f6087a3bf }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/02-proxy.md, commit: 71854e74160a }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 4f2f2c7ce779 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 732b43ab2cf5 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 5d671e277f00 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: a57a1cc18dac }
  - { path: apps/web/docs/patterns/10-localization.md, commit: f329dd99eb78 }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: f8554d983c04 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 9e2719f2fb3e }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: e6c8eaa86fed }
---

# US-06-13-web — Context

## Story in one line

Welcome gains **Create First Project**, which opens step 1 of the optional onboarding wizard at
`/onboarding/project`: a no-sidebar card (logo, Skip Setup, three-step progress indicator) around
the existing EPIC-02 Create Project form, whose Cancel becomes Back (to Welcome); a successful
create opens step 2 with the new Project's id in the URL (FR-007, ONB-AC-04…10, 18…24, UI-AC-07,
08, D42, D-01-09, D-06-04). The reopened step 1 (edit after Back from step 2) is US-06-14-web.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-007

> - **Description:** Welcome → Create First Project → Create First Goal → Set Weekly Focus → Dashboard; every step skippable.
> - **Acceptance criteria:**
>   - Given any onboarding step, when Skip Setup is chosen, then the user lands on Dashboard and already-saved records remain.
>   - Given onboarding is skipped entirely, then Dashboard shows the empty state with Create First Project.
>   - Weekly Focus step follows EPIC-06 (1–5 Goals); no "up to 3" limit.
>   - Given the user leaves onboarding, then it is not offered again on later sign-ins.
>   - Given a step whose record is already saved, when the user goes Back to it, then the step shows that record for editing and saving it updates the record; no second Project or Goal is created (D42).

#### D11

> - **Decision:** D11 — Onboarding is shown only immediately after registration; leaving it ends it; no resume prompt later. Missing entities are created from normal sections/empty states. Affects FR-007.

#### D42

> - **Decision:** D42 — Every onboarding step has Back; a step whose record is saved is shown as the edit form of that record, and saving it updates the record. Affects FR-007, EPIC-01 (ONB-03), EPIC-06 (the carried-over wizard stories), EPIC-02 and EPIC-03 (their edit forms are reused).

#### FR-012

> - **Acceptance criteria:** Given valid Name/Priority, when created, then the Project is Active and the user lands on `/projects/[id]`; given a duplicate normalized name, then an inline error appears and values are kept.

#### FR-045 — no sidebar on onboarding

> - Given a Visitor or the Welcome/onboarding screens, then no sidebar is shown.

#### FR-049

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.
> - Given an error notification is shown, then it disappears by itself after 10 seconds; the countdown pauses while the pointer or the keyboard focus is on it, and Close dismisses it earlier.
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

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### Carried over from EPIC-01

> - the Welcome **Create First Project** button (ONB-AC-04, UI-AC-07);
> - one web story per step — Create First Project, Create First Goal, Set Weekly Focus — each reusing the create form of EPIC-02, EPIC-03 and this epic inside the wizard, with the shared progress indicator and Skip Setup (EPIC-01 ONB-AC-07…22, 24, UI-AC-08, UI-15…17);

> - every step has **Back** (BRD D42, FR-007): to Welcome from the first step, and from a later step to the step before, which then shows the record this wizard saved as the edit form of EPIC-02 or EPIC-03 — saving updates that record and never creates a second one. This extends D-01-09 from the create forms to those edit forms;

#### Localization release gate

> UI text must be externalized/localization-ready from initial implementation. User-authored Project/Goal names and Contribution descriptions are not translated automatically.

### docs/epics/EPIC-01_Authentication_and_User_Onboarding.md

#### ONB-02, ONB-03, ONB-07

> Successfully persisted Project, Goal, and Weekly Focus data remain intact; unfinished forms are not considered saved.

> **ONB-03.** Guided sequence: Welcome → Create First Project → Create First Goal → Set Weekly Focus → Dashboard. Each completed creation is an independent committed operation, not a single multi-step transaction.

> **ONB-07.** Onboarding is offered only immediately after registration. Leaving it (Skip, navigation or sign-out) ends it; it is not resumed or re-offered on later sign-ins (D11).

#### ONB-AC-04…10

> - **ONB-AC-04:** Welcome has Create First Project and Skip for Now.
> - **ONB-AC-05:** Email verification is not a prerequisite.
> - **ONB-AC-06:** Welcome Skip for Now opens Dashboard immediately.
> - **ONB-AC-07:** Create First Project opens Project creation.
> - **ONB-AC-08:** Project form follows EPIC-02 validation.
> - **ONB-AC-09:** Successfully created Project persists independently of later onboarding actions.
> - **ONB-AC-10:** User can proceed to Goal creation.

#### ONB-AC-18…24

> - **ONB-AC-18:** Skip Setup is available at every onboarding step.
> - **ONB-AC-19:** Skip Setup navigates directly to Dashboard, not the next step.
> - **ONB-AC-20:** Skip does not auto-create Project, Goal, or Weekly Focus.
> - **ONB-AC-21:** Skip does not delete saved records.
> - **ONB-AC-22:** Skip does not roll back committed creations.
> - **ONB-AC-23:** Skipping does not restrict MVP access.
> - **ONB-AC-24:** Unsaved form drafts are not treated as created entities.

#### UI-AC-06…08

> - **UI-AC-06:** Auth pages **and Welcome/onboarding** use a centered layout without the authenticated sidebar; the root Welcome mockup showing the sidebar and a "Go to Dashboard" button is superseded (C11).

> - **UI-AC-07:** Welcome offers Create First Project and Skip for Now.
> - **UI-AC-08:** Onboarding screens use shared progress indicator and Skip Setup.

#### UI-05, UI-15

> | UI-05 | Welcome | Create First Project, Skip for Now | Onboarding optional; no sidebar (root mockup with sidebar and "Go to Dashboard" superseded, C11) |

> | UI-15 | Create First Project | Default, validation, saving, saved, Skip Setup | Required Name/Priority P1–P3; optional Description |

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-011

> | PRJ-BR-011 | Priority is required: P1, P2 or P3; no value is preselected during creation. |

#### PRJ-AC-002…008, PRJ-AC-040

> - **PRJ-AC-002:** Name is required, trimmed, and contains 2–100 characters after trimming.
> - **PRJ-AC-003:** Names are unique per Workspace after case-insensitive comparison and trimming; uniqueness is enforced against concurrent requests.
> - **PRJ-AC-004:** Description is optional and at most 1,000 characters.
> - **PRJ-AC-005:** Priority must be explicitly selected from P1/P2/P3; no default value is selected in Create.
> - **PRJ-AC-006:** Invalid inputs show inline errors; server validation is authoritative.

> - **PRJ-AC-008:** Loading state prevents duplicate submission from repeated clicks; a server failure does not show a false success state.

> - **PRJ-AC-040:** Failed requests preserve previously committed records and do not imply success.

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

### docs/stories/epic-06/decisions.md

#### D-06-04

> - **Decision:** Proposed placement of D-01-01, D-01-09 and BRD D42. One web story per step
>   (US-06-13-web, US-06-14-web, US-06-15-web), after the plan form and its checks. The Welcome
>   Create First Project button and the wizard frame (progress indicator, Skip Setup) come with
>   step 1. Back to a saved step (D42) belongs to the story of the step after it, which is the
>   first that can reach it: the reopened Project with step 2, the reopened Goal with step 3. Back
>   and Skip Setup with a changed form ask Unsaved Changes (README → EPIC-06 → Onboarding wizard;
>   D-02-23). ONB-AC-25…28 stay with EPIC-07 (D-01-02).

#### D-06-05 (OPEN)

> - **Question:** The approved mockup note says "A step opened outside a fresh registration
>   redirects to the Dashboard (ONB-07)". D-01-23 stores no onboarding state: Welcome is offered
>   only by the redirect after registration, and a direct visit still renders it. How does a step
>   know the registration is fresh? Options: (a) a short-lived marker kept on the server (BFF
>   session) from registration until Skip Setup or Finish — it touches the session, so the wizard
>   stories become `risk: high`; (b) as D-01-23: no state; only the Welcome button and the wizard's
>   own links lead to the steps, and a direct visit renders the step (the README note is then
>   changed by the owner); (c) a step without the ids of the earlier saved records in its URL
>   redirects to the Dashboard, step 1 renders.

### docs/adr/ADR-016-idempotent-mutations.md

#### Decision §6 Web

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.
> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays
>   open with the entered values and shows the error; the queries of the affected resource are
>   invalidated so the user sees the authoritative state; the user repeats the action. The repeat
>   is safe by rules 1–5.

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

#### EPIC-06 — screen table, UI-05 and UI-15

> | UI-05 | [ui-05-welcome.html](mockups/epic-06-weekly-focus/ui-05-welcome.html) | `/welcome` | Welcome with Create First Project |
> | UI-15 | [ui-15-create-first-project.html](mockups/epic-06-weekly-focus/ui-15-create-first-project.html) | `/onboarding/project` | Default, Validation, Saving, Save failed, Skip Setup with unsaved changes |

#### App shell — no sidebar on onboarding

> - Auth pages and Welcome/onboarding have no sidebar (EPIC-01 UI-AC-06).

#### Foundations — Precedence

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
>   component choice, spacing and copy where those documents are silent. A note marked
>   **PROPOSAL** is not approved until the story's clarification confirms it.

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;

#### Foundations — Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049).

#### Foundations — Forms

> - **Forms.** Leaving a changed create or edit form by anything but Cancel opens the Unsaved
>   Changes dialog, Stay on Page / Discard Changes (BRD FR-050, D-02-23…25).

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen.

## Existing code

| What                                                                                                                                                                                                                                          | Where                                                                                                                               | Use                                                                                                                                                                                                                                         |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Welcome page (heading, features, Skip for Now `ButtonLink` outline, `SessionGate`); strings `auth.welcome.*`                                                                                                                                  | `app/[locale]/(onboarding)/welcome/page.tsx`, `features/i18n/messages/{en,uk}.json`                                                 | add Create First Project (primary, first; stack below 360 px per UI-05 mockup)                                                                                                                                                              |
| `(onboarding)` layout = `AuthLayout` (`AuthFrame` `max-w-md`, logo, `LocaleToggle`) + `SignedOutListener`                                                                                                                                     | `app/[locale]/(onboarding)/layout.tsx`, `components/layout/auth-layout`, `auth-frame`                                               | Welcome stays in it; the wizard card is `max-w-2xl` with the logo inside — the split is a SPECIFICATION choice                                                                                                                              |
| `CreateProjectForm({ onCreated? })` + `useCreateProjectForm`: Zod + RHF, `ProjectFields`, submit lock, `leave()` before `onCreated`, field errors from `409`/`400`, unexpected → error toast with values kept, leave guard armed on any value | `features/projects/components/create-project-form`, `hooks/use-create-project-form.ts` (exported from `features/projects/index.ts`) | reuse (D-01-09); its Cancel is hard-wired to `/${locale}/projects` and its submit labels are Create Project's — the wizard needs Back in Cancel's place and the step's labels (mockup: Continue / Creating…); how is a SPECIFICATION choice |
| `CreatedProject` type                                                                                                                                                                                                                         | `types/project.ts`                                                                                                                  | the id for step 2's URL                                                                                                                                                                                                                     |
| BFF `POST /api/projects` (`withSameOrigin`), request `postCreateProject`                                                                                                                                                                      | `app/api/projects/route.ts`, `features/projects/requests/post-create-project.ts`                                                    | unchanged; no new BFF route                                                                                                                                                                                                                 |
| Leave guard: `LeaveGuardProvider` in `app/[locale]/layout.tsx` (covers `(onboarding)`), `useUnsavedChangesGuard`, `useLeaveGuard` (`leave`, `request`), `UnsavedChangesDialog`, `GuardedLink`; `LocaleToggle` goes through the guard          | `hooks/`, `providers/leave-guard-provider`, `components/ui/guarded-link`, `features/i18n/hooks/use-locale-toggle.ts`                | Back and Skip Setup ask through the guard (D-02-23)                                                                                                                                                                                         |
| `ButtonLink`, `Button`, `handleFormEnterKeyDown`, `isModifiedClick`, `useErrorToast`, `useSessionEndedRedirect`                                                                                                                               | `components/ui`, `lib/utils`, `hooks`                                                                                               | reuse                                                                                                                                                                                                                                       |
| `SessionGate` / `requireAccount`                                                                                                                                                                                                              | `features/auth`                                                                                                                     | each step reads the session like Welcome                                                                                                                                                                                                    |
| `/onboarding/*` is not in `PUBLIC_PATHS`                                                                                                                                                                                                      | `features/auth/constants.ts`, `proxy.ts`                                                                                            | signed-out visit is redirected by the proxy; no proxy change needed                                                                                                                                                                         |
| Catch-all `(protected)/[...rest]` → Not Found in the shell                                                                                                                                                                                    | `app/[locale]/(protected)/[...rest]/page.tsx`                                                                                       | `/onboarding/goal` resolves here until US-06-14-web (Q2)                                                                                                                                                                                    |
| Registration and Google sign-up redirect to `/${locale}/welcome`                                                                                                                                                                              | `features/auth/hooks/use-register-form.ts`, `utils/google-callback-destination.ts`                                                  | unchanged unless D-06-05 (a)                                                                                                                                                                                                                |

## Answered by the repository

| #   | Question                                                                                                  | Answer                                                                                                                                                                                                                       | Source                                                         |
| --- | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| R1  | Is the reopened step 1 (edit form, "Review your first project", Save and Continue, `?project=`) in scope? | No: it is reached only by Back from step 2 and belongs to US-06-14-web. The mockup states Edit · after Back, Edit · saving, Back · unsaved (on edit) are out of scope; Back · unsaved on the create form is in scope (AC-5). | D-06-04, ui-15 mockup                                          |
| R2  | Step 1 copy                                                                                               | From the mockup (precedence): title "Create your first project", subtitle, Back, Continue / Creating…, Skip Setup, "Setup steps" list label, step names and sr-only "step N of 3, …" status; `uk` given there too            | ui-15, `onboarding.js`, README → Precedence                    |
| R3  | Progress indicator                                                                                        | `ol` with `aria-label`, current step `aria-current="step"`, done = check, coming = outlined; steps are not links; below 360 px only the current name shows                                                                   | `onboarding.js` NOTES.frame                                    |
| R4  | Where a successful create goes                                                                            | Step 2 with the Project id in the URL, not Project Details; no success toast                                                                                                                                                 | D-01-09, FR-049, ui-15 Saving                                  |
| R5  | Validation, texts, failure                                                                                | EPIC-02 unchanged: the existing schema and messages; server failure → toast, values kept, button idle; `409 project_name_taken` under Name                                                                                   | ONB-AC-08, PRJ-AC-002…008, 040, ui-15 Validation / Save failed |
| R6  | Browser Back and the language toggle with a changed form                                                  | Same Unsaved Changes dialog through the existing guard                                                                                                                                                                       | FR-050, D-02-23                                                |
| R7  | Signed-out visit / ended session                                                                          | Proxy redirect; `SessionGate`; `SignedOutListener` in the layout                                                                                                                                                             | `proxy.ts`, welcome page                                       |
| R8  | Feature folder name                                                                                       | Not in the module map; named at SPECIFICATION, map row added at acceptance                                                                                                                                                   | story Notes, backlog                                           |
| R9  | Focus on open                                                                                             | First field (Project name)                                                                                                                                                                                                   | ui-15 Default                                                  |

## Questions for the human

### Q1 [navigation] — blocking (D-06-05)

- **Question:** A wizard step opened outside a fresh registration: (a) server marker in the BFF
  session, (b) no state as D-01-23, direct visit renders the step, (c) a step without the ids of
  earlier records redirects, step 1 renders?
- **Why it matters:** The README note (ONB-07) and D-01-23 disagree. For step 1, (b) and (c)
  behave the same (step 1 always renders); only (a) changes this story — it adds a session marker
  written at registration and cleared on Skip/leave, raises the story to `risk: high` and adds
  pattern §11 (BFF session) to the rules.
- **Recommended:** (b) — follows the decided D-01-23 precedent for Welcome; ONB-07 holds because
  nothing links to the steps except Welcome and the wizard; the README note is corrected by the
  owner. (c) is the fallback if a redirect is wanted for steps 2–3; it costs nothing here.

### Q2 [scope] — Step 2 before US-06-14-web

- **Question:** AC-3 opens `/onboarding/goal` with the Project id, a route US-06-14-web delivers;
  until then it renders Not Found in the app shell. Is a test asserting the navigation target
  (route and id) enough, or is a placeholder step 2 wanted?
- **Why it matters:** a placeholder is extra UI and strings that US-06-14-web replaces.
- **Recommended:** no placeholder; assert the target. The epic merges into `dev` only as a whole,
  after US-06-14-web.

### Q3 [navigation] — Back from step 1 with an untouched form

- **Question:** Back to Welcome: a link (`router.push`, keeps history) — confirm.
- **Why it matters:** browser Forward then reopens step 1 empty; nothing is saved (ONB-AC-24).
- **Recommended:** a normal navigation to `/<locale>/welcome`, as the mockup's link.

## Needs an ADR

None.

## Drift

- README → EPIC-06 → Onboarding wizard ("A step opened outside a fresh registration redirects to
  the Dashboard") vs D-01-23 (no onboarding state; a direct visit renders) — D-06-05, Q1.

## Mockups (web)

| File                                                                       | States to open                                                                                                                  |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `docs/design/mockups/epic-06-weekly-focus/ui-05-welcome.html`              | Welcome with Create First Project (primary) beside Skip for Now                                                                 |
| `docs/design/mockups/epic-06-weekly-focus/ui-15-create-first-project.html` | Default, Validation, Saving, Save failed, Back · unsaved (create form only), Skip Setup · unsaved; Edit states are US-06-14-web |
| `docs/design/mockups/epic-06-weekly-focus/onboarding.js`                   | frame, progress indicator, Back, NOTES (frame, back, skip, routes)                                                              |
