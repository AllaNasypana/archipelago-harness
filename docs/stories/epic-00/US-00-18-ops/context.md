---
artifact_type: context
story: US-00-18-ops
layer: ops
version: 5
status: DRAFT
updated_at: 2026-12-02T08:28:48Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-18-ops/story.md, version: 4 }
feedback:
  - { at: 2026-11-30T15:41:35Z, from: SPEC_REVIEW, key: context_gap }
  - { at: 2026-11-30T15:47:15Z, from: SPEC_REVIEW, key: context_gap }
  - { at: 2026-11-30, from: IMPLEMENTATION, key: stale_input }
  - { at: 2026-12-02T08:28:48Z, from: CONTEXT, key: stale_input }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: infra/AGENTS.md, commit: d20b2d6c45c0 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 6e8712bb30ba }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 7f2e51c438ba }
---

# US-00-18-ops — Context

## Story in one line

A recorded, keyboard-only manual pass (no app code) over the delivered EPIC-02 screens, the
sidebar and both header menus, in current Chrome, Firefox and Safari on macOS (Safari with "Press
Tab to highlight each item on a webpage" off and on), written as a reusable runbook checklist that
US-03-13-ops later extends with the Goal screens; every `not met` names its defect and owning layer
and becomes a web story (D-03-01 item 6, D-03-02, NFR-005 D39). The implementor writes the
checklist and an empty results template; the owner runs the pass before REVIEW: the full checklist
in Chrome, Firefox and Safari with "Press Tab to highlight" on, six smoke rows with Option+Tab in
default Safari, results recorded by exception per group and column (D-03-09, revised 2026-12-02).
After a locale switch the focus stays on the language control (D-03-10).

Rule files: `infra/AGENTS.md` (Runbooks, Manual verification) governs the artifact; the
expected results come from the BRD and `docs/design/README.md` passages quoted below (Tables,
Dialogs, Forms, Header below 360 px, Header menus), with web topics 09a (menu button, dialog
focus, table, keyboard, focus ring) and 10a (Enter, `.form-actions` Tab order) as the built
detail.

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

#### D-03-08 — Decision (2): inert page behind a dialog

> (2) The Radix modal
> behaviour — content outside the dialog `aria-hidden`, focus trapped and looping, pointer
> events blocked — satisfies "the page behind is inert" (README → Dialogs) and "cannot be
> reached" (NFR-005); no HTML `inert` attribute is added. Tests assert that behaviour.

### docs/design/README.md

#### Foundations — Tables

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole.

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

| What                                      | Where                                                                                                                     | Use in the checklist                                                                                    |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Menu-button primitive (Radix, modal)      | `apps/web/src/components/ui/dropdown-menu.tsx`                                                                            | expected menu behaviour per 09a "A header menu is a menu button" (also typeahead, outside click)        |
| Profile menu                              | `apps/web/src/components/layout/profile-menu.tsx`                                                                         | AC-2 at 320–359 px and from 360 px; name + "Personal Workspace" are a label, not options                |
| Languages: menu below 360 px, toggle from | `apps/web/src/features/i18n/components/locale-menu.tsx`, `locale-toggle.tsx`; `app-header.tsx` (`xs:` split)              | AC-2 menu rows at 320–359 px; the toggle from 360 px is a Tab stop, not a menu                          |
| Enter in forms                            | `apps/web/src/lib/utils/form-enter-keydown.ts`, used by `create-project-form.tsx`, `edit-project-form.tsx`                | AC-3 expected steps per 10a (group = one stop, last field → Submit, Ctrl/Cmd+Enter, textarea newline)   |
| Project form fields                       | `features/projects/components/project-fields.tsx`: Name (input), Priority (radio group), Description (`Textarea`)         | AC-3: the form ends with a textarea, so FR-051's last-field → Submit path (D37) cannot occur (R12)      |
| Enter on Submit                           | `form-enter-keydown.ts`: Enter on Submit is left to the browser (submits); a repeated Enter (`event.repeat`) is ignored   | AC-3: Enter on Submit submits once; holding Enter does not submit twice (FR-051, 10a)                   |
| Leave guard and Cancel                    | `features/projects/hooks/use-create-project-form.ts`, `use-edit-project-form.ts` (`handleCancel` "exempt from the guard") | AC-4 Unsaved Changes rows: opened by link, nav, Back, language, Log out; never by Cancel (FR-050, R11)  |
| Actions row order                         | `.form-actions` (10a)                                                                                                     | AC-3 Tab order: Cancel then Submit                                                                      |
| Confirmation dialog                       | `apps/web/src/components/ui/confirm-dialog.tsx` (`onOpenAutoFocus={focusFirstControl}`)                                   | AC-4: opens on the first control (Cancel / Stay on Page); Escape and outside click blocked while busy   |
| Archive and Unsaved Changes dialogs       | `features/projects/components/archive-project-dialog.tsx`, `components/ui/unsaved-changes-dialog.tsx`                     | AC-4 dialog rows; D-03-08 defines "cannot be reached"                                                   |
| Focus target after Archive / Restore      | `features/projects/components/project-page-header.tsx` (`h1` `tabIndex={-1}`)                                             | AC-4: the trigger is removed, focus goes to the page title (09a Keyboard)                               |
| Projects table                            | `features/projects/components/project-table.tsx`                                                                          | AC-4 table rows: name, `th scope="col"`, row header, links by Tab, no arrow-key cells                   |
| Sidebar and drawer                        | `components/layout/app-sidebar.tsx` (`md:flex`, Collapse control), `nav-drawer.tsx` (Radix Dialog `Sheet`, below `md`)    | AC-4 sidebar rows; the drawer is a dialog below 768 px                                                  |
| Dependency (last foundation web story)    | `docs/stories/epic-00/US-00-16-web/spec.md`                                                                               | its Out of scope sends "Safari and Firefox" to this story (see Q5); header changed only in `brand-link` |
| Runbook (this story, untracked draft)     | `docs/runbooks/keyboard-verification.md`: §1 vocabulary, §2–4 setup, §5 groups M, F, T, V, D, N, §6 results template      | revise to D-03-09 (2)–(7), D-03-10; US-03-13-ops extends it (D-03-02)                                   |
| Local run                                 | `README.md`: `pnpm db:up`; web `https://localhost:3000` (`next dev --experimental-https`), api `:3001`                    | environment steps of the runbook; no seed script exists in `package.json` / `apps/api/package.json`     |

## Answered by the repository

| #   | Question                                                       | Answer                                                                                                                                                                                                                                                                                   | Source                                    |
| --- | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| R1  | Is a `not met` fixed in this story?                            | No; it names the defect and owning layer and becomes a web story by a backlog amend                                                                                                                                                                                                      | story AC-5, infra/AGENTS.md, D-03-02      |
| R2  | Are the EPIC-01 auth screens in the pass?                      | No (EPIC-10)                                                                                                                                                                                                                                                                             | D-03-01, story Notes                      |
| R3  | Automated browser tests (Playwright)?                          | Not approved; considered at EPIC-11                                                                                                                                                                                                                                                      | D-03-01 item 6                            |
| R4  | Which browser versions?                                        | The exact versions of the three browsers, in the results header with the check date, the role "owner" and dev-tools Tab stop yes / no; no macOS version or Keyboard navigation state                                                                                                     | D-03-09 (3)                               |
| R5  | What does "the page behind cannot be reached" mean?            | Radix modal: outside content `aria-hidden`, focus trapped and looping, pointer blocked; no `inert`                                                                                                                                                                                       | D-03-08 (2)                               |
| R6  | Where does a dialog open its focus?                            | A confirmation opens on Cancel (README → Dialogs); the built `confirm-dialog.tsx` focuses its first control, which is Cancel in Archive and Stay on Page in Unsaved Changes                                                                                                              | README → Dialogs, `confirm-dialog.tsx`    |
| R7  | Runbook form                                                   | One file under `docs/runbooks/`, English, kebab-case; each step: action, expected result, what if it differs; no secret, real hostname or personal data                                                                                                                                  | infra/AGENTS.md → Runbooks                |
| R8  | A check without evidence?                                      | Results by exception: one line per checklist group and column with the result and what was observed; each `not met` (defect, layer) and `not run` (reason, who) on its own line; observation rows answered in words; no screenshots; a group line without an observation is not evidence | infra/AGENTS.md, D-03-09 (4)              |
| R9  | Can the agent change app code or `.env` here?                  | No app code; secrets by name only                                                                                                                                                                                                                                                        | infra/AGENTS.md → Scope, Rules            |
| R10 | Is the checklist promoted?                                     | Candidate: `infra/AGENTS.md` → Manual verification, at HUMAN_ACCEPTANCE, if it settles a rule                                                                                                                                                                                            | epic-03 backlog → Promote table           |
| R11 | Does Cancel on a changed form open Unsaved Changes?            | No: Cancel leaves with no dialog; the dialog opens on a link, the navigation, Back, the language toggle or Log out; Stay keeps, Discard drops, no Save                                                                                                                                   | FR-050, D32, `handleCancel`               |
| R12 | Expected result of "Enter in the last field" (D37)?            | Not applicable to the Project forms: Description, a textarea, is last, where Enter adds a line; a row kept for it is `n/a` with this reason in the runbook row                                                                                                                           | FR-051, `project-fields.tsx`, D-03-09 (5) |
| R13 | Focus after a dialog whose opener is gone?                     | The page title (NFR-005 Dialogs); not taken from the code                                                                                                                                                                                                                                | NFR-005, README → Dialogs                 |
| R14 | Focus after choosing EN / УКР?                                 | Expected result, not an observation: it stays on the language control (the chosen toggle option from 360 px, the menu button at 320–359 px); a landing elsewhere is a `web` defect                                                                                                       | D-03-10                                   |
| R15 | How is a header menu opened from the keyboard?                 | Enter, Space or ArrowDown opens it, focus on the first option; each opening key is a checklist step for both menus                                                                                                                                                                       | README → Header menus, FR-045             |
| R16 | Is a table row an activation target?                           | No: a row is never clickable as a whole; only its links and actions are Tab stops and act                                                                                                                                                                                                | README → Tables                           |
| R17 | Focus after Stay when a header control opened Unsaved Changes? | The control itself: the EN / УКР toggle; for a menu choice, the menu's button (languages menu, profile button), as a choice runs after the menu closes with the focus on the button                                                                                                      | README → Dialogs, 09a menu button         |
| R18 | Safari with "Press Tab to highlight" off?                      | Six smoke rows with Option+Tab (a link, a button, a menu button, a form's Tab order, a dialog's focus loop, Escape returns the focus); its other cells are `n/a`; a plain-Tab skip is browser behaviour, a control Option+Tab does not reach is a defect (AC-5 path)                     | D-03-09 (2)                               |
| R19 | Result vocabulary?                                             | `met`, `not met`, `not run`, `n/a` (the row does not apply to the build or the column; reason in the runbook row)                                                                                                                                                                        | D-03-09 (5)                               |
| R20 | Must every row run in every column?                            | Each row is `browser-only` or `covered`; `browser-only` runs in every full column, `covered` in at least one, `n/a` in the others                                                                                                                                                        | D-03-09 (6)                               |
| R21 | Rows the checklist must add?                                   | Focused control not hidden behind the sticky header (09a, WCAG 2.4.11); Shift+Tab reverses a form's order; Cmd+R and Cmd+W on a changed form show the browser's own confirmation                                                                                                         | D-03-09 (7), FR-050                       |

## Questions for the human

Q1–Q4 and Q7 are decided by D-03-09 (quoted above, revised again 2026-12-02); Q5, Q6 and Q8 are
answered in `clarification.md`. Later stages apply the decided answers, not an earlier recommendation.

| #   | Category     | Question                                                  | Decided                                                                              |
| --- | ------------ | --------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Q1  | manual       | Who makes the pass, when?                                 | D-03-09 (1): implementor writes checklist + empty template; owner runs before REVIEW |
| Q2  | verification | Expected result with Safari "Press Tab to highlight" off? | D-03-09 (2), R18                                                                     |
| Q3  | environments | Pin macOS Keyboard navigation?                            | D-03-09 (3): not required; exact browser versions are (R4)                           |
| Q4  | environments | Dev server or production build?                           | D-03-09 (1): dev server over HTTPS; dev-tools Tab stop ignored, noted once           |
| Q7  | verification | Where do results live, what evidence?                     | D-03-09 (4), R8; the results are in `implementation.md` (story AC-1)                 |

### Q5 [scope]

- **Question:** US-00-16-web's Out of scope sends "Safari and Firefox" (320 px layout) to this
  story; this story's ACs are keyboard only. Is a 320 px layout check in Safari and Firefox part
  of the pass?
- **Why it matters:** widens the checklist.
- **Recommended:** keyboard only; a layout overflow seen along the way is recorded as an
  observation with page, width and browser (AC-5 path), not a separate checklist.

### Q6 [scope]

- **Question:** At which widths are AC-3 and AC-4 made, and does "the sidebar" of AC-4 include
  the drawer below `md` (768 px), which is a Radix dialog?
- **Why it matters:** the drawer gets the dialog rules of NFR-005; widths multiply rows.
- **Recommended:** AC-3 and AC-4 at a desktop width (1280 px) with the sidebar expanded and
  collapsed; the drawer at 360 px with the dialog rules (focus inside, Escape returns to Menu);
  AC-2 at 320 px and 360 px as the story says.

### Q8 [scope]

- **Question:** Which states are in the pass, in which locale, and with what data? No seed script
  exists; Archive error and loading states need a failing or slow api.
- **Why it matters:** sizes the checklist and its preparation steps.
- **Recommended:** `en` (plus choosing УКР and back in the languages menu); preparation through
  the UI: one account, an Active and an Archived Project, a changed form for Unsaved Changes
  (leave by sidebar link, Back, language and Log out); error and loading states are out — unit
  tests cover their focus (US-00-15-web). Typeahead (09a) is one row per menu.
- **Answer:** in `clarification.md`; D-03-10 now makes the locale-switch landing an expected result.

## Needs an ADR

None.

## Drift

- ADR-001 item 3 plans Playwright for sign in, Contribution and finalize journeys; D-03-01 item 6
  (owner, later) defers automated browser tests to EPIC-11 and none of those journeys is in this
  story.
- **`story.md` v3 AC-1 vs D-03-09 (revised 2026-12-02).** AC-1 says versions are recorded as
  "current stable", "one shared owner evidence note", and Safari-off rows "need no Option+Tab
  result, no `not run` reason". D-03-09 — the owner's later revision, which AC-1 cites — governs:
  exact versions (3), results by exception per group and column (4), six Option+Tab smoke rows in
  default Safari with the other cells `n/a` (2), (5). "No whole browser is `not run`", "results in
  `implementation.md`" and the dev server over HTTPS still bind. AC-1 needs a backlog amend.
- **`infra/AGENTS.md` → Manual verification vs D-03-09 (4), (5).** The rule knows `met` /
  `not met` / `not run`; D-03-09 adds `n/a` and evidence by group line, as an owner decision for
  US-00-18-ops and US-03-13-ops. Every `not run` keeps its reason and who can run it (the earlier
  Safari-off waiver is gone). D-03-09 names the promotion text for HUMAN_ACCEPTANCE (R10).

## Feedback addressed

| Re-entry (stale: D-03-09 changed)             | What changed                                                                              |
| --------------------------------------------- | ----------------------------------------------------------------------------------------- |
| D-03-09 revised by the owner, 2026-12-02      | Re-quoted verbatim; Story in one line updated                                             |
| D-03-10 (new, Affects US-00-18-ops)           | Quoted; R14 is now an expected result, not an observation                                 |
| D-03-09 (7) cites FR-050 browser confirmation | FR-050 "closes or reloads the tab" quoted                                                 |
| Dependent answers                             | R4, R8, R12, R18 revised; R19–R21 added; Decided table; runbook row in Existing code      |
| Drift                                         | AC-1 vs revised D-03-09 restated; infra/AGENTS.md drift now `n/a` and group-line evidence |
