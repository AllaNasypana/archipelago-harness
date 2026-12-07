---
artifact_type: context
story: US-00-18-ops
layer: ops
version: 7
status: APPROVED
updated_at: 2026-12-02T10:01:24Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-18-ops/story.md, version: 5 }
feedback:
  - { at: 2026-11-30T15:41:35Z, from: SPEC_REVIEW, key: context_gap }
  - { at: 2026-11-30T15:47:15Z, from: SPEC_REVIEW, key: context_gap }
  - { at: 2026-11-30, from: IMPLEMENTATION, key: stale_input }
  - { at: 2026-12-02T08:28:48Z, from: CONTEXT, key: stale_input }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: infra/AGENTS.md, commit: d20b2d6c45c0 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 295a30111f24 }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 7f2e51c438ba }
---

# US-00-18-ops — Context

## Story in one line

A recorded, keyboard-only manual pass (no app code) over the delivered EPIC-02 screens, the
sidebar, the nav drawer and both header menus, in current Chrome, Firefox and Safari on macOS,
written as a reusable runbook checklist that US-03-13-ops later extends with the Goal screens;
every `not met` names its defect and owning layer and becomes a web story (D-03-01 item 6,
D-03-02, NFR-005 D39). The implementor writes the checklist and an empty results template; the
owner runs the pass before REVIEW: the full checklist in Chrome, Firefox and Safari with "Press
Tab to highlight" on, six smoke rows with Option+Tab in default Safari, results by exception per
group and column (D-03-09). After a locale switch the focus stays on the language control
(D-03-10). The pass now runs after US-00-19-web, so the visible focus it records is the softer
ring of D-03-11 / D-03-12 (2px `#cf6a36`, 1px offset); fields keep their border.

Rule files: `infra/AGENTS.md` (Runbooks, Manual verification) governs the artifact; the expected
results come from the BRD and `docs/design/README.md` passages quoted below, with web topics 09a
(menu button, dialog focus, table, keyboard, Focus row) and 10a (Enter, `.form-actions` Tab
order) as the built detail.

## Sources

### docs/product/archipelago-business-requirements.md

#### NFR-005 — requirement

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — keyboard operation (D38, D39)

> - **Keyboard operation (D38, D39):**
> - Forms: the Tab order follows the visual order; Enter follows FR-051.
> - Menus: arrow-key navigation as in FR-045.
> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.
> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.
> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### FR-045 — header menus (D38)

> - Given a menu of the header (the profile menu, the languages menu at 320–359 px) is opened from the keyboard, then the focus moves to its first option; the Up and Down arrows move between the options, Home and End go to the first and the last one, Enter or Space chooses, Escape closes the menu and returns the focus to its button, and Tab closes it and moves on (D38).

#### FR-045 — languages menu widths (D34)

> - Given the viewport is narrower than 360 px (320–359 px), then the header offers the languages as a dropdown menu; from 360 px it shows the EN / УКР toggle (D34).

#### FR-050 — leaving a changed form (D32)

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.

#### FR-050 — closing or reloading the tab

> - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.

#### FR-050 — Cancel

> - Given the user presses **Cancel** on the form, then the form is left without a question.

#### FR-050 — unchanged or saved form

> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.

#### D32

> - **Decision:** D32 — Leaving a changed create or edit form asks Stay on Page / Discard Changes; Cancel leaves without a question. Adds FR-050. Affects EPIC-02, EPIC-03.

#### FR-051 — acceptance criteria

> - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
> - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
> - Given a multi-line text field, then Enter adds a new line.
> - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.
> - Sign in, registration and the password forms are not changed: Enter submits them.

#### D38

> - **Decision:** D38 — Header menus are navigated with the arrow keys (FR-045). Supersedes the "Tab goes through the options" behaviour of the delivered profile menu and of D34's languages menu. Affects FR-045, NFR-005, the design README; delivered by a foundation story of EPIC-03.

#### D39

> - **Decision:** D39 — NFR-005 lists the keyboard rules for forms, menus, dialogs and tables and names Chrome, Safari and Firefox. Affects EPIC-10 (HARD-11, HARD-09), EPIC-03 (foundation stories), EPIC-11 (accessibility gate), every later epic.

### docs/epics/EPIC-03_Goals_Management.md

#### Carried over: keyboard accessibility — intro

> Delivered by foundation stories at the start of this epic, before the Goal screens, so Goals are built on them:

#### Carried over — Semantic table

> - **Semantic table** (NFR-005): the delivered Projects table gets a name and row headers; the Goals table follows the same rule (`docs/design/README.md` → Tables).

#### Carried over — Dialogs

> - **Dialogs** (NFR-005): the focus rules of `docs/design/README.md` → Dialogs are covered by tests for Archive Project and Unsaved Changes, and apply to the Goal dialogs.

#### Carried over — Browsers

> - **Browsers:** an `ops` story records a keyboard-only pass of the EPIC-02 screens and the header menus in Chrome, Safari and Firefox; the Goal screens are added to it before the epic review. Automated browser tests are considered at EPIC-11.

### docs/stories/epic-03/decisions.md

#### D-03-01 item 6 — Keyboard-only pass

> 6. **Keyboard-only pass** in Chrome, Safari and Firefox (NFR-005, D39), an `ops` recorded manual
>    verification of the EPIC-02 screens and the header menus; Safari with "Press Tab to
>    highlight each item on a webpage" off and on; the Goal screens are added before the epic
>    review (D-03-02). Automated browser tests (Playwright) are **not** approved; they are
>    considered at EPIC-11.

#### D-03-01 — EPIC-01 screens excluded

> The keyboard changes to the EPIC-01 authentication screens are not part of this epic (EPIC-10
> HARD-11, HARD-09 item 7).

#### D-03-02 — Decision

> - **Decision:** A story cannot change once it leaves `PROPOSED`, and the foundation stories come
>   first, so "the Goal screens are added to it before the epic review" is delivered as two `ops`
>   stories with one shared checklist: US-00-18-ops (EPIC-02 screens and header menus, right after
>   the foundation web stories, so a defect is fixed before the Goal screens copy it) and
>   US-03-13-ops (the Goal screens, last in the backlog, before `EPIC_REVIEW`). The alternative,
>   one `ops` story at the end, finds foundation defects only after every Goal screen is built.
>   A defect either pass finds becomes a web story (infra/AGENTS.md → Manual verification).

#### D-03-08 — Decision (2): inert page behind a dialog

> (2) The Radix modal
> behaviour — content outside the dialog `aria-hidden`, focus trapped and looping, pointer
> events blocked — satisfies "the page behind is inert" (README → Dialogs) and "cannot be
> reached" (NFR-005); no HTML `inert` attribute is added. Tests assert that behaviour.

#### D-03-09 — Decision

> - **Decision:** (1) The implementor writes the runbook checklist and an empty results template;
>   the owner runs the pass before REVIEW on the dev server over HTTPS (README); a Next.js
>   dev-tools Tab stop is ignored and noted once. (2) Chrome, Firefox and Safari with "Press Tab to
>   highlight each item on a webpage" on run the full checklist. Default Safari (the setting off)
>   runs six smoke rows with Option+Tab for links and buttons: reach a link, a button and a menu
>   button, the Tab order of a form, the focus loop of a dialog, Escape returns the focus. Its
>   other cells are `n/a`. A plain-Tab skip of a link or button there is browser behaviour; a
>   control Option+Tab does not reach is a defect. (3) The results header has the check date, the
>   role "owner", the exact versions of the three browsers and dev-tools Tab stop yes / no; no
>   macOS version or Keyboard navigation state. (4) Results are recorded by exception, not per
>   cell: one line per checklist group and column with the result and what was observed; every
>   `not met` (defect, owning layer) and `not run` (reason, who can run it) on its own line; the
>   rows that ask for an observation answered in words. No screenshots. A group line without an
>   observation is not evidence. (5) `n/a` joins the vocabulary: the row does not apply to the
>   build or the column, with the reason in the runbook row (F-7). (6) Every row is marked
>   `browser-only` (visible focus, real Tab order, browser Back, key repeat, typeahead, the
>   accessibility panel) or `covered` (a spec proves the logic). `browser-only` rows run in every
>   full column; a `covered` row runs in at least one and may be `n/a` in the others. (7) The
>   checklist adds: the focused control is not hidden behind the sticky header (09a, WCAG 2.4.11);
>   Shift+Tab through a form reverses the order; Cmd+R and Cmd+W on a changed form show the
>   browser's own confirmation (FR-050).

#### D-03-10 — Decision

> - **Decision:** After the language is changed from the header, the focus stays on the language
>   control: the chosen option of the EN / УКР toggle from 360 px, the menu button at 320–359 px.
>   It does not move to the page title. A landing elsewhere is a defect of the `web` layer. The
>   keyboard pass checks it as an expected result (rows M-4, M-5, M-9), no longer as an
>   observation.

#### D-03-11 — Decision

> - **Decision:** The focus ring of buttons and links (the `focus-ring` utility) stays 2px, its
>   offset becomes 1px (was 2px), and `--ring` becomes `#cf6a36`, a muted orange (was `#c2410c`);
>   `--ring` no longer follows `--primary`, which stays `#c2410c`. The `field-focus` border of
>   inputs is unchanged. The ring keeps 3:1 on every surface a button or link sits on. Delivered by
>   US-00-19-web, before the keyboard pass (US-00-18-ops depends on it). Supersedes the ring color
>   of D-01-22 ("one 2px focus ring in `#c2410c`"); EPIC-01's file is not edited.

#### D-03-12 — Decision

> - **Decision:** The focus ring of the Priority option card (`priority-field.tsx`) gets a 1px
>   offset (was 2px), the same as `focus-ring`; it takes the new `--ring` color through the token.
>   The card keeps its own `has-focus-visible:` ring classes on the label, with `ring-offset-1`, and
>   does not take the `focus-ring` utility.

#### D-03-13 — Decision

> - **Decision:** The keyboard pass checks only what a keyboard shows. Its visible-focus rows expect
>   the ring of D-03-11 / D-03-12 (2px, `#cf6a36`, 1px offset) on buttons, links, pills, the toggle,
>   menu items and the Priority option card, and the `field-focus` border (no ring) on text fields;
>   the rows that land the focus on a page title record in words what the title shows. "No ring on
>   a mouse click" and forced colors, handed over by US-00-19-web, are not rows of the pass: they
>   are considered at EPIC-11 (the accessibility gate, D39).

### docs/design/README.md

#### Foundations — Tables

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole. `table`, `tr`, `th` and `td` keep their table
>   `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table
>   semantics.

#### Foundations — Dialogs

> - **Dialogs** (BRD NFR-005, D39). The focus stays inside an open dialog and the page behind it
>   is inert (the Radix modal behaviour; no `inert` attribute, D-03-08). A confirmation opens with the focus on Cancel. On close the focus returns to the
>   control that opened the dialog, or to the page title when the action removed that control;
>   Unsaved Changes opened over a dialog form returns it to that form.

#### Foundations — Forms

> - **Forms.** Leaving a changed create or edit form by anything but Cancel opens the Unsaved
>   Changes dialog, Stay on Page / Discard Changes (BRD FR-050, D-02-23…25). Enter in a single-line
>   field or a group of options moves the focus to the next field and does not submit (from a
>   group of options it leaves the group; arrows choose inside it); with no field after it, the
>   focus moves to the submit button (D37); in a multi-line field it is a new line; the form is
>   submitted by its button or Ctrl/Cmd+Enter (BRD FR-051). Enter is left alone on a button, a
>   link and a native `select`, and while an input method is composing text.

#### App shell — Header below 360 px

> - **Header below 360 px** (BRD FR-045, D34): at 320–359 px the languages are a menu. Its button
>   shows the current language (EN or УКР) and a chevron and is named "Language: EN"; the panel
>   lists EN and УКР as `menuitemradio`, the current one with a check mark and `aria-checked`. It
>   is a menu button like the profile menu (Header menus below). Choosing a language acts as the toggle does (Unsaved Changes first on a changed
>   form). The breakpoint is the theme variable `--breakpoint-xs: 22.5rem` (`xs:`); both controls
>   are rendered and CSS shows one.

#### App shell — Header menus

> - **Header menus** (BRD FR-045, D38; replaces the disclosure built by EPIC-01): the profile menu
>   and the languages menu are menu buttons built on one primitive
>   (`@radix-ui/react-dropdown-menu`, approved by the owner on 2026-11-29). Enter, Space,
>   ArrowDown or a click opens the menu and the focus moves to its first option; ArrowUp and
>   ArrowDown move between the options, Home and End go to the first and the last, a typed letter
>   goes to the option that starts with it; Enter or Space chooses; Escape or a click outside
>   closes it and returns the focus to the button; Tab closes it and moves on. The name and
>   "Personal Workspace" are a label of the menu, not an option. The sidebar is navigation, not a
>   menu: a list of links reached with Tab.

## Existing code

What the pass checks (all delivered; the story changes none of it, infra/AGENTS.md → Scope).
Paths under `apps/web/src/` unless stated.

| What                              | Where                                                                                                                          | Use in the checklist                                                                                                      |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Menu-button primitive (Radix)     | `components/ui/dropdown-menu.tsx`                                                                                              | expected menu behaviour per 09a "A header menu is a menu button" (typeahead too)                                          |
| Profile menu                      | `components/layout/profile-menu.tsx`                                                                                           | AC-2; name + "Personal Workspace" are a label, not options                                                                |
| Languages menu / toggle           | `features/i18n/components/locale-menu.tsx`, `locale-toggle.tsx`; `app-header.tsx`                                              | AC-2 menu at 320–359 px; the toggle from 360 px is a Tab stop, not a menu                                                 |
| Enter in forms                    | `lib/utils/form-enter-keydown.ts` (Create / Edit Project forms)                                                                | AC-3 per 10a; Enter on Submit left to the browser; `event.repeat` ignored                                                 |
| Project form fields               | `features/projects/components/project-fields.tsx`: Name, Priority group, Description                                           | AC-3: a textarea is last, so FR-051's last-field → Submit path cannot occur (R12)                                         |
| Leave guard, Cancel               | `features/projects/hooks/use-create-project-form.ts`, `use-edit-project-form.ts`                                               | AC-4 Unsaved Changes rows; `handleCancel` is exempt from the guard (R11)                                                  |
| Actions row order                 | `.form-actions` (10a)                                                                                                          | AC-3 Tab order: Cancel then Submit                                                                                        |
| Confirmation dialog               | `components/ui/confirm-dialog.tsx` (`onOpenAutoFocus={focusFirstControl}`)                                                     | AC-4: opens on Cancel / Stay on Page                                                                                      |
| Archive, Unsaved Changes dialogs  | `features/projects/components/archive-project-dialog.tsx`, `components/ui/unsaved-changes-dialog.tsx`                          | AC-4 dialog rows; D-03-08 (2) defines "cannot be reached"                                                                 |
| Focus after Archive / Restore     | `features/projects/components/project-page-header.tsx` (`h1` `tabIndex={-1}`)                                                  | AC-4: trigger removed, focus on the page title (09a Keyboard)                                                             |
| Projects table                    | `features/projects/components/project-table.tsx`                                                                               | AC-4 table rows                                                                                                           |
| Sidebar and drawer                | `components/layout/app-sidebar.tsx` (Collapse), `nav-drawer.tsx` (Radix `Sheet`)                                               | AC-4; the drawer is a dialog below `md`                                                                                   |
| Ring token (D-03-11)              | `styles/theme.css` `--ring: #cf6a36` (not `--primary` `#c2410c`)                                                               | visible-focus rows expect this ring color                                                                                 |
| `focus-ring` utility (D-03-11)    | `styles/utilities.css`: `focus-visible:` 2px ring, `ring-offset-1`, `outline-hidden`                                           | buttons, links (`link` utility), pills, toggle, menu items                                                                |
| Priority card ring (D-03-12)      | `features/projects/components/priority-field.tsx`: `has-focus-visible:ring-offset-1`                                           | F-2: the option card shows the same 2px / 1px ring                                                                        |
| Field focus                       | `field-focus` (unchanged): 2px `accent-bright` border, no ring                                                                 | F-2: Name and Description show a border, not a ring                                                                       |
| Heading outline                   | `app/globals.css` `outline-ring/50` (follows `--ring`)                                                                         | what the focused `h1` shows after Archive / Restore (D-4, D-5); see Q1                                                    |
| Dependency `US-00-19-web/spec.md` | Out of scope, Tests "Manual", Open points                                                                                      | hands to this pass: visible 2px / 1px ring, no ring on mouse click, forced colors, Safari, `outline-ring/50` heading (Q1) |
| Runbook (committed in `295a301`)  | `docs/runbooks/keyboard-verification.md`: §1 vocabulary and marks, §2–4 setup, §5 groups M, F, T, V, D, N, §6 results template | reflects D-03-09, D-03-10; no ring expectation of D-03-11 / D-03-12 yet; US-03-13-ops extends it                          |
| Local run                         | `README.md`: `pnpm db:up`; web `https://localhost:3000` (`next dev --experimental-https`)                                      | environment rows; no seed script exists                                                                                   |

## Answered by the repository

| #   | Question                                                  | Answer                                                                                                                         | Source                                    |
| --- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| R1  | Is a `not met` fixed in this story?                       | No; defect + owning layer, a web story by backlog amend                                                                        | story AC-5, infra/AGENTS.md, D-03-02      |
| R2  | EPIC-01 auth screens in the pass?                         | No (EPIC-10)                                                                                                                   | D-03-01, story Notes                      |
| R3  | Automated browser tests?                                  | Not approved; EPIC-11                                                                                                          | D-03-01 item 6                            |
| R4  | Results header?                                           | Check date, role "owner", exact versions of the three browsers, dev-tools Tab stop yes / no; no macOS version                  | D-03-09 (3), story AC-1                   |
| R5  | "The page behind cannot be reached"?                      | Radix modal: outside `aria-hidden`, focus trapped and looping, pointer blocked; no `inert`                                     | D-03-08 (2)                               |
| R6  | Where does a dialog open its focus?                       | On Cancel (Archive) / Stay on Page (Unsaved Changes), the first control                                                        | README → Dialogs, `confirm-dialog.tsx`    |
| R7  | Runbook form                                              | One English kebab-case file; each step: action, expected result, what if it differs; no secret, hostname or personal data      | infra/AGENTS.md → Runbooks                |
| R8  | Evidence                                                  | By exception: one line per group and column with what was observed; each `not met` / `not run` on its own line; no screenshots | D-03-09 (4), story AC-1                   |
| R9  | App code or `.env` here?                                  | No app code; secrets by name only                                                                                              | infra/AGENTS.md → Scope, Rules            |
| R10 | What is promoted at HUMAN_ACCEPTANCE?                     | The texts already written in D-03-09 "Promote" (`infra/AGENTS.md`, `12-tests.md`) and D-03-10 "Promote" (09a, design README)   | decisions.md D-03-09, D-03-10             |
| R11 | Does Cancel open Unsaved Changes?                         | No; link, navigation, Back, language, Log out do; Stay keeps, Discard drops, no Save                                           | FR-050, D32, `handleCancel`               |
| R12 | "Enter in the last field" (D37)?                          | Not applicable: Description, a textarea, is last; the row is `n/a` with this reason                                            | FR-051, `project-fields.tsx`, D-03-09 (5) |
| R13 | Focus after a dialog whose opener is gone?                | The page title                                                                                                                 | NFR-005, README → Dialogs                 |
| R14 | Focus after choosing EN / УКР?                            | Stays on the language control (chosen toggle option from 360 px, menu button at 320–359 px); elsewhere is a `web` defect       | D-03-10                                   |
| R15 | Opening keys of a header menu?                            | Enter, Space, ArrowDown; focus on the first option                                                                             | README → Header menus, FR-045             |
| R16 | Is a table row an activation target?                      | No; only its links and actions                                                                                                 | README → Tables                           |
| R17 | Focus after Stay when a header control opened the dialog? | The control: the toggle; for a menu choice the menu's button                                                                   | README → Dialogs, 09a menu button         |
| R18 | Default Safari?                                           | Six Option+Tab smoke rows; other cells `n/a`; a plain-Tab skip is browser behaviour, an Option+Tab miss is a defect            | D-03-09 (2), story AC-1                   |
| R19 | Result vocabulary?                                        | `met`, `not met`, `not run`, `n/a` (reason in the runbook row); no whole browser `not run`                                     | D-03-09 (5), story AC-1                   |
| R20 | Must every row run in every column?                       | `browser-only` in every full column; `covered` in at least one                                                                 | D-03-09 (6)                               |
| R21 | Rows the checklist must add?                              | Sticky header never hides the focus; Shift+Tab reverses a form; Cmd+R / Cmd+W show the browser's confirmation                  | D-03-09 (7), FR-050                       |
| R22 | Widths                                                    | AC-2 at 320–359 px and from 360 px; AC-3, AC-4 at 1280 px, sidebar expanded and collapsed; the drawer at 360 px                | story AC-2…AC-4                           |
| R23 | Locale, data, states                                      | `en` with a switch to УКР and back; error and loading states are out (unit tests, US-00-15-web)                                | story Notes                               |
| R24 | 320 px layout check (handed by US-00-16-web)?             | Not a checklist of its own; an overflow seen along the way follows the AC-5 path                                               | story Notes, AC-5                         |
| R25 | Is the ring's 3:1 contrast a manual row?                  | No; `theme.spec.ts` asserts `--ring` against every surface (US-00-19-web AC-3)                                                 | D-03-11, `theme.spec.ts`                  |
| R26 | Is the 360–374 px Menu-button shrink a known gap?         | No; fixed by US-00-13-web (`shrink-0`); a shrink seen at 360 px is `not met`, layer `web` (AC-5); N-5 drops the gap note       | D-03-01 item 1, `nav-drawer.tsx`          |

## Questions for the human

### Q1 [scope] — blocking

- **Question:** What does the pass record about the new focus ring (D-03-11, D-03-12)? The
  dependency spec (US-00-19-web, Out of scope and Tests "Manual") hands this story "the visible
  ring, the absence of a ring on mouse click and Safari", and "forced colors"; its Open points say
  the `outline-ring/50` outline of a programmatically focused heading is seen by "the keyboard
  pass". The story Notes say "The pass is keyboard only". Which of these join the checklist:
  (a) the visible-focus rows expect the ring of D-03-11 — 2px, muted orange, a 1px gap — on
  buttons, links, pills, the toggle, menu items and the Priority option card, and the field
  border (no ring) on Name and Description; (b) one row: a mouse click on a button shows no ring;
  (c) one forced-colors row; (d) D-4 / D-5 record in words what the focused page title shows?
- **Why it matters:** (a) and (d) change the expected text of F-2, V-1, N-1, D-4, D-5; (b) and (c)
  add rows outside "keyboard only".
- **Recommended:** take (a) and (d), leave (b) and (c) out. (a) and (d) are keyboard-observable
  and AC-3 asks for "the focus is visible on every control". (b) is a pointer check and (c) a
  display mode: the story Notes say "The pass is keyboard only", and D39 names EPIC-11 (the
  accessibility gate) for later checks; the US-00-19-web handoff of (b) and (c) goes there.

## Needs an ADR

None.

## Drift

- ADR-001 item 3 plans Playwright for sign in, Contribution and finalize journeys; D-03-01 item 6
  (owner, later) defers automated browser tests to EPIC-11 and none of those journeys is in this
  story.
- **`infra/AGENTS.md` → Manual verification vs D-03-09 (4), (5).** The rule knows `met` /
  `not met` / `not run`; D-03-09 adds `n/a` and evidence by group line, as an owner decision for
  US-00-18-ops and US-03-13-ops; its Promote text updates `infra/AGENTS.md` at this story's
  HUMAN_ACCEPTANCE (R10).
- **US-00-19-web spec vs story Notes "keyboard only"** — the dependency hands a mouse-click and a
  forced-colors check to this pass; settled by Q1.
- **design README "Known gap of the built header, 360–374 px" vs D-03-01 item 1.** D-03-01 says
  US-00-13-web fixes the gap (DONE); the built Menu button is `shrink-0`
  (`components/layout/nav-drawer.tsx`). The README line is stale; runbook N-5 still says "note
  the 360-374 px Menu-button shrink as a known gap" (R26).
