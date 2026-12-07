---
artifact_type: context
story: US-00-21-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-06T22:00:00Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-21-web/story.md, version: 3 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: 55684421d422 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: b7b12caafb19 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 58fa49787783 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: df58c4f11dba }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 81c57bb3e253 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: a520ad4a945a }
---

# US-00-21-web — Context

## Story in one line

The shared `Select` primitive makes a plain Enter on a closed native select open its list and
never submit a form (D-03-37), in Chrome, Firefox and Safari, for the Create Goal Project select
and the three Goals List filter selects; whether a native select can be opened by script in all
three browsers is not established and is the owner's call at CLARIFICATION (Q1).

## Sources

### docs/stories/epic-03/decisions.md

#### D-03-37 — Decision

> - **Decision:** Enter on a closed select opens its list and never submits the form, in Chrome,
>   Firefox and Safari, for every select (today the Project select of Create Goal and the Status,
>   Project and Priority filters of the Goals List). Arrow Up, Arrow Down and Space keep working.
>   Observed before the change: Enter on the Project select submits Create Goal in all three
>   browsers, and the selects open only with Arrow Up / Arrow Down and Space. Supersedes design
>   README → Foundations → Forms "Enter is left alone on … a native `select`" (for the select) and
>   pattern 10a "A textarea, `select`, … keep Enter"; runbook GF-7 goes back to "does not submit".

#### D-03-37 — Promote

> - **Promote at US-00-21-web HUMAN_ACCEPTANCE:** design README → Foundations → Forms: "Enter on a
>   closed select opens its list and does not submit (D-03-37)", and "a native `select`" removed
>   from the list that keeps Enter; `apps/web/docs/patterns/10a-form-primitives.md` → the Enter
>   rule and the `Select` line, with the mechanism the story settles.

#### D-03-40 — Decision

> - **Decision:** Amends D-03-37 for Safari. Safari does not open a native `select` by script
>   (`showPicker()`), so there Enter, Shift+Enter and Alt+Enter on a closed select are prevented —
>   the form is not submitted and the focus does not move — but the list stays closed; Space and
>   Arrow Up / Arrow Down open it. Chrome and Firefox open the list on Enter as D-03-37 says.
>   US-00-21-web is accepted with this limitation. A new EPIC-03 web story replaces the native
>   `select` with a non-native listbox so that Enter opens the list in every browser; it changes
>   design README → Foundations → Forms "A choice from a list is a native `select`" and is added
>   by a backlog amend after US-00-21-web is accepted. The D-03-37 Promote text for pattern 10a and
>   design README → Forms names the Safari limitation.

#### D-03-01 — item 3

> 3. **Enter in create and edit forms** (FR-051, D36, D37): one shared behaviour, applied to the
>    delivered Create and Edit Project forms and reused by the Goal forms; sign in, registration
>    and password forms are not changed → US-00-14-web.

#### D-03-01 — item 6, automated browser tests

> Automated browser tests (Playwright) are **not** approved; they are
> considered at EPIC-11.

#### D-03-01 — Radix dependency approval (precedent for a new dependency)

> one menu-button primitive on
> `@radix-ui/react-dropdown-menu` (dependency approved by the owner on 2026-11-29)

#### D-03-36 — Decision (no Project select from a Project)

> - **Decision:** When Create Goal is opened with a usable `?projectId=` (from the Create Goal button
>   of Project Details or by loading `goals/create?projectId=` directly), that Project is
>   preselected and locked: it is shown as text, the same way Edit Goal shows the Project, and
>   cannot be changed.

#### D-03-38 — Decision (the select comes back after `409 project_archived`)

> - **Decision:** (a). When the submit is refused with `409 project_archived`, the error is shown at
>   the Project, the other values are kept and the Project field becomes the select of the
>   remaining Active Projects with none selected; with none left the select is empty and the error
>   stays.

### docs/product/archipelago-business-requirements.md

#### FR-051 — single-line field

> - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.

#### FR-051 — Ctrl/Cmd+Enter

> - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.

#### FR-051 — auth forms

> - Sign in, registration and the password forms are not changed: Enter submits them.

#### NFR-005 — Requirement

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — Forms

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

#### NFR-005 — Browsers

> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### FR-017 — Acceptance criteria

> - **Acceptance criteria:** Filters `view`, `status`, `projectId`, `priority` combinable, in URL, survive refresh/Back/Forward, Clear removes them, invalid values handled gracefully; absent `view` = active.

#### D36

> - **Decision:** D36 — In create and edit forms Enter in a single-line field or a group of options moves the focus to the next field; in a multi-line field it is a new line; the form is submitted by its button or Ctrl/Cmd+Enter. Sign in, registration and the password forms keep Enter as submit. Adds FR-051. Affects EPIC-02 (delivered Project forms), EPIC-03 and every later form.

#### D37

> - **Decision:** D37 — Enter in the last single-line field or group of options moves the focus to the submit button and does not submit. Extends FR-051.

#### D39

> - **Decision:** D39 — NFR-005 lists the keyboard rules for forms, menus, dialogs and tables and names Chrome, Safari and Firefox. Affects EPIC-10 (HARD-11, HARD-09), EPIC-03 (foundation stories), EPIC-11 (accessibility gate), every later epic.

### docs/epics/EPIC-03_Goals_Management.md

#### GOAL-AC-16

> - **GOAL-AC-16:** Changing filters updates the URL without a full page reload.

#### §3.1 — Approved behavior (filters)

> - Filters are combinable and update the URL through client navigation without a full page reload.

#### Carried over: keyboard accessibility — Enter in forms

> - **Enter in forms** (BRD FR-051, D36, D37): one shared form behaviour, applied to the delivered Create and Edit Project forms and used by the Goal forms. Enter in a single-line field or a group of options moves the focus to the next field; from the last one, to the submit button; Ctrl/Cmd+Enter submits.

#### §8 — QA checklist

> Enter moves between the fields and does not submit (BRD FR-051); the Goals table, menus and dialogs follow the keyboard rules of BRD NFR-005.

### docs/design/README.md

#### Foundations → Forms — native select

> A choice from a
> list is a native `select` and a date a native date input, both with the field surface.

#### EPIC-03 → Filters

> Status,
> Project and Priority are three native selects

### docs/adr/ADR-001-web-testing.md

#### Decision 1 — jsdom

> - `jsdom` environment; `@testing-library/react` (`render`, `renderHook`),
>   `@testing-library/user-event`, `@testing-library/jest-dom` matchers.

## Existing code

| What                                            | Where (`apps/web/src/`)                                                                                                         | Use                                                                                                                                                                   |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Select` (native, `fieldSurface`, `plainEmpty`) | `components/ui/select.tsx`                                                                                                      | the one place to change; no `'use client'` today, spreads `{...props}` after its own attributes                                                                       |
| `handleFormEnterKeyDown`                        | `lib/utils/form-enter-keydown.ts`                                                                                               | form `onKeyDown`; Ctrl/Cmd+Enter on any field incl. a select → `requestSubmit()`; a plain Enter on a select returns without `preventDefault`                          |
| its spec                                        | `lib/utils/form-enter-keydown.spec.tsx:353`                                                                                     | "leaves a plain Enter in a native select alone (AC-4)" on a raw `<select>`; changes only if the rule moves into this handler, never to hide a defect (root AGENTS §6) |
| `nextFormField`                                 | `lib/utils/next-form-field.ts`                                                                                                  | Enter from the field before the select lands on it (GF-3)                                                                                                             |
| Create Goal Project select                      | `features/goals/components/goal-fields.tsx:65`                                                                                  | `Select` with `register` spread and `defaultValue=""`, inside `create-goal-form.tsx` (`onKeyDown={handleFormEnterKeyDown}`)                                           |
| Goals List filter selects                       | `features/goals/components/goal-filter-bar.tsx`                                                                                 | three `Select plainEmpty` with `onChange` → `handleSelect`; in a `div`, **not** a `<form>`                                                                            |
| filter navigation and focus                     | `features/goals/hooks/use-goal-filters.ts`                                                                                      | `handleSelect` → `markGoalFilterFocus` + `router.push` in a transition; focus restored to `[data-filter=…]` after navigation (AC-2, AC-3 "as today")                  |
| other forms with `handleFormEnterKeyDown`       | `features/projects/components/create-project-form.tsx`, `edit-project-form.tsx`, `features/goals/components/edit-goal-form.tsx` | no select; AC-4 regression surface                                                                                                                                    |
| keyboard runbook rows                           | `docs/runbooks/keyboard-verification.md` GF-7, GL-4, GL-5                                                                       | read-only here; US-03-15-ops rewrites and re-runs them                                                                                                                |

## Answered by the repository

| #   | Question                                               | Answer                                                                                                                                                                                                                            | Source                                                   |
| --- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| R1  | Where does the Enter rule for a select live?           | In the `Select` primitive: the filter selects are in no `<form>`, so `handleFormEnterKeyDown` cannot reach AC-2; one home serves every later select (D-03-37 "every select")                                                      | `goal-filter-bar.tsx`; root AGENTS §5 (DRY)              |
| R2  | Does a primitive key handler collide with callers?     | No caller passes `onKeyDown` to `Select` today; a primitive handler must still call a caller's `onKeyDown` (props are spread after its own)                                                                                       | `goal-fields.tsx`, `goal-filter-bar.tsx`, `select.tsx`   |
| R3  | Does Ctrl/Cmd+Enter on a select already submit (AC-4)? | Yes, through the form handler's `requestSubmit()`; the primitive must not prevent Ctrl/Meta+Enter nor `stopPropagation`                                                                                                           | `form-enter-keydown.ts`; FR-051                          |
| R4  | Is `HTMLSelectElement.showPicker()` typed?             | Yes, TypeScript 6.0.3 `lib.dom.d.ts`                                                                                                                                                                                              | `node_modules/typescript/lib/lib.dom.d.ts`               |
| R5  | Does jsdom implement it?                               | No (jsdom 31.0.0 has no `showPicker`); a spec stubs it on `HTMLSelectElement.prototype` and asserts the call, `defaultPrevented` and that the form is not submitted                                                               | jsdom `lib/`; ADR-001                                    |
| R6  | Can jsdom prove the list opens?                        | No; the real opening and AC-3 (choosing in the open list) are a manual check in Chrome, Firefox and Safari, re-run by US-03-15-ops (GF-7, GL-4); Playwright is not approved                                                       | D-03-01 item 6; pattern 12 "Keyboard rules"; story Notes |
| R7  | Is a listbox library installed?                        | No: only `@radix-ui/react-dialog`, `react-dropdown-menu`, `react-tooltip`; a non-native listbox is a new dependency                                                                                                               | `apps/web/node_modules/@radix-ui`                        |
| R8  | Which selects exist?                                   | Create Goal Project (from the list, and after a `409 project_archived` from a Project, D-03-38) and the three Goals List filters; Edit Goal and Project forms have none; from a usable `?projectId=` there is no select (D-03-36) | `grep Select apps/web/src`                               |
| R9  | Does `Select` need to become a Client Component?       | If it gets an event handler, yes (`'use client'`); every caller is already a Client Component                                                                                                                                     | `goal-fields.tsx`, `goal-filter-bar.tsx`, `field.tsx`    |
| R10 | New UI strings?                                        | None expected; any new one in `en` + `uk` (pattern 10)                                                                                                                                                                            | story UI line                                            |
| R11 | Who rewrites design README → Forms and pattern 10a?    | The orchestrator at this story's HUMAN_ACCEPTANCE (D-03-37 Promote), not the story; the story never writes `docs/design/`                                                                                                         | D-03-37; design README → HTML mockups                    |

## Questions for the human

### Q1 [design] — blocking

- **Question:** How is a closed select opened by Enter? (a) Keep the native `select`; on a plain
  Enter the `Select` primitive calls `preventDefault()` and, when available, `showPicker()`.
  (b) Replace the native select with a non-native listbox (e.g. `@radix-ui/react-select`).
- **Why it matters:** (a) needs no dependency and keeps design README "A choice from a list is a
  native `select`", but whether `showPicker()` opens a select in all three browsers is not
  established (no browser-compat data in the repository; story Notes, backlog → Feasibility).
  (b) changes that README rule, adds a dependency (owner approval, as for Radix in D-03-01 item
  1), changes the mobile picker and the filter bar's `onChange` wiring and the
  `register`-based Create Goal field, and is a much larger story (likely a split).
- **Recommended:** (a), after the owner checks it on the dev server in current Chrome, Firefox
  and Safari: on a select, a `keydown` listener that calls `event.preventDefault()` and
  `select.showPicker()` on Enter (e.g. from the browser console), recording per browser whether
  the list opens. If Safari does not open it, choose between (b) and (a) with Q2's fallback, which
  would need D-03-37 amended for Safari.

### Q2 [states] — blocking

- **Question:** When `showPicker` is missing or throws (unsupported browser, `NotAllowedError`),
  does Enter on a closed select still do nothing else (no submit, no focus move)?
- **Why it matters:** decides whether "never submits" (D-03-37) holds even where "opens" cannot;
  the spec and tests need a defined fallback.
- **Recommended:** yes — always `preventDefault()` on a plain Enter; call `showPicker()` only if
  it exists and swallow its error. Not sending a form by accident is the story's core.

### Q3 [a11y] — non-blocking

- **Question:** Shift+Enter and Alt+Enter on a closed select: open it like Enter? And a held
  Enter (`repeat`)?
- **Why it matters:** pattern 10a treats Shift/Alt+Enter as Enter in a field and ignores a
  repeated Enter on Submit; D-03-37 names only Enter; today a modified Enter on a select falls
  through to the browser and may submit.
- **Recommended:** Shift+Enter and Alt+Enter behave as Enter (open, no submit); only
  Ctrl/Cmd+Enter submits (FR-051, AC-4); a repeated keydown is prevented but does not call
  `showPicker()` again.

## Needs an ADR

None. Option (b) of Q1 needs the owner's dependency approval and a design README change, not an
ADR (root AGENTS §3.12 does not cover it).

## Drift

- design README → Foundations → Forms "Enter is left alone on a button, a link and a native
  `select`" and pattern 10a "A textarea, `select`, button, link and IME composition keep Enter"
  are superseded by D-03-37 (owner decision); both are rewritten at this story's HUMAN_ACCEPTANCE.
  Later stages follow D-03-37.
- `docs/runbooks/keyboard-verification.md` GF-7 still expects the browser's implicit submission;
  US-03-15-ops changes it, not this story.

## Mockups (web)

- `docs/design/mockups/epic-03-goals/06-create-goal.html` — state Default (the closed Project
  select with its placeholder; the Enter note).
- `docs/design/mockups/epic-03-goals/01-goals-list.html` — states Default and Filtered (the
  filter row: view pills, then the Status, Project and Priority selects, Clear filters).

No new UI state, no visual change.
