---
artifact_type: test_report
story: US-00-18-ops
layer: ops
version: 3
status: DRAFT
updated_at: 2026-12-02T09:20:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-18-ops/story.md, version: 4 }
  - { path: docs/stories/epic-00/US-00-18-ops/spec.md, version: 6 }
  - { path: docs/stories/epic-00/US-00-18-ops/plan.md, version: 3 }
---

# US-00-18-ops — Tests (checks)

AC-1…AC-5 are manual checks (plan → AC → test matrix; stage-contract → Manual checks). Automated
commands guard the documents. Row wording lives in the runbook (spec "Checklist rows"); this file
holds the check, steps and evidence. No test file, no hash. Run from the repository root:
`R=docs/runbooks/keyboard-verification.md`, `I=docs/stories/epic-00/US-00-18-ops/implementation.md`.
`IDS` = S-1…S-4, P-1, P-2, M-1…M-13, F-1…F-12, T-1…T-6, V-1…V-3, D-1…D-5, D-6a…d, D-7a…d, D-8, N-1…N-8.
Row shape assumed by the checks (plan Row 1): `| ID | mark | width | action | expected |`, mark in
the second cell.

## Tests

| AC     | Check                                       | Kind      | Status                   |
| ------ | ------------------------------------------- | --------- | ------------------------ |
| AC-1   | MC-1 Pass in three browsers (four columns)  | manual    | not met                  |
| AC-2   | MC-2 Header menus M-1…M-13                  | manual    | not met                  |
| AC-3   | MC-3 Forms F-1…F-12, Create and Edit        | manual    | not met                  |
| AC-4   | MC-4 T-, V-, D-, N- rows                    | manual    | not met                  |
| AC-5   | MC-5 Exception lists                        | manual    | not met                  |
| all    | CMD-1 prettier check of `$R` and `$I`       | automated | green on entry (guard)   |
| all    | CMD-2 no change under apps, packages, infra | automated | green on entry (guard)   |
| AC-1   | CMD-3 no stale v4 column or wording in `$R` | automated | fails                    |
| AC-1   | CMD-4 every row of IDS has a mark B or C    | automated | fails                    |
| AC-1   | CMD-5 marks equal spec "Checklist rows"     | automated | fails                    |
| AC-1   | CMD-6 every C row names a `.spec.tsx`       | automated | green on entry (vacuous) |
| AC-1…4 | CMD-7 spec v6 row content                   | automated | fails                    |
| AC-1…4 | CMD-8 every row ID of IDS present           | automated | fails                    |
| all    | CMD-9 hygiene: no email, URL                | automated | green on entry (guard)   |
| AC-1   | CMD-10 vocabulary, six sections             | automated | fails                    |
| AC-1   | CMD-11 `$I` is the empty v6 template        | automated | fails                    |

### Automated commands

- **CMD-1** `pnpm exec prettier --check $R $I` exits 0.
- **CMD-2** `git status --porcelain | grep -E "apps/|packages/|infra/|\.github/"` prints nothing (grep exit 1).
- **CMD-3** `grep -n -i "safari-off\|record as an observation\|current stable" $R` prints nothing
  (columns are Chrome, Firefox, Safari-on, Safari-default; S-2 notes exact versions; M-4, M-5, M-9
  state an expected landing, D-03-10).
- **CMD-4** for each ID of IDS: `grep -qE "^\| $ID +\| *[BC] *\|" $R`; prints `no-mark <ID>` on a miss.
- **CMD-5** same loop with the exact mark of spec "Checklist rows", prints `want-B` / `want-C <ID>`.
  B: M-1, M-4, M-5, M-7, M-8, M-9, M-10, M-12, M-13; F-1, F-2, F-8, F-10, F-11, F-12; T-1, T-2, T-4,
  T-5, T-6; V-1, V-2, V-3; D-2, D-6a…d, D-7b, D-7c; N-1, N-2, N-3, N-4, N-6.
  C: M-2, M-3, M-6, M-11; F-3, F-4, F-5, F-6, F-9; T-3; D-1, D-3, D-4, D-5, D-7a, D-7d, D-8; N-5, N-7, N-8.
  (F-7 is `n/a` everywhere, no mark expected; the spec lists none.)
- **CMD-6** `grep -E "^\| [A-Z]-[0-9a-d]+ +\| *C *\|" $R | grep -v spec` prints nothing: each C row
  cites its spec. Vacuous now (no C rows); it turns red if a C row is written without a spec.
- **CMD-7** `grep -qE "^\| <pattern>" $R` for each: `S-1.*db:up`, `S-2.*exact`,
  `S-3.*Press Tab to highlight`, `S-4.*Keyboard navigation`, `F-7.*n/a`, `F-12.*sticky`,
  `T-6.*sticky`, `V-3.*sticky`, `D-7c.*toggle`, `M-9.*chosen`, `M-4.*languages menu button`,
  `T-1.*Create Project`; prints `missing /<pattern>/`.
- **CMD-8** each ID of IDS matches `^\| $ID ` in `$R`; prints `missing <ID>`.
- **CMD-9** `grep -n -i -E "[A-Za-z0-9._-]+@[A-Za-z0-9.-]+\.[a-z]+|https?://" $R $I` prints nothing.
- **CMD-10** `$R` contains `browser-only` and `covered`, and sections `^## 1\. ` … `^## 6\. `;
  `grep -n -i "macOS version\|screenshot" $R | grep -vi "no screenshot\|not"` prints nothing.
- **CMD-11** `$I` contains `Safari-default`, `dev-tools`, `Not met`, `Not run`, `owner`, and
  `grep -n -i "Safari-off\|results table\|evidence note\|macOS version" $I` prints nothing.
  REVIEW still reads that no result is entered by the implementor.

### Environment for every manual check

- macOS; Chrome, Firefox, Safari with exact versions noted (S-2); Safari with "Press Tab to
  highlight each item on a webpage" on (full checklist) and off = Safari-default (six smoke rows,
  Option+Tab) (S-3). No macOS version, no Keyboard navigation state recorded (D-03-09 (3)).
- `pnpm db:up`, api and web per `README.md`, HTTPS origin (S-1); one test account, Projects "Alpha"
  (P1, with description) and "Beta" (P2, archived) (P-1, P-2); locale `en`, zoom 100%, no
  key-handling extension (S-4). Widths 320, 360, 1280 px; F-12, T-6, V-3 in a ~500 px high window.
- Run by the owner: IMPLEMENTATION cannot drive Safari or Firefox (spec "Steps in order"). Evidence
  for every check goes into `$I` only: header, group lines with an observation, exception lists. No
  per-cell table, no screenshot (D-03-09 (4)).

### MC-1 (AC-1) Pass in three browsers

Steps: S-1…S-4, P-1, P-2; run runbook section 5 in Chrome, Firefox, Safari-on (full) and the six
smoke rows T-1, V-1, M-10, F-1, D-2, D-3 in Safari-default (Option+Tab for links and buttons).
Evidence in `$I`: header (check date, role `owner`, exact versions of the three browsers, dev-tools
Tab stop yes / no); one line per group M, F, T, V, D, N and column with a result and what was
observed in words (D-6b, N-4, T-2 landings named); Safari-default has M, F, T, V, D only, N is
`n/a`; `met except <IDs>` only when each ID is on an exception list; `n/a` carries its reason in the
runbook row; no browser wholly `not run`. A line without an observation, or a missing header field,
is `not met` for the pass (NFR-005, D39, D-03-09 (1)–(6), D-03-01 item 6). Result now: not met.

### MC-2 (AC-2) Header menus, M-1…M-13

Steps: languages menu at 320 px (M-1…M-8), EN / УКР toggle at 360 px (M-9), profile menu at 320 and
360 px (M-10…M-13), by the keys the rows list. Evidence in the M lines: opening keys and focus on
the first option; arrows stop at the ends; Home / End; Enter / Space; Escape to the button; Tab
closes and moves on; typeahead; menu below 360 px, toggle at 360 px; the single option "Log out";
after a language switch the focus is on the languages menu button (320 px, M-4, M-5) or the chosen
option (360 px, M-9) as an expected result, elsewhere `not met`, layer `web` (D-03-10). Rules:
FR-045, D34, D38. Result now: not met.

### MC-3 (AC-3) Create Project and Edit Project, F-1…F-12

Steps: at 1280 px each row for Create and for Edit (from "Alpha"). Evidence in the F lines: Tab order
equals the visual order, Shift+Tab the exact reverse (F-10); visible focus (F-2); Enter per FR-051
(F-3…F-5, F-8); Ctrl/Cmd+Enter submits once (F-6); F-7 `n/a` with the row's reason; Cancel asks
nothing (F-9); Cmd+R and Cmd+W show the browser's own confirmation on a changed form, none on an
unchanged one (F-11); no focused control under the sticky header (F-12). Rules: NFR-005, FR-051,
FR-050, D37, D-03-09 (7). Result now: not met.

### MC-4 (AC-4) Table, details, dialogs, navigation: T-1…T-6, V-1…V-3, D-1…D-8, N-1…N-8

Steps: Projects List and Project Details at 1280 px (T-6, V-3 in a ~500 px window); Archive and
Unsaved Changes dialogs (D-1…D-8); sidebar expanded and collapsed at 1280 px (N-1…N-4); drawer at
360 px (N-5…N-8). Evidence in the T, V, D, N lines: Tab order as built (T-1); table semantics (T-2,
else `not run` with reason); only links and actions are Tab stops (T-5); Archive dialog opens on
Cancel, loops, Escape returns to Archive, confirm and Restore land on the page title; the four
leaves open Unsaved Changes with Stay on Page and Discard Changes only (D-6a…d; D-6b landing
recorded, expected page title, O1; D-7c focus on the toggle); sidebar and drawer order, Collapse
keeps focus, N-4 cue named (`none` is `not met`). Rules: NFR-005, FR-050, D32, D-03-08, D-03-09 (7).
Result now: not met.

### MC-5 (AC-5) Exception lists

Steps: for each `not met` in MC-1…MC-4 add a line to the Not met list; list a layout overflow seen
along the way (C1); `not run` goes on the Not run list. Evidence: Not met line has ID, row, column,
page and width, one-line defect, owning layer (`web`, `api`, `ops`); Not run line has ID, row,
column, reason, who can run it; a plain-Tab skip of a link or button in Safari-default is no entry,
a control Option+Tab does not reach is; CMD-2 shows no fix under `apps/` or `packages/`.
Result now: not met.

## Stubs

None.

## Red run

Command: the loops above, in one shell script; every failing check prints its misses.

| Check  | Exit / output                        | Reason                                                                                               |
| ------ | ------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| CMD-3  | grep exit 0, 7 lines                 | draft has Safari-off columns and "current stable" (v4)                                               |
| CMD-4  | 66 `no-mark` lines (all IDs)         | draft rows have no mark cell                                                                         |
| CMD-5  | 35 `want-B`, 20 `want-C`             | follows from CMD-4: no marks yet                                                                     |
| CMD-7  | 9 of 12 patterns missing             | S-2 exact versions, S-4 note, F-7 `n/a`, sticky F-12, T-6, V-3, D-7c toggle, M-9, M-4 landing (v6)   |
| CMD-8  | `missing` F-10, F-11, F-12, T-6, V-3 | the five new rows are absent                                                                         |
| CMD-10 | `no-browser-only`, `no-covered`      | the vocabulary of marks is absent                                                                    |
| CMD-11 | 3 `lacks` lines, 7 stale lines       | `$I` is the v4 report: Safari-off, results table, evidence note; no Safari-default, Not met, Not run |
| MC-1…5 | manual, `not met`                    | no header, group line or exception list under spec v6                                                |

## Green on entry

- CMD-1: both files are prettier-clean now; a guard for the rewrite.
- CMD-2: nothing under `apps/`, `packages/`, `infra/`, `.github/` is changed at entry; a scope guard.
- CMD-6: no C row exists in the v4 draft, so nothing to fail; it guards the new rows (see CMD-4, CMD-5).
- CMD-9: no email or URL in `$R` or `$I`; a guard.

## Test file hashes

No test file: manual checks and commands carry no hash.
