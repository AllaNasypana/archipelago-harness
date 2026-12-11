---
artifact_type: context
story: US-04-26-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-11T18:18:17Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-26-ops/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: infra/AGENTS.md, commit: ab7923dc1e19 }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: 3eb6d211a450 }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 7a400c55fabc }
---

# US-04-26-ops — Context

## Story in one line

A later pass of the shared keyboard checklist `docs/runbooks/keyboard-verification.md`
(D-04-11, D-04-36 item 3). The rows of CA, CE, CG and CL whose expected text the Project fields
change are re-stated:

- the Project select of Add from the list, which is now the first focus and the second Tab stop
  (D-04-32, D-04-41);
- the read-only Project of Edit and of Add from Goal Details, which is no Tab stop;
- the arrival from Goal Details with the Project filter preset (D-04-34, D-04-42).

The owner re-runs those rows, and only those, in Chrome, Firefox, Safari-on and Safari-default
(changed smoke rows only). This includes Add at 320 px (NFR-006). The runbook's "Re-run
(US-04-26-ops)" section lists the rows to run; the results go into `implementation.md` by
exception, with exact browser versions (R10). A `not met` names
its layer and becomes a web story by a backlog amend. CA-6's Firefox Ctrl+Enter miss stays with
EPIC-11. No app code changes.

Rule files:

- `infra/AGENTS.md` (Runbooks, Manual verification, "A later pass of a shared checklist…")
  governs the artifact.
- Pattern 10a gives the built `Select` and read-only-field keyboard behaviour behind the expected
  texts.
- Pattern 04 gives the URL-as-filter-state rule behind the preset filter.

## Sources

### docs/product/archipelago-business-requirements.md

#### NFR-005 — keyboard operation (forms, dialogs, browsers)

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be
>   reached; when it closes, the focus returns to the control that opened it, or to the page title
>   when that control no longer exists.

> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and
>   Firefox.

#### D39

> - **Decision:** D39 — NFR-005 lists the keyboard rules for forms, menus, dialogs and tables and
>   names Chrome, Safari and Firefox. Affects EPIC-10 (HARD-11, HARD-09), EPIC-03 (foundation
>   stories), EPIC-11 (accessibility gate), every later epic.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable
>   at 320 px width; no screen has horizontal page scroll at 320 px.

#### D33

> - **Decision:** D33 — NFR-006 reads 320 px: Login, Add Contribution, Dashboard and Reflection
>   fully usable, no screen with horizontal page scroll. Supersedes the width of D9.

#### FR-050 — acceptance criteria

> - Given a create or edit form whose values differ from the ones it opened with, when the user
>   starts to leave the page inside the application (a link, the navigation, the browser Back
>   button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page**
>   and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no
>   Save action.
> - Given the same form, when the user closes or reloads the tab or leaves the application, then
>   the browser's own confirmation is shown.
> - Given the user presses **Cancel** on the form, then the form is left without a question.
> - Given the values equal the ones the form opened with, or the form has just been saved, then no
>   question is asked.

> - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose
>   values differ from the ones it opened with, when the user closes the dialog by Esc, a click
>   outside it or its close control, or starts to leave the page, then the same Unsaved Changes
>   dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).

#### D35

> - **Decision:** D35 — A dialog form with changed values asks Stay on Page / Discard Changes when
>   it is closed by Esc, an outside click or the close control, or when the user leaves the page;
>   Cancel closes it without a question. Extends FR-050. Affects EPIC-04, EPIC-05.

#### FR-051 — acceptance criteria

> - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a
>   single-line field or in a group of options, then the focus moves to the next field of the form
>   and the form is not submitted.
> - Given the last single-line field or group of options of the form with no field after it, when
>   the user presses Enter, then the focus moves to the submit button and the form is not
>   submitted; Enter on the button submits it (D37).
> - Given a multi-line text field, then Enter adds a new line.
> - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or
>   activates the submit button, then the form is submitted.

#### D37

> - **Decision:** D37 — Enter in the last single-line field or group of options moves the focus to
>   the submit button and does not submit. Extends FR-051.

### docs/epics/EPIC-04_Contributions_Management.md

#### §2 — Project derived from the Goal

> Project is derived through the Goal; the UI displays it but a Contribution does not change
> Project independently.

#### §6 Create dialog — closing and Enter

> - Closing the dialog with changed values (Esc, an outside click, the close control) asks Stay
>   on Page / Discard Changes; Cancel closes it without a question (BRD FR-050). Enter moves
>   between the fields and does not save (BRD FR-051).

#### CON-AC-36, CON-AC-37, CON-AC-38

> - **CON-AC-36:** Filters are represented by URL query parameters.
> - **CON-AC-37:** Refresh and Back/Forward restore filters.
> - **CON-AC-38:** Clear Filters removes filtering parameters.

#### Shared MVP mobile release gate

> Add Contribution (dialog and save) must be fully usable at 320 px width; no screen has
> horizontal page scroll at 320 px.

### docs/stories/epic-04/decisions.md

#### D-04-11 — Decision and hand-off

> - **Decision:** As in EPIC-03 (D-03-02), one ops story after the last web story runs the
>   keyboard checklist of `docs/runbooks/keyboard-verification.md` on the Contributions screens
>   (list, filters, Add, Edit, Delete dialogs, Goal Details section) in Chrome, Firefox and Safari,
>   and re-runs the rows the foundation stories change: GL-6 (now the focus lands on the first
>   filter, D-03-48) and the Deadline rows of the Goal forms (GF-1, GF-2, GF-6; DatePicker,
>   D-03-50). Web stories cannot write `docs/runbooks/`. A defect it finds becomes a web story.

> - **Hands off to:** EPIC-11 — row CA-6 (Firefox, Add Contribution, Ctrl+Enter), not met in the
>   US-04-15-ops pass, is the known F-6 miss on a new form and goes with F-6 under D-03-47, not to
>   a web story of this epic (EPIC_REVIEW F5, owner, 2026-12-11)

#### D-04-05 — form dialog

> A dialog that holds a form is `max-w-lg`, has a close control in the title row, opens with the
> focus on its first field that needs input, and has 16 px padding below 360 px; first used by Add
> Contribution (US-04-04-web).

#### D-04-32 — Decision

> - **Decision:** The Add Contribution form gets a Project select:
>   1. Choosing a Project narrows the Goal select to that Project's Goals.
>   2. Choosing a Goal while no Project is chosen fills the Project with that Goal's Project.
>   3. Changing the Project while a Goal is chosen keeps the Goal when it belongs to the new
>      Project; otherwise the Goal is cleared and the list shows the new Project's Goals.
>   4. Edit Contribution shows the Project read-only, like the Goal.
>   5. Add Contribution opened from Goal Details shows the Project fixed, like the Goal there.
>      A Contribution still stores only its Goal; the Project stays derived from it (epic §2), so
>      the api contract does not change. Epic §6 Create dialog, CF-01, CF-02 and the design README →
>      EPIC-04 → Form dialog / mockups 06, 07, 10 do not draw the field yet (backlog → Open
>      questions).

#### D-04-33 — Decision

> - **Decision:** Placement by backlog-sync, to be confirmed at HUMAN_BACKLOG_APPROVAL. The Project
>   select offers the Projects of the Goals the dialog already offers (Goals that can receive a
>   Contribution, from the delivered full Goals read), so every Project in it has at least one Goal
>   to choose; it is the shared `Select` (D-03-46) placed above Goal, and nothing is chosen when the
>   dialog opens from the list.

#### D-04-34 — Decision

> - **Decision:** When the user goes from Goal Details to the Contributions List
>   (`/contributions?goalId=…`, D-04-04), the Project filter is already set to that Goal's Project,
>   with the Goal filter on the Goal and the Goal choices narrowed to that Project. The rows and the
>   total do not change (a Goal is in its Project, D-04-06).

#### D-04-36 — item 3

> 3. As D-04-11, the keyboard pass is re-run for the rows the new Project fields change (Add,
>    Edit, Add from Goal Details, the filters from Goal Details) by one ops story,
>    US-04-26-ops, after the last web story.

#### D-04-41 — Decision

> - **Decision:** The Project select of a Contribution dialog lists its Projects in the API Project
>   order (P1→P3, then name; ADR-018), restricted to the Projects it offers (D-04-33); the web does
>   not sort them. Add Contribution opened from the Contributions List starts with the focus on
>   Project, its first field (D-04-05). A chosen Project alone is a changed value: closing by Esc,
>   an outside click or the close control asks Stay on Page / Discard Changes (FR-050, D35).

#### D-04-42 — Decision

> - **Decision:** The Project gets into the filter of D-04-34 through the link: Goal Details links to
>   `/contributions?to=<today>&projectId=<the Goal's Project>&goalId=<the Goal>` (the filter bar's
>   parameter order, no `from`). The list never derives a Project from `goalId` and never rewrites
>   the URL: a URL with `goalId` alone keeps the Project filter on "All" (CON-AC-36).

## Existing code

What the re-run observes (delivered by US-04-23-web 37d8868, US-04-24-web 4d934f2, US-04-25-web
f3db4d6). Spec paths are under `apps/web/src/features/contributions/`.

| What                                                                                                  | Where                                                                                                                                        | Use                                                            |
| ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Add from the list: Project `Select` above Goal, first focus                                           | `components/contribution-form/index.spec.tsx` l. 154 "puts the initial focus on Project, not on Goal…"                                       | CA-1 expected text                                             |
| Add Tab order Close, Project, Goal, Date, Hours, Minutes, Note, Cancel, Add Contribution              | same file l. 326                                                                                                                             | CA-2 expected text                                             |
| Enter on a closed Project/Goal opens the list and never saves                                         | same file l. 288, l. 808                                                                                                                     | CA-4 / CA-5                                                    |
| A Project alone is a change; Cancel and untouched Esc ask nothing                                     | same file l. 842, l. 852; D-04-41                                                                                                            | CA-7                                                           |
| Narrow / fill / clear the Goal                                                                        | same file l. 694, l. 714, l. 732                                                                                                             | CA-4 (D-04-32 items 1–3)                                       |
| More than 8 Projects: search field                                                                    | same file l. 790, l. 798                                                                                                                     | `C` citation (see Q1)                                          |
| Add from Goal Details: read-only Project above Goal, no stop; focus on Hours; Tab Close, Date, Hours… | `components/contribution-form/contribution-form-fixed.spec.tsx` l. 70, l. 115, l. 122, l. 129, l. 148                                        | CA-10 expected text                                            |
| Edit: Project group above Goal, neither a stop; focus on Date; Tab loop                               | `components/contribution-edit-gate/edit-contribution-dialog.spec.tsx` l. 68, l. 83, l. 128, l. 369                                           | CE-1 expected text                                             |
| Goal Details link `?to=<today>&projectId=<P>&goalId=<G>`; `goalId` alone if the Goal read failed      | `utils/goal-contributions-href.ts` (`goalContributionsHref`); `components/goal-contributions/goal-contributions-gate.spec.tsx` l. 90, l. 103 | CG-1 landing                                                   |
| Filter bar: Tab From, To, Project, Goal, Clear; archived Project "(archived)"                         | `components/contribution-filter-gate/contribution-filter-bar.spec.tsx` l. 133, l. 273                                                        | CL-1 / CG-1 landing                                            |
| Dependency contract                                                                                   | `docs/stories/epic-04/US-04-25-web/spec.md` AC-1…AC-5                                                                                        | read whole; the link and filter state that CG-1 and CL observe |
| Runbook                                                                                               | `docs/runbooks/keyboard-verification.md` §1 scopes, §5 CL/CA/CE/CG, "Re-run (US-04-15-ops)", §6 template                                     | the file this story amends                                     |
| Last full pass of these groups                                                                        | `docs/stories/epic-04/US-04-15-ops/implementation.md` → Results (2026-12-11: Chrome 158.0.8127.91, Firefox 161.0, Safari 27.2)               | the kept results this pass sits beside                         |

## Answered by the repository

| #   | Question                                                            | Answer                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Source                                                                                                |
| --- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| R1  | Which rows does the Project change touch?                           | Expected text changes in CA-1 (focus on Project), CA-2 (Tab order gains Project), CA-4 (Project select keys and narrowing), CA-7 (a Project alone is a change), CA-10 (read-only Project, no stop), CA-11 (320 px with the Project field, both entry points) and CE-1 (read-only Project, no stop). CG-1 changes too: Enter on View all now lands with Project and Goal set and Clear filters shown. CL-1, CL-4 and CL-5 stay as written; CL-6 (3) covers Back/Forward on any URL.                                                                                                                                                                                                                                                                                                         | Existing code; D-04-32, D-04-34, D-04-41, D-04-42                                                     |
| R2  | Which Safari-default rows run?                                      | Only smoke rows whose expected text changed: CA-1 and CA-2 (CA-7's smoke half, untouched Esc, is unchanged). Others are `n/a` (Safari-default runs smoke rows only).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | runbook §1 Columns; infra/AGENTS.md → Manual verification                                             |
| R3  | Which rows keep their results?                                      | Every run not re-stated keeps its earlier result, named in the results: the US-04-15-ops results of 2026-12-11 and the older ones listed in runbook §1.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | infra/AGENTS.md "A later pass of a shared checklist…"                                                 |
| R4  | Who records results?                                                | The owner runs the pass and reports in chat. The implementor writes the results into `implementation.md` as an "Owner attestation", asking first for one observation per group (CA, CE, CG, CL, CA-11). A bare "met" fails REVIEW.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | US-04-15-ops `implementation.md` Notes (precedent, owner 2026-12-11); infra/AGENTS.md → Recorded pass |
| R5  | CA-6 in Firefox?                                                    | A Firefox Ctrl+Enter miss is listed under F-6. It goes to EPIC-11, not to a web story.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | D-04-11 hand-off                                                                                      |
| R6  | Does the Project select appear in Edit or in Add from Goal Details? | No: both show a read-only Project group. Only Add from the list has the select.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | D-04-32 items 4–5; spec lines above                                                                   |
| R7  | Which Projects does Add's select offer with the runbook data?       | Only **Alpha**. Beta and Gamma are archived (P-2, P-9). Delta (P-3) and Search-1…7 (P-8) have no Goals. So the select has one option, no search field, and changing the Project (D-04-32 item 3) cannot be observed. See Q1.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | runbook §3; D-04-33                                                                                   |
| R8  | Are the `C` citations of the re-run groups still valid?             | Five of them no longer resolve after the folder moves (US-04-22-web, US-00-27-web). The cited test names still exist at the new paths: CA-5 `contribution-form.spec.tsx` → `components/contribution-form/index.spec.tsx`; CA-12 `add-contribution.spec.tsx` → `components/add-contribution/index.spec.tsx`; CL-12 `contribution-list-error.spec.tsx` → `components/contribution-list-error/index.spec.tsx`, `load-more.spec.tsx` → `apps/web/src/components/ui/load-more/index.spec.tsx`, `restore-contribution.spec.tsx` → `components/restore-contribution/index.spec.tsx`. Seven citations in other groups are stale the same way (`clear-filters-link`, `confirm-dialog`, `create-project-form`, `dropdown-menu`, `priority-field`, `profile-menu`, `unsaved-changes-dialog`). See Q3. | `grep -rlF` of each cited test name, 2026-12-11                                                       |
| R9  | Does a real-browser automation replace this pass?                   | No. ADR-021 is Proposed, not binding, and the manual pass stays.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | backlog → Open questions; Drift                                                                       |
| R10 | Where do the results go?                                            | Into the story's `implementation.md` (header, group lines, Not met, Not run, per runbook §6). The runbook holds steps, marks and expected results only; its "Re-run (US-04-26-ops)" section is the table of rows to run, as for US-04-15-ops.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | runbook l. 4; infra/AGENTS.md → Recorded pass                                                         |

## Questions for the human

### Q1 [verification] — blocking

- **Question:** With the runbook data, Add's Project select offers Alpha alone (R7). Item 2 of
  D-04-32 can be observed (choose G-Active first: Project shows Alpha); items 1 and 3 cannot
  (narrowing to another Project, keeping or clearing the Goal on a Project change). Should the
  pass add a data row for them?
- **Why it matters:** AC-1 asks for the Project select's order and focus. Without a second
  offered Project, CA-4's narrowing half is either `not run` or unproven.
- **Recommended:** add P-14, after P-13: create Goal "G-Search" in Search-1. Add then offers
  Alpha and Search-1 (in that order, D-04-41). CA-4 then does the following by keyboard:
  - choose G-Search first: Project shows Search-1 (item 2 across Projects);
  - choose Search-1 with no Goal, then open Goal: only G-Search is listed (item 1);
  - with G-Search chosen, choose Alpha: the Goal is cleared and Alpha's Goals are listed (item 3).
    Where the focus is afterwards is not stated by the sources; SPECIFICATION takes it from the
    built behaviour (`contribution-form/index.spec.tsx` l. 732) or leaves it out of the row.

  Kept GL/GP results stay valid, since they were recorded before the row. A later full pass
  starts from the new data. The >8 search field of the Project select stays `C`, cited by
  `contribution-form/index.spec.tsx` "shows the default search field above 8 Projects and none at
  8 or fewer (AC-6)", because nine offered Projects are not worth the setup.

### Q2 [scope] — blocking

- **Question:** Should the changed rows be amended in place, or should new rows be added?
- **Why it matters:** The answer fixes the runbook diff, the re-run table and the results lines.
- **Recommended:** amend in place the R1 rows CA-1, CA-2, CA-4, CA-7, CA-10, CA-11, CE-1 and
  CG-1, plus CA-6 ("from a field" now includes Project). Add one row, CL-13, for the arrival from
  Goal Details:
  - from G-Active's View all, Tab from the title: Add Contribution, From, To, Project (Alpha),
    Goal (G-Active), Clear filters;
  - the Goal list offers Alpha's Goals only;
  - from G-Gamma, the Project shows "Gamma (archived)";
  - Back, Forward and Cmd+R keep that state (CON-AC-37).

  Add a "Re-run (US-04-26-ops)" table with those rows. Its columns are Chrome, Firefox and
  Safari-on run; Safari-default runs CA-1 and CA-2 smoke, others `n/a`. Also add a §1 scope
  paragraph and a §6 results-template paragraph, as US-04-15-ops did.

### Q3 [scope] — non-blocking

- **Question:** Should the stale `C` citations be re-pointed (R8)? If so, only the five in CL/CA,
  or all twelve?
- **Why it matters:** The marks rule says a `C` row cites its spec. A citation that no longer
  resolves weakens the `n/a` of the other columns.
- **Recommended:** re-point the five in CL-12, CA-5 and CA-12. These are groups this pass
  touches, and US-00-31-web did the same for GF-3. The seven in other groups are left untouched
  (no row of theirs runs). The owner may widen this to all twelve, since it is a path-only edit.

### Q4 [verification] — non-blocking

- **Question:** The story Notes say the folder moves (US-00-27…32-web, US-04-22-web) are "covered
  by the same pass". Does that add rows beyond the Project-field rows?
- **Why it matters:** Covering the moves fully would mean a full checklist pass, which is out of
  AC-1's scope.
- **Recommended:** no extra rows. The moves changed no expected text, and their specs stayed
  green. The re-run rows exercise the moved Contributions, `ui` and layout components on the
  final build. The results header names the build commit.

## Needs an ADR

None.

## Drift

- Epic §6 Create/Edit dialog, CF-01, CF-02, design README → EPIC-04 (Form dialog, From Goal
  Details) and mockups 06, 07 and 10 do not draw the Project select, the read-only Project or the
  preset filter. D-04-32, D-04-34 and D-04-42 (owner, 2026-12-11) stand in for them (backlog →
  Open questions). The expected texts follow the decisions.
- D-04-34 names the link as `/contributions?goalId=…`, and D-04-42 refines it to
  `?to=<today>&projectId=…&goalId=…`. The later owner decision wins.
- ADR-021 (real-browser checks) is Proposed. It does not bind, and the manual pass stays.
