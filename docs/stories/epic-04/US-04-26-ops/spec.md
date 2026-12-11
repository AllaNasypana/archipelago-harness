---
artifact_type: specification
story: US-04-26-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-11T18:49:51Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-04/US-04-26-ops/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-26-ops/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-26-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-25-web/spec.md, version: 3 }
feedback:
  - { at: 2026-12-11T18:49:13Z, from: SPEC_REVIEW, key: changes_required }
risk: normal
---

# US-04-26-ops — Re-run the keyboard rows of the new Project fields

## Summary

The runbook `docs/runbooks/keyboard-verification.md` gets new expected text for the rows that the
Project fields change. These are the Project select of Add from the list, the read-only Project of
Edit and of Add from Goal Details, and the arrival from Goal Details with the Project filter
preset. It also gets one data row (P-14), one new row (CL-13), a "Re-run (US-04-26-ops)" table,
and five re-pointed `C` citations. The owner then runs those rows in Chrome, Firefox and Safari,
and the implementor records the results in `implementation.md`. No app code changes.

## Acceptance criteria

- **AC-1** Given the runbook, then CA-1, CA-2, CA-4, CA-6, CA-7, CA-10, CA-11, CE-1 and CG-1 are
  amended in place to the expected texts of Design → Row changes. Each amended text matches the
  decision and the built behaviour cited there. _(NFR-005, FR-050, FR-051, D35, D37, D-04-32,
  D-04-34, D-04-41, D-04-42, C2)_
- **AC-2** Given the runbook, then data row P-14 follows P-13 and gives Add a second offered
  Project, and a new `B` row CL-13 covers the arrival from Goal Details with the Project filter
  preset. _(D-04-33, D-04-34, D-04-42, CON-AC-36, CON-AC-37, C1, C2)_
- **AC-3** Given the runbook, then it has a "Re-run (US-04-26-ops)" table, a §1 "Scope of the
  US-04-26-ops pass" paragraph and a §6 paragraph for this pass. It also has the five re-pointed
  citations of CA-5, CA-12 and CL-12, and the rule IDs of this pass on line 3. `pnpm format:check`
  passes. _(infra/AGENTS.md → Recorded pass, later pass; C2, C3)_
- **AC-4** Given the re-run table, then the owner runs every listed run in Chrome, Firefox and
  Safari-on, and in Safari-default the CA-1 and CA-2 smoke rows only. `implementation.md` holds an
  owner attestation with the header (date, role `owner`, exact browser versions, build commit), one
  line per group and column with what was observed, and the kept results named. A bare "met" is
  not evidence. _(NFR-005, D39, D-04-11, context R2, R3, R4, R10, C4)_
- **AC-5** Given Add Contribution at 320 px, from the list (with the Project select) and from
  G-Active's Goal Details, then the result is recorded per column for both entry points: usable
  yes / no, every field reached by Tab yes / no, horizontal page scroll yes / no. _(NFR-006, D33,
  D-04-05, epic mobile release gate)_
- **AC-6** Given a run that is `not met`, then the Not met list gives the row, column, page and
  width, the defect and the owning layer, and `implementation.md` asks for a web (or api) story by
  backlog amend. Nothing is fixed in this story. A Firefox Ctrl+Enter miss on CA-6 is listed under
  F-6 and handed to EPIC-11, not to a web story. _(D-04-11, infra/AGENTS.md → Manual verification)_

## Out of scope

- App code, tests and every file outside `docs/runbooks/keyboard-verification.md` and this
  story's artifacts (infra/AGENTS.md → Scope).
- The Project select's search field above 8 options in real browsers. It stays `C` inside CA-4,
  cited by its spec (C1).
- The seven stale `C` citations in other groups (C3).
- Rows for the folder moves, and a full checklist pass (C4).
- Re-running CA-5, CA-12 and CL-12: only their citations change.
- Re-running CE-3 ("as CA-7"): the clause about a Project alone applies to Add from the list only.
- CON-AC-38 (Clear filters) and Clear's focus. Kept result: CL-6 (1). US-04-25-web AC-3 proves
  that Clear goes to the bare URL.
- FR-050's tab close or reload and the leave by link. Kept result: CA-8 (unchanged expected text).
- D37 on Add: the CA-5 half stays `n/a` as written (Note last).
- US-04-25-web AC-5, the `goalId`-only link when the server Goal read fails. A browser cannot
  reach this state; it is proved by `goal-contributions-gate.spec.tsx` l. 103. No row is added.
- Epic §2 (Project derived, not changed) is met by the read-only Project of CA-10 and CE-1, and
  D39 by the three browsers. Neither needs anything more.

## Design — ops

### Scope

- `docs/runbooks/keyboard-verification.md`: lines 3 and 5, §1, §3 (P-14 and l. 59, 81, 101), the §5
  rows, CL-13, the re-run table and §6. Environment: the local dev stack (S-1) and the owner's
  macOS browsers.
- `docs/stories/epic-04/US-04-26-ops/implementation.md`: the empty results template, then the
  owner attestation (IMPLEMENTATION).

### Runbook edits (non-row)

- **Line 3 "Rules:"** Add D-04-32, D-04-33, D-04-34, D-04-41 and D-04-42.
- **Line 5** After the "US-04-15-ops adds…" sentence, add "US-04-26-ops re-checks the rows the
  Project fields changed".
- **§1** A new "Scope of the US-04-26-ops pass" paragraph:
  - it re-runs the runs in "Re-run (US-04-26-ops)" and runs the new row CL-13;
  - Safari-default runs the CA-1 and CA-2 smoke rows;
  - every other row and run keeps its 2026-12-11 US-04-15-ops result and the earlier results that
    paragraph names;
  - the smoke list is unchanged.
- **§3, P-9 to P-13 table, after P-13** P-14 (`B`): "Create Goal "G-Search" in Search-1 (Create
  Goal from Search-1's Project Details); do it after P-13".
  - Expected: Add Contribution's Project select offers Alpha, then Search-1, with no search field.
    By D-04-41 Alpha comes first whatever Search-1's priority, because Alpha is P1.
  - The kept GL/GP results stay valid, because they were recorded before P-14.
- **§1 "If it differs", l. 59** "(S-1, P-1, P-3 to P-13)" becomes "(S-1, P-1, P-3 to P-14)".
- **§3 order sentence, l. 81** "P-9 to P-13 follow P-8" becomes "P-9 to P-13 follow P-8; P-14
  follows P-13". The P-8 failure sentence (l. 82) is unchanged.
- **§3 failure sentence under the P-9 to P-13 table, l. 101** The list gains "steps (b) to (d) of
  CA-4 (P-14)" after "CL-9 (P-13)". Step (a) needs only Alpha and still runs.
- **§5, after the US-04-15-ops table** The "Re-run (US-04-26-ops)" table (Steps → Re-run table).
- **§6 step 2** A new paragraph:
  - the US-04-26-ops pass has group lines CA, CE, CG and CL (CL-13) per column;
  - Safari-default has CA-1 and CA-2 smoke lines;
  - there is a CA-11 line per column for both entry points;
  - the CA-4 line answers D-04-32 items 1 to 3 in words, per browser;
  - the lines sit beside the kept results named in §1;
  - the header gains the build commit.

### Row changes

The implementor words each cell in the row's existing style. "Spec" below is
`contribution-form/index.spec.tsx` unless named.

- **CA-1** "focus on Goal" becomes "focus on Project" (nothing chosen). It stays smoke. _(D-04-41,
  D-04-33; spec "puts the initial focus on Project, not on Goal…")_
- **CA-2** The Tab order becomes Close, Project, Goal, Date, Hours, Minutes, Note, Cancel, Add
  Contribution, one stop each, with visible focus. It stays smoke. _(D-04-33; spec "tabs Close,
  Project, Goal, Date…")_
- **CA-4** The action gains Project steps before the existing ones:
  - (a) Project as GF-7 (1), (2): Enter opens the list and never saves.
  - (b) Choose G-Search with no Project: Project shows Search-1 (item 2).
  - (c) Cancel, reopen, choose Search-1: Goal lists G-Search only (item 1).
  - (d) With G-Search chosen, choose Alpha: the Goal is cleared ("Select a goal") and lists
    Alpha's Goals only. The focus stays on the Project select, as GF-7 (2) (item 3).
  - The Goal, Date and over-24 h steps then follow as now.
  - Two parts are `C`, cited inline: keeping a Goal of the chosen Project
    (`hooks/use-contribution-form-project.spec.tsx` "keeps the Goal when the Project chosen is its
    own (AC-4)") and the search field above 8 Projects (spec "shows the default search field above
    8 Projects and none at 8 or fewer (AC-6)").
  - _(D-04-32 items 1 to 3, D-04-41, FR-051; spec l. 694, 714, 732, 808)_
- **CA-6** "from a field" becomes "from a field, Project included". The F-6 / EPIC-11 note stays.
  _(FR-051, D-04-11; spec "submits on %s+Enter from Hours, Note, Project, Goal and Date")_
- **CA-7** The changed half gains a run on Add from the list with only Search-1 chosen. Esc asks
  Stay on Page / Discard Changes, and Cancel closes with no question. The untouched smoke half is
  unchanged. _(D-04-41, FR-050, D35; spec l. 842, 852, "asks Stay on Page / Discard Changes when
  only a Project is chosen…")_
- **CA-10** "Goal is text" becomes "Project (Alpha), then Goal, are text, neither a stop". The
  focus on Hours and the Tab order are unchanged. _(D-04-32 item 5, epic §2;
  `contribution-form-fixed.spec.tsx` "puts the Project group directly above the Goal group…",
  "tabs Close, Date, Hours…")_
- **CA-11** From the list, the Project select is in the Tab path, and its list opens and is
  usable by keyboard. Both entry points stay as now and are recorded per AC-5. _(NFR-006, D33,
  D-04-05)_
- **CE-1** "Goal is text" becomes "Project, then Goal, are text, neither a stop". The focus on Date
  and the Tab order are unchanged. _(D-04-32 item 4; `edit-contribution-dialog.spec.tsx` l. 68, 83, 128)_
- **CG-1** Enter on View all opens the list with the Project filter on Alpha and the Goal filter
  on G-Active (as CL-13). _(D-04-34, D-04-42; US-04-25-web AC-1)_
- **CL-13** A new row, `B`, at 1280. _(D-04-34, D-04-42, CON-AC-36, CON-AC-37; US-04-25-web AC-1,
  AC-3, AC-4; `contribution-filter-bar.spec.tsx` l. 133, 273)_

  | Step | Action                                                          | Expected                                                                                                                  |
  | ---- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
  | 1    | From G-Active's Goal Details, Enter on View all; Tab from title | Add Contribution, From (empty), To (today), Project (Alpha), Goal (G-Active), Clear filters, then the rows; visible focus |
  | 2    | Open the Goal filter                                            | Alpha's Goals only, archived ones "(archived)"                                                                            |
  | 3    | Browser Back                                                    | G-Active's Goal Details, the page View all left                                                                           |
  | 4    | Browser Forward                                                 | the list again: From empty, To today, Project Alpha, Goal G-Active; the focus is not moved to From                        |
  | 5    | Cmd+R                                                           | the same filters as step 4; the focus is not moved to From                                                                |
  | 6    | From G-Gamma's View all, look at the Project filter             | "Gamma (archived)", Goal on G-Gamma                                                                                       |

The CA-7 run applies only to Add from the list, so CE-3 ("as CA-7") is not re-run.

Re-pointed citations: only the file name is replaced, in place; the test names stay. The new names
use the short `<folder>/index.spec.tsx` form that GF-3 uses.

| Row   | Old                                | New                                          |
| ----- | ---------------------------------- | -------------------------------------------- |
| CA-5  | `contribution-form.spec.tsx`       | `contribution-form/index.spec.tsx`           |
| CA-12 | `add-contribution.spec.tsx`        | `add-contribution/index.spec.tsx`            |
| CL-12 | `contribution-list-error.spec.tsx` | `contribution-list-error/index.spec.tsx`     |
| CL-12 | `load-more.spec.tsx`               | `load-more/index.spec.tsx` (`components/ui`) |
| CL-12 | `restore-contribution.spec.tsx`    | `restore-contribution/index.spec.tsx`        |

### Steps

1. IMPLEMENTATION edits the runbook (AC-1 to AC-3), runs `pnpm exec prettier --write` on it, and
   then runs `pnpm format:check`.
2. It writes the empty results template into `implementation.md` and asks the owner for the pass.
   It asks up front for one observation per group: CA, CA-4 items 1 to 3, CA-11, CE, CG and CL-13.
3. The owner makes S-1 to S-4 on the build commit and makes P-14; all earlier data is reused. The
   owner then runs the re-run table, Chrome first, and reports in chat.
4. The implementor records the owner attestation by exception (AC-4 to AC-6).

**Re-run table** (shaped like the US-04-15-ops one, with the `n/a` reason below it):

| Group | Rows (runs)                                      | Chrome | Firefox | Safari-on | Safari-default     |
| ----- | ------------------------------------------------ | ------ | ------- | --------- | ------------------ |
| CA    | CA-1, CA-2                                       | run    | run     | run       | smoke (Option+Tab) |
| CA    | CA-4, CA-6 (two runs), CA-7, CA-10, CA-11 (both) | run    | run     | run       | `n/a`              |
| CE    | CE-1                                             | run    | run     | run       | `n/a`              |
| CG    | CG-1                                             | run    | run     | run       | `n/a`              |
| CL    | CL-13                                            | run    | run     | run       | `n/a`              |

`n/a` reason: Safari-default runs smoke rows only (D-03-09 (2)). CA-7's smoke half is unchanged,
so it is not re-run there (context R2).

### Configuration

There are no variables or secrets. The test account, credentials, hostname and UUIDs are never
recorded (runbook §1).

### Failure

- A `not met` stays recorded. The defect is listed and the epic gets a backlog amend (AC-6).
- A failed P-14 makes steps (b) to (d) of CA-4 `not run`, with the reason (l. 101).
- A wholly `not run` browser is invalid (§1).
- Rollback: the runbook edit is a doc change, reverted with the story commit.
- Re-running the pass is safe. CA submits are 1 minute on G-Active, and P-14 adds one Goal that no
  kept row counts.

### Verification

- **AC-1** Diff review of the nine rows against Row changes, plus `pnpm format:check` (exit 0).
- **AC-2** Diff review: P-14 after P-13, the l. 59, l. 81 and l. 101 edits, and CL-13 in CL.
- **AC-3** Diff review of the table, §1, §6 and lines 3 and 5. Each new citation resolves: `grep -rlF` of
  each cited test name under `apps/web/src` finds the cited file.
- **AC-4** Manual: the owner pass. The evidence is the attestation header and the group lines with
  their observations. Without evidence the AC is not met, which is blocking for an ops story.
- **AC-5** Manual: the CA-11 line per column, for both entry points.
- **AC-6** Attestation: the Not met list with its layer and amend request, or "none". A CA-6
  Firefox miss goes under F-6.

### Security

- Nothing touches permissions, CI, secrets or production.
- P-4 and P-13 stay owner-only on the local dev database; P-14 is UI-only.
- No log or evidence holds a session value, credential, email or UUID (AGENTS.md §7).

## Open points

- Promotion at HUMAN_ACCEPTANCE: none expected. The later-pass rule is already in
  infra/AGENTS.md.
- Design drift: mockups 06, 07 and 10 and the design README do not draw the Project fields. The
  expected texts follow D-04-32, D-04-34 and D-04-42 (context → Drift).
- CA-3 (loop, smoke) gains the Project stop but is not re-run (C2 fixed the rows; CA-2 walks the
  same stops). The owner may add it to the CA smoke row (review F5).
- Results go to `implementation.md`; the runbook's "Re-run (US-04-26-ops)" section lists rows
  only (context R10, review F3).

## Feedback addressed

| Finding | Change                                                                                                                                                                                        |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1      | CL-13: Back, Forward and Cmd+R are steps 3 to 5, each with its result (Back lands on G-Active's Goal Details; Forward and Cmd+R show Alpha / G-Active, focus not on From). G-Gamma is step 6. |
| F2      | Runbook edits name l. 59 (P-3 to P-14), l. 81 (P-14 follows P-13) and l. 101 (gains CA-4 steps (b) to (d)); l. 82 unchanged. Failure and AC-2 Verification follow.                            |
| F3      | No change; noted under Open points.                                                                                                                                                           |
| F4      | Lines 3 and 5 split; D-04-33 added to the Rules line.                                                                                                                                         |
| F5      | No change to the table; noted under Open points as the owner's choice.                                                                                                                        |
| F6      | No change: CA-2 and CL-13 already expect visible focus.                                                                                                                                       |
