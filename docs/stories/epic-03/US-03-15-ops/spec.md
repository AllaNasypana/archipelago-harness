---
artifact_type: specification
story: US-03-15-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-06T22:19:49Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-03/US-03-15-ops/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-15-ops/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-15-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-21-web/spec.md, version: 2 }
feedback:
  - { at: 2026-12-06T22:19:09Z, from: SPEC_REVIEW, key: changes_required }
---

# US-03-15-ops — Re-verify the locked Project and the select keys by keyboard

## Summary

The shared keyboard runbook is rewritten where two delivered web fixes changed the expected result:
the Project locked as text on Create Goal from a Project (D-03-36, US-03-14-web) and Enter on a
closed select (D-03-37 as amended by D-03-40, US-00-21-web). The owner then re-runs only the changed
runs of those rows in Chrome, Firefox and Safari-on, and GF-1 in Safari-default, and records the
results by exception in this story's `implementation.md`. Every other row keeps its earlier result.
A `not met` becomes a web story; nothing is fixed here.

## Acceptance criteria

- **AC-1** Given `docs/runbooks/keyboard-verification.md`, then GF-1 expects, from a Project, the
  Project as text with no Tab stop; GP-2 expects Create Goal opened with Delta locked as text; GF-7
  (Create from the Goals List) expects Enter, Shift+Enter, Alt+Enter and a held Enter on the closed
  Project select, each pressed on a closed select, not to submit and to keep the focus, the list
  opening in Chrome and Firefox and staying closed in Safari (Space and Arrow keys open it), a held
  Enter not reopening the list, Enter choosing another option in the open list closing it without
  reopening it, and Ctrl+Enter and Cmd+Enter on the focused select each submitting; a submit on
  Enter or a reopen is `not met`, layer `web`. _(D-03-36, D-03-37, D-03-40, NFR-005, FR-051,
  FR-016, GOAL-AC-10, C1)_
- **AC-2** Given the other rows whose expected result the two stories change — GF-2, GF-3, GF-11,
  the from-Project scope of GF-7, GL-4 — then each expected text is updated as in "Row texts" and
  the changed run is re-run. GL-4 expects Enter, Shift+Enter, Alt+Enter and a held Enter, each on a
  closed filter select, to open its list in Chrome and Firefox and keep it closed in Safari, nothing
  changing and no reopen on a held Enter, and Enter choosing another option in the open list to
  change the filter, close the list and not reopen it. GL-5 keeps its text and result (the select
  is native, D-03-40). _(D-03-36, D-03-37, D-03-40, infra/AGENTS.md → Manual verification, C1, C3)_
- **AC-3** Given the changed rows, then the owner re-runs them in the current Chrome, Firefox and
  Safari-on on macOS, and GF-1 in Safari-default (smoke row, Option+Tab), recording results per
  "Results" below; every other row and run keeps its US-03-13-ops result (EPIC-02 rows:
  US-00-18-ops), named in the results. _(NFR-005, D-03-09, C2, C3)_
- **AC-4** Given a `not met` result, then it names the defect and the owning layer on its own line
  and is handed to a web story by backlog amend; it is not fixed here. _(D-03-02, infra/AGENTS.md
  → Manual verification, C1)_

## Out of scope

- Fixing any `not met`; a Firefox Ctrl+Enter miss stays under F-6 (AC-4).
- A row for the D-03-38 select after `409 project_archived` (C4).
- GF-6, GF-10, GF-13 and every row or run whose expected text is unchanged (C3); GL-5; Load More
  rows (US-03-16-web / US-03-17-web); the future non-native `Select` story.
- `docs/design/README.md` drift (still "changeable", "Enter left alone"): not a story file; noted
  for the owner before `EPIC_REVIEW`. The runbook follows D-03-36 / D-03-37 / D-03-40.
- Any change to `apps/*`, `packages/*`, Prisma or CI (infra/AGENTS.md → Scope).
- Context Sources FR-016 and GOAL-AC-10: met by the GP-2 / GF-1 texts; the rest of the packet's
  rules are carried through the decisions they cite.

## Design — ops

### Scope

| File                                                  | Change                                                                                                                                 | Environment |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| `docs/runbooks/keyboard-verification.md`              | Rules line; §1 scope paragraph; rows GF-1, GF-2, GF-3, GF-7, GF-11, GL-4, GP-2; new section "Re-run (US-03-15-ops)"; §6 template lines | docs only   |
| `docs/stories/epic-03/US-03-15-ops/implementation.md` | Empty results template (implementor); owner's results (owner, before `REVIEW`)                                                         | docs only   |

Format only the runbook with `pnpm exec prettier --write`. No other file changes.

### Runbook edits

- **Rules line:** append D-03-36, D-03-37, D-03-40. The intro sentence adds US-03-15-ops beside
  US-03-13-ops.
- **§1 scope paragraph:** add "Scope of the US-03-15-ops pass": it re-runs the changed runs of GF-1,
  GF-2, GF-3, GF-7, GF-11, GL-4 and GP-2 (table below), GF-1 also in Safari-default; every other row
  and run keeps the 2026-12-04 results of US-03-13-ops and, for EPIC-02, the 2026-12-02 results of
  US-00-18-ops.
- **GF section heading and note:** the Create Goal "from Alpha's Project Details" run now has a locked
  Project; the note keeps `Run-<browser>-<n>` for the US-03-13-ops runs and adds that this pass
  names its submits `Rerun-<browser>-<n>`, in Alpha only (C2).
- **§6 Results template, item 2:** add a sentence for the US-03-15-ops pass: group lines GF, GL, GP
  per column, Safari-default GF only (GF-1 project run); the GF-7 and GL-4 lines answer in words,
  per browser, the three observations of "Results" item 2; the GF-1 line gives the project run's
  Tab order; the lines sit beside the kept results named in "Results" item 3. Items 3 and 4 are
  unchanged (F-6, GL-5 on Windows).
- **No new row IDs.** Marks stay: GF-1, GF-2, GF-7, GF-11, GL-4, GP-2 `B`; GF-3 `C` (R12).

### Row texts (new expected results)

Runs: "list" = Create Goal from the Goals List; "project" = Create Goal from Alpha's Project
Details (`?projectId=`); "edit" = Edit Goal. Only the runs whose text changed are re-run (table
below).

- **GF-1** (action unchanged). list: Name, Project, Priority (one stop), Description, Deadline, Cancel, Create Goal. project: Name, Priority (one stop), Description, Deadline, Cancel, Create Goal; the Project is text, not a Tab stop, not changeable (D-03-36). edit: unchanged. Record each Deadline date part.
- **GF-2** (action unchanged). Visible focus as before; project has no Project select and the Project text takes no focus; list keeps the field border on the Project select.
- **GF-3** (action unchanged). Enter (Shift+, Alt+) in Name moves focus to the next field: list Project; **project Priority group**; edit Priority; never submitted (FR-051; `create-goal-form.spec.tsx` "Enter in Name moves to the Priority group on a locked Project…", `edit-goal-form.spec.tsx`).
- **GF-7** Action, list run only, three steps (US-00-21-web manual steps 1–3, C1):
  1. Focus the closed Project select. Press Enter, then Escape; Shift+Enter, then Escape;
     Alt+Enter, then Escape. Then hold Enter about a second, release, then Escape. Each key starts
     on a closed select.
  2. Open the list (Enter in Chrome and Firefox; Space or Arrow Down in Safari), move with Arrow
     keys to an option other than the shown one, press Enter.
  3. Two runs with valid values (names `Rerun-<browser>-<n>`): focus the Project select, press
     Ctrl+Enter (run 1), then, on a new Create Goal, Cmd+Enter (run 2).

  Expected: step 1, each key: no submit, URL unchanged, focus stays on the select; Chrome and
  Firefox open the list, Safari keeps it closed (Space or Arrow Down opens it); a held Enter opens
  the list at most once and does not reopen it. Step 2: the select shows the new option, the list
  closes and does not reopen, focus stays, no submit. Step 3: each run submits once. Record per
  browser, in words: list opened on Enter yes / no; held Enter reopened yes / no; choice reopened
  yes / no. A submit on Enter, a focus move or a reopen is `not met`, layer `web`; a Firefox
  Ctrl+Enter miss is listed under F-6. project and edit are `n/a`: no select (D-03-36).

- **GF-11** (action unchanged). The exact reverse of GF-1 for list, project and edit; focus visible throughout (NFR-005).
- **GL-4** Action, per select (Status, Project, Priority), two steps (US-00-21-web manual steps 1–2, C1): (1) on the closed select, Enter then Escape; Shift+Enter then Escape; Alt+Enter then Escape; hold Enter about a second, release, Escape; (2) open the list (Enter in Chrome and Firefox; Space or Arrow Down in Safari), move to an option other than the shown one, press Enter. Expected: step 1, each key: the URL, the filter and the list do not change and the focus stays; Chrome and Firefox open the list, Safari keeps it closed (Space or Arrow Down opens it); a held Enter opens it at most once and does not reopen it. Step 2: the filter and the URL change, the list closes and does not reopen, focus stays, the field border is visible. Record per browser the same three observations as GF-7. A change by step 1 or a reopen is `not met`, layer `web`.
- **GP-2** (action unchanged). The empty block has a primary Create Goal; Enter opens Create Goal with Delta shown as text, not changeable, not a Tab stop; Cancel returns to Delta.

Row text outside this list (GF-7 "Create only (Edit `n/a`: no select)" and the superseded
"browser behaviour is never `not met`" sentence) is replaced by the GF-7 text above (R3). In the
runbook table cell the GF-7 steps are written inline as (1) … (2) … (3) …, as GL-4.

### New section "Re-run (US-03-15-ops)"

Placed after "Re-run (US-03-13-ops)"; same table form. Text: the expected texts of the rows above
are new; a run not in the table keeps its US-03-13-ops result (one rule: re-run only a run whose
expected text changed, C3, infra/AGENTS.md).

| Group | Rows (runs)                                       | Chrome | Firefox | Safari-on | Safari-default                        |
| ----- | ------------------------------------------------- | ------ | ------- | --------- | ------------------------------------- |
| GF    | GF-1, GF-2, GF-11 (project)                       | run    | run     | run       | GF-1 smoke (Option+Tab); others `n/a` |
| GF    | GF-3 (project)                                    | run    | `n/a`   | `n/a`     | `n/a`                                 |
| GF    | GF-7 (list; Ctrl+Enter and Cmd+Enter in two runs) | run    | run     | run       | `n/a`                                 |
| GL    | GL-4 (Status, Project, Priority)                  | run    | run     | run       | `n/a`                                 |
| GP    | GP-2                                              | run    | run     | run       | `n/a`                                 |

`n/a` reasons, written in the section: GF-3 is `C` and proved by `create-goal-form.spec.tsx`
(D-03-09 (6), R12); Safari-default runs smoke rows only (D-03-09 (2)).

### Steps

1. Implementor (`IMPLEMENTATION`): edit the runbook per above; write the empty results template
   (§6 shape, below) into `implementation.md`; run prettier on the runbook.
2. Owner (before `REVIEW`): dev server over HTTPS, macOS, locale `en`, zoom 100% (R15). Quick data
   check (C2): Delta has no Goals, Alpha Active, Gamma archived, G-Active and G-Full present; if not,
   re-run S-1 and P-1…P-7 first. Reach every page by keyboard; click nothing before a Tab row.
3. Owner runs the "Re-run (US-03-15-ops)" rows per column, in the order GP-2, GF-1, GF-2, GF-3,
   GF-11, GF-7, GL-4 (GF-7 creates its two Goals last in each browser). Submits use
   `Rerun-<browser>-<n>` in Alpha only, never in Delta or Gamma (Delta stays Goal-free for GP-2).
4. Owner enters results in `implementation.md`; every `not met` goes to the Not met list with the
   defect and layer `web` (AC-4).

### Configuration

None: no variable, secret or credential. The test account is written "test account".

### Failure

- A `not met` is listed, not fixed; `REVIEW` and the owner decide the backlog amend.
- A failed quick data check only triggers the re-seed (C2); a failed re-seed (S-1, P-1…P-7) makes
  the rows that depend on it `not run` with the reason and who can run it.
- A Next.js dev-tools Tab stop is skipped and noted once in the header (D-03-09 (1)).
- Rollback: revert the runbook edit (`git revert` of the story commit). Re-running is safe: the
  `Rerun-` Goals live in the local dev database only and are not removed.

### Results (in `implementation.md`, by exception; D-03-09 (3), (4))

1. **Header:** check date, role `owner`, exact version of Chrome, Firefox, Safari, dev-tools Tab stop
   yes / no. No macOS version, no Keyboard navigation state.
2. **Group lines:** one per group (GF, GL, GP) and column (Chrome, Firefox, Safari-on,
   Safari-default): result and what was observed in words, naming the rows run. GF-7 and GL-4 lines
   state per browser: list opened on Enter, held Enter reopened, choice reopened (each yes / no).
   GF-1 line records the project run's Tab order. A line without an observation is not evidence.
3. **Kept results:** a line naming every other row and run as kept: "US-03-13-ops, 2026-12-04" for
   Goal groups and re-runs, "US-00-18-ops, 2026-12-02" for EPIC-02 groups; the kept Not met F-6
   (GF-8, Firefox Ctrl+Enter) and kept Not run GL-5 on Windows stay.
4. **Not met list:** ID, row, column, page, one-line defect, owning layer.
5. **Not run list:** ID, row, column, reason, who can run it.
6. No screenshot, credential, hostname or UUID.

### Verification

- **AC-1** `grep` on the runbook: GF-1 contains "no Tab stop", GP-2 "Delta shown as text", GF-7 "Escape", "hold Enter", "other than the shown one", "Cmd+Enter (run 2)", "Safari" and "reopen"; the Rules line has D-03-40; the old "changeable" and "browser behaviour is never" sentences are gone. Command and counts go to `tests.md`.
- **AC-2** `grep` for the five updated rows (GL-4 "Escape", "other than the shown one") and the new section; the GL-5 row is identical to `git show HEAD:` (empty diff). `pnpm exec prettier --check docs/runbooks/keyboard-verification.md` exits 0.
- **AC-3** Manual (`tests.md` row; steps = "Steps" 2-4; evidence = results in `implementation.md`): header, one observed line per group and column with the GF-7 / GL-4 yes / no answers, kept-results line naming US-03-13-ops / US-00-18-ops. `not run` until the owner records it.
- **AC-4** Manual: each `not met` has defect + layer `web` on its own line; the diff touches only the runbook and this story's files.

AC-3 and AC-4 are manual checks (stage-contract → Manual checks): no command makes them; without the
owner's evidence in `implementation.md` they are `not met` at `REVIEW`.

### Security

No permission, secret or log data. The pass records no credential, session value, hostname or UUID.
No `AGENTS.md` §7 / §9 item applies; the P-4 SQL stays owner-only on the local database.

## Open points

- None.

## Feedback addressed

- **F1 (blocking):** GF-7 and GL-4 actions now close the list with Escape after each key, so every
  key is pressed on a closed select; the held Enter expects "opens at most once, does not reopen";
  the choose step picks an option other than the shown one; GF-7 step 3 presses Ctrl+Enter and
  Cmd+Enter on the focused Project select in two runs. Per-browser expectations kept; AC-1, AC-2,
  Results item 2 and Verification follow.
- **F2:** one rule — only a run whose text changed is re-run; GF-1, GF-2, GF-11 re-run the project
  run only. Run-scope and GF-3 Open points removed.
- **F3:** Runbook edits gains a §6 bullet stating what item 2 adds.
- **F4:** Failure says a failed check only re-seeds; a failed re-seed makes rows `not run`.
