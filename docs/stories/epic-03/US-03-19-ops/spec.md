---
artifact_type: specification
story: US-03-19-ops
layer: ops
version: 3
status: APPROVED
updated_at: 2026-12-07T20:20:07Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-03/US-03-19-ops/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-19-ops/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-19-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-18-web/spec.md, version: 5 }
feedback:
  - { at: 2026-12-07T20:14:45Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-07T20:19:42Z, from: SPEC_REVIEW, key: changes_required }
---

# US-03-19-ops — Re-verify the select keys by keyboard in all three browsers

## Summary

US-03-18-web replaced the native `select` with the Radix `Select` (D-03-46): the keyboard runbook
drops the Safari exception (D-03-40) and states the new select behaviour; P-8 makes both Project
selects searchable, checked by two new rows (C1). The owner re-runs the changed rows and records
by exception in `implementation.md`. Nothing is fixed here.

## Acceptance criteria

- **AC-1** Given `docs/runbooks/keyboard-verification.md`, then GF-7 and GL-4 expect Enter,
  Shift+Enter, Alt+Enter and a held Enter on a closed select to open its list in Chrome, Firefox and
  Safari, with no submit, no URL or filter change and no reopen, and the Safari exception is gone
  from both rows; an options list not opened on Enter in any of the three, a submit, a filter
  change or a reopen is `not met`, layer `web`. _(D-03-37, D-03-40, D-03-46, NFR-005, FR-051)_
- **AC-2** Given the rows US-03-18-web changes, then GF-1, GF-2, GF-3, GF-11, GL-1, GL-5 and §4
  Visible focus state the new behaviour per "Row texts"; GF-7 and GL-4 also expect a printable key
  on a closed select to change nothing and Tab / Shift+Tab on an open list to close it and move on;
  the GL-5 Windows `not run` line is removed from the row and from §6; GF-13 and GL-10 keep their
  results. _(infra/AGENTS.md → Manual verification; D-03-13, C3, C4)_
- **AC-3** Given the changed rows, then the owner re-runs those of "Re-run (US-03-19-ops)" in
  Chrome, Firefox and Safari-on, and the GF-1 and GL-1 smoke rows in Safari-default (Option+Tab);
  every other row keeps its US-03-15-ops, US-03-13-ops or US-00-18-ops result, named in the
  results; a Firefox Ctrl+Enter miss in GF-7 (3) is listed under F-6 without a new story, a submit
  there is `met` and noted. _(NFR-005 D39, D-03-09, C2, C5)_
- **AC-4** Given a `not met` result, then it names the defect and the owning layer on its own line
  and becomes a web story by a backlog amend; it is not fixed here. _(D-03-02, infra/AGENTS.md →
  Manual verification)_
- **AC-5** Given P-8 (7 more Active Projects), then GF-16 (Create Goal) and GL-11 (Goals List) check
  the search field of the Project select and filter: typing narrows the list, "No matches", Arrow
  Down / Up between the field and the options, Enter picks the first match, Escape and Tab close
  without a change, and the field shows the `field-focus` border. _(12-tests keyboard bullet;
  D-03-46; C1, A1)_

## Out of scope

- Load More keyboard, throttled and 320 px checks (EPIC_REVIEW F8): with the human (CLARIFICATION
  Q5).
- Fixing a `not met` (AC-4); changes to `apps/*`, `packages/*` or CI (infra/AGENTS.md → Scope).
- `docs/design/README.md` "native select" lines (context Drift): stories never write `docs/design/`;
  the runbook follows D-03-40 / D-03-46.
- Windows runs; the runs without a select (GF from a Project, Edit Goal): they keep earlier results.
- Context quotes met above: FR-017 / GOAL-AC-16 (GL-4 (2) URL change), D-03-09 (1)–(6), D-03-13 (§4).

## Design — ops

### Scope

- `docs/runbooks/keyboard-verification.md` — header; §1; §3 P-8; §4 Visible focus; rows GF-1/2/3/7/11, GL-1/4/5; new rows GF-16, GL-11; re-run table; §6 (docs only).
- `docs/stories/epic-03/US-03-19-ops/implementation.md` — empty results template (implementor); the owner's results before `REVIEW` (D-03-09 (1)).

Format only the runbook (`pnpm exec prettier --write`). No other file changes.

### Steps (runbook edits, in order)

1. **Rules line 3:** append D-03-46. **Line 5:** add "US-03-19-ops re-checks the select rows after the
   non-native `Select`".
2. **§1:** add "Scope of the US-03-19-ops pass": it re-runs the list runs of GF-1, GF-2, GF-3, GF-7,
   GF-11, GL-1, GL-4, GL-5, §4 Visible focus (through GF-2, GF-7 (2), GL-4 (2), GF-16, GL-11) and
   the new rows GF-16, GL-11; Safari-default re-runs the GF-1 and GL-1 smoke rows; every other row and run keeps
   the 2026-12-07 results of US-03-15-ops, the 2026-12-04 results of US-03-13-ops and, for EPIC-02,
   the 2026-12-02 results of US-00-18-ops. The smoke list (eleven rows) is unchanged.
3. **§3:** add row **P-8** after P-7 (table form, mark `B`, width `-`): "Create seven Active Projects
   "Search-1" to "Search-7" (any priority, no Goals); do it after P-7" — expected: "Create Goal
   Project select 9 options; Project filter 12 options (All, Alpha, Beta (archived), Gamma
   (archived), Delta, Search-1 to Search-7); both lists show a search field (more than 8 options,
   US-03-18-web P-1, P-2)". A failed P-8 makes GF-16, GL-11 and the Project steps of GF-7 / GL-4
   `not run`, with the reason. The extra Projects leave every kept result valid. In §1 "If it
   differs", the failed-setup list becomes "S-1, P-1, P-3 to P-8".
4. **§4 Visible focus:** replace the selects clause per "Row texts" (Visible focus).
5. **GF section note:** submits of this pass are named `Select-<browser>-<n>`, in Alpha only (a
   repeated `Rerun-…` name would hit the unique-name rule, ADR-015).
6. **Rows:** rewrite GF-1, GF-2, GF-3, GF-7, GF-11, GL-1, GL-4, GL-5 expected / action text per
   "Row texts"; GL-5 loses its Windows sentence (no Windows word stays in the row); add GF-16
   after GF-15 and GL-11 after GL-10. Row texts are binding for the phrases Verification checks;
   in GF-1/2/3/11 only the list-run part changes, the from-a-Project and Edit parts stay verbatim (K-11).
7. **"Re-run (US-03-19-ops)"** after "Re-run (US-03-15-ops)".
8. **§6** per "Results template".

Versions: none pinned; current Chrome, Firefox and Safari (NFR-005).

### Row texts (new)

"list" = Create Goal from the Goals List (the only run with a select). Closed trigger: one Tab
stop, a button with `role="combobox"`; Radix's hidden `select` is never a stop (10a, US-03-18-web
AC-4).

- **Visible focus (§4):** the closed select (Create Goal Project; Status, Project, Priority
  filters) shows the `field-focus` border and no ring. Open list: the highlighted option has the
  muted fill and the 2px ring; the chosen option has the soft primary fill and a trailing check, and
  keeps that fill with the ring when highlighted; the search field shows the `field-focus` border,
  no ring (US-03-18-web P-13, AC-5, AC-7; D-03-13). A control with no cue is `not met`, layer `web`.
- **GF-1** (action unchanged). list: Name, Project (one Tab stop; no hidden control), Priority (one
  stop), Description, Deadline, Cancel, Create Goal. Project and edit text unchanged. Safari-default
  smoke (Option+Tab): reaches the Project select; a plain-Tab skip is browser behaviour, a select
  Option+Tab does not reach is `not met`, layer `web`.
- **GF-2** (action: as before; on the list run also open the Project select with Enter, Arrow Down
  through the options, Escape). From-a-Project text unchanged. Visible focus as before; the closed Project select shows the field border, no
  ring; the open list shows the option looks of §4 and the focus is inside the list (the search
  field with P-8; Create Goal has 9 options), back on the select after Escape.
- **GF-3** (`C`, Chrome only; Firefox, Safari-on, Safari-default `n/a`). Only the list part
  changes: "Create from the Goals List the Project select (never a hidden control)"; the from-a-
  Project and Edit parts and their proofs stay verbatim. Add to the proofs `create-goal-form.spec.tsx`
  "Enter in Name moves to the Project trigger, never to a hidden control…" and, for Shift+Enter /
  Alt+Enter, `lib/utils/form-enter-keydown.spec.tsx`, `lib/utils/next-form-field.spec.ts`.
- **GF-7** list only. Action: (1) focus the closed Project select; press Enter, Escape; Shift+Enter,
  Escape; Alt+Enter, Escape; Space, Escape; Arrow Down, Escape; Arrow Up, Escape; a letter that
  starts another option, then Escape if a list opened; hold Enter about a second, release, Escape.
  (2) Open the list with Enter, move to an option other than the shown one, press Enter; open it
  again, Tab; open it again, Shift+Tab. (3) Two runs with valid values named `Select-<browser>-<n>`:
  focus the Project select, Ctrl+Enter (run 1); on a new Create Goal, Cmd+Enter (run 2).
  Expected: (1) Enter, Shift+Enter, Alt+Enter, Space and the Arrow keys open the list in Chrome,
  Firefox and Safari; no submit, URL unchanged, the value unchanged; the focus is inside the open
  list; after Escape it is on the select; a held Enter opens it at most once and chooses nothing; the
  letter changes nothing and opens nothing. (2) the select shows the new option, the list closes and
  does not reopen, focus on the select, no submit; Tab closes the list without a change and the
  focus moves to the Priority group, Shift+Tab to Name. (3) each run submits once. Record per
  browser, in words: list opened on Enter yes / no; held Enter reopened yes / no; choice reopened
  yes / no; where the focus was while open. A submit on Enter, a letter that changes the value, a
  focus loss, a reopen, or an options list not opened on Enter in any of the three is `not met`,
  layer `web`; a Firefox Ctrl+Enter miss is listed under F-6 (C5). From a Project and Edit are
  `n/a`: no select (D-03-36).
- **GF-11** (action unchanged). The list run gains "with the Project select as one stop each
  way"; from a Project, Edit Goal and "focus visible throughout (NFR-005)" stay verbatim.
- **GF-16** (`B`, list only, after P-8): (1) Enter on the Project select: the list opens with the
  focus in the search field named "Search projects…" (field border, no ring). (2) Type "Search-1":
  one option, the caret stays and more typing continues in the field; type "zzz": "No matches", the
  value unchanged. (3) Clear the field, Arrow Down: the first option is highlighted; Arrow Up: back
  in the field. (4) Type "Search-2", Enter: the list closes, the select shows Search-2, focus on the
  select, no submit. (5) Open, Escape: closed, value kept, focus on the select; open, Tab: closed,
  value kept, focus on Priority; reopen: the field is empty (query cleared). Record in words the
  caret and where the focus was at each of (1), (3), (5). Any other result is `not met`, layer
  `web`.
- **GL-1** (action unchanged). The Status, Project and Priority selects are one Tab stop each, in
  that order, with visible focus (the field border); no hidden control is a stop. Safari-default
  smoke: Option+Tab reaches each select (GF-1 rule).
- **GL-4** Per select (Status, Project, Priority): (1) as GF-7 (1) on the filter; (2) open the list
  with Enter, move to an option other than the shown one, press Enter; open again, Tab; open again,
  Shift+Tab. Expected: (1) as GF-7 (1); the URL, the filter and the Goals shown do not change; the
  focus is inside the list: on an option for Status and Priority, in the search field for Project
  (12 options). (2) the filter and the URL change once, the list closes and does not reopen, focus
  on the select; Tab closes the list without a change and the focus moves to the next Tab stop of
  GL-1, Shift+Tab to the previous. Record per browser the three observations of GF-7. A change by
  (1), a reopen, or an options list not opened on Enter in any of the three is `not met`, layer
  `web`. Return each filter to "All …" (or Clear filters) afterwards.
- **GL-5** (action: Arrow keys and Space on a closed select). Expected: run within GL-4 (1) on all
  three filters and recorded on the GL-4 line: the list opens each time, the filter and the URL do
  not change; an Arrow key that changes the filter or loses the focus is `not met`, layer `web`.
- **GL-11** (`B`, after P-8): as GF-16 on the Project filter, with "Search-1", "zzz", "Search-2";
  step (4) changes the URL and the list once (one navigation); steps (5) Escape and Tab leave the
  URL and the list unchanged. Return the filter to "All …" afterwards.

GF-13 and GL-10 keep their results (closed trigger size and place unchanged, US-03-18-web AC-5).

### New section "Re-run (US-03-19-ops)"

Text: the expected texts above are new; a run not in the table keeps its earlier result (infra/AGENTS.md).

Columns Chrome / Firefox / Safari-on / Safari-default (`n/a` unless named):

- GF: GF-1, GF-2, GF-11 (list): run / run / run / GF-1 smoke (Option+Tab).
- GF: GF-3 (list): run / `n/a` / `n/a` / `n/a`.
- GF: GF-7 (list; Ctrl+Enter and Cmd+Enter in two runs), GF-16 (new): run / run / run / `n/a`.
- GL: GL-1: run / run / run / GL-1 smoke (Option+Tab).
- GL: GL-4 (Status, Project, Priority; GL-5 within it), GL-11 (new): run / run / run / `n/a`.

`n/a` reasons: GF-3 is `C` (D-03-09 (6)); Safari-default runs smoke rows only (D-03-09 (2)). §4
Visible focus: through GF-2, GF-7 (2), GL-4 (2), GF-16, GL-11 (Step 2), one line per column.

### Configuration

None. P-8 runs on the local development database through the UI; no SQL.

### Results template (§6, edited)

- **Item 2:** add the US-03-19-ops paragraph: group lines GF and GL per column, Safari-default
  GF-1 and GL-1 smoke lines; the GF-7 and GL-4 lines answer in words, per browser, the three
  observations plus where the focus was while open; the GF-16 and GL-11 lines answer where the
  caret and the focus were (GL-5 is answered on the GL-4 line); the §4 Visible focus answer is one line per column; the lines sit beside the kept results named for every other
  row and run (US-03-15-ops 2026-12-07; US-03-13-ops 2026-12-04; EPIC-02 US-00-18-ops 2026-12-02).
  Remove GL-5 from the list of rows whose landings are asked for; add GF-16 and GL-11.
- **Item 3:** "A Firefox Ctrl+Enter miss (GF-7 (3), GF-8) is listed under F-6."
- **Item 4:** delete the GL-5 Windows sentence; the list says "none standing".
- **Header** (D-03-09 (3)): check date; role `owner`; exact versions of Chrome, Firefox, Safari;
  dev-tools Tab stop yes / no.

`implementation.md`: the template, fields empty; the owner fills it before `REVIEW`.

### Failure

- A row is `not met`: AC-4.
- P-8 fails: GF-16, GL-11 and the Project steps are `not run` with the reason; if 9 / 12 options show and no search field does, `not met`, layer `web`. The owner re-creates the Projects and re-runs.
- A browser wholly `not run` is invalid (§1); the owner runs it before REVIEW.
- A wrong edit: the orchestrator reverts the story commit.

### Verification

`R` = the runbook; "row X" = `grep "^| X " R`; a phrase check passes when `grep -cF` finds it in
that line. K-1 to K-4, K-6 to K-8 phrases are absent from R at 1b09685 and fail before the edit;
K-11 phrases are present then and must stay.

- **K-1** (AC-1) `grep -cF` on R: "Safari keeps it closed" = 0 and "Space or Arrow Down in Safari" = 0 (2 each now)
- **K-2** (AC-1) rows GF-7 and GL-4 each hold "in any of the three" and "Tab closes the list"; row GF-7 holds "a letter"
- **K-3** (AC-2) rows GF-1, GL-1 "no hidden control"; GF-3 "never a hidden control"; GF-2 "option looks"; GF-11 "one stop each way"; GL-4 "in the search field"; GL-5 "recorded on the GL-4 line"; the §4 Visible focus bullet (`awk '/^- \*\*Visible focus/,/^- A Next/' R | tr '\n' ' '`) "soft primary fill"
- **K-4** (AC-2) `grep -c "Windows" R` = 0 (now 3 lines: GL-5, §6 item 4 over two lines)
- **K-5** (AC-2) rows GF-13 and GL-10 with spaces squeezed (`tr -s ' '`) are equal in `git show 1b09685:R` and R (K-9 re-padding ignored)
- **K-6** (AC-3) R holds "Re-run (US-03-19-ops)", "Scope of the US-03-19-ops pass", "D-03-46", "Select-<browser>"
- **K-7** (AC-3) R holds "miss (GF-7 (3)" (§6 item 3, F-6 rule)
- **K-8** (AC-5) row P-8 holds "9 options" and "12 options"; `grep -cE "^\| (GF-16|GL-11) +\| B "` R = 2; row GF-16 holds "Search projects…"; R holds "P-3 to P-8"
- **K-9** (all) `pnpm exec prettier --check docs/runbooks/keyboard-verification.md` passes
- **K-10** (AC-4) `git diff --stat` touches only R and this story's artifacts
- **K-11** (AC-2, AC-3) kept runs: row GF-1 holds "from a Project (`?projectId=`)" and "Edit has no Project stop"; GF-2 "from a Project there is no Project select"; GF-3 "from a Project the Priority group", "on a locked Project", "edit-goal-form.spec.tsx"; GF-11 "from a Project", "Edit Goal"
- **M-1** (AC-1) the owner's GF-7 and GL-4 lines per full column give the three observations and the focus while open
- **M-2** (AC-3) the results name the kept results by story and date; Safari-default has GF-1 and GL-1 smoke lines
- **M-3** (AC-4) every `not met` has defect and layer on its own line
- **M-4** (AC-5) the GF and GL lines state the GF-16 / GL-11 search-field observations

M-1 to M-4: one pass, `not met` until the owner enters results (stage-contract → Manual checks).
Evidence: the group lines and the Not met / Not run lists (no screenshots).

### Security

No permission, secret, CI or production change. The record says "test account": no email, session
value, hostname or UUID. Nothing needs a §7 / §9 review.

## Open points

- The Firefox Ctrl+Enter behaviour on the Radix trigger is unknown until the pass; either result is
  covered (C5).
- US-03-18-web MC-1 (≥ 9 Projects, keyboard): M-1 and M-4 are its evidence; MC-2 is not in this pass.
- PLANNING checks the Status / Priority "focus on an option" wording against `select.spec.tsx`.

## Feedback addressed

- **F8** Step 6 and GF-1/2/3/11: only the list part changes, GF-2's new action is the list run's,
  GF-3 keeps its other parts and proofs; K-11 checks the kept phrases.
- **F9** K-4 states 3 lines today.
