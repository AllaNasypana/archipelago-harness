---
artifact_type: specification
story: US-00-15-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-30T12:50:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-00/US-00-15-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-15-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-15-web/clarification.md, version: 1 }
---

# US-00-15-web — Make the Projects table semantic and test the dialog focus

## Summary

The Projects table (and its loading fallback) gets an accessible name and a row header per
Project, without changing its look or its narrow layout. The Archive and Unsaved Changes dialogs
get tests for the focus trap and the unreachable page; a dialog changes only if such a test fails.

## Acceptance criteria

- **AC-1** Given the Projects List, when it is read as a table, then it has the accessible name
  "Projects" (en) / "Проєкти" (uk) through `aria-labelledby` the page title, four `th scope="col"`
  headers, and each body row's name cell is a `th scope="row"` whose text starts with the Project
  name; the Priority, Goals and Actions cells stay `td`; no table element carries a `display`
  override, and the Goals `td` keeps `hidden sm:table-cell` with the `sm:hidden` Goals line under
  the name. _(NFR-005, D39, D-03-08, README Tables, PRJ-BR-002, PRJ-AC-009)_
- **AC-2** Given the loading state of the list, then its table has the same name and the same
  column headers; the skeleton cells stay `td` (no row header). _(C1, NFR-005)_
- **AC-3** Given the Projects List, when the user presses Tab from before the table, then focus
  visits, per row in DOM order, the name link, View (when shown) and Edit (active Projects only);
  no `tr` is clickable, and ArrowUp/ArrowDown/ArrowLeft/ArrowRight on a focused link or cell move
  nothing. _(NFR-005 Tables, README Tables)_
- **AC-4** Given the Archive dialog on Project Details is open, then focus is on Cancel; Tab from
  the last control and Shift+Tab from the first wrap inside the dialog; every element outside the
  dialog content is `aria-hidden` (or inside an `aria-hidden` ancestor); an outside control that is
  focused programmatically does not keep the focus. _(NFR-005 Dialogs, D-03-08)_
- **AC-5** Given the Unsaved Changes dialog over Create or Edit Project, then focus is on Stay on
  Page; Tab and Shift+Tab wrap inside; the same `aria-hidden` and no-outside-focus rules as AC-4
  hold. _(NFR-005, D-02-24, D-03-08, PRJ-AC-043)_
- **AC-6** Given either dialog, then the closing behavior already delivered stays covered by the
  existing specs: Archive Cancel, Escape and an outside click close it with no request and return
  focus to Archive; after a successful Archive focus is on the page title; Stay (and Escape,
  outside click) returns focus to the originating control, or to the page title when it is gone.
  No new test duplicates them; they must still pass. _(NFR-005, PRJ-AC-022, UF-04, D-02-24; R1-R3)_
- **AC-7** Given a dialog test of AC-4 or AC-5 fails against the delivered code, then the
  smallest fix is made in the dialog's component and named in `implementation.md`; if none fails,
  no dialog source file changes. _(story Notes)_

## Out of scope

- The Goals table, the Goal dialogs (US-03-04-web, US-03-07-web, US-03-08-web): they reuse the rule.
- An HTML `inert` attribute on the app root (Q2, D-03-08); Radix `aria-hidden` + focus trap is accepted.
- `ConfirmDialog` action order below `sm` (C2); the shared mockup.
- A table caption and any new string (Q1); a row header on skeleton cells (C1).
- The browser pass in Chrome/Safari/Firefox (US-00-18-ops), the 320 px pass (US-00-16-web),
  Playwright (D-03-01 item 6), dialog forms (R8). NFR-005 "Browsers" and NFR-006 are met there; the
  `jsdom` class check of AC-1 does not prove Safari's rendering.
- Any api or BFF change; AC-1/AC-3/AC-6 behavior beyond the table (list data, states) is unchanged.

## Design — web

| Section       | Content                                                                                                                                                                                                                                       |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Route         | No route change. `/[locale]/projects` already renders `ProjectPageHeader` (h1 `id=PROJECT_TITLE_ID`) outside `<Suspense>`, so the name target exists while the table or fallback shows. No new Next.js API, file convention or config.        |
| Components    | `features/projects/components/` only (file role: components, UI only). `project-table-frame.tsx`: add `aria-labelledby={PROJECT_TITLE_ID}` on the `<table>`. `project-table.tsx`: name cell `td` → `th scope="row"`. No new file, hook, util. |
| Table name    | `aria-labelledby` is a constant from `../constants` (`PROJECT_TITLE_ID`), not a literal. The frame is used only on the list page, where the h1 is the plain "Projects" text. Details (US-03-10-web) names its own tables there.               |
| Row header    | `th scope="row"` carries the old `td` classes (`px-4 py-3`) plus `text-left font-normal` to undo the `th` defaults (bold, centered); the look is unchanged. Content stays: link, Archived badge, `sm:hidden` Goals line.                      |
| Display       | No `block`/`flex`/`grid` utility on `table`, `thead`, `tbody`, `tr`, `th`, `td` (README Tables, Safari). Hiding stays `hidden sm:table-cell`; the inner `span.flex` and `p` are not table elements.                                           |
| Fallback      | `project-table-fallback.tsx` unchanged: it renders through the frame, so it gets the name; skeleton cells stay `td`.                                                                                                                          |
| Form          | None.                                                                                                                                                                                                                                         |
| UI states     | Loading, empty, error, Archived badge unchanged. Row hover (`hover:bg-muted`) unchanged and not a click target.                                                                                                                               |
| Design        | Mockups `01-projects-list.html` (table, narrow layout), `03-project-details.html` (Archive dialog), `02`/`04` (Unsaved changes). README Foundations Tables (2026-11-29) wins over the mockups' `td` name cell. No new token or class.         |
| Strings       | None. The name reuses the visible heading `projects.list.heading` (en "Projects", uk "Проєкти").                                                                                                                                              |
| BFF and data  | None. No api call, no session effect.                                                                                                                                                                                                         |
| Accessibility | Table named by the h1; `columnheader` x4, `rowheader` = name cell; Tab order = DOM order = visual order; no arrow handlers; dialogs per AC-4/5. The row header's accessible text includes the Archived badge and the narrow Goals line.       |

## Tests (what the plan maps; levels per `12-tests.md`)

Vitest + Testing Library, jsdom, queries by role and name (ADR-001). Modal Radix parts:
`userEvent.setup({ pointerEventsCheck: 0 })`; focus assertions after close with `waitFor`.

| AC   | File (existing, extended)                                                                      | Checks                                                                                                                                                                                                                                                                                                                                                                   |
| ---- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC-1 | `project-table.spec.tsx`                                                                       | Table needs an h1 `id=project-title` rendered beside it to be named: `getByRole('table', { name: 'Projects' })` en and uk; `rowheader` per Project with `scope=row`; Priority/Actions are `cell`; Goals `cell` has `hidden sm:table-cell`; no table element has a display utility class. Update existing `getAllByRole('cell')[0]`/`[2]` reads to `rowheader`/`cell[1]`. |
| AC-2 | `project-table-fallback.spec.tsx`                                                              | Same name (with the h1 rendered), 4 `columnheader`, no `rowheader`, `aria-busy` kept.                                                                                                                                                                                                                                                                                    |
| AC-3 | `project-table.spec.tsx`                                                                       | `user.tab()` sequence per row (name, View, Edit); Archived row has no Edit; `tr` has no click handler (clicking the row leaves focus and URL unchanged); ArrowDown/Right on a focused link leaves focus there.                                                                                                                                                           |
| AC-4 | `project-state-actions.spec.tsx` → "Archive dialog" (Details page parts)                       | Focus on Cancel; Tab and Shift+Tab wrap among Cancel and Archive; sibling content `aria-hidden`; an outside button `.focus()` does not hold focus.                                                                                                                                                                                                                       |
| AC-5 | `unsaved-changes-dialog.spec.tsx` (plus `leave-guard-provider.spec.tsx` if the page is needed) | Same four checks with Stay on Page first and Discard Changes second.                                                                                                                                                                                                                                                                                                     |
| AC-6 | existing specs                                                                                 | Listed in R1-R3; run, not edited.                                                                                                                                                                                                                                                                                                                                        |
| AC-7 | dialog sources                                                                                 | Only if AC-4/5 tests fail.                                                                                                                                                                                                                                                                                                                                               |

A shared test helper for the four dialog checks is allowed only if both specs use it (no new
abstraction otherwise).

## Promotion (at `HUMAN_ACCEPTANCE`, not in this story's code)

Into `apps/web/docs/patterns/09a-interactive-elements.md`: (1) a data table is named by
`aria-labelledby` the heading of the page or section that shows it, its name cell is
`th scope="row"` with `text-left font-normal`, table elements keep their display, skeletons stay
`td` (D-03-08, US-00-15-web); (2) every dialog has tests for: initial focus, Tab/Shift+Tab wrap,
outside content `aria-hidden`, no outside focus, and focus return; Radix modal behavior is the
accepted "inert" page, no `inert` attribute (D-03-08).

## Open points

- The row header's text includes the Archived badge and, below `sm`, the Goals line ("Goals: 0");
  accepted as drawn (README Mobile tables). Tests name the row by the link, not the whole header.
- `aria-hidden` outside the dialog is asserted on the outside controls' ancestry (Radix `hideOthers`
  marks siblings of the portal); the plan picks the exact query.
- Whether Radix's focus pull-back on an outside `.focus()` works in jsdom is unverified; if it does
  not, the test asserts that Tab never leaves and the outside control is `aria-hidden`/unreachable
  by Tab, and the gap goes to US-00-18-ops.
