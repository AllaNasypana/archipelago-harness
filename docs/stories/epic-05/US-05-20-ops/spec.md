---
artifact_type: specification
story: US-05-20-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-14T22:55:45Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-05/US-05-20-ops/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-20-ops/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-20-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-19-web/spec.md, version: 2 }
feedback:
  - { at: 2026-12-14T22:54:22Z, from: SPEC_REVIEW, key: changes_required }
risk: normal
---

# US-05-20-ops — Verify cross-tab re-reads and the new Contribution actions

## Summary

The owner runs one recorded pass in Chrome, Firefox and Safari. It covers three things. First,
the re-reads of US-05-15/16-web: the return to a tab, and the 5 s revision poll. Second, their
hold rule (D-05-19). Third, the Contributions row actions of US-05-17…19-web: Edit and Delete on
Goal Details, and the read-only rows on both pages. A new runbook holds the cross-tab rows; the
keyboard runbook gets the new and restated rows. The results go to `implementation.md`. No app
code changes.

## Acceptance criteria

- **AC-1** Given the pairs "two tabs" and "two windows side by side" of one browser, in each of
  Chrome, Firefox and Safari, when B saves a change, then:
  - A shows the change on return to it (RR-1, RR-3 to RR-5);
  - in the windows pair, with A visible and untouched, A shows it within the poll interval
    (RR-2).

  Each row is recorded per pair with what was seen. The two-browser and two-device pairs are `n/a`
  (BR-003, RR-9). RR-8 records that after a sign-in in a second browser the first shows no
  redirect and no toast until the user acts. Covered here: hidden or offline means no poll (RR-6,
  RR-7). _(D-05-18, D-05-24, D-05-22, D-05-28; BR-003; FR-049 success; C1)_
- **AC-2** Each of these is open in A when B saves: a dirty Edit Goal page, a dirty Edit Project
  page, an open form dialog, or an open confirmation. Then:
  - nothing typed is lost, and A's server-read parts keep the old values;
  - they refresh once the form is clean again, saved or left, or the dialog closes (RH-1 to RH-4);
    "once" is one `_rsc` request to A's page path after the form turns clean or the dialog
    closes (RH-1, RH-2 step 2; RH-3; RH-4). A leave (Cancel on the Edit page) opens another page,
    whose own navigation request is not counted;
  - a clean Edit Goal or Edit Project page shows the fresh values, with the caret kept in its
    field (RR-1, RR-4, RH-2).

  _(D-05-19, D-05-23; FR-050; R4)_
- **AC-3** On Goal Details:
  - in the Contributions section, Edit and Delete work by keyboard (CG-5, CG-6) and at 320 px
    (CG-7);
  - rows of a Completed Goal, a finalized week, or an archived Goal or Project have no Edit or
    Delete, and show their one badge in the D-05-25 order (CG-8). The section shows no Restore
    (D-05-29).

  On the Contributions List the same rows have no Edit or Delete. Archived rows keep Restore
  (CL-8, kept). A finalized row shows "Finalized" with no Restore (CL-9, kept, P-13). A
  Completed-Goal row shows "Completed" with no Restore (CL-14). _(D-05-16,
  D-05-17, D-05-25, D-05-29; CON-AC-18, CON-AC-26; EPIC-04 §6; NFR-005 Tables; NFR-006 and the
  EPIC-05 mobile gate; README Foundations → Dialogs, Mobile, Tables and EPIC-04 → From Goal
  Details, Restricted rows; C2, C3)_
- **AC-4** Every deferred manual check of US-05-13…19 maps to a runbook row (table under
  Verification) and is recorded in `implementation.md` with words as evidence. US-05-13-api,
  US-05-14-api and US-05-17-web deferred none. _(D-05-06; R1, R2)_
- **AC-5** The pass restates and re-runs CG-1, GD-1, GD-2, GD-4 and PR-1, and re-runs PR-17, PR-19
  and PR-20. Every other keyboard row keeps its recorded result, named in the results. _(C3;
  infra/AGENTS.md → Manual verification)_

## Out of scope

- The deferred rows of US-05-02/03/04/06/09/11-web: they were already run by US-05-07/10/12-ops
  (R1).
- Re-reads across two browsers or devices of one user: BR-003 allows one session, and two
  accounts have two Workspaces (ADR-011). Recorded `n/a` (C1).
- Same-browser Log out in B: `SignedOutListener` (`(protected)/layout.tsx`) sends A to sign-in
  by design (pattern 13, "cross-tab sign-out"). So the session-end half of the US-05-16-web AC-7
  row maps to RR-8.
- The D-05-25 order with several reasons on one row: `contribution-restriction.spec.ts` proves it
  ("…finalized wins (AC-4)", "…archived wins (AC-4)"). The pass checks each single reason.
- NFR-003 stale writes: enforced by the api; seen only through PR-17 (kept text).
- Stored screenshots or recordings: the evidence is words, with times in seconds (R2; runbook
  §1). Safari offline rows: `n/a` (R6; runbook §4).
- Fixing a defect: every `not met` becomes a story of the owning layer.
- The stale Drift sources (BR-014 D24, FR-024/025, Q-04-2): the pass follows D-05-16.

## Design — ops

### Scope

| File | Change |
| --- | --- |
| `docs/runbooks/cross-tab-reread-verification.md` (new, R3) | Purpose and rules (D-05-18, D-05-19, D-05-22 to D-05-24, D-05-28, BR-003); environment and data by reference to the keyboard runbook (S-1 to S-4, P-1 to P-3); conventions (pairs, Cmd+`, the 10 s blind-window wait, rename back, Network filters and counts, the R4 observation); rows RR-1 to RR-9 and RH-1 to RH-4; clean-up; a results template |
| `docs/runbooks/keyboard-verification.md` | (a) The header's rule list: add D-05-16, D-05-17, D-05-25, D-05-29. The header's list of passes: add "US-05-20-ops adds the Contributions row actions of Goal Details and re-checks the rows they changed". (b) §1: a "Scope of the US-05-20-ops pass" paragraph (AC-5); the smoke list is unchanged. (c) §3: P-17 and P-18, their order, their line in "A failed P row makes…" (CG-8, CG-7, CL-14 `not run`), and G-Done Reopened after the last column. (d) §4: the 320 px line adds CG-7 at 320, 360 and 640 px in `en` and `uk`; the control names add the badges (Strings below). (e) §5: restated CG-1, GD-1, GD-2, GD-4, PR-1; new CG-5 to CG-8 and CL-14. (f) a "Re-run (US-05-20-ops)" table. (g) §6: a US-05-20-ops paragraph; step 5 adds CG-7 to the 320 px sentence |
| `docs/stories/epic-05/US-05-20-ops/implementation.md` | Written by IMPLEMENTATION: empty results templates of both runbooks; the owner's results |

Environment: the local dev stack only (S-1). The build is the commit at the pass, `7d58358` or
later. Browsers: current Chrome, Firefox and Safari (NFR-005). Their exact versions go in the
header.

### Steps

1. IMPLEMENTATION writes both runbook edits and the empty templates, then returns `NEEDS_HUMAN`.
2. The owner runs S-1 to S-4, then P-17 and P-18 (after P-13; P-18's SQL is the owner's alone).
3. Per column, in this order: RR-1 to RR-7 and RH-1 to RH-4 in both pairs, then the keyboard rows
   of the Re-run table. Going first, the cross-tab rows add the 1 min entries that CG-6 deletes.
4. RR-8 runs once, at the end of the Chrome column. The Firefox sign-in of RR-8 starts the Firefox
   column.
5. After the last column: Reopen G-Done. The names are already "G-Active" and "Delta": each RR/RH
   row ends with B's rename back (Verification → conventions).
6. The owner reports one observation per group and column. IMPLEMENTATION records it (stage
   contract → Manual checks).

### Configuration

No variable or secret. The test account signs in by the UI. Nothing is written down: no
credential, email, session value, hostname, UUID or workspace id (runbook §1, AGENTS.md §7).

### Failure

| Case | Effect | Recovery |
| --- | --- | --- |
| A row differs | `not met`, defect `X-<n>` with page, pair, browser and layer | a story of the owning layer; never fixed here |
| A P row fails | its rows are `not run`, with the reason | redo the P row; a repeat pass uses names with the suffix `-2` (ADR-015) |
| Typing is lost while a refresh is already running | an observation, not `not met` (R4) | — |
| Typing is lost outside that window | `not met`, layer `web` | — |
| A change in a blind window (R5) | not expected to show | wait 10 s first |
| Rollback | the runbook edits are documentation: revert the files | data: Reopen G-Done; rename back; the G-Rows Finalized row stays, and no kept result reads it |

### Verification

#### Cross-tab runbook rows (new file; per browser, per pair)

Pairs: **T** is two tabs of one window (A, B). **W** is two windows side by side, not
overlapping; A stays visible and is never clicked unless a step says so. Return in W: minimize A
(Cmd+M), act in B, restore A. Bring A forward in W without a click: Cmd+` (the next window of the
same browser); this fires A's `focus` re-read, which is expected. Every change in B is made at
least 10 s after A loaded or returned (R5). B changes by renaming G-Active to "G-Active-RR" or
Delta to "Delta-RR", or by adding 1 min on G-Active (no kept result changes, keyboard §3).

Rename back: after each observation of a rename (each page of RR-1 and RR-4, each pair, each
row), B renames back to "G-Active" / "Delta" before the next step; what A shows after that is not
recorded, and the next change still waits 10 s (R5). RH-1 and RH-2 rename back inside their
steps.

Network (Chrome, Firefox DevTools; Safari Web Inspector when its Develop menu is on, else the
count is `not run` with that reason): opened on A, docked, before the 10 s wait, with Preserve
log on. Filter `revision` counts polls. Filter `_rsc` and count only requests to A's own page
path: those are page refreshes (`router.refresh()`; `_rsc` per Next.js
`01-app/02-guides/cdn-caching.md`); link prefetches go to other paths. A count is taken over the
window the row names.

| ID | Pair | Steps | Expected | Evidence |
| --- | --- | --- | --- | --- |
| RR-1 | T, W | A on, one at a time: G-Active's Goal Details, the Goals List, Edit Goal of G-Active (clean), Edit Project of Delta (clean). B renames that Goal or Project and, for Goal Details, adds 1 min. Return to A | within about 1 s: the new name; for Goal Details also the new total and the new entry. No spinner, no toast; the Edit form holds the new values | per page: seconds to show; yes / no for spinner and toast |
| RR-2 | W | A and B on the Projects list; Network on B as well, filter `_rsc`; wait 10 s; B renames Delta (Edit Project, Save); do not touch A | A shows it within about 5 s, no reload. B: from 1 s to 15 s after its save landed on Project Details (three polls), no `_rsc` request to B's page path: its own write is not re-read again | seconds; B's `_rsc` count in that window |
| RR-3 | T, W | A: Goal Details; open an external page in A; B renames G-Active; Back in A | the page shows the new name (`pageshow` on a restore; a reload also reads it) | yes / no; restored or reloaded (Network: a document request for the page means reloaded) |
| RR-4 | T, W | A: Edit Goal (clean), click into Description; the same for Edit Project of Delta. T: B renames, return to A. W: Cmd+` to B, B renames, wait 10 s, Cmd+` to A | W: A shows the new values before Cmd+`. Both: the caret is in Description; no message appears (D-05-23) | the field with the caret |
| RR-5 | T, W | Chrome, Firefox: A on Goal Details, DevTools Offline; B renames; return (T); set A online | no toast while offline, the data kept (D-05-22); on `online` A shows the new name. Safari `n/a` (runbook §4). If DevTools Offline fires no `online` event, `not run` with that reason, not `not met` | seconds after online |
| RR-6 | T | A on the Projects list with Network open; switch to another tab for 30 s; back | no `revision` request while hidden; the first comes about 5 s after the return, not at once (D-05-24) | gap in seconds |
| RR-7 | W | Chrome, Firefox: A visible, Offline for 15 s, then online | no `revision` request while offline; no redirect, no toast, no change in A (D-05-28). Safari `n/a`; a DevTools Offline quirk is `not run` as in RR-5 | yes / no each |
| RR-8 | — | Once, at the end of the Chrome column: Chrome A on the Projects list, Network filter `revision`; Firefox beside it, neither window covering the other. Sign in to the test account in Firefox (it ends Chrome's session, BR-003); Firefox stays the active app. Watch A for 10 s, untouched. Then Cmd+Tab to Chrome (the user acting: it fires A's `focus` re-read) and Enter on a sidebar link | for the 10 s: `revision` requests keep coming (A is polling), no redirect, no toast, the page unchanged (D-05-28); this is the check. What Chrome shows after Cmd+Tab and the link is an observation only (AC-1 fixes nothing after the user acts) | polls seen yes / no; words |
| RR-9 | — | Two browsers; two devices | `n/a`: one active session per user (BR-003, C1) | — |

#### Hold rows (new file; per browser, per pair; D-05-19)

| ID | Steps | Expected | Evidence |
| --- | --- | --- | --- |
| RH-1 | A: Edit Goal of G-Active; add "x" to the end of Description. B renames G-Active. Return (T) or wait 10 s (W). Remove the "x". Then add "x" again; B renames back; Cancel | (1) "x" is kept and the Name is old, with no redirect and no toast; no `_rsc` request to A's path. (2) Once the values equal the opening ones, the Name shows the new value within about 1 s, with one `_rsc` request to A's path in the 5 s after. (3) After Cancel, Goal Details shows the current name | per step: what showed; the `_rsc` count of (1) and (2) |
| RH-2 | As RH-1 on Edit Project of Delta | as RH-1, on Project Details after Cancel | same |
| RH-3 | A: G-Active's Goal Details, Add Contribution, 1 min, Note "hold" (dirty). B renames G-Active. Return or wait 10 s. Enter on Add Contribution | the dialog and its values stay; the title keeps the old name (it is server-read); no `_rsc` request to A's path. After the save: the dialog closes, no toast, the title shows the new name, with one `_rsc` request to A's path in the 5 s after the close. The section's query data may update while the dialog is open (D-05-19) | words; the `_rsc` count after the close |
| RH-4 | A: G-Active's Goal Details, Enter on a section row's `Delete: …` (the confirmation is open). B renames G-Active. Return or wait 10 s. Cancel | the confirmation stays open with focus inside; after Cancel the title shows the new name, with one `_rsc` request to A's path in the 5 s after; focus on that Delete | words; the `_rsc` count |

Note (R4): if text typed while a refresh is already running is lost, record that as an
observation.

#### Keyboard runbook rows (columns as runbook §1)

Data (§3, after P-13):

- **P-17:** create Goal "G-Done" in Alpha. Add one 1 min Contribution in week W4 (below), on a different day from
  G-Rows' 23 h 59 min entry. Update
  Progress to 100. Mark as Completed. Expected: Completed, with one entry. The api allows a
  date before the Goal's creation (`goal-references.ts`). Add the entry before Completing: the api
  refuses adds to a Completed Goal.
- **P-18:** create Goal "G-Rows" in Alpha. Add "23 h 59 min" in W4, an October week that is none
  of W1 to W3. Add 1 min in W5, a past week that is none of W1 to W4 and holds no other pass data,
  with Note `Rows-final`. Then the owner runs the P-13 SQL with that Note and W5's Monday, on the
  local database only. Expected: one row updated; W5 shows "Finalized"; W4 stays editable.

| ID | Mark | Width | Action | Expected |
| --- | --- | --- | --- | --- |
| CG-1 (restated) | B | 1280 | G-Active: Tab through the page | after the page actions, the Project link, Update Progress and the Progress History controls: Add Contribution; per editable row of the five newest, `Edit: …` then `Delete: …`; no stop on a read-only row; View all. Visible focus; Enter on View all as before (CL-13) |
| GD-1 (restated) | B | 1280 | as before | as before; the Contributions controls as CG-1 (restated) |
| GD-2 (restated) | B | 1280 | as before | as before; the empty section has Add Contribution only, no row actions |
| GD-4 (restated) | B | 1280 | as before | Restore Goal only; then View all; its rows have the "Goal archived" badge and no stop (CG-8) |
| PR-1 (restated) | B | 1280 | as before | Update Progress, Load more, then Add Contribution, the last stop of the section (G-Progress has no entries, so no row actions); ring on each; no row or cell a stop (PRG-AC-03, 20) |
| CG-5 | B | 1280 | G-Active: Enter on a section row's `Edit: …`; Tab through; Esc untouched; change the Note, Esc (as CE-3); then Note "x", Save Changes; then the Note back to empty, save | as CE-1: "Edit Contribution", focus on Date; Project and Goal as text; Tab Close, Date, Hours, Minutes, Note, Cancel, Save Changes; loop. Esc: focus on that Edit. Changed: as CA-7. Save: closed, no toast, focus on that Edit, or the page title when the row left the five |
| CG-6 | B | 1280 | G-Active: Enter on a section row's `Delete: …`; Tab; Esc, then Cancel; then Delete a 1 min entry this pass added (RR-1, RH-3) | confirmation, focus on Cancel; loop; closed, focus on that Delete; the delete: row gone, total down, no toast, focus on the page title |
| CG-7 | B | 320, 360, 640 | `en` then `uk`: G-Rows, G-Both, G-Gamma Goal Details; Tab through the section; at 320 px only, on G-Rows Enter on `Edit: …` | at each width: no horizontal page scroll; Edit and Delete fully visible on the W4 row ("23 h 59 min" / "23 год 59 хв"); the badges wrap inside the Date cell; ring on Edit, then Delete. At 320 px the dialog fills the width with a 16 px margin (US-05-18/19-web) |
| CG-8 | B | 1280 | Tab through the section of G-Done, G-Rows, G-Archived, G-Gamma, G-Both | one badge per read-only row: Completed, Finalized (W5), Goal archived, Project archived, Goal and project archived. No Edit, Delete or Restore on these rows; G-Rows' W4 row has Edit and Delete |
| CL-14 | B | 1280 | From G-Done's View all; Tab through the row | badge "Completed"; no Restore, Edit or Delete; Tab moves on from its Goal link |

Re-run table "Re-run (US-05-20-ops)": every row above runs in Chrome, Firefox and Safari-on.
Safari-default is `n/a` for all of them: it runs smoke rows only, and GD-1's smoke half is
unchanged (US-05-07-ops precedent). PR-17, PR-19 and PR-20 re-run with their text unchanged,
because the re-reads now run in their tab A. Two parts of tab A behave differently while its
dialog is open:

- The server-read Goal (title, Progress value) waits until the dialog closes (D-05-19). The
  dialog's values and its state are kept.
- The query-read Progress History may gain B's Event behind the dialog. That is not a hold, and
  it is not a defect.

#### Results (`implementation.md`)

- **Header:** date; role `owner`; build commit; exact Chrome, Firefox and Safari versions;
  dev-tools stop yes / no.
- **Cross-tab lines:** one per row group (RR, RH), browser and pair, with times in seconds and the `_rsc` counts.
- **RR-8:** one line.
- **Keyboard lines:**
  - CG, GD, PR (the re-run rows) and CL per full column;
  - a CG-7 line per column, locale and width: scroll yes / no, Edit and Delete visible yes / no,
    16 px margin yes / no;
  - the CG-5 and CG-6 lines say where the focus landed.
- **Lists:** Not met and Not run on lines of their own. The kept results are named: US-05-12-ops
  (build `0dcdc5a`) and earlier, as runbook §1 lists them.

#### Deferred check → row (AC-4)

| Deferred check | Row |
| --- | --- |
| US-05-15-web (1) | RR-1 |
| US-05-15-web (2) | RH-1 (typing), RH-4 (confirmation) |
| US-05-15-web (3) | RR-3 |
| US-05-15-web (4) | RR-4 |
| US-05-15-web (5) | RR-5 |
| US-05-16-web AC-1 (windows) | RR-2 (same browser); RR-9 `n/a` (other browser or device) |
| US-05-16-web AC-1, AC-7 (Edit typed) | RH-1 in the W pair |
| US-05-16-web AC-7 (offline, session end) | RR-7 (offline); RR-8 (session end; Out of scope, Log out) |
| US-05-16-web AC-5 (hidden) | RR-6 |
| US-05-18-web AC-1, AC-2 | CG-7 |
| US-05-19-web AC-1 | CG-7 (320 px), CG-5 (1280 px) |

### Security

- The P-18 `UPDATE` is owner-only, on the local dev database (`pnpm db:psql`). An agent never runs
  it, and it never runs on another database (infra/AGENTS.md → Production actions).
- No permission, IAM or CI change. No log or evidence holds a token, session id, credential or
  personal data (AGENTS.md §7).

### Strings (control names, runbook §4)

| Item | `en` | `uk` |
| --- | --- | --- |
| `common.finalized` | Finalized | Фіналізовано |
| `contributions.list.restriction.goalArchived` | Goal archived | Ціль в архіві |
| `…projectArchived` | Project archived | Проєкт в архіві |
| `…bothArchived` | Goal and project archived | Ціль і проєкт в архіві |
| `goals.details.statusCompleted` (Completed badge) | Completed | Виконана |
| `contributions.delete.action` / `.edit.action` | Delete: / Edit: {duration}, {date}, {goal} | Видалити: / Редагувати: … |

## Open points

- If W4 or W5 coincide with weeks an earlier pass used, the owner picks other weeks. P-18 states
  the rule, not dates.
- Owner, at the gate (review F7): the session-end half of the US-05-16-web AC-7 row is mapped to
  RR-8, not run as "sign out in B" (Out of scope → Log out). Accept, or ask for a row expecting A
  to be sent to sign-in.
- Owner, at the gate (review F10): Safari-default GD-1 is `n/a` per the US-05-07-ops precedent;
  the alternative is GD-1 with Option+Tab there.

## Feedback addressed

- **F1:** Conventions → Network names filters and counts; RR-2 opens Network on B, filter `_rsc`,
  and counts B's page refreshes from 1 s to 15 s after its save (expected 0).
- **F2:** RR-8: windows side by side, uncovered, Firefox active and Chrome untouched for the 10 s,
  polls seen in A's Network; Cmd+Tab to Chrome is the user acting (fires the `focus` re-read).
- **F3:** Conventions → Rename back: B renames back after each observation (each page of RR-1
  and RR-4), not recorded, the next change 10 s later; Steps 5 points to it.
- **F4:** "once" = one `_rsc` request to A's page path in the 5 s after the clean state or close;
  RH-1 to RH-4 record the count, AC-2 names it. A successful Add issues no page refresh of its
  own (`use-contribution-form.ts` refreshes only on a Goal refusal; `goal-contribution-dialog.tsx`
  and `goal-contributions-gate.tsx` call no refresh), so RH-3 expects one too.
- **F5:** Conventions and RR-4 (W): Cmd+` between the browser's windows; its `focus` re-read is
  expected; A's values are checked before it.
- **F6:** AC-3 names CL-9 (kept, P-13) for the list's finalized row.
- **F7, F10** (non-blocking): left to the owner, Open points.
- **F8** (non-blocking): PR-1 (restated) gives the full order once.
- **F9** (non-blocking): RR-3 records restored or reloaded; RR-5 and RR-7 make a DevTools Offline
  quirk `not run`.
