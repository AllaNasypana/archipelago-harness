---
artifact_type: test_report
story: US-00-18-ops
layer: ops
version: 6
status: APPROVED
updated_at: 2026-12-02T20:04:45Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-18-ops/story.md, version: 5 }
  - { path: docs/stories/epic-00/US-00-18-ops/spec.md, version: 8 }
  - { path: docs/stories/epic-00/US-00-18-ops/plan.md, version: 5 }
  - { path: docs/stories/epic-00/US-00-19-web/spec.md, version: 1 }
feedback:
  - { at: 2026-12-02T20:04:31Z, from: TEST_FIRST, key: REWORK }
---

# US-00-18-ops — Tests (checks)

AC-1…AC-5 are manual checks (plan → AC → test matrix; stage-contract → Manual checks). Automated
commands guard the documents. Row wording lives in the runbook (spec "Checklist rows"); this file
holds the check, steps and evidence. No test file, no hash. Run from the repository root:
`R=docs/runbooks/keyboard-verification.md`, `I=docs/stories/epic-00/US-00-18-ops/implementation.md`.
`IDS` = S-1…S-4, P-1, P-2, M-1…M-13, F-1…F-12, T-1…T-6, V-1…V-3, D-1…D-5, D-6a…d, D-7a…d, D-8, N-1…N-8.
Row shape: `| ID | mark | width | action | expected |`, mark in the second cell. AC-6 (spec v8,
`turbo.json`): CMD-14, MC-6; CMD-11 pins spec v8.

## Tests

| AC     | Check                                                 | Kind      | Status                 |
| ------ | ----------------------------------------------------- | --------- | ---------------------- |
| AC-1   | MC-1 Pass in three browsers (four columns)            | manual    | not met                |
| AC-2   | MC-2 Header menus M-1…M-13                            | manual    | not met                |
| AC-3   | MC-3 Forms F-1…F-12, Create and Edit                  | manual    | not met                |
| AC-4   | MC-4 T-, V-, D-, N- rows                              | manual    | not met                |
| AC-5   | MC-5 Exception lists                                  | manual    | not met                |
| all    | CMD-1 prettier check of `$R` and `$I`                 | automated | green on entry (guard) |
| all    | CMD-2 no change under apps, packages, infra           | automated | green on entry (guard) |
| AC-1   | CMD-3 no stale column or wording in `$R`              | automated | green on entry (guard) |
| AC-1   | CMD-4 every row of IDS has a mark B or C              | automated | green on entry (guard) |
| AC-1   | CMD-5 marks equal spec "Checklist rows"               | automated | green on entry (guard) |
| AC-1   | CMD-6 every C row names a `.spec.tsx`                 | automated | green on entry (guard) |
| AC-1…4 | CMD-7 row content of S, F, T, V, D, M                 | automated | green on entry (guard) |
| AC-1…4 | CMD-8 every row ID of IDS present                     | automated | green on entry (guard) |
| all    | CMD-9 hygiene: no email, URL                          | automated | green on entry (guard) |
| AC-1   | CMD-10 vocabulary, six sections                       | automated | green on entry (guard) |
| AC-1   | CMD-11 `$I` template, pins spec v8                    | automated | fails                  |
| AC-3…4 | CMD-12 D-03-13 visible focus named                    | automated | green on entry (guard) |
| AC-4   | CMD-13 D-4, D-5, N-5 as spec v7                       | automated | green on entry (guard) |
| AC-6   | CMD-14 `turbo.json` build outputs exclude `.next/dev` | automated | fails                  |
| AC-6   | MC-6 cache replay leaves a running `next dev` at 200  | command   | not met                |

### Automated commands

- **CMD-1** `pnpm exec prettier --check $R $I` exits 0.
- **CMD-2** `git status --porcelain | grep -E "apps/|packages/|infra/|\.github/"` prints nothing (grep exit 1).
- **CMD-3** `grep -n -i "safari-off\|record as an observation\|current stable\|known gap\|visible ring or field border" $R`
  prints nothing (spec v7: F-2 names the ring and the field border; N-5 loses the known-gap note).
- **CMD-4** for each ID of IDS except F-7: `grep -qE "^\| $ID +\| *[BC] *\|" $R`; prints `no-mark <ID>`.
- **CMD-5** same loop with the exact mark of spec "Checklist rows", prints `want-B` / `want-C <ID>`.
  B: M-1, M-4, M-5, M-7, M-8, M-9, M-10, M-12, M-13; F-1, F-2, F-8, F-10, F-11, F-12; T-1, T-2, T-4,
  T-5, T-6; V-1, V-2, V-3; D-2, D-4, D-5, D-6a…d, D-7b, D-7c; N-1, N-2, N-3, N-4, N-6.
  C: M-2, M-3, M-6, M-11; F-3, F-4, F-5, F-6, F-9; T-3; D-1, D-3, D-7a, D-7d, D-8; N-5, N-7, N-8.
  F-7 mark cell is `n/a`.
- **CMD-6** `grep -E "^\| [A-Z]-[0-9a-d]+ +\| *C *\|" $R | grep -v spec` prints nothing: each C row cites its spec.
- **CMD-7** `grep -qE "^\| <ID> .*<pattern>" $R` for S-1 `db:up`, S-2 `exact`, S-3 `Press Tab to highlight`, S-4 `Keyboard navigation`, F-12, T-6, V-3 `sticky`, D-7c `toggle`, M-9 `chosen`, M-4 `languages menu button`, T-1 `Create Project`; prints `missing <ID>`.
- **CMD-8** each ID of IDS matches `^\| $ID ` in `$R`; prints `missing <ID>`.
- **CMD-9** `grep -n -i -E "[A-Za-z0-9._-]+@[A-Za-z0-9.-]+\.[a-z]+|https?://" $R $I` prints nothing.
- **CMD-10** `$R` contains `browser-only`, `covered` and sections `^## 1\. ` … `^## 6\. `;
  `grep -n -i "macOS version\|Keyboard navigation state\|screenshot" $R` shows only the "no screenshot"
  line and the S-4 Firefox setting note.
- **CMD-11** `$I` contains `Safari-default`, `dev-tools`, `Not met`, `Not run`, `owner`; no
  `Safari-off\|results table\|evidence note\|macOS version`; no header field filled in (`- Chrome:` etc.
  followed by a digit: the implementor enters no result); its `inputs` pin spec v8 (`version: 8`);
  runbook section 6 names D-4, D-5, D-6b, N-4, T-2 as the landings to describe.
- **CMD-12** (D-03-13, AC-3, AC-4) Section 4 of `$R` has "Visible focus", `#cf6a36` and `accent-bright`;
  F-2 contains `ring`, `field border` and `Priority`; V-1, N-1, N-3, M-1, M-10 contain `ring`; T-1
  and M-9 contain `visible focus`; prints `missing <ID> /<pattern>/`.
- **CMD-13** (spec "Changes to the draft rows") D-4 and D-5 contain `in words` and `h1` or `page title`
  and cite no spec (`grep spec` on the row prints nothing); N-5 has no `known gap` and contains
  `not met` (a shrink at 360 px); prints the miss.

- **CMD-14** (AC-6) `node -e` reading `turbo.json`: `tasks.build.outputs` deep-equals
  `[".next/**","!.next/cache/**","!.next/dev/**","dist/**"]`; prints `outputs: <actual>` on a miss.
  Fallback: `grep -n '"!.next/dev/\*\*"' turbo.json` prints one line (exit 0).

### Environment for every manual check

- macOS; Chrome, Firefox, Safari (exact versions, S-2); Safari with "Press Tab to highlight each
  item" on (full) and off = Safari-default (six smoke rows, Option+Tab) (S-3). No macOS version, no
  Keyboard navigation state (D-03-09 (3)).
- `pnpm db:up`, api and web per `README.md`, HTTPS origin (S-1); one account, "Alpha" (P1) and
  archived "Beta" (P2); `en`, zoom 100%, no key extension (S-4). Widths 320, 360, 1280 px.
- Run by the owner (IMPLEMENTATION cannot drive Safari or Firefox). Evidence goes into `$I` only:
  header, group lines with an observation, exception lists; no per-cell table, no screenshot (D-03-09 (4)).

### MC-1 (AC-1) Pass in three browsers

Steps: S-1…S-4, P-1, P-2; run section 5 in Chrome, Firefox, Safari-on (full) and the six
smoke rows T-1, V-1, M-10, F-1, D-2, D-3 in Safari-default (Option+Tab for links and buttons).
Evidence in `$I`: header (check date, role `owner`, exact versions of the three browsers, dev-tools
Tab stop yes / no); one line per group M, F, T, V, D, N and column with a result and what was
observed in words (D-6b, N-4, T-2 landings named); Safari-default has M, F, T, V, D only, N is
`n/a`; `met except <IDs>` only when each ID is on an exception list; `n/a` carries its reason in the
runbook row; no browser wholly `not run`. A line without an observation, or a missing header field,
is `not met` for the pass (NFR-005, D39, D-03-09 (1)–(6), D-03-01 item 6). Result now: not met.

### MC-2 (AC-2) Header menus, M-1…M-13

Steps: languages menu at 320 px (M-1…M-8), EN / УКР toggle at 360 px (M-9), profile menu at 320 and
360 px (M-10…M-13), by the keys the rows list. Evidence in the M lines: per row result; focus after a
language switch on the languages menu button (320 px) or the chosen option (360 px), elsewhere `not
met`, `web` (D-03-10). Rules: FR-045, D34, D38. Result now: not met.

### MC-3 (AC-3) Create and Edit Project, F-1…F-12

Steps: at 1280 px each row for Create and for Edit (from "Alpha"). Evidence in the F lines: Tab /
Shift+Tab order (F-1, F-10); visible focus per D-03-13 (F-2); Enter, Ctrl/Cmd+Enter, Cancel (F-3…F-6,
F-8, F-9); F-7 `n/a` with the row's reason; Cmd+R / Cmd+W (F-11); sticky header (F-12). Rules:
NFR-005, FR-051, FR-050, D37. Result now: not met.

### MC-4 (AC-4) T-1…T-6, V-1…V-3, D-1…D-8, N-1…N-8

Steps: Projects List and Details at 1280 px (T-6, V-3 in a ~500 px window); dialogs; sidebar both
states; drawer at 360 px. Evidence in the T, V, D, N lines: Tab order and visible focus; table
semantics (T-2, else `not run`); dialog focus, loop, Escape; D-4, D-5 title in words; leaves
(D-6b landing, O1; D-7c); Collapse keeps focus, N-4 cue named. Rules: NFR-005, FR-050, D32,
D-03-08. Result now: not met.

### MC-5 (AC-5) Exception lists

Steps: for each `not met` in MC-1…MC-4 add a line to the Not met list; list a layout overflow seen
along the way (C1); `not run` goes on the Not run list. Evidence: Not met line has ID, row, column,
page and width, one-line defect, owning layer (`web`, `api`, `ops`); Not run line has ID, row,
column, reason, who can run it; a plain-Tab skip of a link or button in Safari-default is no entry,
a control Option+Tab does not reach is; CMD-2 shows no fix under `apps/` or `packages/`.
Result now: not met.

### MC-6 (AC-6) Cache replay and a running dev server (command check, run by the implementor)

Spec "AC-6 command check", steps 1-5; evidence: the line proving each step.

1. `pnpm db:up`; `pnpm --filter @archipelago/web dev`; `curl -sk -o /dev/null -w '%{http_code}' https://localhost:3000/en/login` prints `200`.
2. `pnpm turbo run build --filter @archipelago/web` twice; the second `@archipelago/web#build` line says `cache hit` and names its hash. No `cache hit` line: `not run` with the reason, never `met`. The first run after the change is a miss (outputs are in the hash).
3. The same `curl` prints `200`.
4. Count `.next/dev/` paths in that hash's archive (`zstd -dc .turbo/cache/<hash>.tar.zst | tar -t | grep -c '\.next/dev/'`, or its `-manifest.json`): `0`; record which.
5. Stop the dev server. Evidence goes to `$I` (AC-6 section); no cookie, token or email in it. Result now: not met.

## Stubs

None.

## Red run

Command: the checks above run in a shell at base `295a301` on the working tree (runbook and `$I`
already revised by IMPLEMENTATION for spec v7; `turbo.json` untouched). Failing checks:

- CMD-14: `turbo.json` build `outputs` are `[".next/**","!.next/cache/**","dist/**"]`; no `!.next/dev/**` (grep exit 1). Right reason: the exclusion is missing.
- CMD-11: `$I` inputs pin `spec.md` version 7, not 8 (stale pin until IMPLEMENTATION updates it).
- MC-1…MC-6: `not met`; MC-6 not yet run (`turbo.json` lacks the glob). Old cache entries hold 0 `.next/dev/` paths, so MC-6 is made on a fresh build.

## Green on entry

Guards; the runbook already carries the spec v7 rows, so they catch a regression:

- CMD-3, CMD-5, CMD-12, CMD-13: the v7 deltas.
- CMD-1 (prettier), CMD-2 (no change under `apps/`, `packages/`, `infra/`, `.github/`), CMD-9 (no email, URL).
- CMD-4, CMD-6, CMD-7, CMD-8, CMD-10: marks, spec citations, row IDs, sections.

## Feedback addressed

- REWORK 2026-12-02T20:04:31Z (12006 bytes > 12000): cut repeated intro and Green on entry text; checks unchanged.

## Test file hashes

No test file: manual checks and commands carry no hash.
