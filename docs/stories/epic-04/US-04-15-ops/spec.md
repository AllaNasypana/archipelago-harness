---
artifact_type: specification
story: US-04-15-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-11T09:33:30Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-04/US-04-15-ops/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-15-ops/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-15-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-14-web/spec.md, version: 3 }
feedback:
  - { at: 2026-12-11T09:32:45Z, from: SPEC_REVIEW, key: changes_required }
---

# US-04-15-ops — Verify the Contributions screens by keyboard

## Summary

The keyboard runbook gains five Contributions groups, their P rows and re-runs of the Goal rows
EPIC-04 changed; the owner records the pass in `implementation.md` before `REVIEW`; nothing is fixed.

## Acceptance criteria

- **AC-1** Given the runbook, then groups CL, CA, CE, CX and CG hold the rows of "New rows", each
  with mark, width, action and expected result; `C` rows cite their specs. _(NFR-005, FR-049,
  FR-050, FR-051, D-04-05, D-04-09, D-04-15, C1, C5)_
- **AC-2** Given the rows changed since the last pass, then GL-6, GF-1, GF-2, GF-6, GF-11, GF-13,
  GD-1 to GD-4, GD-10, GD-11 and GD-12 state "Re-run row texts"; the drift phrases of K-1
  are gone. _(D-03-48, D-03-50, D-04-18,
  D-04-11, C1)_
- **AC-3** Given the pass, then the owner runs the new groups and "Re-run (US-04-15-ops)" in
  Chrome, Firefox, Safari-on, and in Safari-default (Option+Tab) the smoke rows CL-1, CA-1 to CA-3,
  CA-7 and the GF-1, GD-1 smoke re-runs; results by exception with exact browser versions; every other row keeps its earlier result, named.
  _(NFR-005 D39, D-03-09, infra/AGENTS.md → Recorded pass, C3)_
- **AC-4** Given a `not met`, then it names the defect and its owning layer on its own line and
  becomes a story by a backlog amend. _(D-03-02, D-04-11)_
- **AC-5** Given CA-11, then Add Contribution opened from the list and from Goal Details at
  320 px is recorded fully usable (every control by Tab, the entry saves) with no horizontal page
  scroll. _(NFR-006 D33, epic mobile release gate, C4)_
- **AC-6** Given §3, then P-9 to P-13 make the Contributions data in the UI and P-13 holds the one
  owner-only SQL step for a finalized week on the local dev database; every browser starts from
  the same data. _(D-04-10, C2)_

## Out of scope

- Fixing a `not met`; any change to `apps/*`, `packages/*`, CI (infra/AGENTS.md → Scope).
- `uk` runs and screen-reader checks (US-04-10-web M2, US-04-19-web M3) (C4, C5).
- 320 px runs but CA-11 (US-04-14-web Restore wrap, US-04-19-web M1, US-04-13-web M1, US-04-21-web
  M1, US-00-25-web M-2, `uk` too): not rows (C4); an overflow seen is listed (§1).
- Forced server states (stale `409`, locked, `project_archived`, save failure, Try again): `C` rows (C5).
- Context quotes all met: NFR-005/D39 (every group), NFR-006/D33, mobile gate (CA-11), FR-050/D35
  (CA-7, CA-8, CE-3), FR-051/D37 (CA-5, CA-6), FR-049 (CA-9, CL-8, CX-2), CON-AC-37/38 (CL-6),
  D-04-15/D-03-48 (CL-6, GL-6), D-03-50/D-04-18 (CA-4, CL-4, GF), D-04-05 (CA-1, CA-10, CE-1),
  D-04-09 (CL-10), D-04-10 (P-13), D-03-09/D-03-13 (§1 kept), README items (rows).

### Hand-off map (web manual → rows)

US-00-24-web → CL-6, GL-6; US-00-25-web M-1 → GF re-run; US-04-04-web M-1 → CA-7, CA-8, CA-11;
US-04-08-web M-1 → CX-1; US-04-09-web M2 → CL-4 to CL-6; US-04-11-web M1 → CG-1, CG-4;
US-04-12-web → CA-10, CA-11; US-04-13-web M1 → CE-1 to CE-4; US-04-14-web → CL-8;
US-04-19-web M2 → CL-10; US-04-21-web M1 → GF-6.

## Design — ops

### Scope

- `docs/runbooks/keyboard-verification.md` (R), formatted with prettier; `implementation.md`:
  empty results template, the owner's results before `REVIEW` (D-03-09 (1)). No other file.

### Steps (runbook edits, in order)

1. **Header:** rules line adds FR-050 D35, D-03-48, D-03-50, D-04-05, D-04-09, D-04-10, D-04-15,
   D-04-18; line 5 names the US-04-15-ops pass.
2. **§1:** purpose names the Contributions screens. New paragraph "Scope of the US-04-15-ops pass": the groups CL, CA, CE, CX, CG and table "Re-run
   (US-04-15-ops)"; every other row keeps the 2026-12-07 results of US-03-19-ops / US-03-15-ops,
   2026-12-04 of US-03-13-ops, 2026-12-02 of US-00-18-ops. Columns: "the sixteen smoke rows", the
   list gains CL-1 (link), CA-1 (button), CA-2 (form Tab order), CA-3 (dialog loop), CA-7 (Esc
   return). "If it differs": failed setup "S-1, P-1, P-3 to
   P-13".
3. **§3:** P-3 drops "(with a past Deadline, if the form accepts one)"; text after the table: on a
   reused account a stored past Deadline of G-Active stays; else GD-1's Overdue part is `not run`
   (D-04-18). Add P-9 to P-13 ("P rows"). End-state paragraph adds: Restore rows of CL-8 end with
   the Archive in P-9 order; CA submits are 1 minute on G-Active and change no kept result; CX-2
   deletes the entry CE-2 moved.
4. **§4:** Visible focus adds: the DatePicker trigger, Hours and Minutes show the field border, no
   ring; Note as Description; in an open calendar the panel controls show the ring, the focused
   day a visible cue. Control names add the en names the new rows use. "No Goal row runs at
   320 px" becomes "Of the Goal and Contributions rows only CA-11 runs at 320 px".
5. **§5:** GF section note adds "The US-04-15-ops pass names its submits `Date-<browser>-<n>`, in
   Alpha only (ADR-015); its Edit runs never save a Deadline change". Rewrite the "Re-run row texts" rows. Add groups CL, CA, CE, CX, CG after
   GP; then "Re-run (US-04-15-ops)" after "Re-run (US-03-19-ops)".
6. **§6** per "Results template".

### P rows (mark `B`, width `-`; W1, W2, W3 = three past weeks, none finalized before P-13)

- **P-9** Restore Project Gamma, then G-Both and G-Archived; add a Contribution in W2 to each of
  G-Archived, G-Gamma, G-Both; Archive G-Archived and G-Both, then Gamma. Expected: in W2 the rows
  show "Goal archived", "Project archived", "Goal and project archived"; P-7's state again.
- **P-10** 26 Contributions of 1 minute on G-Active in W1. Expected: From/To = W1 shows 25 rows and
  Load More.
- **P-11** One 24 h Contribution on a W1 day with a P-10 entry. Expected: the Add dialog shows the over-24 h warning
  when that day is chosen.
- **P-12** One Contribution on G-Active in W2. Expected: listed in W2 (cross-week target of CE-2).
- **P-13** One Contribution on G-Active in W3 with Note "Finalized-row"; then owner only, on the
  local dev database (`pnpm db:psql`; never an agent, never another database): set `finalized_at`
  to now on the `app.weeks` row of W3's Monday in that workspace. Expected: in W3 the row shows "Finalized" and no actions; the id is not
  recorded.

A failed P row makes its rows `not run`: CL-8 (P-9), CL-7 (P-10), CA-4 warning (P-11), CE-2
(P-12), CL-9 (P-13).

### New rows (1280 px unless named; reach each page by keyboard, §4)

**CL — Contributions List** (sidebar link "Contributions")

- **CL-1** B: Tab from the title: Add Contribution, From, To, Project, Goal, Clear filters (with a
  filter), the saved line's Show that week and Close (when shown), per row the Goal link, Restore
  (restricted row), Edit, Delete, then Load More; visible focus; Enter on a Goal link opens Goal
  Details. Smoke: Option+Tab reaches a row Goal link.
- **CL-2** B: as GL-2, Goal the row header.
- **CL-3** B: as GL-7.
- **CL-4** B: From, To: one Tab stop each (field border, no ring); Enter, Space, Arrow Down open the
  calendar and never submit or move on; panel order Previous month, Month, Year, Next month, grid,
  no Clear; Tab stays in the panel; arrows by day and week, Page Up / Down by month; days after
  today dimmed, not choosable; Enter chooses: the URL and the list change once, focus on the field;
  Esc: no change, focus on the field (R11, README Dates).
- **CL-5** B: Project and Goal: as GL-4 and GL-5 on each; Project shows the search field (as GL-11
  steps (1) to (4) with "Alpha"); Goal lists the selected Project's Goals, archived ones "(archived)".
- **CL-6** B: (1) Project = Alpha, Enter on Clear filters; (2) Project = Delta ("No contributions
  match these filters"), Enter on the block's Clear filters; (3) browser Back, Forward, Cmd+R. Expected: (1),
  (2) filters removed, Clear gone, focus on From; (3) each shows its URL's filters, the focus never
  moves to From (CON-AC-37, CON-AC-38, D-04-15).
- **CL-7** B: From/To = W1; Tab to Load More, Enter. Busy label kept, focus stays; after the last
  page the focus is on the first new row's Goal link (D-03-44).
- **CL-8** B: From/To = W2. Tab reaches the Goal link, then Restore. Enter on Restore Goal
  (G-Archived), Space on Restore Project (G-Gamma), Enter on Restore Goal (G-Both, now "Goal
  archived"). Expected per R13: at once, no dialog, no toast, busy button keeps focus, then the
  page title; the row gains Edit and Delete. G-Both's row before: Restore Project only.
- **CL-9** B: From/To = W3: "Finalized", no Restore, Edit, Delete; Tab moves on from its Goal link.
- **CL-10** B: From/To = W1, then CA-9: the saved line under the filters; Tab to Show that week,
  Enter: the line goes, focus on From; repeat CA-9, Close: focus on Add Contribution (R14).
- **CL-11** B, ~500 px high window: as GL-10.
- **CL-12** C: load and Load More failures, Restore failure, Clear with no bar (`contribution-list-error.spec.tsx`, `load-more.spec.tsx`,
  `restore-contribution.spec.tsx`, `contribution-clear-focus.spec.tsx`).

**CA — Add Contribution** (from the list unless named)

- **CA-1** B: Enter on Add Contribution: the dialog opens, focus on Goal (R12). Smoke.
- **CA-2** B: Tab through: Close, Goal, Date, Hours, Minutes, Note, Cancel, Add Contribution, one
  stop each; visible focus. Smoke.
- **CA-3** B: Tab and Shift+Tab repeatedly: the focus loops inside; the page behind is unreachable.
  Smoke.
- **CA-4** B: Goal: as GF-7 (1), (2) and its search field as GF-16 (1), (2) (when more than 8 Goals);
  Date: as CL-4 but the panel has no Clear and Enter keeps the dialog open; with 0 h 1 min entered,
  choosing P-11's day shows the over-24 h warning, not a Tab stop; leave by Cancel.
- **CA-5** C: Enter in Hours, Minutes moves on; Enter in Note adds a line; never submits; the D37
  half is `n/a` as F-7 (Note last, R8) (`contribution-form.spec.tsx`).
- **CA-6** B: Ctrl+Enter, then Cmd+Enter (two runs) from a field; hold Enter on Add Contribution:
  each submits once; a Firefox Ctrl+Enter miss is listed under F-6.
- **CA-7** B: untouched, Esc: closed, focus on Add Contribution (smoke). Changed: Esc, the close
  control: Unsaved Changes, focus on Stay on Page; Stay or Esc: back in the form, values kept;
  Discard Changes: closed, focus on Add Contribution; Cancel: closed, no question (FR-050, D35).
- **CA-8** B: changed: leave by a sidebar link, then browser Back: Unsaved Changes; Discard
  completes the leave; Cmd+R, then Cmd+W: the browser's own confirmation.
- **CA-9** B: valid values, Enter on Add Contribution: closed, no toast, focus on Add Contribution.
- **CA-10** B: G-Active's Goal Details: Tab to Add Contribution (`outline`, section heading),
  Enter: focus on Hours; Goal is text, not a stop; Tab: Close, Date, Hours, Minutes, Note, Cancel,
  Add Contribution; loop; Esc untouched: focus back on it; a save: closed, focus on it.
- **CA-11** B, 320 px: Add from the list and from G-Active's Goal Details: the dialog fills the
  width with a 16 px margin and scrolls inside; every control by Tab; the entry saves; no
  horizontal page scroll.
- **CA-12** C: save failure, Goal no longer available (`add-contribution.spec.tsx`,
  `goal-contribution-dialog.spec.tsx`).

**CE — Edit Contribution**

- **CE-1** B: Enter on a row's `Edit: …`: "Edit Contribution", focus on Date; Goal is text, not a
  stop; Tab: Close, Date, Hours, Minutes, Note, Cancel, Save Changes; loop; Esc untouched: focus on
  that Edit.
- **CE-2** B: the list in its default week, the CA-9 entry: choose a W2 day by keyboard: the cross-week line names both weeks, not
  a stop; Save Changes: closed, no toast; the row left the week: focus on the page title.
- **CE-3** B: changed, Esc: as CA-7.
- **CE-4** C: stale and locked saves (`edit-contribution-states.spec.tsx`).

**CX — Delete Contribution**

- **CX-1** B: Enter on a row's `Delete: …`: confirmation, focus on Cancel; loop; Esc, then Cancel:
  closed, focus on that Delete.
- **CX-2** B: From/To = W2, the CE-2 entry: Delete: the row is gone, no toast, focus on the page
  title.
- **CX-3** C: failure, stale, locked (`delete-contribution-states.spec.tsx`).

**CG — Contributions section of Goal Details**

- **CG-1** B: G-Active: after the page actions, Add Contribution, then View all in Contributions;
  visible focus; Enter on View all: the list with the Goal filter on G-Active.
- **CG-2** B: Completed Goal (GD-3, G-Full, no Contribution): no Add Contribution; the muted line
  and the empty block take no focus; the section has no Tab stop.
- **CG-3** B: G-Archived, G-Gamma, G-Both: no Add Contribution; View all only.
- **CG-4** C: Try again on a section error (`goal-contributions-view.spec.tsx`).

### Re-run row texts

- **GL-6** Enter on Clear filters of the bar, then of the "No goals match these filters" block:
  it removes itself and the focus is on the Status select; another landing is `not met`. With no bar ("No goals yet") the page title; unreachable here: covered by
  `use-filter-focus.spec.tsx`, `clear-filters-link.spec.tsx`.
- **GF-1** "record each Deadline date part" → "Deadline (one Tab stop, a button with the field
  border and no ring), between Description and Cancel" (R7). Other text verbatim.
- **GF-2** Deadline: field border, no ring; Enter opens the calendar: visible focus per §4.
- **GF-6** Action: Enter on Deadline; a day, Enter; Ctrl+Enter on Deadline (Create only); on Edit
  leave by Cancel, no Edit run changes the Deadline. Expected per R8, R10: the calendar opens on
  the chosen day if today or later, else on today with the focus on today; never moves on or submits; days before today
  dimmed, not choosable on Create and on a changed Edit (today or later, D-04-18); a stored past
  Deadline stays shown on Edit, filled and dimmed, not choosable again (pattern 10a `min`); Clear removes it; Enter on a day chooses and closes, focus on
  Deadline; Ctrl+Enter submits once. The D37 half is `n/a` as F-7.
- **GF-11, GF-13** text unchanged; re-run (they follow GF-1, R9).
- **GD-1 to GD-4, GD-10, GD-11, GD-12** append "then the Contributions section's controls
  (CG-1 / CG-3)", GD-2 "Add Contribution, the empty block", GD-3 "then no Contributions section Tab stop (CG-2)"; GD-10, GD-11: P-9 gives their sections View all (C1).

### Re-run (US-04-15-ops)

Chrome / Firefox / Safari-on / Safari-default:

- GL-6; GF-2, GF-6, GF-11, GF-13 (Create, from a Project, Edit): run / run / run / `n/a`.
- GF-1 (three runs): run / run / run / GF-1 smoke (Option+Tab).
- GD-1 to GD-4, GD-10 to GD-12: run / run / run / GD-1 smoke.
- CL, CA, CE, CX, CG: `B` rows run / run / run; `C` rows run / `n/a` / `n/a`; Safari-default runs
  CL-1, CA-1, CA-2, CA-3, CA-7 only.

`n/a`: `C` rows D-03-09 (6); Safari-default D-03-09 (2).

### Configuration

None (P-13: §3 P rows).

### Results template (§6, edited)

- **Item 2:** group list adds CL, CA, CE, CX, CG; landings asked for add CL-6, CL-7, CL-8, CL-10,
  CE-2, CX-2, GL-6; "GF-1 (date parts)" → "GF-1 (Deadline stop)". New US-04-15-ops paragraph: lines
  per column for CL, CA, CE, CX, CG, GF, GL, GD; Safari-default lines for CL-1, CA-1 to CA-3,
  CA-7, GF-1, GD-1; a CA-11 line per column for both entry points (usable
  yes / no, horizontal scroll yes / no); beside the kept results of step 2.
- **Item 5:** its 320 px sentence as in §4.

### Failure

- A row `not met`: AC-4. A wholly `not run` browser is
  invalid (§1). A wrong edit: the orchestrator reverts the story commit.

### Verification

R = the runbook; "row X" = `grep "^| X " R`. K-1, K-2, K-4 to K-6 fail at 6396b30.

- **K-1** (AC-2) in R: "never \`not met\`" 0, "date part" 0, "if the form accepts one" 0.
- **K-2** (AC-2) row GL-6 holds "Status select"; GF-1 "one Tab stop, a button"; GF-6 "opens the
  calendar", "today or later", "focus on today"; rows GD-1 to GD-4, GD-10 to GD-12 each "Contributions section".
- **K-3** (AC-2) rows GF-3 to GF-5, GF-7 to GF-10, GF-12, GF-14 to GF-16, GL-1 to GL-5, GL-7 to
  GL-11, GD-5 to GD-9 equal `git show 6396b30:R` with spaces squeezed (`tr -s ' '`).
- **K-4** (AC-1) `grep -cE "^\| (CL|CA|CE|CX|CG)-[0-9]+ +\| [BC] " R` = 35 (CL 12, CA 12, CE 4, CX 3,
  CG 4); every `C` row holds ".spec.tsx".
- **K-5** (AC-3) R holds "Scope of the US-04-15-ops pass", "Re-run (US-04-15-ops)", "sixteen smoke
  rows", "Date-<browser>", "P-3 to P-13".
- **K-6** (AC-5, AC-6) row CA-11 holds "320" and "horizontal page scroll"; R holds "only CA-11 runs
  at 320 px"; rows P-9 to P-13 carry `B`; P-13 holds "pnpm db:psql", "finalized_at", "never
  an agent".
- **K-7** `prettier --check R` passes; **K-8** `git diff --stat`: only R, story files.
- **M-1** (AC-1, AC-3) group lines per column with observations, versions; smoke lines; kept results named.
- **M-2** (AC-4) every `not met` has defect and layer on its own line.
- **M-3** (AC-5) the CA-11 lines for both entry points. M-1 to M-3: `not met` until the owner's results.

### Security

No permission, secret, CI or production change; P-13 owner-only, local. Records: "test account",
no email, hostname, session value or UUID. No §7 / §9 review.

## Open points

- PLANNING names the case of every cited spec a `C` row relies on (none → `B`) and writes P-13's
  SQL as P-4.

## Feedback addressed

- **F1:** CA-4 enters 0 h 1 min first. **F2:** (a), CG-2 and GD-3 expect no section Tab stop.
- **F3:** GF-6: a stored past Deadline opens on today (10a); K-2 checks it. **F4:** §4, §6 item 5,
  K-6 name Goal and Contributions rows. **F5:** GF-6 Action: on Edit leave by Cancel.
