---
artifact_type: clarification
story: US-00-14-web
layer: web
version: 2
status: APPROVED
interview: done
updated_at: 2026-11-30T09:05:00Z
produced_by: story-clarifier
feedback:
  - '2026-11-30T08:41:38Z from SPEC_REVIEW, key clarification_gap: F1 (C3 cannot be met with one DOM), F2 (event.repeat guard does not stop a held Enter on Submit)'
inputs:
  - { path: docs/stories/epic-00/US-00-14-web/story.md, version: 3 }
---

# US-00-14-web — Clarification

## Questions

### Q1 [acceptance] — How AC-2 is tested when no Project form has a single-line last field

- **Status:** answered
- **Question:** AC-2 cannot happen on a Project form (Description, multi-line, is last). How is
  AC-2 tested here?
- **Why it matters:** without a test, AC-2 is unproved until the Goal forms (which end in
  Deadline, single-line).
- **Recommended:** test the shared behaviour on a test-only form in the primitive/hook spec (a
  text field, a radio group, then Submit; and a form ending in a group). Project forms get AC-1,
  AC-3, AC-4 tests; the Goal stories test AC-2 on their real forms.
- **Answer:** "Тестова форма (Recommended)"
- **Decision:** AC-2 is tested on test-only forms in the shared behaviour's spec (text field + radio group + Submit; a form ending in a group); Project forms test AC-1, AC-3, AC-4, AC-5; the Goal stories test AC-2 on their real forms.

### Q2 [a11y] — What "the next field" is

- **Status:** answered
- **Question:** What is "the next field"?
- **Why it matters:** decides the helper and its test vectors; the Goal forms add a native
  `select` and a date input.
- **Recommended:** the next field of the same form in DOM order: `input` (not button-type),
  `select`, `textarea`; skip disabled, hidden, read-only; a radio group (one `name`) is one stop
  (checked radio, or the first when none); skip buttons and links; a date input is single-line.
- **Answer:** "Так (Recommended)"
- **Decision:** "next field" = next `input` (not button-type), `select` or `textarea` of the same form in DOM order; skip disabled, hidden, read-only; one radio `name` is one stop (checked radio, else the first); buttons and links skipped; a date input is single-line.

### Q3 [a11y] — Mobile Cancel/Submit Tab order vs NFR-005

- **Status:** answered
- **Question:** Below `sm`, Submit is drawn above Cancel but Tab goes Cancel → Submit. Fix it in
  this story?
- **Why it matters:** NFR-005 "Tab order follows the visual order"; AC-2 moves focus to Submit;
  later forms copy the layout.
- **Recommended:** fix it here (DOM order Submit-first below `sm`, same drawn order); details at
  SPECIFICATION.
- **Answer:** "Виправити тут (Recommended)"
- **Decision:** fix the actions row of Create and Edit Project so Tab follows the drawn order at every width (Submit first in the DOM below `sm`, drawn order unchanged); the exact classes are chosen at SPECIFICATION.

### Q4 [scope] — Ctrl vs Cmd, and Shift/Alt+Enter

- **Status:** answered
- **Question:** One modifier per platform or both everywhere? Does Shift/Alt+Enter in a
  single-line field count as Enter?
- **Why it matters:** OS detection adds code and branches; browsers implicitly submit on
  Shift+Enter.
- **Recommended:** Ctrl+Enter or Cmd+Enter on every platform; Shift/Alt+Enter in a single-line
  field or group moves focus like Enter; in the textarea they keep the browser default.
- **Answer:** "Так (Recommended)"
- **Decision:** Ctrl+Enter and Cmd+Enter both submit on every platform (no OS detection); Shift/Alt+Enter in a single-line field or group move focus like Enter; in a textarea Shift/Alt+Enter keep the browser default.

### Q5 [states] — Enter in the last field while Submit is loading

- **Status:** answered
- **Question:** Submit is `isLoading` (natively disabled). Where does the focus go?
- **Why it matters:** a disabled button cannot take focus.
- **Recommended:** the focus stays and nothing is submitted.
- **Answer:** "Залишається (Recommended)"
- **Decision:** Enter in the last field while Submit is `isLoading` (natively disabled) leaves the focus where it is and submits nothing.

### Q6 [a11y] — C3 cannot be built as worded (spec review F1)

- **Status:** answered
- **Question:** One DOM order cannot make Tab follow the drawn order at both widths while the
  mobile picture (Submit above Cancel) stays. Pick: (a) draw Cancel above Submit below `sm`
  (`flex-col`), Tab = drawn order everywhere; (b) keep the mobile picture and accept Tab ≠ drawn
  order below `sm`; (c) another layout.
- **Why it matters:** changes C3 and AC-2's last sentence; later forms copy the actions row.
- **Recommended:** (a) — NFR-005 holds at every width with one class change; the primary action
  stays last in Tab order, right after the fields, which is where AC-2 sends the focus.
- **Answer:** "Cancel над Submit (Recommended)"
- **Decision:** below `sm` the actions row draws Cancel above Submit (`flex-col`), so DOM, Tab and drawn order agree at every width; supersedes C3's "drawn order unchanged".

### Q7 [states] — Held Enter reaching Submit (spec review F2)

- **Status:** answered
- **Question:** If Enter is held, the auto-repeat keydown lands on Submit after the focus moves
  there and submits. Should a held Enter be stopped from submitting?
- **Why it matters:** the spec's `event.repeat` guard does not achieve it; either it is dropped
  or made to work and tested.
- **Recommended:** stop it: a repeated Enter (`event.repeat`) on the submit button the behaviour
  just focused does not submit; only a fresh Enter press does. Tested with `fireEvent.keyDown`
  `repeat: true`.
- **Answer:** "Блокувати (Recommended)"
- **Decision:** a repeated Enter (`event.repeat`) on the submit button does not submit; only a fresh press does; tested with `fireEvent.keyDown` `repeat: true`.

## Decisions

- C1 (Q1): AC-2 is tested on test-only forms in the shared behaviour's spec (text field + radio group + Submit; a form ending in a group); Project forms test AC-1, AC-3, AC-4, AC-5; the Goal stories test AC-2 on their real forms.
- C2 (Q2): "next field" = next `input` (not button-type), `select` or `textarea` of the same form in DOM order; skip disabled, hidden, read-only; one radio `name` is one stop (checked radio, else the first); buttons and links skipped; a date input is single-line.
- C3 (Q3) — superseded by C6 for the drawn order: fix the actions row of Create and Edit Project so Tab follows the drawn order at every width (Submit first in the DOM below `sm`, drawn order unchanged); the exact classes are chosen at SPECIFICATION.
- C4 (Q4): Ctrl+Enter and Cmd+Enter both submit on every platform (no OS detection); Shift/Alt+Enter in a single-line field or group move focus like Enter; in a textarea Shift/Alt+Enter keep the browser default.
- C5 (Q5): Enter in the last field while Submit is `isLoading` (natively disabled) leaves the focus where it is and submits nothing.
- C6 (Q6): below `sm` the actions row draws Cancel above Submit (`flex-col`), so DOM, Tab and drawn order agree at every width; supersedes C3's "drawn order unchanged".
- C7 (Q7): a repeated Enter (`event.repeat`) on the submit button does not submit; only a fresh press does; tested with `fireEvent.keyDown` `repeat: true`.

## Assumptions

- None.

## Out of scope

- The EPIC-01 auth forms (FR-051 bullet 5, EPIC-10 HARD-11).
- Real-browser verification of focus and IME behaviour: US-00-18-ops.
- AC-2 on a real form: the Goal form stories.

## Needs an ADR

- None.

## Spec checklist

- The shared behaviour: where it sits (components/ui or src/hooks + pure helper in lib/utils), its
  opt-in API, how it attaches without breaking `Field`'s render prop or RHF `register`.
- The "next field" rule (C2) as test vectors for the pure helper: text, date, select, textarea,
  radio group checked/unchecked, disabled/hidden/read-only skipped, last field → submit button.
- Keys: Enter, Shift/Alt+Enter, Ctrl/Cmd+Enter (C4); left alone on button, link, native
  `select`, `isComposing` and Safari keyCode 229; textarea untouched except Ctrl/Cmd+Enter.
- Submit through `requestSubmit()` so the hooks' validation and lock apply (AC-4); loading state (C5).
- The actions-row DOM/Tab order fix on both Project forms (C3), with a test of DOM order.
- Rewriting the create-project-form spec tests that assert "Enter submits" (FR-051 changed it).
- AC-5 regression: the auth form specs that press Enter stay green.
- Promotion text for `10a-form-primitives.md` (at most five lines).

## Story changes

Re-entry (v2), applied after confirmation:

- AC-2 last sentence → "On both Project forms, Cancel is drawn above Submit below `sm`, and the
  Tab order of Cancel and Submit follows their drawn order at every width (NFR-005)." _(C6)_
- AC-4 appended: "A held Enter does not submit: its repeats on the submit button are ignored;
  only a new press submits." _(C7)_

Applied in v1:

- AC-2 appended: "On both Project forms, the Tab order of Cancel and Submit follows their drawn
  order at every width (NFR-005)." _(C3)_
- AC-1 appended: "The next field is the next `input`, `select` or `textarea` of the same form;
  disabled, hidden and read-only fields, buttons and links are skipped; a radio group is one
  stop. Shift+Enter and Alt+Enter act as Enter." _(C2, C4)_
- AC-4: "Ctrl+Enter (Cmd+Enter on macOS)" → "Ctrl+Enter or Cmd+Enter (both, on every platform)";
  appended "While Submit is busy, Enter in the last field keeps the focus and submits nothing." _(C4, C5)_
- Notes appended: "AC-2 is tested on a test-only form; the Goal stories test it on their real
  forms." _(C1)_
