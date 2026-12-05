---
artifact_type: context
story: US-03-13-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-04T14:35:16Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-13-ops/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: infra/AGENTS.md, commit: a520ad4a945a }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: df58c4f11dba }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 81c57bb3e253 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: a520ad4a945a }
---

# US-03-13-ops — Context

## Story in one line

The second half of the shared keyboard pass (D-03-02): `docs/runbooks/keyboard-verification.md`
gains groups for the Goal screens — Create Goal (plain and from a Project), Edit Goal, the Goals
List with its pills and three native selects, Goal Details in every state with the Archive and
Mark as Completed dialogs and the immediate Restore and Reopen, and the Goals section of Project
Details — and the owner runs them before `REVIEW` in Chrome, Firefox and Safari-on (full) and
Safari-default (smoke rows, Option+Tab), recording results by exception (D-03-09). No app code; a
`not met` names the defect and layer and becomes a web story by a backlog amend (AC-4). Last
story before `EPIC_REVIEW`. Pattern 12 makes this pass the proof for "every new focusable
control" of the epic.

Rule files: `infra/AGENTS.md` (Runbooks, Manual verification → Recorded pass) governs the
artifact; expected results come from the passages below, with 09a (Focus, Keyboard, tables),
10a (Enter rule, `.form-actions`, `Button keepFocus`) and 12 (what only the pass proves) as the
built detail.

## Sources

### docs/product/archipelago-business-requirements.md

#### NFR-005 — requirement

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — keyboard operation (D38, D39)

> - **Keyboard operation (D38, D39):**
> - Forms: the Tab order follows the visual order; Enter follows FR-051.
> - Menus: arrow-key navigation as in FR-045.
> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.
> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.
> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### FR-051 — acceptance criteria

> - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
> - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
> - Given a multi-line text field, then Enter adds a new line.
> - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.

#### D37

> - **Decision:** D37 — Enter in the last single-line field or group of options moves the focus to the submit button and does not submit. Extends FR-051.

#### D39

> - **Decision:** D39 — NFR-005 lists the keyboard rules for forms, menus, dialogs and tables and names Chrome, Safari and Firefox. Affects EPIC-10 (HARD-11, HARD-09), EPIC-03 (foundation stories), EPIC-11 (accessibility gate), every later epic.

#### FR-050 — leaving a changed form

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
> - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
> - Given the user presses **Cancel** on the form, then the form is left without a question.

#### FR-049 — success

> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).

#### FR-019 — Complete and reopen

> - **Acceptance criteria:** Mark as Completed visible only at 100% for an eligible Active Goal and requires confirmation; Reopen keeps progress and creates no event.

#### FR-020 — Archive and restore

> - **Acceptance criteria:** Archive Active or Completed Goal with confirmation; Goal stays in current Weekly Focus with an Archived warning; Restore blocked while Project archived.

### docs/epics/EPIC-03_Goals_Management.md

#### Carried over — Enter in forms

> - **Enter in forms** (BRD FR-051, D36, D37): one shared form behaviour, applied to the delivered Create and Edit Project forms and used by the Goal forms. Enter in a single-line field or a group of options moves the focus to the next field; from the last one, to the submit button; Ctrl/Cmd+Enter submits.

#### Carried over — Semantic table

> - **Semantic table** (NFR-005): the delivered Projects table gets a name and row headers; the Goals table follows the same rule (`docs/design/README.md` → Tables).

#### Carried over — Dialogs

> - **Dialogs** (NFR-005): the focus rules of `docs/design/README.md` → Dialogs are covered by tests for Archive Project and Unsaved Changes, and apply to the Goal dialogs.

#### Carried over — Browsers

> - **Browsers:** an `ops` story records a keyboard-only pass of the EPIC-02 screens and the header menus in Chrome, Safari and Firefox; the Goal screens are added to it before the epic review. Automated browser tests are considered at EPIC-11.

#### §8 — keyboard item of the QA checklist

> - Verify Empty, Loading, Validation Error, Server Error, retry and error notification states; Create and Edit Goal guard unsaved changes (BRD FR-049, FR-050); Enter moves between the fields and does not submit (BRD FR-051); the Goals table, menus and dialogs follow the keyboard rules of BRD NFR-005.

#### §3.1 — filters navigate in place

> - Filters are combinable and update the URL through client navigation without a full page reload.

#### GOAL-AC-43

> - **GOAL-AC-43:** Canceling any confirmation dialog causes no state change.

### docs/stories/epic-03/decisions.md

#### D-03-01 item 6 — Keyboard-only pass

> 6. **Keyboard-only pass** in Chrome, Safari and Firefox (NFR-005, D39), an `ops` recorded manual verification of the EPIC-02 screens and the header menus; Safari with "Press Tab to highlight each item on a webpage" off and on; the Goal screens are added before the epic review (D-03-02). Automated browser tests (Playwright) are **not** approved; they are considered at EPIC-11.

#### D-03-02 — Decision

> - **Decision:** A story cannot change once it leaves `PROPOSED`, and the foundation stories come first, so "the Goal screens are added to it before the epic review" is delivered as two `ops` stories with one shared checklist: US-00-18-ops (EPIC-02 screens and header menus, right after the foundation web stories, so a defect is fixed before the Goal screens copy it) and US-03-13-ops (the Goal screens, last in the backlog, before `EPIC_REVIEW`). The alternative, one `ops` story at the end, finds foundation defects only after every Goal screen is built. A defect either pass finds becomes a web story (infra/AGENTS.md → Manual verification).

#### D-03-08 — Decision (2): inert page behind a dialog

> (2) The Radix modal behaviour — content outside the dialog `aria-hidden`, focus trapped and looping, pointer events blocked — satisfies "the page behind is inert" (README → Dialogs) and "cannot be reached" (NFR-005); no HTML `inert` attribute is added. Tests assert that behaviour.

#### D-03-09 — Decision

> - **Decision:** (1) The implementor writes the runbook checklist and an empty results template; the owner runs the pass before REVIEW on the dev server over HTTPS (README); a Next.js dev-tools Tab stop is ignored and noted once. (2) Chrome, Firefox and Safari with "Press Tab to highlight each item on a webpage" on run the full checklist. Default Safari (the setting off) runs six smoke rows with Option+Tab for links and buttons: reach a link, a button and a menu button, the Tab order of a form, the focus loop of a dialog, Escape returns the focus. Its other cells are `n/a`. A plain-Tab skip of a link or button there is browser behaviour; a control Option+Tab does not reach is a defect. (3) The results header has the check date, the role "owner", the exact versions of the three browsers and dev-tools Tab stop yes / no; no macOS version or Keyboard navigation state. (4) Results are recorded by exception, not per cell: one line per checklist group and column with the result and what was observed; every `not met` (defect, owning layer) and `not run` (reason, who can run it) on its own line; the rows that ask for an observation answered in words. No screenshots. A group line without an observation is not evidence. (5) `n/a` joins the vocabulary: the row does not apply to the build or the column, with the reason in the runbook row (F-7). (6) Every row is marked `browser-only` (visible focus, real Tab order, browser Back, key repeat, typeahead, the accessibility panel) or `covered` (a spec proves the logic). `browser-only` rows run in every full column; a `covered` row runs in at least one and may be `n/a` in the others. (7) The checklist adds: the focused control is not hidden behind the sticky header (09a, WCAG 2.4.11); Shift+Tab through a form reverses the order; Cmd+R and Cmd+W on a changed form show the browser's own confirmation (FR-050).

#### D-03-10 — Decision

> - **Decision:** After the language is changed from the header, the focus stays on the language control: the chosen option of the EN / УКР toggle from 360 px, the menu button at 320–359 px. It does not move to the page title. A landing elsewhere is a defect of the `web` layer. The keyboard pass checks it as an expected result (rows M-4, M-5, M-9), no longer as an observation.

#### D-03-11 — Decision (ring)

> - **Decision:** The focus ring of buttons and links (the `focus-ring` utility) stays 2px, its offset becomes 1px (was 2px), and `--ring` becomes `#cf6a36`, a muted orange (was `#c2410c`); `--ring` no longer follows `--primary`, which stays `#c2410c`. The `field-focus` border of inputs is unchanged.

#### D-03-12 — Decision (Priority card ring)

> - **Decision:** The focus ring of the Priority option card (`priority-field.tsx`) gets a 1px offset (was 2px), the same as `focus-ring`; it takes the new `--ring` color through the token.

#### D-03-13 — Decision

> - **Decision:** The keyboard pass checks only what a keyboard shows. Its visible-focus rows expect the ring of D-03-11 / D-03-12 (2px, `#cf6a36`, 1px offset) on buttons, links, pills, the toggle, menu items and the Priority option card, and the `field-focus` border (no ring) on text fields; the rows that land the focus on a page title record in words what the title shows. "No ring on a mouse click" and forced colors, handed over by US-00-19-web, are not rows of the pass: they are considered at EPIC-11 (the accessibility gate, D39).

#### D-03-26 — Decision

> - **Decision:** Save, Cancel and the back link of the Edit Goal page return to the page Edit was started from, as D-02-20 does for Edit Project. Edit on a Goals List row → the Goals List in the filters it showed (`view`, `status`, `projectId`, `priority`), back link "Goals". Edit on Goal Details, an edit URL opened directly, or an unknown or tampered origin → Goal Details.

#### D-03-28 — focus after `409 project_archived`

> A confirmation dialog closes and the focus goes to the page title; an immediate action keeps the focus on its (now disabled) control, or the page title when the control is gone.

#### D-03-30 — focus after a Goal-state `409`

> the page is re-read, a confirmation dialog closes with the focus on the page title, an immediate action keeps the D-03-28 focus rule

### docs/stories/epic-03/US-03-05-web/clarification.md

#### C7 — filter focus, arrow keys

> - C7 (Q8): Filter row outside the list `<Suspense>`, focus stays on the control used; one navigation per arrow step accepted.

#### A1 — Windows arrow keys handed to this story

> - A1 (Q8): Windows arrow-key `change` per step is acceptable for NFR-005; verified manually in US-03-13-ops, not by an automated test.

### docs/stories/epic-03/US-03-05-web/spec.md

#### Accessibility — Clear filters focus

> Clear filters removes itself; Next's default focus applies.

### docs/design/README.md

#### Foundations — Tables

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation and a row is never clickable as a whole.

#### Foundations — Dialogs

> - **Dialogs** (BRD NFR-005, D39). The focus stays inside an open dialog and the page behind it is inert (the Radix modal behaviour; no `inert` attribute, D-03-08). A confirmation opens with the focus on Cancel. On close the focus returns to the control that opened the dialog, or to the page title when the action removed that control; Unsaved Changes opened over a dialog form returns it to that form.

#### Foundations — Forms (Enter)

> Enter in a single-line field or a group of options moves the focus to the next field and does not submit (from a group of options it leaves the group; arrows choose inside it); with no field after it, the focus moves to the submit button (D37); in a multi-line field it is a new line; the form is submitted by its button or Ctrl/Cmd+Enter (BRD FR-051). Enter is left alone on a button, a link and a native `select`, and while an input method is composing text.

#### Foundations — Forms (controls)

> A choice from a list is a native `select` and a date a native date input, both with the field surface.

#### Foundations — Filters in the URL

> - **Filters in the URL** are a row of pill links with `aria-current`; no counts.

#### EPIC-03 — List, row actions

> Row actions as in EPIC-02: View (hidden below `sm`) and Edit (only for a Goal that can be edited); Mark as Completed, Reopen, Archive and Restore stay on Goal Details.

#### EPIC-03 — Filters

> - **Filters.** The archive view (`view`) is the row of pill links of the Projects List; Status, Project and Priority are three native selects; Clear filters appears when the URL has a filter parameter.

#### EPIC-03 — Create and Edit

> - **Create and Edit.** One column in the form card, as the Project forms: Name, Project, Priority (the cards of the Project form), Description with its counter, Deadline; Create ends with the read-only Progress 0% (GF-01), Edit shows the Project as text that cannot be changed and has no Progress. Errors appear on submit and the button is not disabled. The Unsaved Changes dialog and Enter follow Foundations → Forms.

#### EPIC-03 — Create from a Project

> - **Create from a Project.** The Project is preselected and stays changeable; the back link and Cancel return to that Project.

#### EPIC-03 — Details, actions

> Actions: Active — Edit and Archive, plus Mark as Completed (primary) only at 100% (BRD FR-019); Completed — Reopen Goal, Edit, Archive, all `outline`; Archived — Restore Goal (primary) only.

#### EPIC-03 — Overdue

> - **Overdue** (BRD FR-021) is a badge next to the Deadline on Goal Details only.

#### EPIC-03 — Dialogs

> - **Dialogs.** Mark as Completed and Archive are confirmation dialogs with the consequences as a list; a failure is shown inside the dialog. Archive never looks like Delete (§6.1 correction 7). Reopen and Restore run at once, with no confirmation and no success notification: the changed status is the confirmation (BRD FR-049).

#### EPIC-03 — Archived parent

> - **Archived parent.** Project archived: a warning banner that names the Project, with the link "Go to the project", and no actions. Goal and Project archived: the banner gives the order (Project first), and Restore Goal stays visible but disabled.

#### EPIC-03 — Project Details Goals section

> Project Details lists every Goal of the Project with its own status, archived ones included, in the order of the Goals List, with no row actions or filters; Create Goal is an `outline` button in the section header, a primary button in the empty block, and absent on an archived Project.

## Existing code

What the pass checks (all delivered; the story changes none of it, infra/AGENTS.md → Scope).
Paths under `apps/web/src/` unless stated. The dependency (US-03-12-web) adds only the Overdue
badge: not interactive, no Tab stop.

- **Runbook (commit `a520ad4`)** — `docs/runbooks/keyboard-verification.md`: §1 columns, vocabulary, marks; §2 S-1…S-4; §3 P-1, P-2; §4 conventions; §5 groups M, F, T, V, D, N; §6 results template: extended here (new groups, P rows, the header "Rules:" line and §1 "Purpose"); its §1 already says "US-03-13-ops adds Goal sections to it"
- **US-00-18-ops results** — `docs/stories/epic-00/US-00-18-ops/implementation.md`: Firefox `not met`: F-6 (Ctrl+Enter), T-1, V-1 (title clicked before Tab); M-4, M-5, M-9, D-7c (fixed by US-00-20-web, whose `implementation.md` records no browser re-run)
- **Goal form fields** — `features/goals/components/goal-fields.tsx`: Create: Name, Project (native select), Priority group, Description, Deadline (native `type="date"`), read-only Progress (text, not a field). Edit: Project as text, no Progress
- **Create / Edit forms** — `create-goal-form.tsx`, `edit-goal-form.tsx` (`onKeyDown={handleFormEnterKeyDown}`, `.form-actions`): Cancel then Submit ("Create Goal" / Save) after Deadline
- **Enter rule** — `lib/utils/form-enter-keydown.ts`, `next-form-field.ts`: select and textarea keep Enter; Ctrl/Cmd+Enter → `requestSubmit()`; repeat ignored; after the last field → Submit
- **Leave guard, Cancel** — `features/goals/hooks/use-create-goal-form.ts`, `use-edit-goal-form.ts`: Unsaved Changes on link, Back, language, Log out; Cancel exempt
- **Goals List filters** — `goal-filter-bar.tsx`, `hooks/use-goal-filters.ts`, `utils/pending-goal-filter-focus.ts`: `<nav>` of pills, then Status, Project, Priority selects (`sr-only` labels), Clear filters; a change is `router.push(…, { scroll: false })`; focus kept on the control used
- **Goals table** — `goal-table.tsx` (`inProject` variant for Project Details): per row: Name link, View (hidden below `sm`), Edit (absent for an archived Goal or Project); `inProject`: Name links only
- **Goal Details actions** — `goal-state-actions.tsx`, `hooks/use-goal-state.ts`: order: Restore / Mark as Completed / Reopen, Edit, Archive; Restore and Reopen are `Button keepFocus`; Restore under an archived Project is `aria-disabled`, focusable, `aria-describedby` the banner
- **Goal dialogs** — `archive-goal-dialog.tsx`, `complete-goal-dialog.tsx` (via `components/ui/confirm-dialog.tsx`): open on Cancel; Escape ignored while busy
- **Banner** — `goal-banner.tsx`: "Go to the project" link is a Tab stop
- **Title focus** — `goal-details.tsx` (`h1` `tabIndex={-1}`), `lib/utils/focus-page-title.ts`: landing after Archive / Complete confirm and after the Restore / Reopen re-read
- **Project Details Goals section** — `features/projects/components/project-goals-section.tsx`, `project-goals-empty.tsx`: section title `h2`, Create Goal (`outline`, absent on an archived Project), then the Name links
- **Local run, DB** — `README.md`: `pnpm db:up`, web `https://localhost:3000`, `pnpm db:psql`: S rows; the 100% data row

Specs proving logic (`C` candidates): Tab order Name→…→Submit and Enter/Ctrl/Cmd+Enter —
`create-goal-form.spec.tsx` (describe "keyboard (AC-4)", "tabs Name, Project, …"),
`edit-goal-form.spec.tsx` ("keyboard (AC-5)"); leave guard — both form specs; filter focus —
`goal-filter-bar.spec.tsx`, `use-goal-filters.spec.tsx`; table semantics and Tab stops, no row
activation — `goal-table.spec.tsx` ("semantics (AC-2)", "inProject"); dialogs open on Cancel, wrap,
outside hidden, title after confirm, Restore/Reopen focus, disabled Restore by key —
`goal-state-actions.spec.tsx`, `archive-goal-dialog.spec.tsx`, `complete-goal-dialog.spec.tsx`.

## Answered by the repository

- **R1** Is a `not met` fixed here? No: defect + owning layer → a web story by backlog amend _(story AC-4, D-03-02, infra/AGENTS.md)_
- **R2** Results form, columns, marks? As the runbook §1 and §6 (D-03-09): full checklist in Chrome, Firefox, Safari-on; Safari-default runs the D-03-09 (2) smoke kinds (Option+Tab) on the Goal screens too — a link, a button, a form's Tab order, a dialog's loop, Escape returns; `B` / `C` marks; by exception _(D-03-09, infra/AGENTS.md → Recorded pass)_
- **R3** Is D37 `n/a` for the Goal forms (as F-7 for Projects)? No. Deadline (single-line) is the last field: Enter there → Submit, not submitted; the Create Progress is text, not a field _(`goal-fields.tsx`, `create-goal-form.spec` / `edit-goal-form.spec` "Enter in Deadline moves to Submit")_
- **R4** Enter in the Project select? Left to the browser: no app focus move, no submit (whatever the browser does is recorded, not judged) _(README Forms, 10a, `form-enter-keydown.ts`)_
- **R5** Deadline Tab stops? A native date input: the browser's own date parts may each be a Tab stop; the row expects them between Description and Cancel and records what each browser does _(README Forms (controls), `goal-fields.tsx`)_
- **R6** Is the Edit Project text a Tab stop? The Overdue badge? Neither: text only, not interactive _(`goal-project-text.tsx`, US-03-12-web spec Accessibility)_
- **R7** Where is the focus after Archive / Mark as Completed confirm? Page title (trigger gone); Cancel or Escape → back to the trigger, nothing changed (GOAL-AC-43) _(README Dialogs, 09a Keyboard, `goal-state-actions.spec`)_
- **R8** After Restore / Reopen? Focus stays on the busy button, then the page title once the re-read shows the new state; no toast _(FR-049, 10a `keepFocus`, `goal-state-actions.spec`)_
- **R9** Restore under an archived Project? Visible, `aria-disabled`, still a Tab stop with a visible ring; Enter / Space do nothing _(README Archived parent, 09a Disabled, `goal-state-actions.spec`)_
- **R10** Focus after a filter change? Stays on the select or pill used; the page does not reload _(US-03-05-web C7, §3.1, `use-goal-filters.ts`)_
- **R11** Focus after Clear filters (it removes itself)? No app rule: "Next's default focus applies" (US-03-05-web spec). Record the landing in words; no expected look, so not `not met` (as D-4) _(US-03-05-web spec Accessibility)_
- **R12** Focus after a `409` refusal on a transition? D-03-28 / D-03-30; reaching it needs a second tab, so a `C` row citing `goal-state-actions.spec` (or left out) _(D-03-28, D-03-30)_
- **R13** Edit Goal return target? Row Edit → the Goals List with its filters; Details Edit → Details _(D-03-26)_
- **R14** Data the groups need? P-2's Beta (archived) has no Goal, so new P rows: an Active Goal (past Deadline for Overdue), a Goal at 100% (→ Complete → Reopen), an archived Goal, a Goal whose Project is then archived, one with both archived. P rows run before archiving the parent _(GOAL-AC / BR-011 order, runbook §3)_
- **R15** Goal at 100%? No endpoint sets progress in EPIC-03. The owner runs `UPDATE app.goals SET progress = 100 WHERE id = '<id>'` on the local dev DB (`pnpm db:psql`); never an agent, never a non-local DB _(US-03-08-web C2, backlog Open questions, infra/AGENTS.md)_
- **R16** Visible focus expected? Ring (2px `#cf6a36`, 1px gap) on buttons, links, pills, Priority cards; `field-focus` border on Name, Description, Deadline, the selects _(D-03-13, 09a Focus)_
- **R17** 320 px layout (US-03-04-web handed "320 px layout and Tab pass")? Not a checklist of its own (US-00-18-ops R24 precedent): an overflow seen along the way is a `not met` with page, width, column. Named so `EPIC_REVIEW` sees it was routed _(US-03-04-web tests.md, runbook §1 "If it differs")_
- **R18** Promote at HUMAN_ACCEPTANCE? Nothing settled yet; a convention from CLARIFICATION (e.g. Q4) goes to `infra/AGENTS.md` → Manual verification _(AGENTS.md §8 Promoting)_
- **R19** Credentials in evidence? None: "test account"; no hostname, no Goal or Project UUID in the results _(runbook §1, infra/AGENTS.md → Runbooks)_

## Questions for the human

### Q1 [scope] — blocking

- **Question:** Which rows does this pass run? (a) only the new Goal groups; (b) the Goal groups
  plus the earlier rows that changed since US-00-18-ops: M-4, M-5, M-9, D-7c (US-00-20-web fixed
  them; its `implementation.md` records no browser re-run; backlog Order says "US-03-13-ops
  re-checks it through the shared runbook") and V-1 / V-2, whose page now has the Goals section;
  (c) the whole checklist, every group, again.
- **Why it matters:** sets the size of the pass and whether the M, D, V expected texts are
  re-run; infra/AGENTS.md says "A keyboard pass runs the full checklist", AC-1 says the
  checklist "gains the Goal screens".
- **Recommended:** (b). The Goal groups are new; the four D-03-10 rows lack browser evidence
  after their fix; V's page changed (the Goals section rows live in the new group). The other
  EPIC-02 rows were recorded on 2026-12-02; the later Projects List change (US-03-09-web Goals
  count, `project-table.tsx`) is text and adds no Tab stop.

### Q2 [verification] — blocking

- **Question:** AC-2 records Ctrl/Cmd+Enter on the Goal forms. In US-00-18-ops Firefox did not
  submit on Ctrl+Enter (F-6, still an unsliced owner call: "FR-051 may already be met by
  Cmd+Enter, a rule decision first"). If Firefox does the same on the Goal forms, is it
  (a) a `not met` that joins F-6 (same defect, same open call, no new story);
  (b) a new `not met` sliced as its own web story; or (c) `met`, since FR-051 reads
  "Ctrl+Enter (Cmd+Enter on macOS)" and only Cmd+Enter is expected on macOS?
- **Why it matters:** the expected text of the Ctrl/Cmd+Enter rows and what AC-4 sends to the
  backlog.
- **Recommended:** (a): the rows expect both keys to submit (the owner wants the same in every
  browser, US-00-18-ops results), record each browser, and a Firefox Ctrl+Enter miss is listed
  under F-6, so one decision settles both forms.

### Q3 [environments] — blocking

- **Question:** US-03-05-web (clarification C7 / A1, review follow-up) handed "the Windows
  arrow-key `change` per step" on the filter selects to this pass; AC-1 runs on macOS only. Do we
  (a) record on macOS what an arrow key does on a closed filter select in each browser (opens the
  list, or changes the filter per step) and that the focus stays on it, and leave Windows out with
  the reason; (b) add a Windows column (who runs it?); or (c) drop the item?
- **Why it matters:** a check handed over by an accepted story; `EPIC_REVIEW` checks it was
  routed.
- **Recommended:** (a): one `B` row on macOS; Windows is a `not run` line naming the reason
  ("pass runs on macOS, AC-1") and that anyone with Windows can run it; one navigation per step
  is accepted (C7), so only a lost focus is `not met`.

### Q4 [verification] — non-blocking

- **Question:** T-1 and V-1 failed in Firefox because the page title had been clicked before
  Tab. Does the runbook §4 gain a convention for every group, "reach the page by keyboard (Enter
  on a link, or load the URL and Tab from the address bar); never click the page before a Tab
  row"?
- **Why it matters:** the Goal groups' Tab-order rows would otherwise repeat T-1 / V-1.
- **Recommended:** yes; T-1 and V-1 stay as recorded (their re-run is the owner's open call).

### Q5 [scope] — non-blocking

- **Question:** FR-050 rows on the Goal forms: do Create and Edit Goal repeat F-10 (Shift+Tab),
  F-11 (Cmd+R / Cmd+W), F-12 (sticky header) and one Unsaved Changes row (leave by a sidebar
  link: dialog, focus on Stay on Page, loop, Escape returns to the link), with the other D-6/D-7
  variants `C` (form specs)?
- **Why it matters:** AC-2 names Tab order, Enter and Ctrl/Cmd+Enter only; the epic §8 asks that
  Create and Edit Goal guard unsaved changes and pattern 12 says only the pass proves browser
  Back and the real Tab order.
- **Recommended:** yes, those four `B` rows per Goal form; Back and the language/Log out exits are
  `C` (shared guard, proved on Edit Project in US-00-18-ops and by the Goal form specs).

## Needs an ADR

None.

## Drift

- ADR-001 item 3 plans Playwright journeys; D-03-01 item 6 (owner, later) defers automated
  browser tests to EPIC-11; none of those journeys is in this story.
- US-03-05-web A1 (a Windows check) vs story AC-1 (macOS): settled by Q3.
- infra/AGENTS.md "runs the full checklist" vs AC-1 "gains the Goal screens": settled by Q1.
