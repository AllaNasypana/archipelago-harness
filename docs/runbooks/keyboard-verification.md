# Keyboard verification of the delivered screens

Owner-run, manual, on macOS. Rules: NFR-005, FR-045, FR-050, FR-051, D-03-08, D-03-09, D-03-10, D-03-11, D-03-12, D-03-13.
Results are recorded in the story's `implementation.md`, not here; this file holds steps, marks and
expected results only. US-03-13-ops adds Goal sections to it.

## 1. Purpose, vocabulary and marks

Confirm that the EPIC-02 screens, the sidebar, the nav drawer and both header menus work without a
mouse, in Chrome, Firefox and Safari.

**Columns.** Chrome, Firefox and Safari-on ("Press Tab to highlight each item on a webpage" on) run
the full checklist. Safari-default (the setting off) runs the six smoke rows with Option+Tab for
links and buttons; its other rows are `n/a`. Smoke rows: T-1 (link), V-1 (button), M-10 (menu
button), F-1 (form Tab order), D-2 (dialog focus loop), D-3 (Escape returns the focus). A smoke row
runs in Safari-default whatever its mark.

| Result    | Meaning                                                                                               |
| --------- | ----------------------------------------------------------------------------------------------------- |
| `met`     | the expected result was observed                                                                      |
| `not met` | it differs: the defect and the owning layer go on the Not met list                                    |
| `not run` | not made: the reason and who can run it go on the Not run list; a wholly `not run` browser is invalid |
| `n/a`     | the row does not apply to the build or the column; the reason is in the runbook row                   |

**Marks (D-03-09 (6)).** `B` is browser-only, `C` is covered. The kind of check decides. A row is
`B` when any part of its expected result is visible focus, real Tab order (what Tab or Shift+Tab
reaches, a focus loop, focus moving on), browser Back, key repeat, typeahead or the accessibility
panel; a Tab used only to reach the control under test does not count. Every other row is `C` only
when a spec proves it, and then it cites that spec (paths under `apps/web/src`); a row no spec
proves is `B`. `B` rows run in every full column; `C` rows run in Chrome at least and may be `n/a`
in the other columns. S and P rows are setup, made in a browser, so they carry `B`.

**If it differs.** For every row: record `not met`, the defect and the owning layer (`web`, `api`,
`ops`); do not fix it here. A control the build lacks is `not met`, never skipped. A failed setup
(S-1, P-1) makes the rows that depend on it `not run`, with the reason. A layout overflow seen along
the way is listed the same way, with page, width and column.

No credential, email address, session value or hostname is recorded anywhere; write "test account".
No screenshot, no per-cell table.

## 2. Environment

| ID  | Mark | Width | Action                                                                                                                                                                                                                | Expected                         |
| --- | ---- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| S-1 | B    | -     | `pnpm db:up`; start api and web per `README.md`; open the HTTPS origin of the dev server                                                                                                                              | sign-in page over HTTPS          |
| S-2 | B    | -     | Note the check date and the exact version of each browser (Chrome, Firefox, Safari)                                                                                                                                   | the results header can be filled |
| S-3 | B    | -     | Safari Settings > Advanced > "Press Tab to highlight each item on a webpage": on (Safari-on), then off (Safari-default)                                                                                               | Tab stops match the mode         |
| S-4 | B    | -     | Fresh window, zoom 100%, no key-handling extension; locale `en`. Firefox follows the macOS Keyboard navigation setting (off: Tab skips links): check it before recording a Firefox link skip; do not record its state | UI in English                    |

## 3. Data preparation

| ID  | Mark | Width | Action                                                                          | Expected                                |
| --- | ---- | ----- | ------------------------------------------------------------------------------- | --------------------------------------- |
| P-1 | B    | -     | Create one account through the UI; sign in                                      | Dashboard                               |
| P-2 | B    | -     | Create Project "Alpha" (P1, with a description) and "Beta" (P2); archive "Beta" | Alpha under Active, Beta under Archived |

All browsers reuse the same account and data; P rows are made once.

## 4. Conventions

- Widths 320, 360 and 1280 px (responsive mode or window). Locale `en`, zoom 100%. F-12, T-6 and V-3
  use a window about 500 px high, so that the page scrolls with two Projects.
- macOS key names: Cmd, Option. "Tab" is plain Tab in the full columns. In Safari-default the smoke
  rows use Option+Tab for links and buttons; the actions that open a dialog or menu are setup, not
  results. A plain-Tab skip of a link or button there is browser behaviour: no entry; a control
  Option+Tab does not reach is `not met`.
- **Visible focus** (D-03-13): a button, link, pill, the EN / УКР toggle, a menu item and the Priority
  option card show a 2px ring in `#cf6a36` with a 1px gap; Name and Description show the 2px
  `accent-bright` field border and no ring. A row that says "visible focus" means this; a control
  with no visible cue is `not met`, layer `web`.
- A Next.js dev-tools button may be a Tab stop in the dev server: skip it and note it once in the
  results header (D-03-09 (1)).
- Control names as the build shows them (en): page actions Edit, Archive, Restore; sidebar Collapse /
  Expand; drawer button Menu; profile menu option Log out; leave dialog Stay on Page, Discard Changes.
- Below 360 px the languages control is a menu button "Language: EN"; from 360 px it is the EN / УКР
  toggle (FR-045, D34). After a language switch the focus stays on the language control: the menu
  button at 320 px, the chosen toggle option at 360 px (D-03-10).

## 5. Checklist

Columns: ID, mark (`B` / `C`), width, action, expected. `C` rows cite their spec. The "if it
differs" rule is section 1.

### M - header menus

| ID   | Mark | Width    | Action                                                                                  | Expected                                                                                                                                                               |
| ---- | ---- | -------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M-1  | B    | 320      | Languages: Tab to the button; Enter, then Space, then ArrowDown (each on a closed menu) | menu opens; focus on the first option, which shows the ring; page behind unreachable                                                                                   |
| M-2  | C    | 320      | Down, Up                                                                                | one option at a time; stops at the last and the first, no wrap (`dropdown-menu.spec.tsx`)                                                                              |
| M-3  | C    | 320      | Home, End                                                                               | first, last option (`dropdown-menu.spec.tsx`)                                                                                                                          |
| M-4  | B    | 320      | Down to УКР, Enter                                                                      | menu closes, page in `uk`; the focus is on the languages menu button (D-03-10); elsewhere is `not met`, layer `web`                                                    |
| M-5  | B    | 320      | In `uk`: open, Space on EN                                                              | page back in `en`; the focus is on the languages menu button, as in M-4                                                                                                |
| M-6  | C    | 320      | Open, Escape                                                                            | menu closes, focus on its button (`dropdown-menu.spec.tsx`)                                                                                                            |
| M-7  | B    | 320      | Open, Tab                                                                               | menu closes, focus moves on from the button                                                                                                                            |
| M-8  | B    | 320      | Open, type an option's first letter                                                     | focus moves to that option (typeahead)                                                                                                                                 |
| M-9  | B    | 360      | Tab to the EN / УКР toggle; Enter or Space on УКР, then EN                              | a toggle, not a menu; visible focus on the toggle (the ring); the locale switches; the focus stays on the chosen option (D-03-10); elsewhere is `not met`, layer `web` |
| M-10 | B    | 320, 360 | Profile button: Enter, Space, ArrowDown (each on a closed menu)                         | menu opens; focus on "Log out", which shows the ring (name and "Personal Workspace" are a label, not an option)                                                        |
| M-11 | C    | 320, 360 | Profile: Down, Up, Home, End                                                            | focus stays on the single option (`dropdown-menu.spec.tsx`, `profile-menu.spec.tsx`)                                                                                   |
| M-12 | B    | 320, 360 | Profile: Escape; reopen, Tab                                                            | Escape: closed, focus on the profile button; Tab: closed, focus moves on                                                                                               |
| M-13 | B    | 320, 360 | Profile: type "L"; Enter on "Log out" (last step)                                       | focus on "Log out"; Enter closes the menu, then signs out; sign in again before continuing                                                                             |

### F - Create Project, Edit Project (1280 px; Edit from "Alpha"; run each row for both)

| ID   | Mark | Width                 | Action                                                                   | Expected                                                                                                                                    |
| ---- | ---- | --------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| F-1  | B    | 1280                  | Tab through the form                                                     | name, priority group (one stop), description, Cancel, Submit: the visual order (NFR-005)                                                    |
| F-2  | B    | 1280                  | Focus each control                                                       | visible focus on every control (NFR-005): the ring on buttons, links and the Priority option card, the field border on Name and Description |
| F-3  | C    | 1280                  | Enter in the name; Shift+Enter, Alt+Enter                                | focus to the priority group; not submitted (FR-051; `form-enter-keydown.spec.tsx`)                                                          |
| F-4  | C    | 1280                  | Enter in the priority group; arrows inside it                            | arrows move the selection; Enter moves focus to the description; not submitted (`priority-field.spec.tsx`, `create-project-form.spec.tsx`)  |
| F-5  | C    | 1280                  | Enter in the description                                                 | a new line; not submitted (`create-project-form.spec.tsx`, `edit-project-form.spec.tsx`)                                                    |
| F-6  | C    | 1280                  | Ctrl+Enter (Cmd+Enter) with valid values, from a field                   | submits once (`create-project-form.spec.tsx`, `edit-project-form.spec.tsx`)                                                                 |
| F-7  | n/a  | 1280                  | Enter in the last single-line field or group with nothing after it (D37) | `n/a` in every column: Description, a textarea, is last, so no single-line field is last; not a defect, not `not run`                       |
| F-8  | B    | 1280                  | Tab to Submit, Enter with valid values; hold Enter (repeat)              | submits once; no second submit (FR-051)                                                                                                     |
| F-9  | C    | 1280                  | Change a field, press Cancel; then an unchanged form, Cancel             | the form is left, no Unsaved Changes dialog (FR-050), both times (`create-project-form.spec.tsx`, `edit-project-form.spec.tsx`)             |
| F-10 | B    | 1280, changed form    | Tab to the last control, then Shift+Tab back to the first                | the exact reverse of F-1; focus visible throughout (NFR-005)                                                                                |
| F-11 | B    | 1280, changed form    | Cmd+R, then (after Stay) Cmd+W                                           | the browser's own confirmation both times, no Unsaved Changes dialog (FR-050); an unchanged form: none                                      |
| F-12 | B    | 1280 x ~500 px window | Tab through the form with the page scrolled                              | every focused control fully visible, never under the sticky header (09a, WCAG 2.4.11)                                                       |

### T - Projects List (1280 px)

| ID  | Mark | Width                 | Action                                                                     | Expected                                                                                                                                                                       |
| --- | ---- | --------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| T-1 | B    | 1280                  | Tab from the title through the page                                        | Create Project (page header), the filter, then per row the name link and its actions in visual order; visible focus on the filter pills and links (the ring)                   |
| T-2 | B    | 1280                  | Inspect the table in the browser's accessibility panel                     | it has a name, `th scope="col"` headers and the name as row header; no panel in the browser: `not run` with the reason; note in words whether Safari shows the table semantics |
| T-3 | C    | 1280                  | Enter on a name link; Enter on an Edit action                              | Project Details; Edit Project (`project-table.spec.tsx`)                                                                                                                       |
| T-4 | B    | 1280                  | Archived filter; Tab through the table                                     | same as T-1                                                                                                                                                                    |
| T-5 | B    | 1280                  | Tab through a row, then Enter or Space on a non-link cell text; arrow keys | only links and actions are Tab stops; no row-wide activation; arrows do not move focus between cells (README, Tables)                                                          |
| T-6 | B    | 1280 x ~500 px window | Tab down the Projects List, then Shift+Tab up                              | every focused control fully visible, never under the sticky header (sticky header, as F-12)                                                                                    |

### V - Project Details (1280 px)

| ID  | Mark | Width                 | Action                          | Expected                                                                                    |
| --- | ---- | --------------------- | ------------------------------- | ------------------------------------------------------------------------------------------- |
| V-1 | B    | 1280                  | Tab through an Active Project   | its page actions (Edit, Archive) in visual order; visible focus (the ring); Enter activates |
| V-2 | B    | 1280                  | Tab through an Archived Project | Restore instead of Archive; no Edit; the visual order                                       |
| V-3 | B    | 1280 x ~500 px window | Tab through Project Details     | every focused control fully visible, never under the sticky header (sticky header, as F-12) |

### D - dialogs (1280 px; Archive from "Alpha"; Unsaved Changes from a changed Edit form)

D rows have no sticky-header row: a Radix modal's controls cannot sit behind the header.

| ID   | Mark | Width | Action                                                                          | Expected                                                                                                                                                                           |
| ---- | ---- | ----- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-1  | C    | 1280  | Enter on Archive                                                                | dialog opens, focus on Cancel (`project-state-actions.spec.tsx`)                                                                                                                   |
| D-2  | B    | 1280  | Tab and Shift+Tab repeatedly                                                    | focus loops inside; the page behind is unreachable (D-03-08 (2))                                                                                                                   |
| D-3  | C    | 1280  | Escape                                                                          | closes; focus on Archive (`project-state-actions.spec.tsx`, `confirm-dialog.spec.tsx`)                                                                                             |
| D-4  | B    | 1280  | Reopen, confirm Archive Project                                                 | trigger removed; focus on the page title (`h1`); record in words what the focused title shows (an outline or nothing); no look is expected, so neither is `not met`                |
| D-5  | B    | 1280  | On the archived Project: Restore                                                | trigger removed; focus on the page title (`h1`); record in words what the focused title shows, as D-4                                                                              |
| D-6a | B    | 1280  | With the form changed, leave by a sidebar link                                  | Unsaved Changes opens with only Stay on Page and Discard Changes; focus on Stay on Page; Tab loops inside; Escape or Stay closes it, edits kept; focus returns to the sidebar link |
| D-6b | B    | 1280  | Same, leave by browser Back                                                     | as D-6a; no control opened it: the expected landing is the page title (NFR-005 fallback); record the actual landing in words; elsewhere is `not met`, judged by the web owner      |
| D-6c | B    | 1280  | Same, leave by the language toggle                                              | as D-6a; focus returns to the EN / УКР toggle                                                                                                                                      |
| D-6d | B    | 1280  | Same, leave by Log out                                                          | as D-6a; focus returns to the profile button (the menu choice runs after the menu closes)                                                                                          |
| D-7a | C    | 1280  | Same as D-6a, Discard Changes                                                   | the sidebar navigation happens; edits dropped (`edit-project-form.spec.tsx`, `unsaved-changes-dialog.spec.tsx`)                                                                    |
| D-7b | B    | 1280  | Same as D-6b, Discard Changes                                                   | the Back navigation happens; edits dropped                                                                                                                                         |
| D-7c | B    | 1280  | Same as D-6c, Discard Changes                                                   | the locale changes; edits dropped; after Discard the focus is on the EN / УКР toggle (D-03-10); elsewhere is `not met`, layer `web`                                                |
| D-7d | C    | 1280  | Same as D-6d, Discard Changes                                                   | sign-out happens; edits dropped; sign in again (`edit-project-form.spec.tsx`)                                                                                                      |
| D-8  | C    | 1280  | Open a form, change nothing (or save it), then leave by a sidebar link (FR-050) | no dialog (`create-project-form.spec.tsx`, `edit-project-form.spec.tsx`)                                                                                                           |

### N - navigation (N-1 to N-4 at 1280 px, N-5 to N-8 at 360 px)

N rows are `n/a` in Safari-default (D-03-09 (2)).

| ID  | Mark | Width | Action                                                                                   | Expected                                                                                                                                      |
| --- | ---- | ----- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| N-1 | B    | 1280  | Sidebar expanded: Tab through it                                                         | links in visual order, visible focus (the ring), Collapse reachable in order; Enter follows a link                                            |
| N-2 | B    | 1280  | Activate Collapse                                                                        | sidebar collapses; focus stays on the control (now Expand)                                                                                    |
| N-3 | B    | 1280  | Collapsed: Tab through it                                                                | same order; visible focus (the ring); each icon link has an accessible name (accessibility panel); Enter follows a link                       |
| N-4 | B    | 1280  | Expanded, then collapsed: look at the current page's link (record each state separately) | marked as current by a cue other than color alone; collapsed: name the cue seen (shape, mark or none) in words; `none` is `not met` (NFR-005) |
| N-5 | C    | 360   | Tab to Menu; Enter                                                                       | drawer opens as a dialog, focus inside (`nav-drawer.spec.tsx`); a Menu-button shrink seen at 360 px is `not met`, layer `web`                 |
| N-6 | B    | 360   | Tab and Shift+Tab repeatedly                                                             | focus loops inside; page behind unreachable                                                                                                   |
| N-7 | C    | 360   | Escape                                                                                   | drawer closes; focus on Menu (`nav-drawer.spec.tsx`)                                                                                          |
| N-8 | C    | 360   | Reopen; Enter on a link                                                                  | drawer closes; the page changes (`nav-drawer.spec.tsx`, `app-sidebar.spec.tsx`)                                                               |

## 6. Results template

Copy into `implementation.md` with every field empty; record by exception, not per cell.

1. **Header:** check date; role `owner`; exact version of Chrome, Firefox and Safari; dev-tools Tab
   stop seen (yes / no).
2. **Group lines:** one line per group (M, F, T, V, D, N) and column (Chrome, Firefox, Safari-on,
   Safari-default): the result (`met`, `not met`, `not run`, `n/a`, or `met except <IDs>` when every
   listed ID is on the Not met or Not run list) and what was observed in words (what the focus did;
   the landings D-4, D-5, D-6b, N-4, T-2 ask for). A line without an observation is not evidence.
   Safari-default has lines for M, F, T, V, D only; N is `n/a`.
3. **Not met list:** ID, row, column, page and width, one-line defect, owning layer.
4. **Not run list:** ID, row, column, reason, who can run it.
