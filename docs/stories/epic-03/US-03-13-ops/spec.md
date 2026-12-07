---
artifact_type: specification
story: US-03-13-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-04T15:10:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-03/US-03-13-ops/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-13-ops/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-13-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-12-web/spec.md, version: 3 }
---

# US-03-13-ops — Verify the Goal screens by keyboard

## Summary

`docs/runbooks/keyboard-verification.md` gains the Goal screens: data rows, a convention, four Goal groups (GF, GL, GD, GP), a re-run list and a longer results template. The owner runs the pass before `REVIEW` in Chrome, Firefox, Safari-on and Safari-default (smoke rows) and records results by exception (D-03-09). No app code; a `not met` becomes a web story (AC-4).

## Acceptance criteria

- **AC-1** Given the runbook, then it holds the Goal groups and a re-run of M-4, M-5, M-9, D-7c, V-1, V-2 (other rows keep the US-00-18-ops results, C1); Chrome, Firefox and Safari-on run every row, Safari-default only the smoke rows; the results template has a header (date, role, exact versions, dev-tools Tab stop) and a line per group and column. _(NFR-005, D39, D-03-09, D-03-01 item 6, C1)_
- **AC-2** Given Create Goal (plain and from a Project) and Edit Goal, then rows record Tab order, Enter per field (Deadline → Submit, D37), Ctrl+Enter and Cmd+Enter, and per form Shift+Tab, Cmd+R / Cmd+W, the sticky header and one Unsaved Changes row; a Firefox Ctrl+Enter miss is `not met` listed under F-6. _(FR-051, FR-050, NFR-005, C2, C5)_
- **AC-3** Given the Goals List with its filters, Goal Details in every state with the Archive and Mark as Completed dialogs, Restore and Reopen, and the Goals section of Project Details, then rows record the table, dialog and focus rules; the arrow keys on a closed filter select are recorded on macOS and Windows is a `not run` line with the reason. _(NFR-005, README Tables / Dialogs, GOAL-AC-43, C3, US-03-05-web A1)_
- **AC-4** Given a `not met`, then the results name the defect and owning layer on the Not met list; it is routed to a web story by backlog amend, not fixed here. _(infra/AGENTS.md → Manual verification, D-03-02)_
- **AC-5** Given the data and conventions, then the runbook has P rows for every Goal state the groups need (the 100% Goal by the owner's local `UPDATE`), run before the parent is archived, and §4 gains "reach the page by keyboard; never click the page before a Tab row". _(R14, R15, C4)_

## Out of scope

- Fixing any `not met`; the F-6 rule decision; re-running T-1 (stays as recorded, C4) and every other EPIC-02 row; group T (the Goals count in the Projects List is text, A1).
- A Windows run (`not run`, C3); automated browser tests (D-03-01 item 6, EPIC-11); "no ring on a mouse click" and forced colors (D-03-13).
- A 320 px checklist of its own: an overflow seen along the way is `not met` with page, width, column (R17).
- `409` refusals (D-03-28, D-03-30): need a second tab, proved by `goal-state-actions.spec.tsx`; no row.
- The Overdue badge: text, no Tab stop (R6); checked only inside GD-1.
- FR-019 / FR-020 / FR-049 behaviour beyond focus and "no toast" (the rows' expected texts); Archive and Complete consequence lists.

## Design — ops

### Scope

- `docs/runbooks/keyboard-verification.md` (owner's Mac, local dev): §1 Purpose and columns; header "Rules:" line adds FR-019, FR-020, FR-049, D-03-26; §3 P-3..P-7; §4 convention and names; §5 groups GF, GL, GD, GP and the re-run list; §6 template.
- `docs/stories/epic-03/US-03-13-ops/implementation.md` (IMPLEMENTATION): the empty results template; the owner fills it before `REVIEW`.
- Nothing else; no app code (infra/AGENTS.md → Scope). Marks follow §1: `C` cites a spec under `apps/web/src/features/goals/components/`; a row whose spec does not exist is `B`.

### Columns and smoke rows (§1)

- Chrome, Firefox, Safari-on: every row (a `C` row in Chrome at least, `n/a` elsewhere with the reason). Safari-default: Option+Tab smoke rows only (D-03-09 (2)).
- Smoke rows: T-1, V-1, M-10, F-1, D-2, D-3 plus GL-1 (link), GD-1 (button), GF-1 (Create Goal Tab order), GD-6 (dialog loop), GD-7 (Escape returns). Of the re-run rows only V-1 runs in Safari-default; M-4, M-5, M-9, D-7c, V-2 are `n/a` there.
- Purpose adds the Goal screens; "US-03-13-ops adds Goal sections to it" becomes past tense.

### Data (§3; made once, before archiving the parent; all browsers reuse it)

All carry `B`; a failed P row makes the rows that depend on it `not run`.

- **P-3** Create Projects "Gamma" (P3) and "Delta" (P2, stays without Goals). On Alpha's Project Details create Goals "G-Active" and "G-Full" with Create Goal. Expected: both Active under Alpha.
- **P-4** Owner only, on the local dev DB (`pnpm db:psql`; never an agent, never another DB): `SELECT id FROM app.goals WHERE name = 'G-Full';` then `UPDATE app.goals SET progress = 100 WHERE id = '<id>';`. Expected: G-Full shows 100%; the id is not recorded (R15).
- **P-5** Create Goal "G-Archived" in Alpha; Archive it. Expected: listed under Archived.
- **P-6** Create "G-Gamma" and "G-Both" in Gamma; Archive G-Both. Expected: one Active, one Archived Goal.
- **P-7** Archive Project Gamma. Expected: G-Gamma is Active under an archived Project; G-Both has both archived (R14).
- State-changing GD rows end in the starting state (Archive then Restore; Complete then Reopen; Restore G-Archived then Archive it again) so the next browser starts equal.

### Conventions (§4)

- For every group (C4): reach the page by keyboard (Enter on a link, or load the URL and Tab from the address bar); never click the page before a Tab row.
- Control names (en): Create Goal, Edit Goal, Save, Cancel, Archive, Mark as Completed, Reopen Goal, Restore Goal, Clear filters, "Go to the project", Stay on Page, Discard Changes.
- Visible focus is the existing D-03-13 text; the `field-focus` border applies to Name, Description, Deadline and the three selects (R16). Sticky-header rows use a window about 500 px high; width 1280 unless a row says otherwise.

### Rows (§5)

Row format as the existing groups (ID, mark, width, action, expected). Expected texts are binding; the implementor words the cells and writes tables per the runbook style. "(F)" = run for Create Goal (plain), Create Goal from Alpha's Project Details, and Edit Goal.

**GF — Create / Edit Goal (F)**

- **GF-1** B. Tab order: Create Name, Project, Priority (one stop), Description, Deadline, Cancel, Create Goal; Edit has no Project stop (text) and no Progress (R6); Deadline's date parts each recorded, between Description and Cancel (R5); from a Project the Project is preselected and changeable.
- **GF-2** B. Visible focus: ring on Priority card and buttons; field border on Name, Description, Deadline, Project select (R16).
- **GF-3** C. Enter in Name moves to the next field (Create: Project; Edit: Priority); Shift+Enter, Alt+Enter too; not submitted (FR-051; `create-goal-form.spec.tsx`, `edit-goal-form.spec.tsx`).
- **GF-4** C. Enter in the Priority group moves to Description; arrows choose inside it (`goal-fields.spec.tsx`, form specs).
- **GF-5** C. Enter in Description is a new line; not submitted (form specs).
- **GF-6** B. Enter in Deadline (last single-line field) moves the focus to Submit, no submit (D37, R3); Enter on Submit submits once.
- **GF-7** B. Create only (Edit `n/a`: no select). Enter in the Project select: record in words what the browser does; the app moves no focus and does not submit; browser behaviour is never `not met` (R4).
- **GF-8** B. Ctrl+Enter, then Cmd+Enter (two runs) with valid values from a field: each submits once. A Firefox Ctrl+Enter miss is `not met` listed under F-6, no new story (C2).
- **GF-9** B. Hold Enter on Submit: one submit (key repeat, FR-051).
- **GF-10** B. Cancel on a changed form leaves without a dialog; target (D-03-26): Create → Goals List; from a Project → that Project; Edit from a list row → the Goals List in its filters, back link "Goals"; Edit from Details → Details.
- **GF-11** B. Changed form: Tab to the last control, Shift+Tab to the first: the exact reverse of GF-1 (C5).
- **GF-12** B. Changed form: Cmd+R, then after Stay Cmd+W: the browser's own confirmation, no Unsaved Changes dialog (FR-050); an unchanged form: none.
- **GF-13** B. About 500 px high, page scrolled: every focused control fully visible, never under the sticky header (09a, WCAG 2.4.11).
- **GF-14** B. Changed form, leave by a sidebar link: Unsaved Changes with only Stay on Page and Discard Changes; focus on Stay on Page; Tab loops; Escape closes, edits kept, focus on the link (FR-050).
- **GF-15** C. Other exits (Back, language toggle, Log out), Discard Changes, an unchanged form leaving silently (`create-goal-form.spec.tsx`, `edit-goal-form.spec.tsx`, `unsaved-changes-dialog.spec.tsx`).

**GL — Goals List**

- **GL-1** B. Tab from the title: Create Goal, the view pills, Status, Project, Priority selects, Clear filters (only with a filter in the URL), then per row Name link, View, Edit in visual order; visible focus; no Edit on an archived Goal or a Goal of an archived Project.
- **GL-2** B. Accessibility panel: the table has a name, `th scope="col"` headers and the Goal name as row header; no panel: `not run` with the reason; Safari: say whether it shows the semantics.
- **GL-3** B. Enter on a pill: URL and list change, focus stays on the pill, no full reload (C7, R10).
- **GL-4** B. Each select opened and chosen by keyboard: the filter changes, focus stays on the select, field border visible (R10).
- **GL-5** B. Arrow keys on a closed select, per browser: record in words whether the list opens or the filter changes per step; focus stays on the select; only a lost focus is `not met` (C3).
- **GL-6** B. Enter on Clear filters (it removes itself): record the landing in words; no expected look, never `not met` (R11).
- **GL-7** B. Only links and actions are Tab stops; Enter or Space on cell text and arrow keys do nothing (README Tables).
- **GL-8** C. Enter on a Name link opens Goal Details, on Edit opens Edit Goal (`goal-table.spec.tsx`).
- **GL-9** B. Archived view: as GL-1; Restore and Reopen are not row actions.
- **GL-10** B. About 500 px high: Tab down and Shift+Tab up, never under the sticky header.

**GD — Goal Details (Goals of P-3..P-7)**

- **GD-1** B. G-Active: Edit, Archive in visual order, visible focus, Enter activates; the Overdue badge (when shown) and the Project text are not Tab stops (R6).
- **GD-2** B. G-Full: Mark as Completed (primary), Edit, Archive.
- **GD-3** B. A Completed Goal (after GD-8): Reopen Goal, Edit, Archive.
- **GD-4** B. G-Archived: Restore Goal only.
- **GD-5** C. Enter on Archive and on Mark as Completed opens the dialog with focus on Cancel (`archive-goal-dialog.spec.tsx`, `complete-goal-dialog.spec.tsx`).
- **GD-6** B. In each dialog Tab and Shift+Tab repeatedly: focus loops inside; the page behind is unreachable (D-03-08 (2)).
- **GD-7** C. Escape and Cancel: dialog closes, focus on its trigger, Goal unchanged (GOAL-AC-43; the two dialog specs, `goal-state-actions.spec.tsx`).
- **GD-8** B. Confirm Archive, then Mark as Completed (return the state): the trigger is gone, focus on the page title (`h1`); record in words what the title shows; never `not met`; no toast (FR-049).
- **GD-9** B. Enter on Reopen Goal and on Restore Goal: runs at once, no dialog, no toast; focus stays on the busy button, then moves to the page title after the re-read; record the landing in words (R8).
- **GD-10** B. G-Gamma: banner names the Project; "Go to the project" is a Tab stop with visible focus, Enter opens the Project; no actions.
- **GD-11** B. G-Both: Restore Goal visible and disabled, still a Tab stop with visible focus; Enter and Space change nothing (R9).
- **GD-12** B. About 500 px high: Tab through the page, never under the sticky header.

**GP — Goals section of Project Details**

- **GP-1** B. Alpha: after the page actions Tab reaches Create Goal (`outline`), then each Goal Name link in the order of the Goals List, archived Goals included; no row actions or filters.
- **GP-2** B. Delta: the empty block has a primary Create Goal; Enter opens Create Goal with Delta preselected and changeable; Cancel returns to Delta.
- **GP-3** B. Gamma (archived): Name links only, no Create Goal.
- **GP-4** B. About 500 px high, Alpha: Tab through the page with the Goals section, never under the sticky header.

**Re-run (C1).** M-4, M-5, M-9, D-7c, V-1, V-2 keep their expected texts; V-1 and V-2 gain "the Goals section's controls follow the page actions (GP-1)".

### Results template (§6)

- Header (D-03-09 (3)): check date, role `owner`, exact versions of Chrome, Firefox, Safari, dev-tools Tab stop yes / no.
- One line per group (GF, GL, GD, GP, Re-run) and column with the result and what was observed in words, including the GF-1 date parts, GF-7, GL-2, GL-5, GL-6, GD-8, GD-9 landings. The Re-run line sits beside the unchanged 2026-12-02 results of US-00-18-ops. Safari-default has lines for GF, GL, GD and the V-1 re-run.
- Not met list: ID, row, column, page and width, defect, owning layer. Not run list: ID, row, column, reason, who can run it; it carries "GL-5 on Windows: not run, the pass runs on macOS (AC-1); anyone with a Windows machine can run it" (US-03-05-web A1).
- No screenshot, credential, hostname or UUID (R19).

### Configuration

No variable or secret. P-4 uses the local Compose database through `pnpm db:psql`.

### Failure

A failed row is `not met` and routed by AC-4; the pass goes on. A wholly `not run` browser is invalid. P rows are idempotent by name; state-changing rows return the state. A wrong expected text in the runbook is recorded as found and fixed by a later ops amend. Rollback: revert the runbook commit; results live in `implementation.md`.

### Verification

- **AC-1, AC-2, AC-3:** every ID of this spec exists in the runbook with ID, mark, width, action, expected (infra/AGENTS.md → Runbooks; `grep -c` per group); §1 names the smoke rows. Manual check (a row in plan matrix and `tests.md`, `not met` until run): the owner runs the pass; evidence is the group lines in `implementation.md`, incl. GL-5 per browser and the Windows `not run` line.
- **AC-4:** the template has the Not met list with defect and owning layer; REVIEW checks each `not met` is routed.
- **AC-5:** P-3..P-7 and the §4 convention exist; `test -f` for each cited `C` spec; `pnpm exec prettier --check docs/runbooks/keyboard-verification.md` passes.
- The pass without recorded results is `not met` (no evidence).

### Security

No permission, secret or log change. The only database write is P-4: the owner, local dev DB, never an agent. Evidence holds no credential, email, session value, hostname or Goal / Project UUID (root §7).

## Open points

- At `HUMAN_ACCEPTANCE` promote to `infra/AGENTS.md` → Manual verification: the §4 convention (C4) and "a pass re-runs the rows a later fix changed" (C1) (R18).
- If `UPDATE ... progress` alone does not show 100%, the implementor adjusts P-4 from `schema.prisma` without touching app code.
- The planner confirms each cited spec path with `test -f` (`features/goals/components/`).
