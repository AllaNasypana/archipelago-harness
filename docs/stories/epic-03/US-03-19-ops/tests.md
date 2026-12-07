---
artifact_type: test_report
story: US-03-19-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-07T20:55:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-19-ops/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-19-ops/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-19-ops/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-18-web/spec.md, version: 5 }
---

# US-03-19-ops: Tests (checks)

No unit-test files: this story edits one runbook, so the checks are the `grep`/`awk`/`git`/`prettier`
commands of spec "Verification" (plan: no script path), run from the repository root. `R` =
`docs/runbooks/keyboard-verification.md`; `row X` = `grep "^| X " R`; a phrase check passes when
`grep -cF "<phrase>"` on that row prints 1 (on R, per K-1 an absolute count). No file is created
besides this report, so there are no hashes. Manual checks are recorded `not met` (stage-contract ->
Manual checks).

## Tests

| AC       | Check | Command / steps                                                                                                                                                                 | Level  |
| -------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| AC-1     | K-1   | `grep -cF "Safari keeps it closed" R` = 0 and `grep -cF "Space or Arrow Down in Safari" R` = 0                                                                                | script |
| AC-1     | K-2   | rows GF-7 and GL-4 each hold "in any of the three" and "Tab closes the list"; row GF-7 holds "a letter"                                                                         | script |
| AC-2     | K-3   | GF-1, GL-1 "no hidden control"; GF-3 "never a hidden control"; GF-2 "option looks"; GF-11 "one stop each way"; GL-4 "in the search field"; GL-5 "recorded on the GL-4 line"; §4 bullet (`awk '/^- \*\*Visible focus/,/^- A Next/' R \| tr '\n' ' '`) "soft primary fill" | script |
| AC-2     | K-4   | `grep -c "Windows" R` = 0                                                                                                                                                       | script |
| AC-2     | K-5   | rows GF-13, GL-10 equal (`tr -s ' '`) in `git show 1b09685:R` and R (guard, green now)                                                                                          | script |
| AC-2/3   | K-11  | kept phrases in GF-1, GF-2, GF-3, GF-11 per spec K-11 (guard, green now, must stay)                                                                                             | script |
| AC-3     | K-6   | R holds "Re-run (US-03-19-ops)", "Scope of the US-03-19-ops pass", "D-03-46", "Select-<browser>"                                                                                | script |
| AC-3     | K-7   | R holds "miss (GF-7 (3)"                                                                                                                                                        | script |
| AC-5     | K-8   | row P-8 holds "9 options" and "12 options"; `grep -cE "^\| (GF-16\|GL-11) +\| B " R` = 2; row GF-16 holds "Search projects…"; R holds "P-3 to P-8"                              | script |
| all      | K-9   | `pnpm exec prettier --check R` exits 0 (guard, green now)                                                                                                                       | script |
| AC-4     | K-10  | `git diff --stat -- . ':!docs/workflow' ':!docs/stories/epic-03/backlog.md'` touches only R and `docs/stories/epic-03/US-03-19-ops/*` (guard)                                    | script |
| AC-1     | M-1   | Owner's GF-7 and GL-4 lines per full column (Chrome, Firefox, Safari-on): list opened on Enter, held Enter reopened, choice reopened, focus while open. Evidence: group lines in `implementation.md` §6 | manual |
| AC-3     | M-2   | Header (date, `owner`, browser versions, dev-tools Tab stop); kept results named by story and date; Safari-default GF-1 and GL-1 smoke lines (Option+Tab). Evidence: header and group lines | manual |
| AC-4     | M-3   | Every `not met` has defect and layer on its own line, or "none". Evidence: Not met list                                                                                          | manual |
| AC-5     | M-4   | GF-16 / GL-11 lines per column: narrowing, "No matches", Arrow Down / Up, Enter picks first match, Escape / Tab close, caret and focus in words, `field-focus` border. Evidence: group lines | manual |

## Stubs

None.

## Red run

Command: the checks above, in one shell block against R at 1b09685 (no edit made).

| Check | Result now | Reason                                                                                      |
| ----- | ---------- | ------------------------------------------------------------------------------------------- |
| K-1   | fail       | "Safari keeps it closed" 2, "Space or Arrow Down in Safari" 2 (Safari exception present)    |
| K-2   | fail       | GF-7 and GL-4 hold none of the three phrases (0 each)                                        |
| K-3   | fail       | all eight phrases 0 (old select text, no "soft primary fill")                                |
| K-4   | fail       | 3 lines with "Windows" (GL-5 row, §6 item 4 over two lines)                                  |
| K-6   | fail       | all four strings 0 (no pass section, no D-03-46)                                             |
| K-7   | fail       | "miss (GF-7 (3)" 0                                                                           |
| K-8   | fail       | P-8 absent: 0 / 0 option phrases, 0 `B` rows GF-16 / GL-11, "Search projects…" 0, "P-3 to P-8" 0 |
| M-1..M-4 | not met | manual, no results recorded                                                                  |

Failures are the missing runbook text, not a command error: each `grep` ran and matched the
stated count; K-9 ran prettier without an error.

## Green on entry

Guards that must stay green after the edit (not red by design):

- K-5: GF-13 and GL-10 equal with spaces squeezed.
- K-9: prettier check exits 0 (the implementor re-runs it after the edit).
- K-11: all eight kept phrases found (1 each).
- K-10: no diff outside the runbook and story files today (orchestrator-owned paths excluded).

## Test file hashes

| Test file | SHA-256                                                         |
| --------- | --------------------------------------------------------------- |
| none      | no test file written; the checks are commands (see Tests)       |
