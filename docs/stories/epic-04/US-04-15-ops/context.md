---
artifact_type: context
story: US-04-15-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-11T09:16:43Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-15-ops/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: infra/AGENTS.md, commit: ab7923dc1e19 }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: cd3b3c5b84dd }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 0c5ecc808d0a }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
---

# US-04-15-ops — Context

## Story in one line

The EPIC-04 part of the shared keyboard pass (D-04-11, precedent D-03-02): the runbook
`docs/runbooks/keyboard-verification.md` gains groups for the Contributions List (table, From/To
DatePickers, Project/Goal Selects, Clear filters, Load More, row actions incl. Restore), the Add,
Edit and Delete dialogs and the Contributions section of Goal Details, and re-states the rows the
foundation stories changed (GL-6 → first filter, D-03-48; Goal-form Deadline rows → DatePicker,
D-03-50, and today-or-later, D-04-18). The owner runs the pass before `REVIEW` in Chrome, Firefox,
Safari-on (full) and Safari-default (smoke, Option+Tab) and records results by exception with
exact browser versions (D-03-09, infra/AGENTS.md → Recorded pass); plus the Add dialog at 320 px
(NFR-006). No app code; a `not met` names its layer and becomes a web story by a backlog amend.

Rule files: `infra/AGENTS.md` (Runbooks, Manual verification) governs the artifact; pattern 12
makes this pass the proof of "every new focusable control" of the epic; 04 (Clear filters focus),
09a (focus ring, `keepFocus`, loading) and 10a (Enter rule, form actions) give the built detail
behind the expected results.

## Sources

### docs/product/archipelago-business-requirements.md

#### NFR-005 — requirement and keyboard operation

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.
> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.
> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### D39

> - **Decision:** D39 — NFR-005 lists the keyboard rules for forms, menus, dialogs and tables and names Chrome, Safari and Firefox. Affects EPIC-10 (HARD-11, HARD-09), EPIC-03 (foundation stories), EPIC-11 (accessibility gate), every later epic.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### D33

> - **Decision:** D33 — NFR-006 reads 320 px: Login, Add Contribution, Dashboard and Reflection fully usable, no screen with horizontal page scroll. Supersedes the width of D9.

#### FR-050 — acceptance criteria

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
> - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
> - Given the user presses **Cancel** on the form, then the form is left without a question.
> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.
> - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).

#### D35

> - **Decision:** D35 — A dialog form with changed values asks Stay on Page / Discard Changes when it is closed by Esc, an outside click or the close control, or when the user leaves the page; Cancel closes it without a question. Extends FR-050. Affects EPIC-04, EPIC-05.

#### FR-051 — acceptance criteria

> - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
> - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
> - Given a multi-line text field, then Enter adds a new line.
> - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.

#### D37

> - **Decision:** D37 — Enter in the last single-line field or group of options moves the focus to the submit button and does not submit. Extends FR-051.

#### FR-049 — success

> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).

### docs/epics/EPIC-04_Contributions_Management.md

#### §5 Routes

> - `/contributions` — Contributions List and its Create/Edit/Delete dialogs.
> - `/goals/[id]` — Goal Details; **Add Contribution** opens a dialog with Goal preselected.

#### §6 Create dialog — closing and Enter

> - Closing the dialog with changed values (Esc, an outside click, the close control) asks Stay on Page / Discard Changes; Cancel closes it without a question (BRD FR-050). Enter moves between the fields and does not save (BRD FR-051).

#### CON-AC-37, CON-AC-38

> - **CON-AC-37:** Refresh and Back/Forward restore filters.
> - **CON-AC-38:** Clear Filters removes filtering parameters.

#### Shared MVP mobile release gate

> Responsive web, no native app. Add Contribution (dialog and save) must be fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

### docs/stories/epic-04/decisions.md

#### D-04-11 — Decision

> - **Decision:** As in EPIC-03 (D-03-02), one ops story after the last web story runs the keyboard
>   checklist of `docs/runbooks/keyboard-verification.md` on the Contributions screens (list,
>   filters, Add, Edit, Delete dialogs, Goal Details section) in Chrome, Firefox and Safari, and
>   re-runs the rows the foundation stories change: GL-6 (now the focus lands on the first filter,
>   D-03-48) and the Deadline rows of the Goal forms (GF-1, GF-2, GF-6; DatePicker, D-03-50). Web
>   stories cannot write `docs/runbooks/`. A defect it finds becomes a web story.

#### D-04-01 — items 2 and 3

> 2. **Focus after Clear filters** (D-03-48): the focus moves to the first filter control of the
>    bar → US-00-24-web, before the first filtered list of this epic (US-04-09-web), which
>    follows the same rule.
> 3. **Shared `DatePicker`** (D-03-50): `react-day-picker` in a `@radix-ui/react-popover` panel
>    (both dependencies approved by the owner on 2026-12-07; versions pinned by the story), and
>    the Deadline of Create Goal and Edit Goal reworked to it → US-00-25-web, before the
>    Contributions forms and filters. D-03-19 is superseded.

#### D-04-15 — Decision

> - **Decision:** Every Clear filters of a list moves the focus to the first filter control of the
>   bar (D-03-48): the bar's control and the one in an empty block ("No archived goals", "No goals
>   match these filters") alike. When the destination renders no filter bar (e.g. "No goals yet"),
>   the focus lands on the page title (`focusPageTitle()`, web pattern 9a). The Clear link does not
>   scroll the route (`scroll={false}`); the landing uses a plain `.focus()` so the control comes
>   into view.

#### D-04-18 — Decision (Deadline)

> - **Decision:** A Goal Deadline that is set (Create Goal) or changed (Update Goal) is today or
>   later; a date before today is refused. An unchanged Deadline that has since passed stays on
>   edit, and clearing it is always allowed.

> - **Affects:** US-04-21-api, US-04-21-web, US-04-15-ops (Deadline rows re-run)

#### D-04-05 — Decision (form dialog)

> A dialog that holds a form is
> `max-w-lg`, has a close control in the title row, opens with the focus on its first field that
> needs input, and has 16 px padding below 360 px; first used by Add Contribution
> (US-04-04-web).

#### D-04-09 — Decision (saved line)

> On the Contributions List, when the Contribution
> just added is not in the list as shown (its date outside the dates, or its Goal or Project
> outside the filters), one inline status line under the filters says it was saved and links to
> its week ("Show that week"), with Close; it disappears on the next change of a filter.

#### D-04-10 — Decision (seeded finalized weeks)

> - **Decision:** Nothing can finalize a week before EPIC-08 (ADR-014). The finalized-week rules
>   (CON-AC-12, 17–20, 28, 41) are proven with a week whose `finalized_at` is set by the test or a
>   seed, and the race with a running mutation with a concurrent lock in an integration test.

### docs/stories/epic-03/decisions.md

#### D-03-02 — defects

> A defect either pass finds becomes a web story (infra/AGENTS.md → Manual verification).

#### D-03-09 — Decision (1), (2), (6)

> - **Decision:** (1) The implementor writes the runbook checklist and an empty results template;
>   the owner runs the pass before REVIEW on the dev server over HTTPS (README); a Next.js
>   dev-tools Tab stop is ignored and noted once.

> (6) Every row is marked
> `browser-only` (visible focus, real Tab order, browser Back, key repeat, typeahead, the
> accessibility panel) or `covered` (a spec proves the logic). `browser-only` rows run in every
> full column; a `covered` row runs in at least one and may be `n/a` in the others.

#### D-03-13 — Decision

> - **Decision:** The keyboard pass checks only what a keyboard shows.

#### D-03-48 — Decision

> - **Decision:** Clear filters removes itself, and today no element holds the focus afterwards
>   (runbook GL-6; WCAG 2.4.3). After Clear filters the focus moves to the first filter control of
>   the bar (Status on the Goals List). Delivered by a `US-00` web story at the start of EPIC-04,
>   before its first filtered list, which follows the same rule; runbook GL-6 then expects that
>   landing.

#### D-03-50 — Decision

> - **Decision:** Every date field of the product is the shared `DatePicker`: a button with the
>   field surface that opens our calendar, built on `react-day-picker` in a
>   `@radix-ui/react-popover` panel (both dependencies approved; versions pinned by the story).

> The Deadline of Create Goal and Edit Goal is reworked to it by a `US-00` web story at
> the start of EPIC-04, before the Contributions forms and filters, which use the same
> component: the date is chosen in the calendar and not typed, the caption has a month and a
> year Select, and Clear removes the optional date.

### docs/design/README.md

#### Foundations — Tables

> Links and actions are reached with Tab; cells have no arrow-key navigation
> and a row is never clickable as a whole.

#### Foundations — Dialogs

> - **Dialogs** (BRD NFR-005, D39). The focus stays inside an open dialog and the page behind it
>   is inert (the Radix modal behaviour; no `inert` attribute, D-03-08). A confirmation opens with the focus on Cancel. On close the focus returns to the
>   control that opened the dialog, or to the page title when the action removed that control;
>   Unsaved Changes opened over a dialog form returns it to that form.

#### Foundations — Forms (Enter)

> Enter is left alone on a button and a
> link, and while an input method is composing text; Enter on a closed select opens its list and
> does not submit, in every browser (D-03-37).

#### Foundations — Dates (keys)

> The week starts on Monday in both languages
> (BRD BR-018); today has a ring, the chosen day is filled, a day outside the allowed range is
> dimmed. Enter, Space or Arrow Down on the field opens the calendar and does not submit or move
> on (as a closed Select, D-03-37); arrows move by day and week, Page Up / Page Down by month;
> Enter or Space chooses and closes, Esc closes with no change; the focus returns to the field.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen.

#### EPIC-04 — List

> The Goal name links to
> Goal Details. Row actions Edit and Delete open dialogs on the page. 25 rows, then **Load
> more** as in EPIC-03 (ADR-013, D-03-39).

#### EPIC-04 — Filters

> - **Filters.** From and To are shared DatePickers with no day after today and no Clear (Clear
>   filters removes the dates); one of them alone is allowed. Below `sm` every filter takes the
>   full width, so a date is never cut. Project and Goal are Selects; the
>   Goal filter lists the Goals of the selected Project, or every Goal; archived ones are marked
>   "(archived)". Clear filters appears when the URL has a filter parameter.

#### EPIC-04 — Form dialog

> - **Form dialog.** Add and Edit are one form in a dialog wider than a confirmation (`max-w-lg`),
>   with a close control in the title row, one column, Cancel left of the one primary button; at
>   320 px it fills the width with a 16 px margin and scrolls inside.

#### EPIC-04 — From Goal Details

> Add Contribution is an `outline` button in the section heading; in its dialog the
> Goal is text that cannot be changed. A Completed Goal has no Add Contribution and one muted
> line that says Reopen unlocks it; an archived Goal or Project has none.

#### EPIC-04 — Edit

> - **Edit.** The Goal is text that cannot be changed. A Date in another week shows a status line
>   that names both weeks.

#### EPIC-04 — Delete

> After the delete the focus moves to the
> page title.

#### EPIC-04 — Restricted rows

> - **Restricted rows.** A row of a finalized week has a "Finalized" badge under the Goal and no
>   actions. A row of an archived Goal or Project has the badge and a **Restore Goal** / **Restore
>   Project** button in the row (Project first when both are archived) that restores at once, with
>   no confirmation; a failure is the error toast.

## Existing code

Paths under `apps/web/src/` unless rooted. `dependency_spec` (US-04-14-web) is read whole by later
stages; it gives the Restore buttons, names and focus (its AC-1 to AC-4, Accessibility).

- **The runbook this story extends (last pass US-03-19-ops; groups M, F, T, V, D, N, GF, GL, GD, GP; three Re-run tables; §6 results template; 11 smoke rows)** — `docs/runbooks/keyboard-verification.md` @ 8c34505525dc; add groups, a Re-run table, extend P rows and §6; keep the §1 vocabulary, marks and "If it differs".
- **List page (`/[locale]/contributions`, group `(list)`)** — `app/[locale]/(protected)/contributions/(list)/{layout,page}.tsx`; reached by the sidebar link "Contributions".
- **List parts** — `features/contributions/components/contribution-{list,table,filter-bar,filter-grid,saved-line,restore-action,delete-action,edit-action,add-action}.tsx`; filter order From, To, Project, Goal, Clear (`contribution-filter-grid.tsx`).
- **Add / Edit form** — `contribution-form-view.tsx`; order Goal (Select; text in Edit and from Goal Details), Date (DatePicker), Hours, Minutes, Note (textarea, last), Cancel, submit; Edit locked: Close only.
- **Delete dialog** — `delete-contribution-dialog.tsx`; confirm = filled `destructive` "Delete"; Cancel.
- **Goal Details section** — `goal-contributions-{view,gate}.tsx`, `goal-add-contribution.tsx`, `goal-contribution-locked.tsx`; "View all in Contributions" link, Add Contribution (`outline`), Try again on error.
- **Shared controls** — `components/ui/{date-picker,date-picker-caption,select,select-search-field,clear-filters-link,load-more,form-dialog,unsaved-changes-dialog,confirm-dialog}.tsx`; panel order Previous month, Month, Year, Next month, grid, Clear (US-00-25-web AC-3a).
- **Focus helpers** — `hooks/use-filter-focus.ts`, `hooks/use-page-title-focus.ts`, `hooks/use-load-more-focus.ts`; Clear → From; fallback page title; Load More → first new row's Goal link.
- **Strings (en)** — `features/i18n/messages/en.json` → `contributions.*`; names for rows: Add Contribution, From, To, Project, Goal, Clear filters, Try again, Show that week, Close, Cancel, Save Changes, Delete, Restore Goal / Restore Project, `Edit: {duration}, {date}, {goal}`, `Delete: …`, View all in Contributions.
- **Specs a `C` row may cite** — `components/ui/date-picker.spec.tsx`, `form-dialog.spec.tsx`, `unsaved-changes-dialog.spec.tsx`, `clear-filters-link.spec.tsx`; `features/contributions/components/{contribution-form,add-contribution,edit-contribution,delete-contribution-dialog,contribution-clear-focus,contribution-filter-bar,contribution-table,goal-contribution-dialog}.spec.tsx`; `hooks/use-filter-focus.spec.tsx`; plan checks each case before citing.
- **Week row** — `apps/api/prisma/schema.prisma` → `WeekRecord` (`app.weeks`: `workspace_id`, `week_start`, `finalized_at`; created on first Contribution of the week); owner-only SQL to make a finalized row (as P-4).
- **Web stories' keyboard checks handed here** — `tests.md` Manual of US-00-24-web, US-00-25-web M-1, US-04-04-web M-1, US-04-08-web M-1, US-04-09-web M2, US-04-11-web M1, US-04-12-web, US-04-13-web M1, US-04-14-web, US-04-19-web M2, US-04-21-web M1; the keyboard steps become rows here.

## Answered by the repository

- **R1** Where do results go? → `implementation.md` gets the empty §6 template; the owner fills it before `REVIEW`; runbook holds steps and expected results only (infra/AGENTS.md → Recorded pass, D-03-09 (1)).
- **R2** Columns → Chrome, Firefox, Safari-on full; Safari-default smoke rows with Option+Tab, other rows `n/a` (infra/AGENTS.md, runbook §1).
- **R3** Marks → `B` browser-only / `C` covered with a cited spec under `apps/web/src`; `C` runs in Chrome at least (D-03-09 (6), runbook §1).
- **R4** A defect → `not met` + owning layer; a web story by a backlog amend, never fixed here (D-03-02, D-04-11, infra/AGENTS.md).
- **R5** Rows not changed since the last pass → keep their recorded results (US-03-19-ops 2026-12-07 and earlier), named in the results (infra/AGENTS.md → later pass).
- **R6** GL-6 → Enter on Clear filters (bar, and the "No goals match these filters" block) lands on Status; no bar after it ("No goals yet") → page title; drops "never `not met`" (D-03-48, D-04-15, pattern 04).
- **R7** GF-1 / GF-2 Deadline → one Tab stop (a button, field border no ring), no date parts; the Deadline stop between Description and Cancel (D-03-50, README Dates, US-00-25-web AC-1).
- **R8** GF-6 with the DatePicker → plain Enter on Deadline opens the calendar (on the chosen day, else today), never moves on or submits; Enter on a day chooses, closes, focus back on Deadline; Ctrl/Cmd+Enter on it submits. Description is a textarea, so the Goal form has no last single-line field: the D37 half is `n/a` as F-7. Same for the Contribution form (Note last) (README Forms/Dates, US-00-25-web AC-3, AC-4, FR-051).
- **R9** GF-11 / GF-13 → "reverse of GF-1" and the sticky-header row follow GF-1: re-run where GF-1 is re-run (runbook GF-11, GF-13).
- **R10** Deadline today-or-later → past days dimmed, not choosable on Create and on a changed Edit; a stored past Deadline stays on Edit; Clear allowed (D-04-18, US-04-21-web).
- **R11** Contributions date limits → From, To and Date have no day after today; From/To no Clear (README Filters, Dates).
- **R12** Initial focus in dialogs → Add from the list: Goal; from Goal Details: Hours (Goal is text); Delete: Cancel; close → opener, else page title; Delete confirm → page title (D-04-05, README Dialogs/Delete, US-04-04-web, US-04-12-web).
- **R13** Restore in a row → at once, no dialog, no toast; focus to page title after the re-read (button gone); a failure keeps focus on the button if shown (US-04-14-web AC-3, AC-4).
- **R14** "Show that week" / Close → link focuses From; Close focuses Add Contribution (US-04-19-web C4, M2).
- **R15** A finalized row → cannot be made in the UI before EPIC-08; owner-only `pnpm db:psql` on the local dev DB sets `app.weeks.finalized_at` for a past week that has a Contribution; never an agent, never another DB; no id recorded (D-04-10, runbook P-4 precedent, infra/AGENTS.md).
- **R16** ADR-021 (Playwright) → Proposed, not binding: the manual pass stands (ADR-021 Status).
- **R17** Locale, recording → `en`, zoom 100%; no screenshot, credential, hostname or UUID recorded (list URLs carry UUIDs) (runbook §1, §4, §6).
- **R18** Pattern 12 → the pass checks every new focusable control of the epic: the controls in Existing code → Strings, the DatePicker panel and the Select search field (more than 8 options) (pattern 12 Keyboard rules).

## Questions for the human

### Q1 [scope] — blocking

- **Question:** Which groups are added and which existing rows are re-run beyond AC-2's GL-6, GF-1,
  GF-2, GF-6?
- **Why it matters:** infra/AGENTS.md re-runs "every row a fix changed". Goal Details gained the
  Contributions section (View all, Add Contribution, Try again), so the Tab-through texts of GD-1
  to GD-4, GD-10, GD-11 and GD-12 are incomplete; GF-11 and GF-13 follow GF-1 (R9). The saved
  line (D-04-09) is not named in AC-1 but its controls are new (pattern 12).
- **Recommended:** new groups for the list and filters, the Add dialog (list and Goal Details),
  Edit, Delete and the Goal Details section (incl. the saved line, Load More, Restore); re-run GL-6,
  GF-1, GF-2, GF-6, GF-11, GF-13 (Create, from a Project, Edit) and GD-1 to GD-4, GD-12 with "the
  Contributions section's controls follow" (precedent: V-1/V-2 gained GP-1 in US-03-13-ops); GD-10,
  GD-11 only if their section shows a control (archived: none, README).

### Q2 [environments] — blocking

- **Question:** Data preparation: reuse the local account and data of the earlier passes, and how
  to make the Contributions data?
- **Why it matters:** P-3 asks for a past Deadline "if the form accepts one"; after D-04-18 it does
  not, so on a fresh account GD-1's Overdue part is `not run`. Rows need: 26+ in one range (Load
  More), a day over 24 h (warning), an entry in an earlier open week (cross-week Edit), entries of
  an archived Goal, an archived Project and both (Restore), a finalized row (R15), a filter with no
  result, Project-filter search (P-8 already gives 12 options).
- **Recommended:** reuse the existing local account if present (else re-make P rows, GD-1 Overdue
  per its own text); add Contribution P rows made in the UI (26 short entries in one past open
  week, ~5 min), Contributions on G-Archived/G-Gamma/G-Both made before archiving (or Restore →
  add → Archive), one owner-only SQL step for `finalized_at`; Restore rows end in their starting
  state (Archive again), as the GD convention.

### Q3 [manual] — non-blocking

- **Question:** Which Contributions rows join the Safari-default smoke list?
- **Why it matters:** smoke rows are the only Safari-default coverage (D-03-09 (2)).
- **Recommended:** five: the row Goal link (link), Add Contribution (button), Add dialog Tab
  order (form), Add dialog focus loop, Esc returns the focus to Add; GF-1 smoke re-run with the
  Deadline.

### Q4 [verification] — non-blocking

- **Question:** AC-4 names the Add dialog from the list. Also from Goal Details, and in `uk`?
- **Why it matters:** NFR-006 and the epic gate name "Add Contribution" (both entry points);
  US-04-14-web handed its 320 px row wrap here; the runbook runs no Goal row at 320 px.
- **Recommended:** Add from the list and from Goal Details at 320 px, `en` only (runbook locale);
  fully usable (Tab to every control, save) and no horizontal page scroll; other 320 px overflow
  seen along the way is listed with page, width and column, not a row.

### Q5 [verification] — non-blocking

- **Question:** Are states that need a forced server answer (stale `409`, locked, `409
project_archived` toast, save failure, Try again) rows of the pass?
- **Why it matters:** they need two tabs or a stopped api; D-03-13 says the pass checks only what a
  keyboard shows, and their focus logic is proven in jsdom.
- **Recommended:** only states reachable by keyboard with the prepared data: cross-week line,
  Restore, Load More, saved line, Clear; stale/locked/failure focus as `C` rows citing their specs;
  screen-reader checks (US-04-10-web M2, US-04-19-web M3) are not rows.

## Needs an ADR

None.

## Drift

- Runbook GL-6 says "no expected look, never `not met`"; D-03-48 (later) fixes the landing on the
  first filter — the decision wins (AC-2).
- Runbook GF-1 "record each Deadline date part" and P-3 "past Deadline" predate D-03-50 and
  D-04-18 — the decisions win (R7, Q2).
