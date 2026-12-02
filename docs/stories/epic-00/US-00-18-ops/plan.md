---
artifact_type: implementation_plan
story: US-00-18-ops
layer: ops
version: 3
status: DRAFT
updated_at: 2026-12-02T09:00:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-18-ops/story.md, version: 4 }
  - { path: docs/stories/epic-00/US-00-18-ops/context.md, version: 5 }
  - { path: docs/stories/epic-00/US-00-18-ops/spec.md, version: 6 }
  - { path: docs/stories/epic-00/US-00-18-ops/spec-review.md, version: 6 }
  - { path: docs/stories/epic-00/US-00-16-web/spec.md, version: 3 }
---

# US-00-18-ops — Plan

## Approach

One runbook, `docs/runbooks/keyboard-verification.md`, is rewritten to spec v6 "Runbook structure":
six sections, every checklist row with ID, mark (`B` / `C`), width, action, expected result. The
untracked draft (columns Safari-off / Safari-on, no marks, no sticky rows) is changed by the delta
the spec lists, not extended. A second file, `implementation.md`, gets the empty results template
(header, group lines, two exception lists); the implementor enters no result, the owner fills it
before REVIEW (spec "Steps in order"). No script, workflow or app file: the pass is a manual check
(stage-contract → Manual checks) and the spec fixes every row.

## Changes

| #   | File (create / modify)                                                  | What and why                                                                                                                                                                                                                                                                                                                                                           | AC        |
| --- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| 1   | `docs/runbooks/keyboard-verification.md` (modify, rewrite)              | Sections 1–6 per spec. Rows below. No run data, no per-cell evidence, no screenshot, no macOS version, no Keyboard-navigation state.                                                                                                                                                                                                                                   | AC-1…AC-5 |
| 2   | `docs/stories/epic-00/US-00-18-ops/implementation.md` (modify, rewrite) | Front matter per contract, then the empty template of spec "Results template": header fields blank (date, role `owner`, three browser versions, dev-tools Tab stop), group lines M, F, T, V, D, N × Chrome, Firefox, Safari-on (blank) and M, F, T, V, D × Safari-default (blank; N `n/a`), empty Not met and Not run lists. States the implementor entered no result. | AC-1…AC-5 |

Row 1 details:

- **Section 1:** vocabulary (`met`, `not met`, `not run`, `n/a`), the marks rule (D-03-09 (6)) in
  one paragraph, the one "if it differs" rule (AC-5), the smoke-row clause (a smoke row runs in
  Safari-default whatever its mark; spec-review F1), the C-row clause (`C` runs in Chrome at least,
  may be `n/a` elsewhere). Hygiene: no hostname, email, credential, session value; "test account".
- **Section 2:** S-1…S-4 as spec (S-2 exact versions, S-3 on then off, S-4 Firefox note). **3:** P-1, P-2.
- **Section 4:** macOS key names; plain Tab in full columns, Option+Tab in Safari-default smoke rows;
  dev-tools Tab stop skipped and noted once; control names as built (Edit, Archive, Restore,
  Collapse / Expand, Menu, Log out, Stay on Page, Discard Changes); 320 menu vs 360 toggle (FR-045).
  Confirm the names in `project-page-header.tsx`, `app-sidebar.tsx`, `nav-drawer.tsx` and the `en`
  messages (spec O2); a control the build lacks stays a row, `not met`.
- **Section 5:** M-1…M-13, F-1…F-12 (Create and Edit), T-1…T-6, V-1…V-3, D-1…D-8 (D-6a…d, D-7a…d),
  N-1…N-8, with the marks of spec "Checklist rows". Draft rows keep ID, action, expected unless
  changed: M-4, M-5, M-9, D-7c expected landings (D-03-10), no "record as an observation"; T-1 order
  as built, arrow statement moved to T-5; F-1, V-2 "visual order"; F-7 `n/a` everywhere with reason
  (no single-line field is last); T-2 `not run` where no accessibility panel; new F-10, F-11, F-12,
  T-6, V-3 (O4: pick a window height at which the page scrolls, e.g. ~500 px, and state it); D-6b
  expected landing page title, `not met` (layer `web`) otherwise (O1, spec-review F2). Safari-default:
  smoke rows T-1, V-1, M-10, F-1, D-2, D-3 only; N and other rows `n/a`.
- **`C` rows** each name their covering spec. Paths under `apps/web/src`; the spec's short names
  resolve to (verified present):
  `components/ui/dropdown-menu.spec.tsx`, `components/layout/profile-menu.spec.tsx`,
  `features/i18n/components/locale-menu.spec.tsx`, `features/i18n/components/locale-toggle.spec.tsx`,
  `lib/utils/form-enter-keydown.spec.tsx`, `features/projects/components/{create-project-form,
edit-project-form,priority-field,project-table,project-page-header,project-state-actions,
archive-project-dialog}.spec.tsx`, `components/ui/confirm-dialog.spec.tsx`,
  `components/ui/unsaved-changes-dialog.spec.tsx`, `components/layout/{app-sidebar,nav-drawer}.spec.tsx`.
  The implementor opens each and keeps `C` only where it really proves the row's whole expected
  result; otherwise the row becomes `B` (stated in the runbook, no new rule).
- **Section 6:** the template of row 2, empty; `met except <IDs>` only when each ID is on an exception list.
- README references (Header menus, Tables, Dialogs, App shell) by section name, not copied; rule
  text by ID (NFR-005, FR-045, FR-050, FR-051, D-03-08, D-03-09, D-03-10).
- Format only the runbook and `implementation.md` with prettier.

## Impact

- Nothing under `apps/`, `packages/`, `infra/`, `.github/`, Prisma or `.env` changes.
- US-03-13-ops appends `## Goals` sections to the runbook and keeps its own results (D-03-02);
  section 5 ends open, no placeholder. `docs/runbooks/` has no index.
- The expected results read the web build at `8bf8409`; a later web change may move one, the owner's
  call at the pass.
- O3 (`n/a` and group-line evidence vs infra/AGENTS.md vocabulary) is promoted at HUMAN_ACCEPTANCE,
  not here.

## Migration

None. Local data only: one test account, Projects "Alpha" and "Beta" (P-1, P-2).

## Decisions

- No library, tool or workflow added; no Next.js API used, so no Next.js guide is cited.
- Markdown tables, one row per step, IDs identical to the template; a script or generator is not
  worth it for a single pass.
- No new project-wide convention and no ADR; D-03-09 and D-03-10 are the owner's decisions.

## AC → test matrix

All five are manual checks (spec Verification): `tests.md` lists each as `not met` with exact steps
and the evidence to capture. The implementor cannot drive Safari or Firefox; the owner fills the
results before REVIEW. REVIEW treats a group line without an observation or a missing header field
as not made.

| AC   | Level  | Check / file                                                                 | Cases and evidence                                                                                                                                                                                       |
| ---- | ------ | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | manual | runbook marks and covering specs; `implementation.md` header and group lines | every row has a mark, every `C` row names its spec; header: date, role, three exact versions, dev-tools Tab stop; one line with an observation per group and column; no browser wholly `not run`         |
| AC-2 | manual | M-1…M-13 at 320 and 360 px                                                   | open keys and first-option focus; arrows end stops; Home / End; Enter / Space; Escape to button; Tab closes and moves on; typeahead; 320 menu vs 360 toggle; focus after language switch (M-4, M-5, M-9) |
| AC-3 | manual | F-1…F-12, Create and Edit, 1280 px                                           | Tab and Shift+Tab order; visible focus; Enter per FR-051; Ctrl/Cmd+Enter; Cancel asks nothing; Cmd+R and Cmd+W browser confirmation; F-7 `n/a` with reason; F-12 sticky header                           |
| AC-4 | manual | T-1…T-6, V-1…V-3, D-1…D-8, N-1…N-8                                           | table order and semantics; Archive dialog focus, loop, Escape, return; four leaves with Stay / Discard (D-6b landing, D-7c toggle focus); sidebar both states, drawer at 360 px; T-6, V-3 sticky         |
| AC-5 | manual | Not met and Not run lists                                                    | each `not met` has defect, page, width, column, owning layer; Safari-default plain-Tab skip is no entry; overflow listed the same way; no file under `apps/` or `packages/` in the diff                  |

## Checks

- `pnpm exec prettier --check docs/runbooks/keyboard-verification.md docs/stories/epic-00/US-00-18-ops/implementation.md`
- `git diff --name-only` and `git status --short`: nothing under `apps/`, `packages/`, `infra/`, `.github/`.
- `grep -n "macOS version\|Keyboard navigation state\|screenshot" docs/runbooks/keyboard-verification.md`: no per-cell evidence or version text (the S-4 Firefox note may mention the macOS setting).
- REVIEW: every spec row ID (S, P, M, F, T, V, D, N) is in the runbook with mark, action, expected
  result; marks match spec "Checklist rows"; no email, hostname, credential or token in either file.
