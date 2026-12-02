---
artifact_type: specification
story: US-00-18-ops
layer: ops
version: 6
status: APPROVED
updated_at: 2026-12-02T08:39:50Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-00/US-00-18-ops/story.md, version: 4 }
  - { path: docs/stories/epic-00/US-00-18-ops/context.md, version: 5 }
  - { path: docs/stories/epic-00/US-00-18-ops/clarification.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-16-web/spec.md, version: 3 }
feedback:
  - { at: 2026-11-30T15:41:35Z, from: SPEC_REVIEW, key: context_gap }
  - { at: 2026-11-30T15:47:15Z, from: SPEC_REVIEW, key: context_gap }
  - { at: 2026-11-30, from: REVIEW, key: stale_input }
  - { at: 2026-12-02T08:35:00Z, from: SPECIFICATION, key: stale_input }
  - { at: 2026-12-02T08:38:29Z, from: SPEC_REVIEW, key: changes_required }
---

# US-00-18-ops — Verify the EPIC-02 screens and header menus by keyboard

## Summary

One runbook, `docs/runbooks/keyboard-verification.md`, holds exact keyboard steps and expected
results for the delivered EPIC-02 screens, sidebar, drawer and both header menus; every row is
marked `browser-only` or `covered`. The owner runs it in Chrome, Firefox and Safari with "Press Tab
to highlight" on (full checklist) and six smoke rows with Option+Tab in default Safari, and records
the result by exception in `implementation.md` (D-03-09). A `not met` names a defect and its
owning layer and becomes a web story. No app code changes; US-03-13-ops adds Goal sections to the
same file (D-03-02).

## Acceptance criteria

- **AC-1** Given the runbook with exact steps and a `browser-only` / `covered` mark on every row,
  when the owner makes the pass on macOS (dev server over HTTPS), then `implementation.md` has
  the header (check date, role "owner", exact versions of the three browsers, dev-tools Tab stop
  yes / no), one result line with what was observed per checklist group and column, and every
  `not met` and `not run` (reason, who can run it) on its own line; `n/a` carries its reason in the
  runbook row; no browser is wholly `not run`. Columns: Chrome, Firefox and Safari-on run the full
  checklist; Safari-default runs the six smoke rows with Option+Tab, its other rows `n/a`.
  _(NFR-005, D39, D-03-09 (1)–(6), D-03-01 item 6)_
- **AC-2** Given both header menus at 320 px and 360 px, then M-rows record the FR-045 checks:
  opening keys and focus on the first option, arrows, Home / End, Enter / Space, Escape returns the
  focus to the button, Tab closes and moves on, typeahead, the menu (below 360 px) / toggle split;
  after a language switch the focus stays on the language control (menu button at 320 px, the chosen
  toggle option at 360 px) as an expected result. _(FR-045, D38, D34, D-03-10)_
- **AC-3** Given Create and Edit Project at 1280 px, then F-rows record: Tab order follows the
  visual order and Shift+Tab reverses it, focus visible on every control, Enter per FR-051,
  Ctrl/Cmd+Enter submits, Cancel asks nothing, Cmd+R and Cmd+W on a changed form show the browser's
  own confirmation. _(NFR-005, FR-051, FR-050, D37, D-03-09 (7))_
- **AC-4** Given the Projects List, Project Details, the Archive and Unsaved Changes dialogs and
  the sidebar expanded and collapsed at 1280 px, and the nav drawer at 360 px, then T-, V-, D- and
  N-rows record the NFR-005 table, dialog and navigation rules and the FR-050 leave dialog; the
  focused control is never hidden behind the sticky header. _(NFR-005, FR-050, D32, D-03-08,
  D-03-09 (7); 09a Keyboard)_
- **AC-5** Given a `not met`, then its exception line names the defect, page, width, column and
  the owning layer (`web`, `api`, `ops`); it is not fixed here and goes to a backlog amend. A
  layout overflow seen along the way is listed the same way (C1). A plain-Tab skip of a link or
  button in Safari-default is browser behaviour, not an entry; a control Option+Tab does not reach
  is. _(infra/AGENTS.md → Manual verification, D-03-02, D-03-09 (2))_

## Out of scope

- A 320 px layout checklist in Safari and Firefox (C1); error and loading states, `uk` beyond
  switching to it and back (A1, C3); EPIC-01 auth screens (D-03-01, EPIC-10); automated browser
  tests (D-03-01 item 6, EPIC-11).
- Fixing a `not met` (AC-5); the Goal screens (US-03-13-ops); any app, Prisma or `.env` change.
- Screenshots, the macOS version, the Keyboard navigation state (D-03-09 (3), (4)).

## Design — ops

### Scope

Environment: local (owner) for both files.

- `docs/runbooks/keyboard-verification.md`: untracked draft revised; steps, marks and expected results only, no run data.
- `docs/stories/epic-00/US-00-18-ops/implementation.md`: header, group lines, exception lists (the implementor writes the empty template; the owner fills it in).

The file is named for the pass; US-03-13-ops adds `## Goals` sections and keeps its own results (D-03-02).

### Runbook structure

English, kebab-case, no secret, real hostname, email or personal data (infra/AGENTS.md → Runbooks).
Sections: 1 Purpose, vocabulary and marks; 2 Environment (S-rows); 3 Data preparation (P-rows);
4 Conventions; 5 Checklist (groups M, F, T, V, D, N); 6 Results template. Every checklist row has
ID, mark (`B` browser-only, `C` covered), width, action, expected result; "if it differs" is one
rule in section 1: record `not met`, the defect and the owning layer (AC-5); a control the build
lacks is `not met`, never skipped.

- **Vocabulary:** `met`, `not met`, `not run` (reason, who can run it), `n/a` (the row does not
  apply to the build or the column; reason in the runbook row) (D-03-09 (5)).
- **Marks (D-03-09 (6)):** the kind of check decides. A row is `B` when any part of its expected
  result is visible focus, real Tab order (what Tab or Shift+Tab reaches, a focus loop, focus
  moving on), browser Back, key repeat, typeahead or the accessibility panel; a Tab used only to
  reach the control under test does not count. Every other row is `C` only when a spec proves it:
  it cites that spec (table below); a row no spec proves is `B`. `B` rows run in every full
  column; `C` rows in at least one (Chrome) and may be `n/a` in the others.
- **Conventions:** macOS key names; "Tab" is plain Tab in full columns; in Safari-default the
  smoke rows use Option+Tab for links and buttons and the actions that open a dialog or menu are
  setup, not results. A Next.js dev-tools Tab stop is skipped and noted once in the header
  (D-03-09 (1)). Control names as built: Edit, Archive, Restore, Collapse / Expand, Menu, Log out,
  Stay on Page, Discard Changes (O2).

Covering specs for `C` rows (the implementor confirms each in code):

- M: `components/ui/dropdown-menu.spec.tsx`, `layout/profile-menu.spec.tsx`, `i18n/components/locale-menu.spec.tsx`, `locale-toggle.spec.tsx`
- F: `lib/utils/form-enter-keydown.spec.tsx`, `projects/components/create-project-form.spec.tsx`, `edit-project-form.spec.tsx`, `priority-field.spec.tsx`
- T, V: `projects/components/project-table.spec.tsx`, `project-page-header.spec.tsx`, `project-state-actions.spec.tsx`
- D: `components/ui/confirm-dialog.spec.tsx`, `unsaved-changes-dialog.spec.tsx`, `projects/components/archive-project-dialog.spec.tsx`
- N: `components/layout/app-sidebar.spec.tsx`, `nav-drawer.spec.tsx`

### Environment and data rows

| ID  | Action                                                                                     | Expected                                |
| --- | ------------------------------------------------------------------------------------------ | --------------------------------------- |
| S-1 | `pnpm db:up`; start api and web per `README.md`; open the HTTPS origin                     | sign-in page over HTTPS                 |
| S-2 | Note the check date and each browser's exact version                                       | header can be filled                    |
| S-3 | Safari Settings > Advanced > "Press Tab to highlight each item on a webpage": on, then off | Safari-on and Safari-default columns    |
| S-4 | Fresh window, zoom 100%, no key-handling extension; locale `en`                            | UI in English                           |
| P-1 | Create one account through the UI; sign in                                                 | Dashboard                               |
| P-2 | Create Project "Alpha" (P1, with a description) and "Beta" (P2); archive "Beta"            | Alpha under Active, Beta under Archived |

A failed S-1 or P-1 makes dependent rows `not run` with the reason. All browsers reuse the account and data.
S-4 "if it differs" adds: Firefox follows the macOS Keyboard navigation setting (off: Tab skips
links); check it before recording a Firefox link skip; its state is not recorded (D-03-09 (3)).

### Checklist rows

Widths 320, 360 and 1280 px (responsive mode or window). `S` = smoke row of Safari-default.
Rows kept from the delivered draft keep their ID, action and expected result unless named here.

Rows: M-1…M-8 menu at 320 px, M-9 toggle at 360 px, M-10…M-13 profile at both; F-1…F-12 each
for Create and Edit; T-1…T-6; V-1…V-3; D-1…D-8; N-1…N-8. Marks:

- **M** `B`: M-1, M-4, M-5, M-7, M-8, M-9, M-10, M-12, M-13; `C`: M-2, M-3, M-6, M-11.
- **F** `B`: F-1, F-2, F-8, F-10, F-11, F-12; `C`: F-3, F-4, F-5, F-6, F-9; F-7 `n/a` everywhere.
- **T** `B`: T-1, T-2, T-4, T-5, T-6; `C`: T-3. **V** `B`: V-1, V-2, V-3.
- **D** `B`: D-2, D-6a…D-6d, D-7b, D-7c; `C`: D-1, D-3, D-4, D-5, D-7a, D-7d, D-8.
- **N** `B`: N-1, N-2, N-3, N-4, N-6; `C`: N-5, N-7, N-8. Safari-default: N is `n/a` (D-03-09 (2)).

Why `B`: Tab order or focus moving on (M-7, M-12, T-4, T-5, V-2, F-10), a focus loop (D-2,
D-6a…D-6d, N-6), typeahead (M-8, M-13), Back (D-7b), visible focus or cue (F-2, V-1, N-4); the
landing after a locale switch (M-4, M-5, M-9, D-7c) is a real page change the `locale-menu` /
`locale-toggle` specs mock, so no spec proves it; no spec asserts the focus after Collapse (N-2);
M-10 is `B` like the other reach rows of the smoke set (T-1, V-1).

Smoke rows, one per D-03-09 (2) item: link T-1, button V-1, menu button M-10, form Tab order F-1,
dialog focus loop D-2 (dialog opened as setup), Escape returns the focus D-3.

Changes to the draft rows:

- **M-4, M-5** (320 px): after the page changes the focus is on the languages menu button (expected, D-03-10); elsewhere is `not met`, layer `web`. **M-9** (360 px): focus stays on the chosen EN / УКР option (D-03-10). All three drop "record as an observation". **D-7c:** after Discard the focus is on the EN / УКР toggle (D-03-10); elsewhere is `not met`, `web`.
- **T-1:** Tab order as built: Create Project (page header), the filter, then per row the name link and its actions (first review R5). The arrow-key statement moves to T-5: arrows do not move focus between cells.
- **F-1, V-2:** "visual order", not "the picture's order" (first review R7).
- **F-7** (D37): `n/a` in every column, reason in the row: Description, a textarea, is last, so no single-line field is last (R12); not a defect, not `not run`.
- **T-2:** where a browser has no accessibility panel, `not run` with the reason; Safari's table semantics are answered in words.

New rows:

| ID   | Mark | Width / state         | Action                                                    | Expected                                                                                               |
| ---- | ---- | --------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| F-10 | B    | 1280, changed form    | Tab to the last control, then Shift+Tab back to the first | the exact reverse of F-1; focus visible throughout (NFR-005)                                           |
| F-11 | B    | 1280, changed form    | Cmd+R, then (after Stay) Cmd+W                            | the browser's own confirmation both times, no Unsaved Changes dialog (FR-050); an unchanged form: none |
| F-12 | B    | 1280 x ~500 px window | Tab through the form with the page scrolled               | every focused control fully visible, never under the sticky header (09a, WCAG 2.4.11)                  |
| T-6  | B    | 1280 x ~500 px window | Tab down the Projects List, then Shift+Tab up             | same as F-12                                                                                           |
| V-3  | B    | 1280 x ~500 px window | Tab through Project Details                               | same as F-12                                                                                           |

All five run in every full column and are `n/a` in Safari-default. D-rows get no sticky row: a
Radix modal's controls cannot sit behind the header.

### Results template (runbook section 6; copied into `implementation.md`, empty)

1. **Header:** check date; role `owner`; exact version of Chrome, Firefox, Safari; dev-tools Tab stop seen (yes / no).
2. **Group lines:** one line per group (M, F, T, V, D, N) and column (Chrome, Firefox, Safari-on, Safari-default): result (`met`, `not met`, `not run`, `n/a`, or `met except <IDs>` when every listed ID is on the Not met or Not run list) and what was observed in words (what the focus did, the landing the rows ask for: D-6b, N-4, T-2). A line without an observation is not evidence (D-03-09 (4)). Safari-default has lines for M, F, T, V, D only; N is `n/a`.
3. **Not met list:** ID, row, column, page and width, one-line defect, owning layer.
4. **Not run list:** ID, row, column, reason, who can run it.

No per-cell table, no screenshot (D-03-09 (4)).

### Steps in order

1. IMPLEMENTATION revises the runbook per this design and writes the empty template; it enters no
   result in any column (D-03-09 (1), AC-1).
2. The owner runs sections 2–5 and fills the header, group lines and exception lists before REVIEW.
3. REVIEW treats a group line without an observation, or a missing header field, as not made
   (stage-contract → Manual checks).

### Configuration

None: no variable, secret or `.env` key. The test account's credentials are the owner's and are
never written down; "test account" only.

### Failure

A failed row is `not met` and the run continues. A wholly `not run` browser blocks acceptance
(AC-1). Rollback of the documents is a Git revert; the manual run changes only local data.

### Verification

| AC   | Proof                                                                                                                                                                 |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | runbook: every checklist row has a mark and every `C` row names its spec; `implementation.md`: header complete, a group line with an observation per group and column |
| AC-2 | rows M-1…M-13 covered by group lines M; M-4, M-5, M-9 results stated as expected results                                                                              |
| AC-3 | rows F-1…F-12 for Create and Edit in the F lines                                                                                                                      |
| AC-4 | rows T-, V-, D-, N- in their lines, including T-6 and V-3                                                                                                             |
| AC-5 | every `not met` in a group line is on the Not met list with a layer; no file under `apps/` or `packages/` changed                                                     |
| all  | `pnpm exec prettier --check docs/runbooks/keyboard-verification.md`; `git diff --name-only` shows nothing under `apps/` or `packages/`                                |

AC-1…AC-4 are manual checks: AC → test matrix rows; `tests.md` records them `not met` with steps and the evidence to capture.

### Security

No permission is granted. No credential, session identifier or token goes into the runbook or
`implementation.md`; no email address is recorded (root §7). Nothing needs a separate review under §7 or §9.

## Open points

- **O1** NFR-005 returns focus to "the control that opened" a dialog; a leave by browser Back has no
  such control, so D-6b expects the page title (the fallback) and records the actual landing; a
  landing elsewhere is `not met`, judged by the web owner.
- **O2** The planner fixes control names from `project-page-header.tsx`, `app-sidebar.tsx`, `nav-drawer.tsx`; the rows stay.
- **O3** `infra/AGENTS.md` → Manual verification knows only `met` / `not met` / `not run` and
  per-check evidence; `n/a` and group-line evidence are owner decisions of D-03-09 for this pass and
  US-03-13-ops. Promotion at HUMAN_ACCEPTANCE (R10).
- **O4** The ~500 px window height of F-12, T-6, V-3 makes the page scroll with two Projects; the
  planner may pick another height that does.

## Feedback addressed

Round: SPEC_REVIEW v5, 2026-12-02T08:38:29Z.

- F1: Marks decide by the kind of check (D-03-09 (6)); every row's mark is listed. F-10, T-4, V-2, M-13, M-7, M-12, T-5 → `B`; so are M-4, M-5, M-9, M-10, N-2, D-7c and D-6a…D-6d (Why `B`).
- F2: D-7c expects the focus on the EN / УКР toggle (D-03-10).
- F3: Steps 1: the implementor enters no result.
- F4: N-6 is `B` like D-2 (same loop check).
- F5: S-4 note on Firefox and macOS Keyboard navigation.
- F6: `met except <IDs>` allowed only when each ID is on an exception list.
