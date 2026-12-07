---
artifact_type: test_report
story: US-03-15-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-07T09:30:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-15-ops/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-15-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-15-ops/plan.md, version: 1 }
---

# US-03-15-ops: Tests

The plan names no script path, so each automated check is a one-line command (no file, no hash).
`F=docs/runbooks/keyboard-verification.md`; `row ID` = `grep -E "^\| ID " $F`. A check passes when the
command exits 0; "absent" checks use `! grep -qF`. Strings are the spec's "Row texts" wording.

## Tests

| ID   | AC   | Check (command)                                                                                                                                                                | Level  |
| ---- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| K-1  | AC-1 | `row GF-1 \| grep -qF "not a Tab stop"`                                                                                                                                        | script |
| K-2  | AC-1 | `row GP-2 \| grep -qF "Delta shown as text"`                                                                                                                                   | script |
| K-3  | AC-1 | `row GF-7` contains each of: `Escape`, `hold Enter`, `other than the shown one`, `Cmd+Enter (run 2)`, `Safari`, `reopen` (six `grep -qF`)                                      | script |
| K-4  | AC-1 | Rules line (`grep -m1 "Rules:" $F`) contains `D-03-36`, `D-03-37`, `D-03-40`                                                                                                   | script |
| K-5  | AC-1 | `! grep -qF "preselected and changeable" $F` and `! grep -qF "browser behaviour is never" $F`                                                                                  | script |
| K-6  | AC-2 | `row GF-2 \| grep -qF "Project text takes no focus"`; `row GF-3 \| grep -qF "Priority group"`; `row GF-11 \| grep -qF "not a Tab stop"`                                        | script |
| K-7  | AC-2 | `row GL-4` contains `Escape` and `other than the shown one`                                                                                                                    | script |
| K-8  | AC-2 | `grep -qF "Re-run (US-03-15-ops)" $F`                                                                                                                                          | script |
| K-9  | AC-2 | GL-5 row identical to HEAD: `diff <(row GL-5) <(git show HEAD:$F \| grep -E "^\| GL-5 ")` (guard, green by design)                                                             | script |
| K-10 | AC-2 | `pnpm exec prettier --check $F` (guard, green by design; must stay 0 after edits)                                                                                              | script |
| K-11 | AC-3 | Manual: owner runs "Re-run (US-03-15-ops)" per spec Steps 2-4 (GP-2, GF-1, GF-2, GF-3, GF-11, GF-7, GL-4; GF-1 also Safari-default); evidence = results in `implementation.md` | manual |
| K-12 | AC-4 | Manual: each `not met` in `implementation.md` has defect and layer `web` on its own line; `git diff --stat` touches only the runbook and `docs/stories/epic-03/US-03-15-ops/*` | manual |

K-11 evidence to capture: header (date, owner, Chrome/Firefox/Safari versions, dev-tools Tab stop);
one observed line per group GF, GL, GP and column; GF-7 and GL-4 yes / no per browser (list opened on
Enter, held Enter reopened, choice reopened); GF-1 project Tab order; kept-results line naming
US-03-13-ops 2026-12-04 and US-00-18-ops 2026-12-02. No screenshot, credential, hostname or UUID.

## Stubs

None.

## Red run

Run against the unchanged runbook (base dc66b68), each check as above.

| ID      | Result  | Reason                                                                                          |
| ------- | ------- | ----------------------------------------------------------------------------------------------- |
| K-1     | fail    | GF-1 has no "not a Tab stop" (0 matches in file)                                                |
| K-2     | fail    | GP-2 has no "Delta shown as text"                                                               |
| K-3     | fail    | GF-7 contains none of the six strings (old "Create only (Edit `n/a`: no select)" text)          |
| K-4     | fail    | Rules line ends at D-03-10; no D-03-36, D-03-37, D-03-40                                        |
| K-5     | fail    | "preselected and changeable" present (2), "browser behaviour is never" present (1)              |
| K-6     | fail    | GF-2 lacks "Project text takes no focus"; GF-3 lacks "Priority group"; GF-11 lacks the new text |
| K-7     | fail    | GL-4 lacks "other than the shown one" and "Escape"                                              |
| K-8     | fail    | heading "Re-run (US-03-15-ops)" absent (0)                                                      |
| K-9     | pass    | GL-5 untouched guard: green on entry by design                                                  |
| K-10    | pass    | prettier exit 0 on the current runbook: guard, green by design                                  |
| K-11/12 | not met | manual; no owner results yet (`implementation.md` not written)                                  |

Exit codes: K-1..K-8 exit 1; K-9, K-10 exit 0. K-9/K-10 are regression guards (the story must not
change GL-5 and must leave the file prettier-clean), not proofs of new behavior.

## Green on entry

Not a re-entry. K-9 and K-10 pass by design (see Red run).

## Test file hashes

No test files: checks are commands and manual rows (none hashed).
