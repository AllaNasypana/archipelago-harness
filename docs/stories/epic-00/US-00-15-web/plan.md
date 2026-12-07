---
artifact_type: implementation_plan
story: US-00-15-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-30T13:05:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-15-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-15-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-15-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-15-web/spec-review.md, version: 1 }
---

# US-00-15-web — Plan

## Approach

Two one-line source edits in `features/projects/components/`: the shared `ProjectTableFrame`
gets `aria-labelledby={PROJECT_TITLE_ID}` (so the table and its loading fallback are named by
the page h1, no new string), and the name cell of `ProjectTable` becomes `th scope="row"` with
the old classes plus `text-left font-normal`. Everything else is tests in existing specs: table
semantics and Tab order, and the focus-trap / `aria-hidden` / no-outside-focus checks of the
Archive and Unsaved Changes dialogs. Radix (Dialog 1.3.1) already supplies `hideOthers` and a
looping `FocusScope`, so dialog sources change only if a new test fails (AC-7). No new file,
hook, util, string or dependency.

Story-AC → spec-AC map (spec-review F1): story AC-1 → AC-1, AC-2; AC-2 → AC-3; AC-3 → AC-4, AC-6;
AC-4 → AC-6; AC-5 → AC-5, AC-6.

## Changes

Role per file: "components" (UI only) or spec. Order: source, then specs.

| #   | File (modify)                                                                  | What and why                                                                                                                                                                                                                                                  | AC           |
| --- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| 1   | `features/projects/components/project-table-frame.tsx` (components)            | `<table>` gets `aria-labelledby={PROJECT_TITLE_ID}`; import `PROJECT_TITLE_ID` from `../constants`. Fallback inherits it. Update the doc comment only if it states the table is unnamed.                                                                      | AC-1, AC-2   |
| 2   | `features/projects/components/project-table.tsx` (components)                  | Name cell `td` → `th scope="row"`, class `px-4 py-3 text-left font-normal`; content unchanged (link, badge, `sm:hidden` Goals line). Other cells stay `td`; no display utility added.                                                                         | AC-1, AC-3   |
| 3   | `features/projects/components/project-table.spec.tsx` (spec)                   | Update `getAllByRole('cell')[0]`/`[2]` reads to `rowheader` / `cell[1]`; add cases of the matrix. Render an `<h1 id={PROJECT_TITLE_ID}>` beside the table through a local wrapper.                                                                            | AC-1, AC-3   |
| 4   | `features/projects/components/project-table-fallback.spec.tsx` (spec)          | Add name, column headers and no-rowheader cases (with the h1 beside it).                                                                                                                                                                                      | AC-2         |
| 5   | `features/projects/components/project-state-actions.spec.tsx` (spec)           | In "Archive dialog" add the four dialog checks. The spec already renders the page parts (Details actions) with `LeaveGuardProvider`; add an outside button in the render wrapper only if no outside control exists.                                           | AC-4         |
| 6   | `components/ui/unsaved-changes-dialog.spec.tsx` (spec)                         | Add the four dialog checks (Stay on Page first, Discard Changes second) with an outside button rendered beside the dialog. Use `leave-guard-provider.spec.tsx` only if the dialog alone cannot show them.                                                     | AC-5         |
| 7   | dialog sources (`components/ui/confirm-dialog.tsx`, `archive-project-dialog.tsx`, `unsaved-changes-dialog.tsx`) | Not changed unless a test of 5/6 fails against the delivered code; then the smallest fix, named in `implementation.md`.                                                                                                              | AC-7         |

A shared helper for the four dialog checks (e.g. `test/dialog-focus.ts`) is created only if
rows 5 and 6 both use it; otherwise inline. Existing specs that cover AC-6 are run, not edited.

## Impact

- Row header: accessible text of the name cell now includes the Archived badge and, below `sm`, the Goals line; tests name rows by the link (spec Open points).
- Other specs reading the Projects table by `cell` role: `project-list-gate.spec.tsx`, `project-list-*.spec.tsx`, `app/[locale]/(protected)/projects/page` specs — grep for `getAllByRole('cell')` and `getAllByRole('row')` and adjust only reads of the name cell.
- Look unchanged: `th` defaults (bold, centered) undone by `text-left font-normal`. `hover:bg-muted` on `tr` unchanged.
- Project Details and its tables (US-03-10-web) are untouched; the frame is used only on the list.
- No api, BFF, message, schema or generated-client change.

## Migration

None.

## Decisions

- Name by `aria-labelledby` the page h1, not a `caption` (spec, Q1; README Tables): no new strings. The id comes from `PROJECT_TITLE_ID`, not a literal. No Next.js API, file convention or flag is used, so no Next doc is cited.
- Page "inert" = Radix modal behavior (`aria-hidden` outside, trapped looping focus), no `inert` attribute (D-03-08). No library added.
- Test queries by role and name (ADR-001); `userEvent.setup({ pointerEventsCheck: 0 })` for modal parts; `waitFor` after close (`12-tests.md`).
- Display rule (spec-review F2): the test asserts no table element (`table, thead, tbody, tr, th, td`) has a `block`, `inline*`, `flex`, `grid` or `contents` utility class (`/(^|:)(block|inline|inline-block|inline-flex|flex|grid|contents)$/` on each token, variants included); the only display utilities allowed are `hidden` paired with `sm:table-cell`. Goals `th` and `td` are asserted to have exactly that pair.
- `aria-hidden` rule (F3): assert that every sibling of the dialog's portal ancestors chain (children of `body` not containing the dialog content) is `aria-hidden="true"`, and that each outside control has an `aria-hidden` ancestor; never on `body` or the portal container. Radix `hideOthers` marks them after open, so assert inside `waitFor`.
- Outside focus (F4): primary check — call `.focus()` on an outside button (in `act`), then `waitFor` focus is inside the dialog (Radix `FocusScope` reacts to `focusin`). Fallback only if jsdom does not show it: assert Tab never leaves and the outside control is `aria-hidden`; then record it as an unverified AC-4/AC-5 item in `tests.md`/`implementation.md` for the human, without touching US-00-18-ops.
- Promotion (spec; F5): at `HUMAN_ACCEPTANCE` promote the semantic rule (row header keeps the look of a body cell; skeletons stay `td`; test list for dialogs) into `09a`, not the raw class string.

## AC → test matrix

| AC   | Test level | Test file                                                       | Cases                                                                                                                                                                                                                                                                       |
| ---- | ---------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | component  | `features/projects/components/project-table.spec.tsx`           | table named "Projects" (en) / "Проєкти" (uk); 4 `columnheader` with `scope=col`; `rowheader` per Project with `scope=row` and the link as its first child; Priority and Actions are `cell`; Goals `cell` and `th` have `hidden sm:table-cell`, `sm:hidden` Goals line kept; no display utility on table elements (rule above); Archived row badge inside rowheader; existing reads moved to `rowheader`/`cell[1]` |
| AC-2 | component  | `features/projects/components/project-table-fallback.spec.tsx`  | named "Projects"/"Проєкти" (en/uk); 4 `columnheader`; 0 `rowheader`; skeleton cells are `td`; `aria-busy` kept                                                                                                                                                                |
| AC-3 | component  | `features/projects/components/project-table.spec.tsx`           | Tab order per row: name link, View, Edit; Archived row: name link, View, no Edit; no `tr` handler (click on the row keeps focus and URL); ArrowDown/ArrowRight/ArrowLeft/ArrowUp on a focused link keep focus                                                                 |
| AC-4 | component  | `features/projects/components/project-state-actions.spec.tsx`   | open → focus on Cancel; Tab from Archive wraps to Cancel; Shift+Tab from Cancel wraps to Archive; outside siblings and outside button `aria-hidden`; outside `.focus()` does not keep focus                                                                                  |
| AC-5 | component  | `components/ui/unsaved-changes-dialog.spec.tsx`                 | open → focus on Stay on Page; Tab from Discard Changes wraps to Stay; Shift+Tab from Stay wraps to Discard; same `aria-hidden` and outside-focus cases                                                                                                                       |
| AC-6 | component / unit | existing: `project-state-actions.spec.tsx`, `confirm-dialog.spec.tsx`, `unsaved-changes-dialog.spec.tsx`, `use-leave-guard-state.spec.tsx`, `leave-guard-provider.spec.tsx` | run, unchanged, still pass                                                                                                                                                                                                                       |
| AC-7 | n/a        | dialog sources                                                  | no source change if AC-4/AC-5 tests pass at once; else the fix is named in `implementation.md`                                                                                                                                                                               |

jsdom does not prove Safari's table rendering or real keyboard use in Chrome/Safari/Firefox
(NFR-005 "Browsers"): covered by US-00-18-ops, not a check of this story.

## Checks

- `pnpm --filter @archipelago/web prisma:generate` once, then `pnpm lint`, `pnpm typecheck`, `pnpm test` with `--filter @archipelago/web`.
- `pnpm format:check`.
- `grep -rn "getAllByRole('cell')" apps/web/src/features/projects` returns no stale name-cell read.
- `git diff --stat` shows no change in `confirm-dialog.tsx`, `archive-project-dialog.tsx` or `unsaved-changes-dialog.tsx` unless `implementation.md` names the failing test (AC-7).
