---
artifact_type: context
story: US-03-18-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-07T16:01:28Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-18-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 58fa49787783 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/10-localization.md, commit: e507ecb59c1f }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: dc66b6860204 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: a520ad4a945a }
---

# US-03-18-web — Context

## Story in one line

Replace the native `select` inside the shared `Select` primitive (`components/ui/select.tsx`) with
a non-native listbox so that Enter on a closed select opens its list in Chrome, Firefox **and
Safari** (D-03-37 without the D-03-40 limitation), for its only two callers today: the Create Goal
Project select (from the Goals List) and the Status, Project and Priority filters of the Goals
List — keeping every delivered behaviour (FR-051 Enter rule and Ctrl/Cmd+Enter, D-03-38 refusal,
"(archived)", "All …", server-rendered value, 320 px).

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-051 — acceptance criteria

> - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.

> - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).

> - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.

#### NFR-005 — Accessibility

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### NFR-006 — Devices

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### FR-016 — Create Goal

> - **Acceptance criteria:** From `/goals/create` the Project is chosen manually; from Project Details `/goals/create?projectId=` preselects it; archived/foreign `projectId` never bypasses eligibility.

#### FR-017 — Goals list with URL filters

> - **Acceptance criteria:** Filters `view`, `status`, `projectId`, `priority` combinable, in URL, survive refresh/Back/Forward, Clear removes them, invalid values handled gracefully; absent `view` = active.

#### BR-032 — Localization

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### D36

> - **Decision:** D36 — In create and edit forms Enter in a single-line field or a group of options moves the focus to the next field; in a multi-line field it is a new line; the form is submitted by its button or Ctrl/Cmd+Enter. Sign in, registration and the password forms keep Enter as submit. Adds FR-051. Affects EPIC-02 (delivered Project forms), EPIC-03 and every later form.

#### D39

> - **Decision:** D39 — NFR-005 lists the keyboard rules for forms, menus, dialogs and tables and names Chrome, Safari and Firefox. Affects EPIC-10 (HARD-11, HARD-09), EPIC-03 (foundation stories), EPIC-11 (accessibility gate), every later epic.

### docs/epics/EPIC-03_Goals_Management.md

#### GF-01 step 2

> 2. On `/goals/create`, enter Name; select an Active Project; select P1/P2/P3 explicitly; optionally enter Description and Deadline.

#### §3.1 — filters update the URL

> - Filters are combinable and update the URL through client navigation without a full page reload.

#### GOAL-AC-10

> - **GOAL-AC-10:** Create from Project Details uses `/goals/create?projectId=<id>` and preselects that eligible Project; Create from Goals List requires manual Project selection.

#### GOAL-AC-14

> - **GOAL-AC-14:** Filters support Status, Project, Priority and archive view, independently and in combination.

#### GOAL-AC-16

> - **GOAL-AC-16:** Changing filters updates the URL without a full page reload.

#### GOAL-AC-42

> - **GOAL-AC-42:** Empty, Loading, Validation Error and Server Error states provide clear feedback and recovery paths.

#### §8 — keyboard checklist line

> Enter moves between the fields and does not submit (BRD FR-051); the Goals table, menus and dialogs follow the keyboard rules of BRD NFR-005.

#### Carried over: keyboard accessibility — Enter in forms

> - **Enter in forms** (BRD FR-051, D36, D37): one shared form behaviour, applied to the delivered Create and Edit Project forms and used by the Goal forms. Enter in a single-line field or a group of options moves the focus to the next field; from the last one, to the submit button; Ctrl/Cmd+Enter submits.

#### Carried over: keyboard accessibility — Browsers

> - **Browsers:** an `ops` story records a keyboard-only pass of the EPIC-02 screens and the header menus in Chrome, Safari and Firefox; the Goal screens are added to it before the epic review. Automated browser tests are considered at EPIC-11.

#### Shared MVP mobile release gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width.

### docs/stories/epic-03/decisions.md

#### D-03-37 — Enter on a closed select opens its list

> - **Decision:** Enter on a closed select opens its list and never submits the form, in Chrome, Firefox and Safari, for every select (today the Project select of Create Goal and the Status, Project and Priority filters of the Goals List). Arrow Up, Arrow Down and Space keep working.

#### D-03-40 — Safari: Enter on a closed select does not open it

> US-00-21-web is accepted with this limitation. A new EPIC-03 web story replaces the native `select` with a non-native listbox so that Enter opens the list in every browser; it changes design README → Foundations → Forms "A choice from a list is a native `select`" and is added by a backlog amend after US-00-21-web is accepted.

> - **Promote at US-03-18-web HUMAN_ACCEPTANCE:** design README → Foundations → Forms: "A choice from a list is a native `select`" replaced by the settled `Select`, and the Safari limitation of D-03-37 / D-03-40 removed; design README → EPIC-03 → Filters "three native selects" → three selects; `apps/web/docs/patterns/10a-form-primitives.md` → the `Select` line and the Enter rule with the mechanism the story settles (stories never write `docs/design/`).

#### D-03-36 — Create Goal from a Project locks the Project

> - **Decision:** When Create Goal is opened with a usable `?projectId=` (from the Create Goal button of Project Details or by loading `goals/create?projectId=` directly), that Project is preselected and locked: it is shown as text, the same way Edit Goal shows the Project, and cannot be changed.

#### D-03-38 — A locked Project archived while Create Goal is open

> - **Decision:** (a). When the submit is refused with `409 project_archived`, the error is shown at the Project, the other values are kept and the Project field becomes the select of the remaining Active Projects with none selected; with none left the select is empty and the error stays.

#### D-03-13 — What the keyboard pass records about the focus ring

> Its visible-focus rows expect the ring of D-03-11 / D-03-12 (2px, `#cf6a36`, 1px offset) on buttons, links, pills, the toggle, menu items and the Priority option card, and the `field-focus` border (no ring) on text fields;

#### D-03-01 item 6 — no automated browser tests

> Automated browser tests (Playwright) are **not** approved; they are considered at EPIC-11.

#### D-03-39 — unpaged readers

> Other readers of the same endpoints stay unpaged: the Create Goal Project select, the Goals List Project filter options, the Goals section of Project Details, `hasAnyGoal` and the Projects List Goals counts.

#### D-03-46 — The shared `Select` is built on `@radix-ui/react-select`

> - **Decision:** The owner approves `@radix-ui/react-select` as a new `apps/web` dependency, pinned exactly, for the shared `Select` primitive (`components/ui/select.tsx`) that replaces the native `select` (D-03-40). Every select of this and later epics uses that primitive. If the package rejects `""` as an item value, the empty choice ("All …", an unselected Project) is mapped to a sentinel inside the primitive or at the caller; the form and URL values stay `""`.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> - components with behavior (validation messages, disabled states, empty/error states), queried by role and accessible name, not by CSS class;

### docs/adr/ADR-003-react-compiler.md

#### Decision 3 — code rules

> - no manual memoization for render performance;

### docs/design/README.md

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024 and 1440 px.

#### EPIC-03 — Filters (Project options)

> The Project filter lists every Project, archived ones marked "(archived)".

## Existing code

| What                                                                                                                                                             | Where (`apps/web/src/…`)                                                                                                                                                                                                                                                                                                                                                                                                     | Use / impact                                                                                                                                                                                                                                                                                      |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Select` (native, `fieldSurface`, `ChevronDown`, `plainEmpty`, own `onKeyDown` then `openSelectOnEnter`)                                                         | `components/ui/select.tsx`                                                                                                                                                                                                                                                                                                                                                                                                   | Replaced; keeps the closed look (`fieldSurface`, `h-10`, chevron, muted placeholder unless `plainEmpty`) and its two callers' props as far as the new primitive allows                                                                                                                            |
| `openSelectOnEnter` (`showPicker()`)                                                                                                                             | `lib/utils/select-enter-keydown.ts` (+ `.spec.ts`)                                                                                                                                                                                                                                                                                                                                                                           | Superseded (story Notes); removed or rewritten with its spec                                                                                                                                                                                                                                      |
| `handleFormEnterKeyDown`                                                                                                                                         | `lib/utils/form-enter-keydown.ts` (+ `.spec.tsx`)                                                                                                                                                                                                                                                                                                                                                                            | Treats a field by `instanceof HTMLSelectElement`; leaves Enter on a native select alone and makes Ctrl/Cmd+Enter call `requestSubmit()`. A button-like trigger fails `isFormField`, so Ctrl/Cmd+Enter would stop submitting (AC-4); a trigger `<button>` without `type="button"` matches `SUBMIT` |
| `nextFormField`                                                                                                                                                  | `lib/utils/next-form-field.ts`                                                                                                                                                                                                                                                                                                                                                                                               | Collects `input, select, textarea` (`isHidden` catches only `hidden` / `display:none`). Enter in Name must land on the Project trigger (FR-051), never on a library's visually hidden native `select`                                                                                             |
| `GoalFields` (Project `Select` via `register('projectId')`, `defaultValue=""`, `disabled hidden` placeholder `goals.form.projectPlaceholder`)                    | `features/goals/components/goal-fields.tsx`                                                                                                                                                                                                                                                                                                                                                                                  | Caller 1 (only when `project.kind === 'select'`)                                                                                                                                                                                                                                                  |
| `useCreateGoalForm`: `setValue('projectId','')`, server `setError`, `setFocus('projectId')` on `409 project_archived` / refused opening Project                  | `features/goals/hooks/use-create-goal-form.ts`                                                                                                                                                                                                                                                                                                                                                                               | Needs a focusable ref and a value RHF can set (D-03-38, AC-4)                                                                                                                                                                                                                                     |
| `GoalFilterBar`: three controlled `Select`s with `plainEmpty`, `""` = "All …", `data-filter`, sr-only `Label htmlFor`                                            | `features/goals/components/goal-filter-bar.tsx`                                                                                                                                                                                                                                                                                                                                                                              | Caller 2                                                                                                                                                                                                                                                                                          |
| `useGoalFilters`: `handleSelect` → `router.push` in `startTransition`; focus restored with `[data-filter="<control>"]` after navigation                          | `features/goals/hooks/use-goal-filters.ts`                                                                                                                                                                                                                                                                                                                                                                                   | The new focusable element must carry `data-filter` (AC-3 focus back on the select)                                                                                                                                                                                                                |
| `GoalFilterFallback` (three `h-10` skeletons `sm:w-44 / w-56 / w-44`)                                                                                            | `features/goals/components/goal-filter-fallback.tsx`                                                                                                                                                                                                                                                                                                                                                                         | Must match the new select's size                                                                                                                                                                                                                                                                  |
| Specs on native-select behaviour                                                                                                                                 | `components/ui/select.spec.tsx`, `goal-filter-bar.spec.tsx` (5× `selectOptions`), `create-goal-form.spec.tsx` (10×), `goal-fields.spec.tsx`, `edit-goal-form.spec.tsx`, `create-goal-no-projects.spec.tsx`, `goal-project-text.spec.tsx`, `form-enter-keydown.spec.tsx`, `select-enter-keydown.spec.ts`, `app/[locale]/(protected)/goals/create/page.spec.tsx` and `goals/(list)/page.spec.tsx` (`renderToString` hydration) | Updated where the new select changes them (story Notes); never weakened                                                                                                                                                                                                                           |
| Radix primitives already approved and installed: `@radix-ui/react-dialog` 1.3.1, `react-dropdown-menu` 2.2.1, `react-tooltip` 1.4.1; no select / listbox library | `apps/web/package.json`; `components/ui/dropdown-menu.tsx`                                                                                                                                                                                                                                                                                                                                                                   | Precedent for Q1; the menu-button keyboard rules of 9a                                                                                                                                                                                                                                            |
| Mockup render reference of the closed select                                                                                                                     | `docs/design/mockups/epic-03-goals/goals.js` → `select()` (line ~247)                                                                                                                                                                                                                                                                                                                                                        | The closed look to keep                                                                                                                                                                                                                                                                           |

## Answered by the repository

| #   | Question                                                         | Answer                                                                                                                                          | Source                                              |
| --- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| R1  | What do Arrow Up / Arrow Down and Space do on a closed select?   | Open the list (no value change)                                                                                                                 | story AC-1; D-03-37 "keep working"                  |
| R2  | Does Enter on a closed select open it or move to the next field? | Opens the list; never submits, never moves focus                                                                                                | D-03-37; AC-1                                       |
| R3  | Where is the focus after a choice or Escape?                     | On the select; the list does not reopen                                                                                                         | AC-3; 9a Keyboard (closes on Escape, returns focus) |
| R4  | Which screens have a select?                                     | Create Goal from the Goals List (Project) and the three Goals List filters; from a Project and Edit Goal show the Project as text               | D-03-36; `goal-fields.tsx`                          |
| R5  | New strings?                                                     | None expected: labels, placeholder and "All …" keys exist (`goals.form.projectPlaceholder`, `goals.list.filters.*`); any new one in `en` + `uk` | story UI line; BR-032; pattern 10                   |
| R6  | How are "all three browsers" and touch proven?                   | jsdom specs prove the logic; Chrome/Firefox/Safari and touch are manual checks (contract → Manual checks), re-run by US-03-19-ops               | D-03-01 item 6; pattern 12 Keyboard rules           |
| R7  | How long can the lists be?                                       | Unbounded: both Project lists are unpaged, so the open list must scroll inside itself                                                           | D-03-39                                             |
| R8  | Is a new dependency an ADR?                                      | No: the owner approves it at CLARIFICATION, as for `@radix-ui/react-dropdown-menu` (D-03-01 item 1)                                             | AGENTS.md §5; D-03-01                               |
| R9  | How does a filter change navigate?                               | Unchanged: `handleSelect` → `router.push` in `startTransition`, one history entry                                                               | pattern 04; `use-goal-filters.ts`                   |
| R10 | Is US-00-21-web edited?                                          | No; its jsdom specs the new select changes are updated here                                                                                     | story Notes                                         |
| R11 | Is the open list drawn?                                          | No mockup; the closed select looks as drawn                                                                                                     | story UI line; backlog Open questions               |

## Questions for the human

### Q1 [dependencies] — blocking

- **Question:** Which listbox implementation does `Select` use? (a) `@radix-ui/react-select`, the
  primitive shadcn/ui's Select wraps, from the Radix family already approved (dialog,
  dropdown-menu, tooltip); (b) a hand-built ARIA combobox + listbox, no dependency; (c) another
  library (React Aria, Headless UI).
- **Why it matters:** a dependency needs the owner's approval (AGENTS.md §5). Whatever is chosen
  must satisfy, verified in PLANNING against the installed package: Enter opens a closed select;
  `""` stays a real value ("All …", AC-4) and an unselected Project (AC-4, D-03-38) — some
  libraries reject an empty-string item value, which would need a sentinel mapped at the caller;
  the chosen label is in the server HTML (AC-4, pattern 10a hydration rule); it works with
  react-hook-form (`setValue`, `setFocus`, D-03-38); any hidden native `select` it renders is
  never a `nextFormField` stop; the list fits at 320 px (AC-5).
- **Recommended:** (a), pinned exactly, if PLANNING confirms the constraints above (with a
  caller-side mapping for `""` if needed); the family, look and keyboard model match
  `DropdownMenu`, and (b) costs more code and a11y risk.

### Q2 [design] — blocking

- **Question:** What does the focused closed select show: the `field-focus` border (as today) or
  the `focus-ring` of buttons?
- **Why it matters:** D-03-13 expects `field-focus` (no ring) on text fields and 9a lists `Select`
  under "Text field"; runbook GL-4 (2) expects "the field border is visible". A button-based
  trigger would otherwise inherit `focus-ring`.
- **Recommended:** `field-focus` border, no ring — unchanged look, and D-03-13 / GL-4 stay true.

### Q3 [a11y] — typeahead and keys inside the list

- **Question:** (1) Typing a letter on a **closed** select: nothing, open the list, or change the
  value (native Chrome changes it, which on a filter would navigate at once)? (2) In the open
  list: typeahead moves the highlight; Arrow keys stop at the ends; Home / End; Tab closes
  without a change?
- **Why it matters:** AC-2 says the URL does not change until an option is chosen; the 9a header
  menu rule has typeahead, stop-at-ends and Home/End.
- **Recommended:** (1) on a closed select a letter does not change the value (it may open the
  list with the matching option highlighted, if the library does so); (2) as the 9a menu: typeahead
  highlights, arrows stop at the ends, Home/End, Tab closes without a change and the focus moves on.

### Q4 [design] — the open list (no mockup) and touch at 320 px

- **Question:** How is the open list drawn and opened by touch?
- **Why it matters:** AC-5 (fits the viewport, every option reachable by touch, no page scroll),
  R7 (long, unbounded lists), "(archived)" suffix and long Project names.
- **Recommended:** a popover under the trigger (above when there is no room), at least the
  trigger's width and never wider than the viewport, a max height with its own scroll, long names
  wrap; the chosen option has a check icon and `aria-selected`, the highlighted one the `--muted`
  surface (9a); a tap on the trigger opens the same list (no native picker), a tap outside closes
  without a change; the placeholder option is not listed.

### Q5 [bff] — how the Project select joins the form

- **Question:** (a) `Controller` (value and ref from react-hook-form, the trigger focusable by
  `setFocus`); (b) keep `register()` on a hidden native `select` that the listbox drives.
- **Why it matters:** pattern 10a (register in tab order; a registered `Select` with an opening
  value gets `defaultValue` for the server HTML); D-03-38 `setValue('projectId','')` and
  `setFocus`; Enter / Ctrl+Enter helpers recognise fields by element type (Existing code).
- **Recommended:** (a), with `nextFormField` and `handleFormEnterKeyDown` taught to treat the
  `Select` trigger as a form field; the 10a Promote records it.

## Needs an ADR

None. The dependency is an owner approval (R8); every project-wide convention the story touches
has an Accepted ADR.

## Drift

- **Design README vs D-03-36 / D-03-37 / D-03-40 (decisions win).** README → Foundations → Forms
  still says "Enter is left alone on … a native `select`" and "A choice from a list is a native
  `select`"; → EPIC-03 → Filters "three native selects"; → Create from a Project "stays
  changeable". The backlog's F2 (apply the D-03-36 and D-03-37 Promote texts before this CONTEXT)
  is not done; only D-03-44 is in. Not quoted here; non-blocking. The Forms / Filters lines are
  rewritten at this story's HUMAN_ACCEPTANCE (D-03-40 Promote); applying F2 later does not change
  any passage quoted above.
- **Pattern 10a** `Select` line and Enter rule describe `showPicker()` and the Safari limitation;
  pattern 04 says "A native select filter"; both are superseded by this story and rewritten at its
  Promote.
- **Runbook** GF-7 and GL-4 expect the Safari limitation: re-run by US-03-19-ops, not here.

## Mockups (web)

- `docs/design/mockups/epic-03-goals/06-create-goal.html` — Default (Project select, no Project
  chosen, placeholder muted), Validation (error under Project), Project archived meanwhile
  (D-03-38 select with the error).
- `docs/design/mockups/epic-03-goals/01-goals-list.html` — Default and Filtered (the three
  filter selects; 320 px stacked full width, `sm` row).
- The open list has no mockup (Q4).
