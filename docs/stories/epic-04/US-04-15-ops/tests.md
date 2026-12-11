---
artifact_type: test_report
story: US-04-15-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-11T09:42:38Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-15-ops/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-15-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-15-ops/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-14-web/spec.md, version: 3 }
---

# US-04-15-ops — Tests

R = `docs/runbooks/keyboard-verification.md`. Checks K-1 to K-9 are shell functions (script below),
run from the repository root; each exits 0 when met. No test file is created, so there are no
file hashes. Base commit 6396b30.

## Tests

| AC      | Check | What it proves                                                                                                       | Level         |
| ------- | ----- | -------------------------------------------------------------------------------------------------------------------- | ------------- |
| AC-2    | K-1   | "never `not met`", "date part", "if the form accepts one" are gone from R                                            | command       |
| AC-2    | K-2   | GL-6, GF-1, GF-6 and GD-1..4, GD-10..12 carry the re-run texts                                                       | command       |
| AC-2    | K-3   | unchanged GF, GL, GD rows equal base (spaces squeezed); regression guard                                             | command (git) |
| AC-1    | K-4   | 35 rows CL 12, CA 12, CE 4, CX 3, CG 4; every `C` row cites a `.spec.tsx`                                            | command       |
| AC-1    | K-9   | every `.spec.tsx` cited by a new row exists under `apps/web/src`                                                     | command       |
| AC-3    | K-5   | R holds the five scope phrases                                                                                       | command       |
| AC-5/6  | K-6   | CA-11 "320" and "horizontal page scroll"; "only CA-11 runs at 320 px"; P-9..13 `B`; P-13 SQL words; P-12 "2 minutes" | command       |
| all     | K-7   | `prettier --check R` exit 0; guard                                                                                   | command       |
| all     | K-8   | working tree changes only R, `docs/stories/epic-04/**`, harness state files; guard                                   | command (git) |
| AC-1, 3 | M-1   | group lines per column with observations and exact versions; smoke lines; kept results named                         | manual        |
| AC-4    | M-2   | each `not met` has defect and owning layer on its own line, or "none"                                                | manual        |
| AC-5    | M-3   | CA-11 line per column for both entry points: usable yes/no, horizontal scroll yes/no                                 | manual        |

## Stubs

None.

## Manual checks

All three are `not met` until the owner's pass is entered in `implementation.md` (D-03-09 (1)).
Evidence: the owner's results block, with a header (date, role "test account", exact browser
versions); no email, hostname, session value or UUID.

| Check | Steps                                                                                                                                                                                                                             | Evidence                                                                                              | Result  |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------- |
| M-1   | Owner runs CL, CA, CE, CX, CG (`B` rows in Chrome, Firefox, Safari-on; `C` rows in Chrome) and "Re-run (US-04-15-ops)"; Safari-default (Option+Tab) runs CL-1, CA-1 to CA-3, CA-7, GF-1, GD-1. Setup S-1, P-1, P-3 to P-13 first. | one observation line per group and column; smoke lines; the kept results (2026-12-07, -04, -02) named | not met |
| M-2   | Owner lists every `not met` / `not run` in R terms.                                                                                                                                                                               | each on its own line with defect and owning layer, or "none"                                          | not met |
| M-3   | Owner runs CA-11 at 320 px, Add from the list and from G-Active's Goal Details, in each column.                                                                                                                                   | per column and entry point: usable yes/no, horizontal scroll yes/no                                   | not met |

## Check script

```bash
R=docs/runbooks/keyboard-verification.md
row(){ grep "^| $1 " "$2" | tr -s ' '; }
has(){ [ "$(grep -cF -- "$2" "$1")" -ge 1 ]; }
rowhas(){ grep "^| $1 " $R | grep -qF -- "$2"; }
k1(){ for p in 'never `not met`' 'date part' 'if the form accepts one'; do [ "$(grep -cF -- "$p" $R)" = 0 ] || { echo "present: $p"; return 1; }; done; }
k2(){ local f=0; rowhas GL-6 "Status select" || { echo GL-6; f=1; }; rowhas GF-1 "one Tab stop, a button" || { echo GF-1; f=1; }
 for p in "opens the calendar" "today or later" "focus on today"; do rowhas GF-6 "$p" || { echo "GF-6 $p"; f=1; }; done
 for r in GD-1 GD-2 GD-3 GD-4 GD-10 GD-11 GD-12; do rowhas $r "Contributions section" || { echo $r; f=1; }; done; return $f; }
k3(){ local f=0; for r in GF-3 GF-4 GF-5 GF-7 GF-8 GF-9 GF-10 GF-12 GF-14 GF-15 GF-16 GL-1 GL-2 GL-3 GL-4 GL-5 GL-7 GL-8 GL-9 GL-10 GL-11 GD-5 GD-6 GD-7 GD-8 GD-9; do
 a=$(git show 6396b30:$R | grep "^| $r " | tr -s ' '); b=$(row $r $R); [ -n "$a" ] && [ "$a" = "$b" ] || { echo "differs: $r"; f=1; }; done; return $f; }
k4(){ local n; n=$(grep -cE "^\| (CL|CA|CE|CX|CG)-[0-9]+ +\| [BC] " $R); [ "$n" = 35 ] || { echo "rows=$n"; return 1; }
 for g in CL:12 CA:12 CE:4 CX:3 CG:4; do [ "$(grep -cE "^\| ${g%:*}-[0-9]+ +\| [BC] " $R)" = "${g#*:}" ] || { echo "group ${g%:*}"; return 1; }; done
 [ "$(grep -E "^\| (CL|CA|CE|CX|CG)-[0-9]+ +\| C " $R | grep -vc '\.spec\.tsx')" = 0 ] && [ "$(grep -cE "^\| (CL|CA|CE|CX|CG)-[0-9]+ +\| C " $R)" -ge 1 ]; }
k5(){ local f=0; for p in "Scope of the US-04-15-ops pass" "Re-run (US-04-15-ops)" "sixteen smoke rows" "Date-<browser>" "P-3 to P-13"; do has $R "$p" || { echo "missing: $p"; f=1; }; done; return $f; }
k6(){ local f=0; rowhas CA-11 320 || f=1; rowhas CA-11 "horizontal page scroll" || f=1; has $R "only CA-11 runs at 320 px" || f=1
 for r in P-9 P-10 P-11 P-12 P-13; do grep -qE "^\| $r +\| B " $R || { echo "$r mark"; f=1; }; done
 for p in "pnpm db:psql" "finalized_at" "never an agent"; do rowhas P-13 "$p" || { echo "P-13 $p"; f=1; }; done; rowhas P-12 "2 minutes" || { echo P-12; f=1; }; return $f; }
k7(){ pnpm exec prettier --check $R >/dev/null; }
k8(){ git status --short | grep -vE "docs/runbooks/keyboard-verification.md|docs/stories/epic-04/|docs/workflow/(history.jsonl|workflow-state.yaml)" ; [ $? -ne 0 ]; }
k9(){ local f=0; for s in $(grep -E "^\| (CL|CA|CE|CX|CG)-[0-9]+ " $R | grep -o "[a-z-]*\.spec\.tsx" | sort -u); do [ -n "$(find apps/web/src -name $s)" ] || { echo "no file: $s"; f=1; }; done; grep -qE "^\| (CL|CA|CE|CX|CG)-" $R || f=1; return $f; }
for k in k1 k2 k3 k4 k5 k6 k7 k8 k9; do $k >/dev/null 2>&1; echo "$k exit=$?"; done
```

## Red run

Command: `bash <script above>` at base 6396b30, from the repository root. Failing checks exit 1
(each one for the missing runbook text, not a script error):

- K-1 exit 1: R still holds "never `not met`", "date part", "if the form accepts one".
- K-2 exit 1: GL-6, GF-1, GF-6 and GD-1..4, GD-10..12 lack the re-run texts.
- K-4 exit 1: 0 of 35 CL/CA/CE/CX/CG rows exist.
- K-5 exit 1: none of the five scope phrases is in R.
- K-6 exit 1: CA-11 and P-9..P-13 rows are missing; "only CA-11 runs at 320 px" absent.
- K-9 exit 1: no CL/CA/CE/CX/CG row exists to cite a spec (the file existence of the 10 cited
  specs was confirmed separately; the plan's `C` cites resolve under `apps/web/src`).
- M-1, M-2, M-3: `not met` (manual).

Green on entry (guards, by design): K-3 exit 0 (the rows to keep equal the base), K-7 exit 0
(R formatted), K-8 exit 0 (no file outside R and the story folder changed). They fail only if
IMPLEMENTATION changes a kept row, breaks formatting or touches another file.

## Test file hashes

None: checks are commands in this file; manual checks have no hash.
