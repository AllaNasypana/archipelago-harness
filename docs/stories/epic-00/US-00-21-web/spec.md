---
artifact_type: specification
story: US-00-21-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-06T21:55:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-00/US-00-21-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-21-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-21-web/clarification.md, version: 2 }
feedback:
  - { at: 2026-12-06, from: IMPLEMENTATION, key: STALE_INPUT }
---

# US-00-21-web — Open a select with Enter

## Summary

A plain Enter on a closed native select opens its list instead of submitting the form (Create Goal)
or doing nothing (Goals List filters). The rule lives once, in the shared `Select` primitive, so
every present and later select gets it (D-03-37, R1). The select stays native (C1); no new
dependency, no visual change, no new string. Safari does not open a native select by script, so
there Enter only prevents the submit and the list stays closed (C4, D-03-40); a non-native `Select`
is a later EPIC-03 story. The code under C1–C3 is unchanged.

## Acceptance criteria

- **AC-1** Given the closed Project select of Create Goal, when I press Enter, Shift+Enter or
  Alt+Enter, then the keydown is prevented, `showPicker()` is called once, the form is not
  submitted and the focus stays on the select. Where `showPicker` is missing or throws, the keydown
  is still prevented, nothing is submitted and the focus does not move. A repeated Enter
  (`event.repeat`) is prevented and does not call `showPicker()` again. In the browsers the list
  opens in Chrome and Firefox; in Safari it stays closed (no submit, focus kept) and Space and the
  Arrow keys open it. _(D-03-37, D-03-40, FR-051, NFR-005, C1–C4)_
- **AC-2** Given a closed Status, Project or Priority filter select of the Goals List, when I
  press Enter, then `showPicker()` is called, the URL and the list do not change (`router.push` is
  not called) and the focus stays on the select; the list opens in Chrome and Firefox and stays
  closed in Safari. _(D-03-37, D-03-40, NFR-005, FR-017, C2, C4)_
- **AC-3** Given an open list, when I choose an option by keyboard, then the select takes it, the
  list closes and the focus stays on the select; a filter select then changes the URL and the list
  through its existing `onChange` (`handleSelect`). Arrow Up, Arrow Down and Space on a closed
  select are not prevented. _(NFR-005, GOAL-AC-16, §3.1 filters)_
- **AC-4** Given any other field of a create or edit form, the Enter rule of `handleFormEnterKeyDown`
  (US-00-14-web) is unchanged; Ctrl+Enter and Cmd+Enter on a focused select are not handled by the
  `Select` and submit the form through that handler; Enter while an input method composes is left
  alone. _(FR-051, D36, D37)_

## Out of scope

- A non-native listbox and any new dependency (clarification Q1 option b; D-03-01 item 6 keeps
  Playwright unapproved).
- Rewriting design README → Foundations → Forms and pattern 10a: done by the orchestrator at
  HUMAN_ACCEPTANCE (D-03-37 Promote, R11). The story does not write `docs/design/` or `apps/web/docs/`.
- Rewriting and re-running runbook rows GF-7, GL-4, GL-5: US-03-15-ops.
- Edit Goal and Project forms (no select; D-03-36 locks the Project as text), the Create Goal
  fields other than the select, and any change to `goal-fields.tsx`, `goal-filter-bar.tsx`,
  `use-goal-filters.ts`.
- Auth forms (FR-051 "auth forms"); the browser's own mobile picker.
- A non-native `Select` so that Enter opens the list in Safari too: a later EPIC-03 story added by
  the orchestrator's backlog amend (C4, D-03-40).
- Not proved by jsdom (R5, R6): that the list really opens in Chrome and Firefox, stays closed in
  Safari (A1, C4) and AC-3's choice in the open list: a manual check, below.

## Design — web

| Section       | Content                                                                                                                                                                                                                                                                                                                                             |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Route         | None. No page, route handler or redirect changes. `Select` gets `'use client'` (it now carries an event handler; every caller is already a Client Component, R9). Cited: `apps/web/node_modules/next/dist/docs/01-app/01-getting-started/05-server-and-client-components.md`.                                                                       |
| Components    | **Change** `components/ui/select.tsx`: `'use client'`; composes `onKeyDown` = the caller's, then `openSelectOnEnter`. **Add** `lib/utils/select-enter-keydown.ts` (+ `.spec.ts`): `openSelectOnEnter(event: KeyboardEvent<HTMLSelectElement>): void` (pure browser helper for a `components/ui` primitive, web-patterns §8). No other file changes. |
| Form          | None. `register` (Create Goal Project) and `value` / `onChange` (filters) are spread on the `<select>` as today; `onKeyDown` is the only prop the primitive now owns.                                                                                                                                                                               |
| UI states     | No new state. Closed select: Enter opens the native list (browser UI). Disabled select receives no key events. Hidden placeholder option (`disabled hidden`) is unaffected.                                                                                                                                                                         |
| Design        | Mockups `06-create-goal.html` (Default) and `01-goals-list.html` (filters), unchanged; corrections: none. No token, class or style added. The README line "Enter is left alone on … a native `select`" is superseded by D-03-37 (Drift), not applied here.                                                                                          |
| Strings       | None (R10).                                                                                                                                                                                                                                                                                                                                         |
| BFF and data  | None. No request, no api client call, no session effect.                                                                                                                                                                                                                                                                                            |
| Accessibility | Keyboard: Enter / Shift+Enter / Alt+Enter open the list; Arrow Up/Down and Space as today; Ctrl/Cmd+Enter submits; the select keeps its label and the visible focus ring, focus never moves (NFR-005). No colour or 320 px change.                                                                                                                  |

### `openSelectOnEnter` behavior

| Condition (keydown on the select)              | Result                                                                                        |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `key !== 'Enter'`                              | return; Arrow Up/Down, Space, Tab and typing are untouched                                    |
| `isComposing` or `keyCode === 229`             | return (IME composition, pattern 10a)                                                         |
| `ctrlKey` or `metaKey`                         | return, no `preventDefault`, no `stopPropagation`: the form handler submits (R3, AC-4)        |
| plain, Shift or Alt Enter                      | `event.preventDefault()`; never `stopPropagation`                                             |
| …and `event.repeat`                            | stop after `preventDefault()`: no `showPicker()`                                              |
| …and `typeof select.showPicker === 'function'` | call `select.showPicker()` inside `try/catch`; an error (e.g. `NotAllowedError`) is swallowed |
| …and `showPicker` missing                      | nothing more: still prevented, no submit, no focus move (C2)                                  |

Safari has `showPicker` but it does not open a native select (C4): the row "call `showPicker()`"
runs, the list stays closed, the keydown is still prevented. No browser sniffing, no code branch.

- `Select` calls the caller's `onKeyDown` first and runs `openSelectOnEnter` unless the caller
  already called `preventDefault()`; today no caller passes one (R2). The helper never touches
  `onChange`, so a filter URL changes only when an option is chosen (AC-2, AC-3).
- `{...props}` stays after the primitive's own attributes except `onKeyDown`, which is destructured
  and composed so a caller's handler is never replaced.
- `handleFormEnterKeyDown` and its spec (`form-enter-keydown.spec.tsx` "leaves a plain Enter in a
  native select alone") are **unchanged**: the primitive's handler runs on the select first
  (React bubbling), then the form handler sees a plain Enter on a select and returns; Ctrl/Cmd+Enter
  still reaches `requestSubmit()` (R3). The spec keeps passing on a raw `<select>`; it is not edited.
- The Create Goal Project select after `409 project_archived` (D-03-38) is the same `Select`; no
  special case.

### Tests (jsdom, ADR-001, pattern 12 "Keyboard rules")

jsdom has no `showPicker` (R5): specs define a `vi.fn()` on `HTMLSelectElement.prototype` in
`beforeEach` and delete it in `afterEach`.

| AC   | Spec (file)                                                                                                                                                                                                                                                                                                                                                                                              |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | `select-enter-keydown.spec.ts` / `select.spec.tsx`: Enter, Shift+Enter, Alt+Enter → `fireEvent.keyDown` returns `false`, `showPicker` called once; `repeat: true` → prevented, not called; `showPicker` absent → prevented, no throw; throwing stub → prevented, no throw. `create-goal-form.spec.tsx` (extend the existing spec): Enter on the Project select does not call the submit and keeps focus. |
| AC-2 | `goal-filter-bar.spec.tsx` (extend): Enter on each of the three selects → `showPicker` called, router `push` not called, focus on the select.                                                                                                                                                                                                                                                            |
| AC-3 | `select.spec.tsx`: ArrowUp, ArrowDown, Space keydowns return `true` (not prevented); `userEvent.selectOptions` still fires `onChange`; `goal-filter-bar.spec.tsx` existing change tests stay green. Choosing in the real open list: manual check.                                                                                                                                                        |
| AC-4 | `select.spec.tsx`: Ctrl+Enter, Cmd+Enter → not prevented, `showPicker` not called; `isComposing` / `keyCode 229` → not prevented; a caller `onKeyDown` is called once and bubbles to a parent `onKeyDown`. A form spec with `handleFormEnterKeyDown` and a `Select`: Ctrl/Cmd+Enter calls `onSubmit`, plain Enter does not. Existing `form-enter-keydown.spec.tsx` stays green unedited.                 |

### Manual check (A1; re-run by US-03-15-ops GF-7, GL-4)

On the dev server, in current Chrome, Firefox and Safari, for the Create Goal Project select and the
three filter selects:

1. Focus the closed select; press Enter, then Escape. Chrome and Firefox: the list opens. Safari:
   the list stays closed (C4). All three: the form is not submitted, the URL does not change, the
   focus stays. Repeat with Shift+Enter and Alt+Enter; hold Enter: the list does not reopen.
2. Open it (Enter in Chrome and Firefox; Space or Arrow Down in Safari), choose an option with Arrow
   keys + Enter (or Space): the select takes it, the list closes, the focus stays; a filter changes
   the URL and the list.
3. Ctrl+Enter (Cmd+Enter on macOS) on the Create Goal select submits the form.
4. Evidence per browser: opened yes/no and version, written to `tests.md`. The expected result is
   settled (owner's check 2026-12-06): opens in Chrome and Firefox, not in Safari, no submit in any.
   A different result is a finding.

## Open points

- Picking an option with Enter inside an open native list is the browser's own behavior (it closes
  the list); the primitive only sees keydowns on the closed select. If a browser sends that Enter
  to the select after closing, the helper would reopen the list. The manual check step 2 must
  confirm it does not; if it does, the plan decides a guard (not a new product rule).
- None on Safari: settled by C4 / D-03-40; the owner accepts the limitation.

## Feedback addressed

- STALE_INPUT (story v3, context v2, clarification v2; Safari does not open a native select by
  `showPicker()`): AC-1 and AC-2 now say the list opens in Chrome and Firefox and stays closed in
  Safari (no submit, focus kept, Space/Arrows open it); Summary, Out of scope, helper table note,
  manual check and Open points follow C4 / D-03-40. Design, helper behavior and tests are unchanged.
