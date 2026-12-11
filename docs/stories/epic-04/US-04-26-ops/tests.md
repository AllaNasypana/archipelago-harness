---
artifact_type: test_report
story: US-04-26-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-11T20:12:13Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-26-ops/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-26-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-26-ops/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-25-web/spec.md, version: 3 }
feedback:
  - { at: 2026-12-11T20:11:03Z, from: REVIEW, key: test_gap }
---

# US-04-26-ops: Tests

The automated checks are one script, in "Check script" below (US-04-15-ops form). Run it from the
repository root as `bash <script above>`: one PASS/FAIL line per check, exit 1 on any FAIL. It
reads only `docs/runbooks/keyboard-verification.md` (R) and `apps/web/src`, and runs
`pnpm format:check`. No check file is created (spec → Out of scope). Check names below are the
prefixes it prints.

## Tests

| AC   | Check (printed prefix)                                                                                                                                    | Level   |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | `AC-1 CA-1`, `CA-2`, `CA-4` ((a) to (d), G-Search, Search-1, "Select a goal", two `C` citations), `CA-6`, `CA-7`, `CA-10`, `CA-11`, `CE-1`, `CG-1`        | script  |
| AC-1 | `AC-1 pnpm format:check` (exit 0)                                                                                                                         | command |
| AC-2 | `AC-2 P-14 row`, `expected`, `follows P-13`; `l.59` (and old gone), `l.81`, `l.101`; `CL-13` steps (1) to (6), Back, Forward, Cmd+R, G-Gamma, after CL-12 | script  |
| AC-3 | `AC-3 line 3` (five D-04 IDs), `line 5`, `re-run heading once`, `scope paragraph once`, `re-run table`, `§6 pass paragraph`, `§6 build commit`            | script  |
| AC-3 | `AC-3 CA-5 / CA-12 / CL-12`: R cites the new path, the old name is gone, the cited test name is in that file (`grep -rlF`)                                | script  |
| AC-4 | M-1                                                                                                                                                       | manual  |
| AC-5 | M-2                                                                                                                                                       | manual  |
| AC-6 | M-3                                                                                                                                                       | manual  |

### Manual checks (recorded `not met`; no hash)

Environment: local dev stack (`pnpm db:up`, web and api on the build commit), the owner's macOS
Chrome, Firefox and Safari; data S-1 to S-4 and P-14 made by the owner. Only the owner can run
them; the implementor asks and records the owner's chat answers.

- **M-1 (AC-4)** Steps: the owner runs every row of "Re-run (US-04-26-ops)" in Chrome, Firefox,
  Safari-on; Safari-default runs CA-1 and CA-2 with Option+Tab. Evidence in `implementation.md`:
  header (date, role `owner`, exact browser versions, build commit); one line per group (CA, CE,
  CG, CL-13) and column with what was observed; CA-4 items 1 to 3 in words per browser; kept
  results named. A bare "met" is not evidence. Result: `not met`.
- **M-2 (AC-5)** Steps: at 320 px run CA-11 from the list (Project select) and from G-Active's
  Goal Details, per column. Evidence: one CA-11 line per column and entry point: usable yes/no,
  every field reached by Tab yes/no, horizontal page scroll yes/no. Result: `not met`.
- **M-3 (AC-6)** Steps: list every `not met` run; a Firefox Ctrl+Enter miss on CA-6 goes under F-6
  (EPIC-11). Evidence: Not met list with row, column, page, width, defect, owning layer and a
  backlog-amend request for a web or api story; or "none". Nothing is fixed here. Result:
  `not met`.

## Check script

```bash
set -u
RB=docs/runbooks/keyboard-verification.md
SRC=apps/web/src
fails=0

row() { grep -m1 -E "^\| $1 +\|" "$RB" || true; }
has() { # <check> <text> <needle>
  if printf '%s' "$2" | grep -qF -- "$3"; then echo "PASS $1"; else echo "FAIL $1: missing '$3'"; fails=$((fails + 1)); fi
}
lacks() {
  if printf '%s' "$2" | grep -qF -- "$3"; then echo "FAIL $1: still has '$3'"; fails=$((fails + 1)); else echo "PASS $1"; fi
}
section() { awk -v h="$1" 'index($0, h) == 1 { on = 1; next } on && /^##/ { exit } on' "$RB"; }
cites() { # <check> <row text> <runbook path> <test name>  (runbook cites path; spec file has name)
  has "$1 runbook cites $3" "$2" "$3"
  if grep -rlF -- "$4" "$SRC" | grep -qF -- "$3"; then echo "PASS $1 name found in $3"; else echo "FAIL $1: '$4' not in $3"; fails=$((fails + 1)); fi
}

L3=$(sed -n 3p "$RB"); L5=$(sed -n 5p "$RB")
CA1=$(row CA-1); CA2=$(row CA-2); CA4=$(row CA-4); CA5=$(row CA-5); CA6=$(row CA-6); CA7=$(row CA-7)
CA10=$(row CA-10); CA11=$(row CA-11); CA12=$(row CA-12); CE1=$(row CE-1); CG1=$(row CG-1)
CL12=$(row CL-12); CL13=$(row CL-13); P13=$(row P-13); P14=$(row P-14)

# AC-1
has "AC-1 CA-1 focus on Project" "$CA1" "focus on Project"
lacks "AC-1 CA-1 no focus on Goal" "$CA1" "focus on Goal"
has "AC-1 CA-2 order" "$CA2" "Close, Project, Goal, Date, Hours, Minutes, Note, Cancel, Add Contribution"
for s in "(a)" "(b)" "(c)" "(d)" "G-Search" "Search-1" "Select a goal"; do has "AC-1 CA-4 $s" "$CA4" "$s"; done
cites "AC-1 CA-4" "$CA4" "hooks/use-contribution-form-project.spec.tsx" "keeps the Goal when the Project chosen is its own (AC-4)"
cites "AC-1 CA-4" "$CA4" "contribution-form/index.spec.tsx" "shows the default search field above 8 Projects and none at 8 or fewer (AC-6)"
has "AC-1 CA-6 Project included" "$CA6" "from a field, Project included"
has "AC-1 CA-6 F-6 note kept" "$CA6" "F-6"
has "AC-1 CA-7 only Search-1" "$CA7" "only Search-1"
has "AC-1 CA-10 Project then Goal text" "$CA10" "Project (Alpha), then Goal, are text, neither a stop"
lacks "AC-1 CA-10 no old text" "$CA10" "Goal is text"
has "AC-1 CA-11 Project select" "$CA11" "Project select"
has "AC-1 CE-1 Project then Goal text" "$CE1" "Project, then Goal, are text, neither a stop"
lacks "AC-1 CE-1 no old text" "$CE1" "Goal is text"
has "AC-1 CG-1 Project filter" "$CG1" "Project filter on Alpha"
has "AC-1 CG-1 Goal filter" "$CG1" "Goal filter on G-Active"
if pnpm format:check >/dev/null 2>&1; then echo "PASS AC-1 pnpm format:check"; else echo "FAIL AC-1 pnpm format:check"; fails=$((fails + 1)); fi

# AC-2
RBALL=$(cat "$RB")
has "AC-2 P-14 row" "$P14" "G-Search"
has "AC-2 P-14 expected" "$P14" "Alpha, then Search-1"
n13=$(grep -n -m1 -E '^\| P-13 ' "$RB" | cut -d: -f1); n14=$(grep -n -m1 -E '^\| P-14 ' "$RB" | cut -d: -f1)
if [ -n "${n13:-}" ] && [ -n "${n14:-}" ] && [ "$n14" -eq $((n13 + 1)) ]; then echo "PASS AC-2 P-14 follows P-13"; else echo "FAIL AC-2 P-14 not directly after P-13"; fails=$((fails + 1)); fi
has "AC-2 l.59" "$RBALL" "P-3 to P-14"
lacks "AC-2 l.59 old" "$RBALL" "P-3 to P-13)"
has "AC-2 l.81" "$RBALL" "P-14 follows P-13"
has "AC-2 l.101" "$RBALL" "steps (b) to (d) of CA-4 (P-14)"
has "AC-2 CL-13 row" "$CL13" "CL-13"
for s in "(1)" "(2)" "(3)" "(4)" "(5)" "(6)" "Back" "Forward" "Cmd+R" "G-Gamma" "Gamma (archived)"; do has "AC-2 CL-13 $s" "$CL13" "$s"; done
nl12=$(grep -n -m1 -E '^\| CL-12 ' "$RB" | cut -d: -f1); nl13=$(grep -n -m1 -E '^\| CL-13 ' "$RB" | cut -d: -f1)
if [ -n "${nl12:-}" ] && [ -n "${nl13:-}" ] && [ "$nl13" -eq $((nl12 + 1)) ]; then echo "PASS AC-2 CL-13 follows CL-12"; else echo "FAIL AC-2 CL-13 not directly after CL-12"; fails=$((fails + 1)); fi

# AC-3
for d in D-04-32 D-04-33 D-04-34 D-04-41 D-04-42; do has "AC-3 line 3 $d" "$L3" "$d"; done
has "AC-3 line 5" "$L5" "US-04-26-ops re-checks the rows the Project fields changed"
c=$(grep -c '^### Re-run (US-04-26-ops)' "$RB"); [ "$c" = 1 ] && echo "PASS AC-3 re-run heading once" || { echo "FAIL AC-3 re-run heading count $c"; fails=$((fails + 1)); }
c=$(grep -c 'Scope of the US-04-26-ops pass' "$RB"); [ "$c" = 1 ] && echo "PASS AC-3 scope paragraph once" || { echo "FAIL AC-3 scope paragraph count $c"; fails=$((fails + 1)); }
RR=$(section '### Re-run (US-04-26-ops)')
for s in "CA-1, CA-2" "CA-4, CA-6 (two runs), CA-7, CA-10, CA-11 (both)" "CE-1" "CG-1" "CL-13" "smoke (Option+Tab)" "D-03-09 (2)"; do has "AC-3 re-run table $s" "$RR" "$s"; done
S6=$(section '## 6. Results template')
has "AC-3 §6 pass paragraph" "$S6" "The US-04-26-ops pass has group lines CA, CE, CG and CL"
has "AC-3 §6 build commit" "$S6" "build commit"
cites "AC-3 CA-5" "$CA5" "contribution-form/index.spec.tsx" "moves from Hours to Minutes and from Minutes to Note on Enter and never submits"
lacks "AC-3 CA-5 old name" "$CA5" '`contribution-form.spec.tsx`'
cites "AC-3 CA-12" "$CA12" "add-contribution/index.spec.tsx" "keeps the open dialog, its values and its requestId when the re-read no longer o"
lacks "AC-3 CA-12 old name" "$CA12" '`add-contribution.spec.tsx`'
cites "AC-3 CL-12" "$CL12" "contribution-list-error/index.spec.tsx" "calls onRetry once per click on Try again"
cites "AC-3 CL-12" "$CL12" "load-more/index.spec.tsx" "shows no alert unless it fa"
cites "AC-3 CL-12" "$CL12" "restore-contribution/index.spec.tsx" "shows the destructive error toast and the same button again after a failure"
for o in contribution-list-error load-more restore-contribution; do lacks "AC-3 CL-12 old $o" "$CL12" "\`$o.spec.tsx\`"; done

echo "---"; [ "$fails" -eq 0 ] && echo "ALL PASS" || echo "$fails FAILED"
[ "$fails" -eq 0 ]
```

## Stubs

None.

## Red run

At base 688cf5c, `bash <script above>`: exit 1, 67 FAIL. Every FAIL is a missing or old runbook
text (`missing '<needle>'`, `still has '<old text>'`, "not directly after"), none a script error.
Failing groups: CA-1, CA-2, CA-4 (7 texts, 2 citations), CA-6, CA-7, CA-10 (2), CA-11, CE-1 (2),
CG-1 (Project filter); P-14 (row, expected, position), l. 59 (2), l. 81, l. 101; CL-13 (row, 11
texts, position); line 3 (5), line 5, both headings, re-run table (7), §6 (2); CA-5, CA-12, CL-12
new paths (5) and old names (5). Passing at base, kept as guards: `pnpm format:check`, CA-6 "F-6",
CG-1 "Goal filter on G-Active", and the seven `name found in <spec file>` checks.

## Green on entry

Re-entry (REVIEW F1): the script moved here unchanged but for its shebang and two comment lines;
IMPLEMENTATION has already edited R, so every check passes now. `bash <script above>` at 2026-12-11T20:13Z: exit 0, 77 PASS, 0 FAIL ("ALL PASS").

## Feedback addressed

| Finding | Change                                                                                                                                          |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| F1      | Script body moved into "Check script", run as `bash <script above>`; `infra/checks/` deleted; hash row replaced by "no file". Checks unchanged. |
| F2      | No change here: it belongs to IMPLEMENTATION and the owner (re-ask at 320 px per browser and entry point).                                      |

## Test file hashes

None: the checks are the script in this file; manual checks have no hash.
