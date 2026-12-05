---
artifact_type: test_report
story: US-03-13-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-04T15:45:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-13-ops/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-13-ops/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-13-ops/plan.md, version: 1 }
---

# US-03-13-ops: Tests

Checks of a runbook, not code. Automated checks are `grep` / `test` / `prettier` commands run from the repository root with `R=docs/runbooks/keyboard-verification.md` and `c(){ grep -c "$2" $R; }` (count of lines matching). No script file is added (the plan names none; `scripts/**` is not writable). Manual checks have no hash and are `not met` until the owner enters evidence in `implementation.md`.

## Tests

| AC   | Check ID | Command / steps                                                                                                                                                                                                                        | Expected                                                                                            | Level  |
| ---- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ------ |
| AC-1 | K1a      | `grep -E '^\| (M-4\|M-5\|M-9\|D-7c\|V-1\|V-2) ' $R \| wc -l`                                                                                                                                                                           | 6 (rows remain)                                                                                     | cmd    |
| AC-1 | K1b      | `grep -E '^\| (V-1\|V-2) ' $R \| grep -c 'GP-1'`                                                                                                                                                                                       | 2                                                                                                   | cmd    |
| AC-1 | K1c      | `grep -c -i 'eleven smoke\|11 smoke' $R`                                                                                                                                                                                               | >= 1; and `grep -c 'the six smoke rows' $R` is 0                                                    | cmd    |
| AC-1 | K1d      | `grep -c 'FR-019' $R; grep -c 'D-03-26' $R` (header "Rules:")                                                                                                                                                                          | both >= 1                                                                                           | cmd    |
| AC-1 | K1m      | Manual: owner fills `implementation.md` header and group lines for Chrome, Firefox, Safari-on, Safari-default                                                                                                                          | 3 browser versions; Re-run beside 2026-12-02 results; none wholly `not run`                         | manual |
| AC-2 | K2a      | `grep -c '^\| GF-[0-9]' $R`                                                                                                                                                                                                            | 15                                                                                                  | cmd    |
| AC-2 | K2b      | `grep -E '^\| GF-8 ' $R \| grep -c 'F-6'`; `grep -E '^\| GF-6 ' $R \| grep -c 'Submit'`                                                                                                                                                | 1; 1                                                                                                | cmd    |
| AC-2 | K2c      | `for i in 11 12 13 14; do grep -c "^\| GF-$i " $R; done`                                                                                                                                                                               | 1 each                                                                                              | cmd    |
| AC-2 | K2m      | Manual: GF rows for Create, Create from a Project and Edit (`implementation.md` GF lines)                                                                                                                                              | GF-1 date parts, GF-7 in words; Firefox Ctrl+Enter miss under F-6                                   | manual |
| AC-3 | K3a      | `grep -c '^\| GL-[0-9]' $R`; same for `GD-` and `GP-`                                                                                                                                                                                  | 10; 12; 4                                                                                           | cmd    |
| AC-3 | K3b      | `grep -E '^\| GL-5 ' $R \| grep -c 'macOS'`; `grep -c 'GL-5 on Windows: not run' $R`                                                                                                                                                   | 1; 1                                                                                                | cmd    |
| AC-3 | K3c      | `for f in create-goal-form edit-goal-form goal-fields unsaved-changes-dialog goal-table archive-goal-dialog complete-goal-dialog goal-state-actions; do find apps/web/src -name "$f.spec.tsx" \| grep -q . \|\| echo MISSING $f; done` | no output                                                                                           | cmd    |
| AC-3 | K3m      | Manual: GL, GD, GP lines in `implementation.md`                                                                                                                                                                                        | every state, both dialogs, Restore, Reopen; GL-5 per browser; Windows `not run` with reason and who | manual |
| AC-4 | K4a      | `grep -c 'Not met list' $R`; the §6 item names ID, row, column, page and width, defect, owning layer                                                                                                                                   | >= 1; Not run list names reason and who                                                             | cmd    |
| AC-4 | K4m      | Manual (REVIEW): each `not met` in `implementation.md` has defect and owning layer, routed by backlog amend                                                                                                                            | none fixed here                                                                                     | manual |
| AC-5 | K5a      | `grep -c '^\| P-[3-7] ' $R`                                                                                                                                                                                                            | 5                                                                                                   | cmd    |
| AC-5 | K5b      | `grep -E '^\| P-4 ' $R \| grep -c 'UPDATE app.goals'`; `grep -c 'never click the page' $R`                                                                                                                                             | 1; >= 1                                                                                             | cmd    |
| AC-5 | K5c      | `pnpm exec prettier --check $R` and on `implementation.md`                                                                                                                                                                             | exit 0                                                                                              | cmd    |
| AC-5 | K5m      | Manual: setup note in `implementation.md` (P-3..P-7 done once, before archiving the parent)                                                                                                                                            | G-Full 100%; G-Gamma Active under archived Gamma; G-Both both archived; no id recorded              | manual |

## Stubs

None. No production code; the runbook is the thing under change.

## Red run

Baseline `7f6798f` plus the working tree (runbook unmodified), run from the repository root.

| Check                   | Result  | Reason                                                                           |
| ----------------------- | ------- | -------------------------------------------------------------------------------- |
| K1a                     | fails   | not executed as red: rows M-4..V-2 exist (see Green on entry)                    |
| K1b                     | fails   | 0 of 2: V-1 and V-2 do not mention GP-1                                          |
| K1c                     | fails   | 0: runbook still says "the six smoke rows" (line 13)                             |
| K1d                     | fails   | FR-019 and D-03-26 count 0                                                       |
| K2a                     | fails   | 0 of 15 GF rows                                                                  |
| K2b                     | fails   | GF-8 and GF-6 absent                                                             |
| K2c                     | fails   | GF-11..GF-14 absent                                                              |
| K3a                     | fails   | GL 0 of 10, GD 0 of 12, GP 0 of 4                                                |
| K3b                     | fails   | GL-5 absent; no Windows `not run` line in the runbook                            |
| K4a                     | fails   | §6 has a Not met list, but no group GF/GL/GD/GP line (template lacks the groups) |
| K5a                     | fails   | 0 of 5 P-3..P-7 rows (only P-1, P-2 exist)                                       |
| K5b                     | fails   | P-4 absent; "never click the page" count 0                                       |
| K1m, K2m, K3m, K4m, K5m | not met | no results recorded; `implementation.md` does not exist yet                      |

Exit code of the failing counts: each `[ n -eq expected ]` comparison returns 1.

## Green on entry

Guards that hold today and must keep holding (not red, by design):

- K1a: the six re-run rows exist (1 each); the change must not remove them.
- K3c: all eight cited `C` specs exist under `apps/web/src`.
- K5c: `prettier --check` on the runbook passes now (exit 0); `implementation.md` does not exist yet.
- K4a first half: the Not met list already exists in §6; the new part (group lines for GF, GL, GD, GP) fails.

## Test file hashes

| Test file | SHA-256                                                                                 |
| --------- | --------------------------------------------------------------------------------------- |
| none      | no test files written; automated checks are inline commands, manual checks have no hash |
