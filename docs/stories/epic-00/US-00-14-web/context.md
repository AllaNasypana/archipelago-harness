---
artifact_type: context
story: US-00-14-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-30T08:23:43Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-14-web/story.md, version: 3 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 5e4fe4e1f4bc }
  - { path: docs/architecture/module-map.md, commit: 53bf44b262fc }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 53bf44b262fc }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 53bf44b262fc }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 837936b372a5 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 53bf44b262fc }
---

# US-00-14-web — Context

## Story in one line

Add one shared, opt-in Enter behaviour for create and edit forms. Enter in a single-line field
or a group of options moves the focus to the next field. From the last one it moves to the
submit button. In a multi-line field Enter adds a new line. Ctrl/Cmd+Enter submits through the
form's normal handler. Apply it to Create and Edit Project. The sign-in, registration and
password forms keep Enter as submit (FR-051 D36 D37, NFR-005). The Goal forms reuse it later.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-051 — Enter in create and edit forms

> - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.

> - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).

> - Given a multi-line text field, then Enter adds a new line.

> - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.

> - Sign in, registration and the password forms are not changed: Enter submits them.

#### NFR-005 — Accessibility

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### D36

> - **Decision:** D36 — In create and edit forms Enter in a single-line field or a group of options moves the focus to the next field; in a multi-line field it is a new line; the form is submitted by its button or Ctrl/Cmd+Enter. Sign in, registration and the password forms keep Enter as submit. Adds FR-051. Affects EPIC-02 (delivered Project forms), EPIC-03 and every later form.

#### Q38 — Answer (Enter in a group of options)

> - **Answer:** Recommended option accepted. Enter in a group of options stays as D36 (the focus leaves the group for the next field).

#### D37

> - **Decision:** D37 — Enter in the last single-line field or group of options moves the focus to the submit button and does not submit. Extends FR-051.

### docs/epics/EPIC-03_Goals_Management.md

#### Carried over: keyboard accessibility — Enter in forms

> - **Enter in forms** (BRD FR-051, D36, D37): one shared form behaviour, applied to the delivered Create and Edit Project forms and used by the Goal forms. Enter in a single-line field or a group of options moves the focus to the next field; from the last one, to the submit button; Ctrl/Cmd+Enter submits.

#### Carried over: keyboard accessibility — promotion

> The rules settled by these stories are promoted to `apps/web/docs/patterns/09a-interactive-elements.md` and `10a-form-primitives.md` at their acceptance.

#### §8 tests — Enter

> Enter moves between the fields and does not submit (BRD FR-051)

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-AC-005

> - **PRJ-AC-005:** Priority must be explicitly selected from P1/P2/P3; no default value is selected in Create.

#### PRJ-AC-016

> - **PRJ-AC-016:** Name, Description and Priority can be edited while Project is Active.

### docs/stories/epic-03/decisions.md

#### D-03-01 item 3 — Enter in create and edit forms

> 3. **Enter in create and edit forms** (FR-051, D36, D37): one shared behaviour, applied to the
>    delivered Create and Edit Project forms and reused by the Goal forms; sign in, registration
>    and password forms are not changed → US-00-14-web.

#### D-03-01 — EPIC-01 screens out of scope

> The keyboard changes to the EPIC-01 authentication screens are not part of this epic (EPIC-10
> HARD-11, HARD-09 item 7).

#### D-03-01 — promotion

> The rules settled by items 1, 3, 4 and 5 are promoted to
> `apps/web/docs/patterns/09a-interactive-elements.md` and `10a-form-primitives.md` at their
> acceptance (epic → Carried over: keyboard accessibility).

#### D-03-01 item 6 — no automated browser tests

> Automated browser tests (Playwright) are **not** approved; they are
> considered at EPIC-11.

#### D-03-02 — the keyboard pass

> US-00-18-ops (EPIC-02 screens and header menus, right after
> the foundation web stories, so a defect is fixed before the Goal screens copy it)

> A defect either pass finds becomes a web story (infra/AGENTS.md → Manual verification).

### docs/design/README.md

#### Foundations — Forms (Enter)

> Enter in a single-line
> field or a group of options moves the focus to the next field and does not submit (from a
> group of options it leaves the group; arrows choose inside it); with no field after it, the
> focus moves to the submit button (D37); in a multi-line field it is a new line; the form is
> submitted by its button or Ctrl/Cmd+Enter (BRD FR-051). Enter is left alone on a button, a
> link and a native `select`, and while an input method is composing text. Sign in, registration and the password forms keep Enter as submit.

#### EPIC-02 — Enter

> - **Enter** in Create and Edit Project follows BRD FR-051 (Foundations → Forms).

#### EPIC-03 — Create and Edit (reuse by the Goal forms)

> One column in the form card, as the Project forms: Name, Project, Priority
> (the cards of the Project form), Description with its counter, Deadline;

> The Unsaved Changes dialog
> and Enter follow Foundations → Forms.

### docs/adr/ADR-001-web-testing.md

#### Decision 1–2

> 1. **Vitest + Testing Library** for unit, hook and component tests in `apps/web`.

> - pure functions and Zod schemas (valid and invalid cases, boundaries);

> - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;

> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;

### docs/adr/ADR-003-react-compiler.md

#### Decision 3

> - no manual memoization for render performance;

## Existing code

Paths are under `apps/web/src/`.

| What                                                                                                                                                                                                                                                                                                              | Where                                                                            | Use                                                                                                                                                                                                                                                       |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CreateProjectForm`, `EditProjectForm`: `<form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">`, then `ProjectFields`, then the actions row `flex flex-col-reverse gap-3 sm:flex-row sm:justify-end` with Cancel (`ButtonLink`) **before** Submit (`Button type="submit" isLoading`) in DOM order | `features/projects/components/create-project-form.tsx`, `edit-project-form.tsx`  | The two forms that get the behaviour. Below `sm`, Submit is drawn above Cancel, but Tab goes Cancel → Submit (Q3).                                                                                                                                        |
| `ProjectFields`: Name (`Input`), `PriorityField`, Description (`Textarea` + counter). Registered in tab order.                                                                                                                                                                                                    | `features/projects/components/project-fields.tsx`                                | Field order Name → Priority → Description. Description is multi-line and last, so the AC-2 case "no field after it" never happens on a Project form (Q1).                                                                                                 |
| `PriorityField`: `fieldset` + `legend`, three native `input type="radio"` sharing one `name`, none checked in Create (PRJ-AC-005)                                                                                                                                                                                 | `features/projects/components/priority-field.tsx`                                | "Group of options" = the radios of one `name`; Enter leaves the group (Q38 Answer). With none checked, the browser Tab-focuses the first radio.                                                                                                           |
| `onSubmit` in both hooks: `event?.preventDefault()`, a synchronous `useRef` lock (`isLocked`, plus `hasSucceeded` / `hasLeft`), `form.handleSubmit(handleValid)()`. Edit also calls `onSubmitStart()` (it clears the stale banner).                                                                               | `features/projects/hooks/use-create-project-form.ts`, `use-edit-project-form.ts` | AC-4's "normal validation and guard". Ctrl/Cmd+Enter through `HTMLFormElement.requestSubmit()` reaches this handler. A disabled submit button does not stop `requestSubmit()`; the lock does.                                                             |
| `Button`: `isLoading` sets the native `disabled` (unless `keepFocus`)                                                                                                                                                                                                                                             | `components/ui/button.tsx`                                                       | A natively disabled Submit cannot take focus. See "PLANNING must check".                                                                                                                                                                                  |
| `Input`, `Textarea`, `Field` (render prop gives `id`, `required`, `aria-*`)                                                                                                                                                                                                                                       | `components/ui/input.tsx`, `textarea.tsx`, `field.tsx`                           | Unchanged. The form primitives of §10a are where the shared behaviour sits next to (story Notes).                                                                                                                                                         |
| `adjacentTabbable(from, 'next' \| 'previous')`: next tabbable in document order over `a[href], button, input, select, textarea, [tabindex]`, skips disabled and hidden                                                                                                                                            | `lib/utils/adjacent-tabbable.ts`                                                 | Candidate to adapt, not to reuse as is. It counts links and buttons and the whole document. "Next field" is narrower: the next field of the same form (Q2).                                                                                               |
| `focusFirstControl`                                                                                                                                                                                                                                                                                               | `lib/utils/focus-first-control.ts`                                               | Precedent for a `lib/utils` helper used by `components/ui` (§8).                                                                                                                                                                                          |
| Auth forms: `sign-in-form.tsx`, `register-form.tsx`, `forgot-password-form.tsx`, `reset-password-form.tsx` (plain `<form>`)                                                                                                                                                                                       | `features/auth/components/`                                                      | Not touched (AC-5, D-03-01, EPIC-10 HARD-11). Their specs already press `{Enter}` and expect a submit: `sign-in-form.spec.tsx` (4), `register-form.spec.tsx`, `forgot-password.spec.tsx`, `reset-password.spec.tsx`. These are the AC-5 regression guard. |
| Specs that assert the old behaviour: `it('submits on Enter in Name (AC-2)')`, and `user.type(nameInput(), 'A{Enter}')` used to trigger validation (line 207)                                                                                                                                                      | `features/projects/components/create-project-form.spec.tsx`                      | FR-051 changes this behaviour, so these tests are rewritten (Ctrl+Enter or a click). This is not hiding a defect (root AGENTS §6). Check `edit-project-form.spec.tsx` and the hook specs for the same.                                                    |
| `edit-project.tsx` renders the stale `Banner` outside the form                                                                                                                                                                                                                                                    | `features/projects/components/edit-project.tsx`                                  | No link or button sits between the fields.                                                                                                                                                                                                                |
| Versions: `next` 16.4.5, `react` 19.3.0, `react-hook-form` 7.91.0, `jsdom` 31.0.0                                                                                                                                                                                                                                 | `apps/web/package.json`                                                          | jsdom implements `requestSubmit()`.                                                                                                                                                                                                                       |
| Mockup note `Mockup.NOTES.enter` (the FR-051 text) on the Create and Edit mockups                                                                                                                                                                                                                                 | `docs/design/mockups/_shared/mockup.js`                                          | Text only; no visual change.                                                                                                                                                                                                                              |

**PLANNING must check:**

- **Do the "not submitted" tests prove anything?** user-event in jsdom 31 must really submit on
  Enter in a text input and on a radio when nothing prevents it. Otherwise a "not submitted"
  assertion passes even before the change. Prove that each such test fails first (TEST_FIRST).
  Where jsdom cannot show it, the real-browser proof is US-00-18-ops.
- **IME.** Check `KeyboardEvent.isComposing`. Also check Safari, which sends a keydown with
  `keyCode 229` right after `compositionend`. Name the source you checked. In tests, use
  `fireEvent.keyDown` with these flags; user-event cannot compose.
- **Enter in the last field while Submit is `isLoading`.** The button is natively disabled and
  cannot take the focus (Q5).
- **Where the key handler sits.** One `onKeyDown` on the `<form>` (bubbling) or one per field
  (Q4). It must not break `Field`'s render-prop contract or RHF's `register` handlers.
- **Visible focus on the button.** A programmatic `.focus()` after a key press should show
  `:focus-visible` in the three browsers. US-00-18-ops checks it; here it is not a test.

## Answered by the repository

| #   | Question                                                        | Answer                                                                                                                                                                                        | Source                                   |
| --- | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| R1  | Which forms get the behaviour?                                  | Create Project and Edit Project now. The Goal forms reuse it in their own stories. The behaviour is opt-in, so a form that does not use it keeps the browser default.                         | story, D-03-01 item 3, epic Carried over |
| R2  | Are the auth forms changed?                                     | No. Sign in, registration, Forgot Password and Reset Password keep Enter as submit. Their keyboard work is EPIC-10 HARD-11.                                                                   | FR-051 bullet 5, D36, D-03-01            |
| R3  | What does Enter do in Description?                              | Adds a new line (native `textarea`; the behaviour does nothing there).                                                                                                                        | FR-051 bullet 3, README Forms            |
| R4  | What does Enter do inside the Priority group?                   | The focus leaves the group for the next field (Description). Arrow keys still choose inside the group, unchanged.                                                                             | Q38 Answer, README Forms, story AC-1     |
| R5  | Where is Enter left alone?                                      | On a button, a link and a native `select`, and while an input method composes text. Enter on Submit submits; Enter on Cancel follows the link as today.                                       | README Forms, story AC-4                 |
| R6  | Does Ctrl/Cmd+Enter skip validation or the double-submit guard? | No. It submits like the button: same `onSubmit`, Zod validation, lock (`requestSubmit()`). It also works in Description.                                                                      | story AC-4, FR-051 bullet 4, §10a        |
| R7  | Strings?                                                        | None. No `en`/`uk` keys are added.                                                                                                                                                            | story UI line                            |
| R8  | Where does the code live?                                       | Outside any feature, next to the form primitives: a `components/ui` part or a `src/hooks` hook, and a pure helper in `lib/utils/`. Nothing in `features/projects` except using it.            | story Notes, §8, §10a                    |
| R9  | Tests?                                                          | Vitest + Testing Library: the pure helper without rendering, then the behaviour on the two Project forms and on a test-only form (Q1). No Playwright. The three-browser pass is US-00-18-ops. | ADR-001, D-03-01 item 6, D-03-02         |
| R10 | Where does the rule go afterwards?                              | Into `10a-form-primitives.md` at acceptance (at most five lines).                                                                                                                             | story Notes, epic, D-03-01               |
| R11 | Do the Unsaved Changes guard or the stale banner change?        | No. Enter only moves focus; values and the guard stay as they are (FR-050 untouched).                                                                                                         | story scope                              |

## Questions for the human

### Q1 [acceptance]

- **Question:** AC-2 (the last single-line field or group, with no field after it, sends the
  focus to Submit) cannot happen on a Project form: Description, a multi-line field, is last.
  How is AC-2 tested here?
- **Why it matters:** without a test, AC-2 is unproved until the Goal forms. Those end in
  Deadline, a single-line field.
- **Recommended:** test the shared behaviour on a test-only form inside the spec of the
  primitive or hook: a text field, a radio group, then Submit; and a form that ends in a group.
  The Project forms get AC-1, AC-3 and AC-4 tests. The Goal stories test AC-2 on their real
  forms.

### Q2 [a11y]

- **Question:** What is "the next field"?
- **Why it matters:** it decides the helper and the test vectors. The Goal forms add a native
  `select` (Project) and a date input (Deadline).
- **Recommended:** the next field of the same form in DOM order: `input` (not a button-type
  input), `select` or `textarea`; skip disabled, hidden and read-only ones; count a radio group
  (one `name`) as one stop; skip buttons and links. Focus the checked radio of a group, or the
  first one when none is checked, as Tab does. A date input counts as single-line.

### Q3 [a11y]

- **Question:** Below `sm`, both Project forms draw Submit above Cancel (`flex-col-reverse`).
  Tab still goes Cancel → Submit, against NFR-005 "the Tab order follows the visual order".
  Is this fixed in this story?
- **Why it matters:** the story says "The Tab order stays the visual order", and AC-2 moves the
  focus to Submit. The fix is a DOM reorder or a layout change in the two forms, and later forms
  copy it.
- **Recommended:** fix it here, because it is the same two forms and a one-line change. Put
  Submit first in the DOM below `sm` and keep the drawn order: a different flex direction and
  order, chosen at SPECIFICATION. The other option: leave it to US-00-18-ops, which reports it as
  a defect for a new web story.

### Q4 [scope]

- **Question:** Ctrl+Enter and Cmd+Enter: one modifier per platform, or both everywhere?
  Does Shift+Enter or Alt+Enter in a single-line field count as Enter?
- **Why it matters:** platform detection adds code and test branches. Browsers also submit
  implicitly on Shift+Enter, so leaving it alone keeps an accidental submit.
- **Recommended:** Ctrl+Enter or Cmd+Enter submits on every platform (no OS detection). In a
  single-line field or a group, Enter with Shift or Alt moves the focus like Enter. In the
  textarea, Shift/Alt+Enter keep the browser default.

### Q5 [states]

- **Question:** Enter is pressed in the last field while Submit is `isLoading` (natively
  disabled). Where does the focus go?
- **Why it matters:** a disabled button cannot be focused. The focus would then stay, or jump
  somewhere else. This is reachable only on a form with a single-line last field (Goal forms).
- **Recommended:** the focus stays where it is and nothing is submitted. Submit is busy, and the
  lock already ignores a second submit.

## Needs an ADR

None. No new dependency and no new project-wide convention; the behaviour is a product rule
(FR-051, D36, D37) and becomes a §10a pattern at acceptance.

## Drift

None. The README's "left alone on a button, a link and a native `select`, and while an input
method is composing" refines FR-051 and does not contradict it.

## Mockups (web)

No new mockup and no visual change.

- `docs/design/mockups/epic-02-projects/02-create-project.html`, state "Default": the field
  order Name, Priority cards, Description with counter, then Cancel / Create Project. Its note
  carries `Mockup.NOTES.enter`.
- `docs/design/mockups/epic-02-projects/04-edit-project.html`, state "Default": the same order
  with Save Changes, and the same note.
