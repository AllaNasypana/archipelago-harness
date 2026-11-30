---
artifact_type: specification
story: US-00-14-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-11-30T09:11:45Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-00/US-00-14-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-14-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-14-web/clarification.md, version: 2 }
feedback:
  - { at: 2026-11-30T08:41:38Z, from: SPEC_REVIEW, key: clarification_gap }
  - { at: 2026-11-30T09:02:38Z, from: REVIEW, key: specification_gap }
---

# US-00-14-web — Move the focus with Enter in create and edit forms

## Summary

One opt-in keyboard behaviour for create and edit forms: Enter in a single-line field or a radio group moves the focus to the next field (from the last, to Submit) instead of submitting; Ctrl/Cmd+Enter submits through the form's own handler. Applied to Create and Edit Project, which also draw Cancel above Submit below `sm`, so Tab follows the picture. Goal forms reuse it later.

## Acceptance criteria

- **AC-1** Given Create or Edit Project, when Enter (also Shift+Enter, Alt+Enter) is pressed in Name, the form is not submitted and the focus moves to the Priority group (the checked radio, else the first); when pressed in a Priority radio, the focus leaves the group for Description. Arrow keys still choose inside the group. _(FR-051 b1, D36, Q38, C2, C4, PRJ-AC-005)_
- **AC-2** Given a form whose last single-line field or radio group has no field after it, when Enter is pressed there, the focus moves to the submit button and the form is not submitted; Enter on the button submits. While Submit is busy (natively disabled) the focus stays and nothing is submitted. Tested on test-only forms (neither Project form can reach this: Description is last). _(FR-051 b2, D37, C1, C5)_
- **AC-3** Given Description, Enter (also Shift/Alt+Enter) adds a new line: the key event is untouched. _(FR-051 b3, R3)_
- **AC-4** Given any field (Name, a Priority radio, Description), when Ctrl+Enter or Cmd+Enter is pressed (both, on every platform), the form is submitted through `requestSubmit()`, so Zod validation and the hook's `useRef` lock apply and a second press during a pending submit sends nothing. A held Enter does not submit: a repeated Enter (`event.repeat`) on the submit button is ignored, only a fresh press submits. Plain Enter is left alone (no `preventDefault`, no focus move) on a button, a link, a native `select`, while an input method composes (`isComposing`, or `keyCode` 229), and when the form did not opt in. _(FR-051 b4, README Forms, C4, C7, PRJ-AC-016)_
- **AC-5** Given sign in, registration, Forgot Password and Reset Password, Enter still submits them; their files are not changed and their existing Enter specs stay green. _(FR-051 b5, D-03-01)_
- **AC-6** Given Create or Edit Project at any width, Tab from Description reaches Cancel and then Submit, the order they are drawn in (Cancel above Submit below `sm`, Cancel left of Submit from `sm`). _(NFR-005, C6)_

## Out of scope

- Auth forms (FR-051 b5, D-03-01 → EPIC-10 HARD-11); the Unsaved Changes guard, stale banner and values (FR-050, R11).
- Real-browser focus, `:focus-visible` on a programmatically focused button and IME in Chrome/Safari/Firefox: US-00-18-ops (D-03-02). No Playwright (D-03-01 item 6).
- AC-2 on a real form: the Goal stories (US-03-01-web, US-03-06-web).
- Dialog forms and `Escape`/leave-guard behaviour; any new string (none: R7).

## Design — web

### Route

No route, no redirect, no Next.js API or file convention is added (nothing to cite from `node_modules/next/dist/docs/`). Both forms are existing Client Components.

### Components

Shared code sits outside any feature (§8 "helper for `components/ui`... lives in `src/lib/utils/`", §10a). No hook, no state, no `useMemo`/`useCallback` (§1, ADR-003).

| File                                                                            | Role and signature                                                                                                                                           |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `lib/utils/next-form-field.ts` (new, pure)                                      | `nextFormField(from: HTMLElement): HTMLElement \| null`; the next stop of `from.form` per the rule below, or `null` after the last                           |
| `lib/utils/form-enter-keydown.ts` (new)                                         | `handleFormEnterKeyDown(event: KeyboardEvent<HTMLFormElement>): void`; the one `onKeyDown` a form opts in with; imports `React.KeyboardEvent` as a type only |
| `features/projects/components/create-project-form.tsx`, `edit-project-form.tsx` | add `onKeyDown={handleFormEnterKeyDown}` to `<form>`; the actions row becomes `className="form-actions"` (see Form); Cancel stays before Submit in the DOM   |
| `features/projects/components/project-fields.tsx`, `priority-field.tsx`, hooks  | unchanged: `register` order, `Field` render prop and RHF handlers are not touched (the handler is on the form and only reads the event)                      |
| `styles/components.css` (changed)                                               | new `.form-actions` in `@layer components` (§9: non-interactive markup used twice); no other class changes                                                   |
| `components/ui/*`, auth forms                                                   | unchanged                                                                                                                                                    |

Reuse: the hidden-ancestor test of `adjacent-tabbable.ts` (`hidden` attribute or `display: none` up the tree). PLANNING decides whether to extract it into one shared function or duplicate three lines; `adjacentTabbable` itself is not reused (it counts links, buttons and the whole document).

`nextFormField(from)` rules (C2). Candidates are the form's `input`, `select`, `textarea` in DOM order, excluding: `input` of type `button`, `submit`, `reset`, `image`, `hidden`; anything `:disabled` (this covers a disabled fieldset); `readOnly`; anything with a `hidden` ancestor or `display: none`. A radio group (same non-empty `name` inside the form) is one stop at the position of its first enabled member; its focus target is the checked radio, else the first enabled one (as Tab). From a radio, the stops of its own group are skipped. `date`, `number`, `checkbox` and `text` inputs are single-line fields. Returns the focus target, or `null`.

`handleFormEnterKeyDown(event)` in order:

1. `event.key !== 'Enter'`, or `event.nativeEvent.isComposing`, or `event.keyCode === 229` (Safari sends 229 right after `compositionend`; source to confirm in PLANNING, see Open points) → return.
2. `target` is a submit button (a `button` whose `type` is `submit`, which includes no `type`, or an `input type=submit`) and `event.repeat` → `preventDefault()`, return (C7: a held Enter never activates Submit; a fresh press does, by default). A fresh press, and any non-submit button, link or button-type `input` → return.
3. `target` is not a single-line `input`, a radio, a `select` or a `textarea` → return. Single-line `input` = every type except `button`, `submit`, `reset`, `image`, `hidden` (the set `nextFormField` counts; a `checkbox` is one).
4. `ctrlKey` or `metaKey` → `preventDefault()`, `target.form?.requestSubmit()`, return.
5. `target` is a `textarea` or a `select` → return (Enter, Shift+Enter and Alt+Enter keep the browser default).
6. Otherwise (single-line field or radio): `preventDefault()`; if `event.repeat`, stop (a held key moves the focus once). Let `next = nextFormField(target)`; if `next`, `next.focus()`. If `null`, take the form's first submit button (as in step 2); focus it unless it is `:disabled` (C5: then the focus stays). Nothing is submitted in any of these cases.

The form that does not set `onKeyDown` keeps the browser default (auth forms; R1).

### Form

No field, schema or submit change. Submission still runs `onSubmit` of each hook (`preventDefault`, lock, `form.handleSubmit`), reached by the submit button, by Ctrl/Cmd+Enter (`requestSubmit()` fires the `submit` event; a `disabled` button does not stop it, the lock does, context "Existing code") and never by plain Enter in a field.

Actions row of both Project forms (C6, supersedes C3). One DOM cannot show Submit above Cancel below `sm` and Cancel left of Submit from `sm` with Tab following the picture (CSS `order` and `*-reverse` do not move Tab), so below `sm` Cancel is drawn above Submit.

- Before: `flex flex-col-reverse gap-3 sm:flex-row sm:justify-end`.
- After: `.form-actions` (`components.css`) = `flex flex-col gap-3 sm:flex-row sm:justify-end`, the one home of the set (§9); neither form repeats the utilities. DOM order stays Cancel, Submit.
- Consequence: Submit is the last stop at every width, so "last field → Submit" goes down the page. This departs from the mockups' `flex-col-reverse` below `sm` by decision C6; from `sm` the picture is unchanged.

### UI states

| State                                | Behaviour                                                                                                 |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| Idle                                 | Enter moves the focus; the focus ring is the existing `field-focus` / `focus-ring`; no layout change      |
| Submit busy (`isLoading`)            | Plain Enter in the last field: focus stays, nothing sent (C5). Ctrl/Cmd+Enter: the lock ignores it (AC-4) |
| Validation errors                    | Unchanged; shown after a submit only. Moving the focus validates nothing and does not clear errors        |
| Create with no priority (PRJ-AC-005) | Enter in Name focuses the first radio; no radio is checked by the move                                    |
| Hidden form under `Activity`         | Unchanged; the handler is stateless                                                                       |

### Design

No mockup panel changes; `Mockup.NOTES.enter` is text only. Epic text and README → Foundations "Forms" are met. The one visual change is the mobile actions order above (C6). No new token; one new class, `.form-actions` (`components.css`), used by both Project forms and reused by later create/edit forms. `confirm-dialog.tsx` keeps its own row (another set, not in scope).

### Strings

None (R7). No `en`/`uk` key is added.

### BFF and data

None. No route handler, api client call or session effect; no api contract change.

### Accessibility

- Keyboard path (WCAG 2.1.1, 2.4.3): Enter/Shift/Alt+Enter forward through Name → Priority → Description; Tab order equals drawn order at every width (AC-6, NFR-005, C6); Ctrl/Cmd+Enter submits from anywhere; arrows choose inside Priority.
- A radio group is one stop, so a keyboard user is not stepped through three radios.
- Focus lands on a real focusable control each time (never a disabled button); focus is visible via the existing rings. No color-only state.
- Enter on Cancel follows the link, a fresh Enter on Submit submits (steps 2 to 3).

### Tests

Vitest + Testing Library (ADR-001); no Playwright. Each "not submitted" test must first be proved failing on the old behaviour (user-event submits implicitly on Enter in a text input); where jsdom cannot show a case the proof is US-00-18-ops.

- `lib/utils/next-form-field.spec.ts` (AC-1, AC-2): text → text; text → date; text → select; text → textarea; text → radio group (checked, unchecked → first enabled); radio → after the group, not the next radio; skips disabled, `readOnly`, `hidden` attribute, `display: none`, `type=hidden`, button-type input, button, link; disabled fieldset; last field → `null`; radios with no `name` are separate stops; field of another form ignored; from a `readOnly` field (not a candidate) → the next field
- `lib/utils/form-enter-keydown.spec.tsx` (AC-1 to 4): test-only forms: (a) text, radio group, Submit; (b) ends in a radio group; (c) ends in a text field with a disabled (`isLoading`) Submit. Enter, Shift+Enter, Alt+Enter move the focus and `onSubmit` is not called; Enter in the last field focuses Submit; Enter on Submit submits; busy Submit keeps the focus; Ctrl+Enter and Cmd+Enter call `onSubmit` once from a text field, a radio, a `select`, a `textarea`; plain Enter left alone (event `defaultPrevented` false) in a `textarea`, `select`, button, link, with `isComposing: true`, with `keyCode: 229` (both through `fireEvent.keyDown`, user-event cannot compose); held Enter: a repeated keydown (`fireEvent.keyDown`, `repeat: true`) on Submit is `defaultPrevented` and sends nothing, a fresh one is not prevented, and `repeat: true` in a text field moves nothing more; a `checkbox` and a button with no `type` are handled as in steps 2 and 3; a form without the handler still submits on Enter
- `create-project-form.spec.tsx` (changed) (AC-1, 3, 4, 6): Enter in Name → first radio, no validation message, no request; Enter in a radio → Description; Enter in Description adds a line (`user.type` `{Enter}` gives a newline); Ctrl+Enter and Cmd+Enter in Description with an empty Name show the Name error and focus Name; a valid Ctrl+Enter sends one request even pressed twice; the old `submits on Enter in Name (AC-2)` and the `'A{Enter}'` validation trigger (line 207, and any other) are rewritten to a click or Ctrl+Enter, since FR-051 changed that behaviour; Cancel precedes Submit in DOM order, the actions row has the class `form-actions` (no raw utility assertions), and `user.tab()` from Description reaches Cancel then Submit
- `edit-project-form.spec.tsx` (changed) (AC-1, 3, 4, 6): the same Enter, Ctrl/Cmd+Enter and Tab-order cases with a checked radio (Enter in Name focuses the checked one); any Enter-based submit in it or in the hook specs is rewritten
- `auth specs (unchanged)` (AC-5): `sign-in-form.spec.tsx`, `register-form.spec.tsx`, `forgot-password.spec.tsx`, `reset-password.spec.tsx` pass as they are

Test-only forms live in the spec file, never in `src/`. Manual: none planned; the three-browser pass of Enter, `:focus-visible` on Submit and IME is US-00-18-ops.

### Promotion (at HUMAN_ACCEPTANCE, at most five lines, into `10a-form-primitives.md`)

A create or edit form opts in with `onKeyDown={handleFormEnterKeyDown}` (`lib/utils`) on its `<form>`. Enter, Shift+Enter and Alt+Enter in a single-line field or radio group focus `nextFormField`: a group is one stop; disabled, hidden and read-only fields are skipped; after the last field the focus goes to Submit, unless Submit is disabled.
Ctrl/Cmd+Enter calls `requestSubmit()`, so the hook's guard applies. A repeated Enter on Submit is ignored. A textarea, `select`, button, link and IME composition keep Enter. Auth forms do not opt in.
The actions row uses `.form-actions` (`components.css`; Cancel then Submit in the DOM, Cancel drawn first at every width), so Tab follows the picture. (US-00-14-web)

## Open points

- Ctrl/Cmd+Enter on a native `select` submits (it is "any field", AC-4); plain Enter there is left alone. On a button or link Ctrl+Enter is left alone.
- PLANNING confirms the Safari `keyCode` 229 / `isComposing` behaviour from a named source (context "PLANNING must check") and that jsdom 31 + user-event implicitly submit on Enter so the "not submitted" tests can fail first.
- Review F2 (code level): `nextFormField` uses no non-null assertion (web AGENTS strict TS).
- PLANNING confirms that `preventDefault()` on the `keydown` of a repeated Enter stops button activation in jsdom (`fireEvent.keyDown` does not click on its own, so the test asserts `defaultPrevented`); the real-browser pass is US-00-18-ops.

## Feedback addressed

- **F1** (copied actions-row set): Components adds `styles/components.css` with `.form-actions`; Form "After" and Design name it as the one home of the set; both forms use the class; the create/edit AC-6 tests assert `form-actions` plus DOM and Tab order instead of raw utilities; Promotion names the class.
- **F2** (non-blocking): an Open points line; the fix is code level.
- **F3** (non-blocking): `next-form-field.spec.ts` gains the `readOnly` → next field vector.
