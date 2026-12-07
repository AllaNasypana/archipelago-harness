---
artifact_type: context
story: US-00-15-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-30T12:13:09Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-15-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 5e4fe4e1f4bc }
  - { path: docs/architecture/module-map.md, commit: 53bf44b262fc }
  - { path: apps/web/docs/patterns/03-url-dialogs.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 53bf44b262fc }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 53bf44b262fc }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 53bf44b262fc }
  - { path: apps/web/docs/patterns/10-localization.md, commit: d9920eda5a3f }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 53bf44b262fc }
---

# US-00-15-web — Context

## Story in one line

A foundation story of EPIC-03 (D-03-01 items 4 and 5). It gives the delivered Projects table
a name and a row header without breaking its narrow layout. It also covers the NFR-005 dialog
focus rules of Archive Project and Unsaved Changes with tests. Code changes only where a test
fails. The Goals table and the Goal dialogs reuse the result. It is promoted to `09a`.

## Sources

### docs/product/archipelago-business-requirements.md

#### NFR-005 — Requirement

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — Keyboard operation: Dialogs

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### NFR-005 — Keyboard operation: Tables

> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

#### NFR-005 — Keyboard operation: Browsers

> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### NFR-006 — Requirement

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### D39

> - **Decision:** D39 — NFR-005 lists the keyboard rules for forms, menus, dialogs and tables and names Chrome, Safari and Firefox. Affects EPIC-10 (HARD-11, HARD-09), EPIC-03 (foundation stories), EPIC-11 (accessibility gate), every later epic.

#### FR-050 — first criterion (the Unsaved Changes dialog)

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.

### docs/epics/EPIC-03_Goals_Management.md

#### Carried over: keyboard accessibility — Semantic table

> - **Semantic table** (NFR-005): the delivered Projects table gets a name and row headers; the Goals table follows the same rule (`docs/design/README.md` → Tables).

#### Carried over: keyboard accessibility — Dialogs

> - **Dialogs** (NFR-005): the focus rules of `docs/design/README.md` → Dialogs are covered by tests for Archive Project and Unsaved Changes, and apply to the Goal dialogs.

#### Carried over: keyboard accessibility — Browsers

> - **Browsers:** an `ops` story records a keyboard-only pass of the EPIC-02 screens and the header menus in Chrome, Safari and Firefox; the Goal screens are added to it before the epic review. Automated browser tests are considered at EPIC-11.

#### Carried over: keyboard accessibility — Promotion

> The rules settled by these stories are promoted to `apps/web/docs/patterns/09a-interactive-elements.md` and `10a-form-primitives.md` at their acceptance.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-002

> | PRJ-BR-002 | Projects List is a table with Name, Priority, Goals Count and Actions. Below 640 px the Goals Count has no column of its own: it is shown under the Project name. |

#### PRJ-AC-009

> - **PRJ-AC-009:** Projects List displays Name, Priority, Goals Count and Actions. Below 640 px the Goals Count is shown under the Project name instead of in its own column, and the table fits the screen without horizontal scroll down to 320 px (NFR-006).

#### PRJ-AC-022

> - **PRJ-AC-022:** Archive is available only for Active Projects.

#### PRJ-AC-043

> - **PRJ-AC-043:** Leaving Create or Edit Project with changed values by an in-app navigation (link, navigation, browser Back, language toggle, Log out) shows the Unsaved Changes dialog: Stay on Page keeps the edits, Discard Changes leaves.

#### UF-04 — steps 3 and 5

> 3. **Cancel** closes dialog with no mutation.

> 5. Details becomes read-only and offers Restore.

### docs/stories/epic-02/decisions.md

#### D-02-24 — focus and closing of the Unsaved Changes dialog

> Stay on Page is `outline`, comes first and gets the initial focus; Discard Changes is the one `default` (primary) action. Escape and a click outside count as Stay on Page. After Stay, focus returns to the control that started the exit when it is still focusable, otherwise to the page title.

### docs/stories/epic-03/decisions.md

#### D-03-01 — item 4

> 4. **Semantic table** (NFR-005, D39): the Projects table gets a name and row headers; the Goals table follows the same rule → US-00-15-web.

#### D-03-01 — item 5

> 5. **Dialog focus rules** (NFR-005, D39): covered by tests for Archive Project and Unsaved Changes; folded into item 4's story, as the owner allowed; they apply to the Goal dialogs → US-00-15-web.

#### D-03-01 — item 6, browser tests

> Automated browser tests (Playwright) are **not** approved; they are considered at EPIC-11.

#### D-03-01 — promotion

> The rules settled by items 1, 3, 4 and 5 are promoted to `apps/web/docs/patterns/09a-interactive-elements.md` and `10a-form-primitives.md` at their acceptance (epic → Carried over: keyboard accessibility).

### docs/design/README.md

#### Foundations — Tables

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (a visually hidden `caption`, or `aria-labelledby` the page title), `th scope="col"` headers and the item's name cell as `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation and a row is never clickable as a whole. `table`, `tr`, `th` and `td` keep their table `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table semantics.

#### Foundations — Dialogs

> - **Dialogs** (BRD NFR-005, D39). The focus stays inside an open dialog and the page behind it is inert. A confirmation opens with the focus on Cancel. On close the focus returns to the control that opened the dialog, or to the page title when the action removed that control; Unsaved Changes opened over a dialog form returns it to that form.

#### Foundations — Templates: Confirmation

> Confirmation: a centered dialog (`max-w-md`) over a dimmed page, Cancel and one confirm action.

#### Foundations — Mobile: tables

> A table that does not fit hides columns and shows their values as a muted line under the name;

#### EPIC-02 — List

> - **List.** Columns: Name, Priority, Goals, Actions (PRJ-BR-002). Below `sm` (640 px) the Goals column is hidden and the count is a small muted line under the Name, so the table fits 320 px (owner, 2026-11-28; drawn in mockup 01). The Name is the link to Details.

#### EPIC-02 — Unsaved changes

> - **Unsaved changes** (BRD FR-050): leaving Create or Edit with changed values opens the Unsaved Changes dialog (Stay on Page / Discard Changes); Cancel leaves without it. Drawn as the state "Unsaved changes" of mockups 02 and 04.

### docs/adr/ADR-001-web-testing.md

#### Decision 1 — runner

> 1. **Vitest + Testing Library** for unit, hook and component tests in `apps/web`.

#### Decision 2 — components

> - components with behavior (validation messages, disabled states, empty/error states), queried by role and accessible name, not by CSS class;

Other ADRs: none constrains this story (no api call, data, dates, names or formatting).

## Existing code

All paths are under `apps/web/src/`.

| What                                                                                                                                                                                                                | Where                                                                                                                                  | Use                                                                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ProjectTableFrame` (card, `table`, `thead` with four `th scope="col"`)                                                                                                                                             | `features/projects/components/project-table-frame.tsx`                                                                                 | Shared by the table and its loading fallback, so a table name set here covers both. The table has no name today.                                                                                                  |
| `ProjectTable`: name cell is a `td` with the link, the optional Archived badge and the `sm:hidden` "Goals: 0" `p`; Goals `td` `hidden sm:table-cell`; actions View (`hidden sm:inline-flex`) and Edit               | `features/projects/components/project-table.tsx`                                                                                       | Make the name cell `th scope="row"`. A `th` defaults to bold and centered, so the frame's `text-left` on the header row does not reach the body. No `tr` has `onClick`, and nothing handles arrow keys.           |
| `ProjectTableFallback`: skeleton rows in the frame, `aria-busy`                                                                                                                                                     | `features/projects/components/project-table-fallback.tsx`                                                                              | Gets the frame's name. Its skeleton cells name no item (Q3).                                                                                                                                                      |
| Table specs                                                                                                                                                                                                         | `features/projects/components/project-table.spec.tsx`                                                                                  | Read the name cell as `getAllByRole('cell')[0]` and the Goals cell as `[2]`. With a row header these become `rowheader` and `cell[1]`. Updating them is a legitimate change, not hiding a defect.                 |
| Page `h1` `id="project-title"` (`PROJECT_TITLE_ID`), `tabIndex={-1}`, text `projects.list.heading` ("Projects" / "Проєкти")                                                                                         | `features/projects/components/project-page-header.tsx`, `features/projects/constants.ts`, `app/[locale]/(protected)/projects/page.tsx` | The target of `aria-labelledby` (Q1). On Details the same id is the Project name, and the focus target after Archive.                                                                                             |
| `ConfirmDialog`: Radix Dialog 1.3.1, `aria-modal="true"`, `onOpenAutoFocus={focusFirstControl}` (first link or button, so Cancel), `isBusy` blocks Escape and outside click, actions `flex-col-reverse sm:flex-row` | `components/ui/confirm-dialog.tsx`, `lib/utils/focus-first-control.ts`                                                                 | Radix modal mode supplies: `hideOthers` (`aria-hidden` on everything outside the content), `FocusScope` with `trapped` and `loop`, and a body with `pointer-events: none`. It sets **no** `inert` attribute (Q2). |
| `ArchiveProjectDialog`                                                                                                                                                                                              | `features/projects/components/archive-project-dialog.tsx`                                                                              | Cancel `outline keepFocus`, confirm `default`.                                                                                                                                                                    |
| Archive flow: success re-reads, the Archive button is replaced by Restore, `focusProjectTitle()`                                                                                                                    | `features/projects/components/project-state-actions.tsx`, `hooks/use-project-state.ts`, `utils/focus-project-title.ts`                 | AC-4 is already implemented.                                                                                                                                                                                      |
| `UnsavedChangesDialog` on `ConfirmDialog`; Stay first (`outline`); `onOpenChange(false)` → `onStay`                                                                                                                 | `components/ui/unsaved-changes-dialog.tsx`                                                                                             | One instance for every page, in `providers/leave-guard-provider.tsx`.                                                                                                                                             |
| Leave guard: `request()` records `document.activeElement` as the origin; on close, `handleCloseAutoFocus` → `restoreFocus(origin)`                                                                                  | `hooks/use-leave-guard-state.ts`, `lib/utils/restore-focus.ts`                                                                         | Focuses the origin when it is connected and enabled, else `main h1`. The protected shell renders `<main>` (`components/layout/app-shell.tsx`).                                                                    |
| Spec conventions for modal Radix parts: `userEvent.setup({ pointerEventsCheck: 0 })`; assert focus after a close with `waitFor`                                                                                     | `components/ui/confirm-dialog.spec.tsx`, `12-tests.md`                                                                                 | Reuse them in the new tests.                                                                                                                                                                                      |

## Answered by the repository

| #   | Question                                                          | Answer                                                                                                                                                                                                                 | Source                                                                                                               |
| --- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| R1  | Is AC-3's initial focus and focus return already tested?          | Yes. Archive opens with the focus on Cancel; Cancel, Escape and an outside click close the dialog with no request and return the focus to Archive.                                                                     | `project-state-actions.spec.tsx` → "Archive dialog"; `confirm-dialog.spec.tsx`                                       |
| R2  | Is AC-4 already tested?                                           | Yes. After success (and after a failure that re-reads Archived), the dialog closes, Restore replaces Archive, and the `heading` has the focus.                                                                         | `project-state-actions.spec.tsx` → "Archive confirm"; PRJ-AC-022, UF-04 step 5                                       |
| R3  | Is AC-5 already tested?                                           | Yes. The dialog opens on Stay. Stay, Escape and an outside click are Stay. The focus returns to the origin, or to the page title when the origin is gone.                                                              | `unsaved-changes-dialog.spec.tsx`, `use-leave-guard-state.spec.tsx` (Stay), `leave-guard-provider.spec.tsx`; D-02-24 |
| R4  | What does no spec cover yet?                                      | Two things, for both dialogs: (a) Tab and Shift+Tab stay inside the dialog and wrap; (b) the page behind cannot be reached (outside content `aria-hidden`, cannot be focused). Also the table name and the row header. | grep of the specs: none tests Tab inside a dialog or `aria-hidden` outside one                                       |
| R5  | Does the story bring in Playwright or a real browser?             | No. Vitest and jsdom only. The "table display at every width" check is on classes in jsdom. Real Chrome, Safari and Firefox are covered by US-00-18-ops.                                                               | D-03-01 item 6; EPIC-03 Carried over → Browsers                                                                      |
| R6  | Is AC-2 (Tab order, no clickable row, no arrow keys) already met? | Yes in code: links come in DOM order (name, View, Edit), and no row handler or `onKeyDown` exists. It needs a test only.                                                                                               | `project-table.tsx`                                                                                                  |
| R7  | Does the story change the BFF, the api or messages?               | No BFF or api change. A message key appears only if a caption is chosen (Q1).                                                                                                                                          | story.md                                                                                                             |
| R8  | Is a dialog form (Unsaved Changes over a dialog form) in scope?   | No. No dialog form exists yet (EPIC-04, EPIC-05).                                                                                                                                                                      | README Foundations → Dialogs; FR-050                                                                                 |
| R9  | What is promoted?                                                 | The table rule and the dialog-focus test rule, into `09a-interactive-elements.md` at `HUMAN_ACCEPTANCE`.                                                                                                               | story Notes; D-03-01 promotion                                                                                       |

## Questions for the human

### Q1 [design] — How is the table named? (blocking)

- **Question:** README → Tables allows a visually hidden `caption` or `aria-labelledby` the
  page title. Which one does the Projects table use?
- **Why it matters:** A caption needs new `en`/`uk` keys and an `sr-only` element. The other
  option points the frame at `PROJECT_TITLE_ID` and adds no strings. The Goals table
  (US-03-04-web) follows the same choice. On Project Details (US-03-10-web) the page title is
  the Project name, so a table there may need its section title instead.
- **Recommended:** `aria-labelledby="project-title"`. The table is then named "Projects" /
  "Проєкти", it reuses the visible heading, and no new strings are needed. Promote it as "label
  the table by the heading of the page or section that shows it".

### Q2 [a11y] — What counts as an "inert" page? (non-blocking)

- **Question:** README says the page behind "is inert"; NFR-005 says it "cannot be reached".
  Radix sets `aria-hidden` on everything outside the dialog, traps and loops the focus, and
  blocks pointer events. It does not set the HTML `inert` attribute. Is that enough?
- **Why it matters:** If yes, the story adds tests only. If no, `ConfirmDialog` sets `inert`
  on the app root, which changes every dialog and needs care with portals.
- **Recommended:** Accept the Radix behaviour and test it: outside content is `aria-hidden`,
  Tab and Shift+Tab stay inside, and outside controls cannot be focused or clicked.

### Q3 [states] — The loading table (non-blocking)

- **Question:** Does the loading fallback table get the same name, and row headers?
- **Recommended:** Same name, through the shared frame. The skeleton cells stay `td`, because
  they name no item.

### Q4 [a11y] — Dialog action order below `sm` (non-blocking)

- **Question:** `ConfirmDialog` stacks its actions with `flex-col-reverse` below `sm`, as the
  approved mockup draws them (`_shared/mockup.js` → `dialog`). So on a phone Cancel is drawn
  under the confirm action while it comes first in Tab order. 09a asks for Tab "in visual
  order", and the README Actions row (2026-11-30) put Cancel above Submit for forms. Keep the
  dialog as drawn, or align it with the forms?
- **Why it matters:** Aligning changes `ConfirmDialog`, and so every confirmation and the
  Goal dialogs, plus the shared mockup.
- **Recommended:** Keep the dialog as drawn in this story; its scope is focus and the table.
  If the owner wants alignment, it becomes a separate change with the mockup updated first.

## Needs an ADR

None.

## Drift

None. The epic-02 mockups (`01-projects-list.html`, `03-project-details.html`) draw no table
name and a `td` name cell. README Foundations → Tables (2026-11-29) wins over the mockups.

## Mockups (web)

| File                                                           | What to look at                                                                                                           |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `docs/design/mockups/epic-02-projects/01-projects-list.html`   | States Active, Archived, All, Loading at 320/360/640 px: the table, the Goals line under the name, View hidden below `sm` |
| `docs/design/mockups/epic-02-projects/03-project-details.html` | State "Archive dialog" (+ pending, error), and Archived (Restore replaces Archive)                                        |
| `docs/design/mockups/epic-02-projects/02-create-project.html`  | State "Unsaved changes"                                                                                                   |
| `docs/design/mockups/epic-02-projects/04-edit-project.html`    | State "Unsaved changes"                                                                                                   |

Out of scope: the Goals table, the Goal dialogs, the browser pass (US-00-18-ops), the 320 px
pass (US-00-16-web), and dialog forms.
