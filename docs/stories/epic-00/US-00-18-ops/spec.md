---
artifact_type: specification
story: US-00-18-ops
layer: ops
version: 8
status: APPROVED
updated_at: 2026-12-02T19:54:22Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-00/US-00-18-ops/story.md, version: 5 }
  - { path: docs/stories/epic-00/US-00-18-ops/context.md, version: 7 }
  - { path: docs/stories/epic-00/US-00-18-ops/clarification.md, version: 4 }
  - { path: docs/stories/epic-00/US-00-19-web/spec.md, version: 1 }
feedback:
  - { at: 2026-11-30T15:41:35Z, from: SPEC_REVIEW, key: context_gap }
  - { at: 2026-11-30T15:47:15Z, from: SPEC_REVIEW, key: context_gap }
  - { at: 2026-11-30, from: REVIEW, key: stale_input }
  - { at: 2026-12-02T08:35:00Z, from: SPECIFICATION, key: stale_input }
  - { at: 2026-12-02T08:38:29Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-02T10:25:00Z, from: CONTEXT, key: stale_input }
  - at: 2026-12-02T19:52:09Z
    from: HUMAN_ACCEPTANCE
    comment: 'Додати в scope: turbo.json, build outputs — виключити .next/dev/** з кешу Turborepo, бо відновлення з кешу під час REVIEW перезаписує файли запущеного dev-сервера (500/404). AC: після turbo build з кешу запущений next dev відповідає 200'
---

# US-00-18-ops — Verify the EPIC-02 screens and header menus by keyboard

## Summary

A runbook of keyboard steps for the EPIC-02 screens, sidebar, drawer and header menus; the owner
runs it in three browsers and records results by exception in `implementation.md` (D-03-09); a
`not met` becomes a web story. `turbo.json` stops caching `.next/dev`, so a cached build no longer
breaks a running `next dev`.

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
  visual order and Shift+Tab reverses it, focus visible on every control (the ring of D-03-11 /
  D-03-12 on buttons, links and the Priority option card, the field border on Name and
  Description), Enter per FR-051, Ctrl/Cmd+Enter submits, Cancel asks nothing, Cmd+R and Cmd+W on
  a changed form show the browser's own confirmation. _(NFR-005, FR-051, FR-050, D37, D-03-09 (7),
  D-03-11, D-03-12, D-03-13)_
- **AC-4** Given the Projects List, Project Details, the Archive and Unsaved Changes dialogs and
  the sidebar expanded and collapsed at 1280 px, and the nav drawer at 360 px, then T-, V-, D- and
  N-rows record the NFR-005 table, dialog and navigation rules and the FR-050 leave dialog; the
  focused control is never hidden behind the sticky header; after Archive and Restore what the
  focused page title shows is recorded in words (D-4, D-5). _(NFR-005, FR-050, D32, D-03-08,
  D-03-09 (7), D-03-13; 09a Keyboard)_
- **AC-5** Given a `not met`, then its exception line names the defect, page, width, column and
  the owning layer (`web`, `api`, `ops`); it is not fixed here and goes to a backlog amend. A
  layout overflow seen along the way is listed the same way (C1). A plain-Tab skip of a link or
  button in Safari-default is browser behaviour, not an entry; a control Option+Tab does not reach
  is. _(infra/AGENTS.md → Manual verification, D-03-02, D-03-09 (2))_
- **AC-6** Given `next dev` of `@archipelago/web` running and answering 200, when
  `pnpm turbo run build --filter @archipelago/web` replays the web build from the Turborepo cache
  (`cache hit`), then the running dev server still answers 200 on the same page and the replayed
  cache entry holds no path under `apps/web/.next/dev`; `turbo.json` → `tasks.build.outputs`
  excludes `.next/dev/**`. _(owner, HUMAN_ACCEPTANCE 2026-12-02; review.md v6 Checks)_

## Out of scope

- A 320 px layout checklist in Safari and Firefox (C1); error and loading states, `uk` beyond
  switching to it and back (A1, C3); EPIC-01 auth screens (D-03-01, EPIC-10); automated browser
  tests (D-03-01 item 6, EPIC-11).
- Fixing a `not met` (AC-5); the Goal screens (US-03-13-ops); any app, Prisma or `.env` change.
- Screenshots, macOS version, Keyboard navigation state (D-03-09 (3), (4)).
- Rows for "no ring on a mouse click" and forced colors, handed over by US-00-19-web (D-03-13;
  EPIC-11). The ring's 3:1 contrast: asserted by `theme.spec.ts` (US-00-19-web AC-3), not a row.
- Changing the ring (US-00-19-web); the stale design README "Known gap, 360-374 px" line.
- Other Turborepo outputs or tasks, `distDir`, CI caching (AC-6 names only `.next/dev`).

## Design — ops

### Scope

- `docs/runbooks/keyboard-verification.md` (local): committed draft (`295a301`) revised; steps,
  marks, expected results only, no run data.
- `docs/stories/epic-00/US-00-18-ops/implementation.md` (local): header, group lines, exception
  lists; the implementor writes the empty template, the owner fills it in.
- `turbo.json` (local, CI): `tasks.build.outputs` adds `"!.next/dev/**"` after
  `"!.next/cache/**"`; nothing else changes (AC-6).

US-03-13-ops adds `## Goals` sections (D-03-02). CI caches only the pnpm store and runs no dev
server: the glob has no CI effect.

### Turborepo build outputs (AC-6)

- Why: `next dev` keeps its state in `.next/dev` (Next docs `02-guides/building.md`; `upgrading/version-16.md` → "Concurrent `dev` and `build`").
  `.next/**` puts it in the cache entry; a replay writes stale files over the running server's.
- The task hash covers the task's `outputs`, so the first build after the change is a miss and
  stores an entry without `.next/dev`; older entries are no longer replayed.
- `turbo` is pinned at `2.11.10` (root `package.json`); no version change.

### Runbook structure

English, kebab-case, no secret, real hostname, email or personal data (infra/AGENTS.md → Runbooks).
Sections: 1 Purpose, vocabulary and marks; 2 Environment (S-rows); 3 Data preparation (P-rows);
4 Conventions; 5 Checklist (groups M, F, T, V, D, N); 6 Results template. Every checklist row has
ID, mark (`B` browser-only, `C` covered), width, action, expected result; "if it differs" is one
rule in section 1: record `not met`, the defect and the owning layer (AC-5); a control the build
lacks is `not met`, never skipped.

- **Vocabulary:** `met`, `not met`, `not run` (reason, who can run it), `n/a` (the row does not
  apply to the build or the column; reason in the runbook row) (D-03-09 (5)).
- **Marks (D-03-09 (6)):** `B` when any part of the expected result is visible focus, real Tab
  order (what Tab / Shift+Tab reaches, a focus loop, focus moving on), browser Back, key repeat,
  typeahead or the accessibility panel (a Tab only to reach the control does not count); else `C`
  only when a spec proves it and the row cites it (below), otherwise `B`. `B` rows run in every full column; `C` rows in at least one (Chrome)
  and may be `n/a` in the others.
- **Visible focus (D-03-13), defined once in section 4:** a button, link, pill, the EN / УКР
  toggle, a menu item and the Priority option card show a 2px ring in `#cf6a36` with a 1px gap; Name
  and Description show the 2px `accent-bright` field border, no ring. A control with no visible
  cue is `not met`, layer `web`.
- **Conventions:** macOS key names; plain Tab in full columns; Safari-default smoke rows use
  Option+Tab for links and buttons, and opening a dialog or menu there is setup, not a result. A Next.js dev-tools Tab stop is skipped and noted once in the header
  (D-03-09 (1)). Control names as built: Edit, Archive, Restore, Collapse / Expand, Menu, Log out,
  Stay on Page, Discard Changes.

Covering specs for `C` rows (the implementor confirms each in code; paths under `apps/web/src/`):

- M: `components/ui/dropdown-menu`, `components/layout/profile-menu`, `features/i18n/components/locale-menu`, `locale-toggle` (`.spec.tsx`)
- F: `lib/utils/form-enter-keydown`, `features/projects/components/create-project-form`, `edit-project-form`, `priority-field`
- T, V: `features/projects/components/project-table`, `project-page-header`, `project-state-actions`
- D: `components/ui/confirm-dialog`, `unsaved-changes-dialog`, `features/projects/components/archive-project-dialog`
- N: `components/layout/app-sidebar`, `nav-drawer`

### Environment and data rows

Row: action → expected.

- S-1: `pnpm db:up`; start api and web per `README.md`; open the HTTPS origin → sign-in page over HTTPS.
- S-2: note the check date and each browser's exact version → the header can be filled.
- S-3: Safari Settings > Advanced > "Press Tab to highlight each item on a webpage" on, then off → Safari-on and Safari-default columns.
- S-4: fresh window, zoom 100%, no key-handling extension; locale `en` → UI in English.
- P-1: create one account through the UI; sign in → Dashboard.
- P-2: create Project "Alpha" (P1, with a description) and "Beta" (P2); archive "Beta" → Alpha under Active, Beta under Archived.

A failed S-1 or P-1 makes dependent rows `not run` with the reason.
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
- **D** `B`: D-2, D-4, D-5, D-6a…D-6d, D-7b, D-7c; `C`: D-1, D-3, D-7a, D-7d, D-8.
- **N** `B`: N-1, N-2, N-3, N-4, N-6; `C`: N-5, N-7, N-8. Safari-default: N is `n/a` (D-03-09 (2)).

Why `B` beyond the Marks rule: the locale-switch landing is only mocked in the `locale-*` specs
(M-4, M-5, M-9, D-7c); no spec asserts the focus after Collapse (N-2); M-10 is a smoke reach row.

Smoke rows, one per D-03-09 (2) item: link T-1, button V-1, menu button M-10, form Tab order F-1,
dialog focus loop D-2 (dialog opened as setup), Escape returns the focus D-3.

Changes to the draft rows:

- **M-4, M-5** (320 px): after the page changes the focus is on the languages menu button (expected, D-03-10); elsewhere is `not met`, layer `web`. **M-9** (360 px): focus stays on the chosen EN / УКР option (D-03-10). All three drop "record as an observation". **D-7c:** after Discard the focus is on the EN / УКР toggle (D-03-10); elsewhere is `not met`, `web`.
- **T-1:** Tab order as built: Create Project (page header), the filter, then per row the name link and its actions (first review R5). The arrow-key statement moves to T-5: arrows do not move focus between cells.
- **F-1, V-2:** "visual order", not "the picture's order" (first review R7).
- **F-7** (D37): `n/a` in every column, reason in the row: Description, a textarea, is last, so no single-line field is last (R12); not a defect, not `not run`.
- **F-2, V-1, N-1, N-3, M-1, M-10** name the D-03-13 cue: F-2 ring on buttons, links, Priority
  card, field border on Name and Description; V-1, N-1, N-3 ring; M-1, M-10 ring on the first item.
- **D-4, D-5** (marks `C` → `B`): the focus is on the page title (`h1`); record in words what the
  focused title shows (an outline or nothing, as seen); no appearance is expected, so neither is
  `not met` for how it looks.
- **N-5:** drops "note the 360-374 px Menu-button shrink as a known gap" (fixed by US-00-13-web, R26);
  a shrink seen at 360 px is `not met`, layer `web`.
- **T-2:** no accessibility panel → `not run` with the reason; Safari's table semantics in words.

New rows:

New rows, all `B` (ID, width / state: action → expected):

- F-10, 1280, changed form: Tab to the last control, then Shift+Tab back to the first → the exact reverse of F-1; focus visible throughout (NFR-005).
- F-11, 1280, changed form: Cmd+R, then (after Stay) Cmd+W → the browser's own confirmation both times, no Unsaved Changes dialog (FR-050); an unchanged form: none.
- F-12, 1280 x ~500 px window: Tab through the form with the page scrolled → every focused control fully visible, never under the sticky header (09a, WCAG 2.4.11).
- T-6, same window: Tab down the Projects List, then Shift+Tab up → as F-12.
- V-3, same window: Tab through Project Details → as F-12.

All five run in every full column, `n/a` in Safari-default. No D sticky row: a Radix modal
cannot sit behind the header.

### Results template (runbook section 6; copied into `implementation.md`, empty)

1. **Header:** check date; role `owner`; exact version of Chrome, Firefox, Safari; dev-tools Tab stop seen (yes / no).
2. **Group lines:** one line per group (M, F, T, V, D, N) and column (Chrome, Firefox, Safari-on, Safari-default): result (`met`, `not met`, `not run`, `n/a`, or `met except <IDs>` when every listed ID is on the Not met or Not run list) and what was observed in words (incl. the landings of D-4, D-5, D-6b, N-4, T-2). A line without an observation is not evidence (D-03-09 (4)). Safari-default has lines for M, F, T, V, D only; N is `n/a`.
3. **Not met list:** ID, row, column, page and width, one-line defect, owning layer.
4. **Not run list:** ID, row, column, reason, who can run it.

No per-cell table, no screenshot (D-03-09 (4)).

### Steps in order

1. IMPLEMENTATION changes `turbo.json` (AC-6) and runs its check (Verification, AC-6).
2. IMPLEMENTATION revises the runbook per this design and writes the empty template; it enters no
   result in any column (D-03-09 (1), AC-1). The owner's recorded pass is kept unless a row changes.
3. The owner runs sections 2–5 and fills the header, group lines and exception lists before REVIEW.

### Configuration

None: no variable, secret or `.env` key; "test account" only.

### Failure

- A failed row is `not met`; the run continues (AC-5). A wholly `not run` browser blocks
  acceptance (AC-1).
- Dev 500 / 404 after a cached build: the exclusion is wrong; stop dev, delete
  `apps/web/.next/dev`, restart, fix the glob.
- Rollback: Git revert (the old `outputs` hash then replays old entries again).

### Verification

- AC-1: runbook: every checklist row has a mark, every `C` row names its spec; `implementation.md`: header complete, a group line with an observation per group and column.
- AC-2: rows M-1…M-13 in the M lines; M-4, M-5, M-9 stated as expected results.
- AC-3: rows F-1…F-12 for Create and Edit in the F lines; runbook F-2 names the D-03-13 ring and field border.
- AC-4: T-, V-, D-, N-rows in their lines, incl. T-6, V-3; D-4, D-5 lines say in words what the title shows.
- AC-5: every `not met` is on the Not met list with a layer.
- AC-6: the command check below; `turbo.json` build `outputs` hold `!.next/dev/**`.
- All: `pnpm exec prettier --check` on the changed files; `git diff --name-only` shows nothing under `apps/`, `packages/`.

AC-6 command check (implementor; evidence: the line proving each step):

1. `pnpm db:up`; start `pnpm --filter @archipelago/web dev`; wait until
   `curl -sk -o /dev/null -w '%{http_code}' https://localhost:3000/en/login` prints `200`.
2. `pnpm turbo run build --filter @archipelago/web` twice; the second run's
   `@archipelago/web#build` line says `cache hit` and names its hash. Without it the check is
   `not run` (reason), never `met`.
3. The same `curl` prints `200`.
4. The archive of that hash under `.turbo/cache` lists no `.next/dev/` path (count: 0).
5. Stop the dev server.

AC-1…AC-4 are manual checks: matrix rows; `tests.md` records them `not met` with steps and evidence.

### Security

No permission granted. No credential, session identifier, token or email in the runbook,
`implementation.md` or AC-6 evidence (root §7); the `curl` sends no cookie.

## Open points

- **O1** NFR-005 returns focus to "the control that opened" a dialog; a leave by browser Back has no
  such control, so D-6b expects the page title (the fallback) and records the actual landing; a
  landing elsewhere is `not met`, judged by the web owner.

## Feedback addressed

Comment of HUMAN_ACCEPTANCE 2026-12-02T19:52:09Z:

- "`turbo.json` build outputs in scope, exclude `.next/dev/**`" → Scope `turbo.json`; section
  "Turborepo build outputs"; Out of scope names what stays.
- "after `turbo build` from cache a running `next dev` answers 200" → AC-6; Verification AC-6
  check; Failure; Steps 1.
- Rest unchanged in substance; wide tables became lists and O3 was dropped, for size.
