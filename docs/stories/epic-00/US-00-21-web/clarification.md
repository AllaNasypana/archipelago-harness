---
artifact_type: clarification
story: US-00-21-web
layer: web
version: 2
status: APPROVED
interview: done
updated_at: 2026-12-06T21:55:00Z
produced_by: story-clarifier
feedback:
  - '2026-12-06T21:42:09Z from HUMAN_ACCEPTANCE (rejected): "Enter, Shift+Enter and Alt+Enter doesn''t submit forms in Chrome, Firefox and Safari. But Enter, Shift+Enter and Alt+Enter doesn''t open the list in Safari. In Chrome, Firefox everything works as expected."; IMPLEMENTATION then BLOCKED: A1 falsified for Safari, no code fix under C1'
inputs:
  - { path: docs/stories/epic-00/US-00-21-web/story.md, version: 3 }
---

# US-00-21-web — Clarification

## Questions

### Q1 [design] — How a closed select is opened by Enter

- **Status:** answered
- **Question:** How is a closed select opened by Enter? (a) Keep the native `select`; on a plain
  Enter the `Select` primitive calls `preventDefault()` and, when available, `showPicker()`.
  (b) Replace the native select with a non-native listbox (e.g. `@radix-ui/react-select`).
- **Why it matters:** (a) needs no dependency and keeps design README "A choice from a list is a
  native `select`", but whether `showPicker()` opens a select in Chrome, Firefox and Safari is
  not established. (b) changes that README rule, adds a dependency (owner approval), changes the
  filter bar's `onChange` wiring and the `register`-based Create Goal field; likely a split.
- **Recommended:** (a), after the owner checks `showPicker()` on a select in the three browsers.
- **Answer:** "(a) native + showPicker (Recommended)"
- **Decision:** Keep the native `select`; the `Select` primitive handles a plain Enter with
  `preventDefault()` and `showPicker()`. No new dependency; design README "a native `select`"
  stays.

### Q2 [states] — Enter where `showPicker` is missing or throws

- **Status:** answered
- **Question:** When `showPicker` is missing or throws, does Enter on a closed select still do
  nothing else (no submit, no focus move)?
- **Why it matters:** decides whether "never submits" (D-03-37) holds where "opens" cannot; the
  spec and tests need a defined fallback.
- **Recommended:** yes — always `preventDefault()` on a plain Enter; call `showPicker()` only if
  it exists and swallow its error.
- **Answer:** "Nothing, never submit (Recommended)"
- **Decision:** A plain Enter on a closed select is always `preventDefault()`-ed; `showPicker()`
  is called only if it exists, and an error it throws is swallowed. The form is never submitted
  and the focus does not move, whether or not the list opens.

### Q3 [a11y] — Shift/Alt+Enter and a held Enter

- **Status:** answered
- **Question:** Shift+Enter and Alt+Enter on a closed select: open it like Enter? A held Enter
  (`repeat`)?
- **Why it matters:** pattern 10a treats Shift/Alt+Enter as Enter in a field and ignores a
  repeated Enter on Submit; D-03-37 names only Enter.
- **Recommended:** Shift+Enter and Alt+Enter behave as Enter; only Ctrl/Cmd+Enter submits; a
  repeated keydown is prevented but does not call `showPicker()` again.
- **Answer:** "Like Enter; repeat ignored (Recommended)"
- **Decision:** Shift+Enter and Alt+Enter on a closed select behave as Enter; only Ctrl/Cmd+Enter
  submits (FR-051). A repeated Enter keydown (`event.repeat`) is prevented and does not call
  `showPicker()`.

### Q4 [design] — Safari does not open a native select by script

- **Status:** answered
- **Question:** The owner's manual check (review F1) shows Enter, Shift+Enter and Alt+Enter never
  submit in Chrome, Firefox and Safari, and open the list in Chrome and Firefox but not in Safari:
  `showPicker()` does not open a native `select` there (A1 falsified). Under C1 no code fix exists.
  (a) Accept the story with a Safari limitation (Enter prevented, no submit, focus kept, list not
  opened; Space and Arrow keys still open it) and add a new EPIC-03 story for a non-native
  listbox. (b) Replace the native `select` with a non-native listbox in this story.
- **Why it matters:** (a) keeps the current code and amends D-03-37 for Safari; (b) adds a
  dependency, changes the design README rule "a choice from a list is a native `select`" and every
  caller — far beyond this story.
- **Recommended:** (a); the submit defect is fixed in all three browsers, and the listbox is its
  own story.
- **Answer:** "погоджуюсь, приймаємо з обмеженням Safari і нова історія"
- **Decision:** Accept US-00-21-web with the Safari limitation; code unchanged. D-03-37 is amended
  by D-03-40. A new EPIC-03 story for a non-native `Select` (Enter opens the list in every
  browser, design README rule changed) is added by a backlog amend after this story is accepted.

## Decisions

- C1 (Q1): native `select` kept; the `Select` primitive opens it on Enter with `showPicker()`. No
  new dependency; design README "a choice from a list is a native `select`" stays.
- C2 (Q2): a plain Enter on a closed select is always prevented; `showPicker()` only if present,
  its error swallowed; never a submit, never a focus move.
- C3 (Q3): Shift+Enter and Alt+Enter act as Enter; Ctrl/Cmd+Enter submits (unchanged); a repeated
  Enter keydown is prevented without calling `showPicker()`.
- The mechanism (C1–C3) is what D-03-37 Promote writes into pattern 10a and design README → Forms
  at HUMAN_ACCEPTANCE; no new `decisions.md` entry (D-03-37 already binds every select).
- C4 (Q4): in Safari, Enter, Shift+Enter and Alt+Enter on a closed select are prevented (no submit,
  focus kept) and do not open the list; Space and the Arrow keys open it. The story is accepted
  with this limitation; the code of C1–C3 is unchanged.
- D-03-40 (Q4): amends D-03-37 for Safari and records the follow-up non-native `Select` story;
  recorded in the epic's decisions.md.

## Assumptions

- A1 (Q1): `showPicker()` opens a native `select` in current Chrome, Firefox and Safari. Not proved
  by jsdom (R5, R6); checked manually before HUMAN_ACCEPTANCE and re-run by US-03-15-ops (GF-7,
  GL-4). If a browser does not open the list, C2 still holds there (no submit) and the owner
  decides whether D-03-37 is amended for that browser.
  **Result (owner's manual check, 2026-12-06):** holds in Chrome and Firefox; false in Safari
  (the list does not open; no submit, focus kept). Settled by Q4 / C4 / D-03-40.

## Out of scope

- A non-native listbox and any new dependency (Q1 option b): a new EPIC-03 story added by a
  backlog amend after this story is accepted (Q4, D-03-40).
- Rewriting design README → Forms and pattern 10a (orchestrator, D-03-37 Promote at acceptance).
- Rewriting and re-running runbook rows GF-7, GL-4, GL-5 (US-03-15-ops).
- Automated browser tests (Playwright not approved, D-03-01 item 6).

## Needs an ADR

- None.

## Spec checklist

- `components/ui/select.tsx`: becomes a Client Component; its `onKeyDown` handles Enter /
  Shift+Enter / Alt+Enter (no Ctrl/Meta) → `preventDefault()`, then `showPicker()` if present and
  not `event.repeat`, error swallowed; no `stopPropagation`; a caller's `onKeyDown` still runs
  (R2); IME composition (`isComposing`) left alone as in pattern 10a.
- `handleFormEnterKeyDown`: Ctrl/Cmd+Enter on a select still submits (R3); state whether its
  select branch changes, and keep its spec unless the rule moves (root AGENTS §6).
- Callers unchanged: Create Goal Project select (`register`), Goals List filter selects
  (`onChange` → URL, focus restore); state that the filter URL changes only on choosing.
- Tests (jsdom, ADR-001): stub `HTMLSelectElement.prototype.showPicker`; assert the call, the
  `defaultPrevented`, no submit, focus unchanged; missing / throwing `showPicker`; Shift/Alt+Enter;
  `repeat`; Ctrl/Cmd+Enter submits; Arrow/Space untouched; a caller's `onKeyDown` still called.
- AC → manual check in Chrome, Firefox and Safari for the real opening and AC-3 (A1).
- Safari limitation (C4, D-03-40): AC-1 and AC-2 say the list opens in Chrome and Firefox; in
  Safari Enter is prevented, nothing submits, the focus stays and the list stays closed. The
  manual check records it so; D-03-37 Promote text for pattern 10a and design README → Forms
  names the Safari limitation.
- Strings: none; no new UI state, no visual change.

## Story changes

- AC-1 changed to: Given the closed Project select of Create Goal, when I press Enter, Shift+Enter
  or Alt+Enter, then its list opens, the form is not submitted and the focus does not move, in
  Chrome, Firefox and Safari; where the browser cannot open it by script, the form is still not
  submitted and the focus does not move; a held Enter does not reopen the list.
  _(D-03-37; FR-051; NFR-005; C1–C3)_
- Notes: the Feasibility paragraph is replaced by: "**Mechanism (CLARIFICATION):** native `select`
  kept; Enter opens it with `showPicker()` (C1–C3). The real opening in Chrome, Firefox and Safari
  is a manual check (A1), re-run by US-03-15-ops (GF-7, GL-4)."

After Q4 (story version 3):

- AC-1 changed to: Given the closed Project select of Create Goal, when I press Enter, Shift+Enter
  or Alt+Enter, then the form is not submitted and the focus does not move, in Chrome, Firefox and
  Safari; the list opens in Chrome and Firefox, and in Safari it stays closed (Space and the Arrow
  keys open it); a held Enter does not reopen the list. _(D-03-37, D-03-40; FR-051; NFR-005;
  C1–C4)_
- AC-2 changed to: Given a closed Status, Project or Priority filter select on the Goals List, when
  I press Enter, then the URL and the list do not change and the focus stays on the select; the
  list opens in Chrome and Firefox and stays closed in Safari. _(D-03-37, D-03-40; NFR-005; FR-017)_
- Notes: the Mechanism paragraph gets: "Safari does not open a native `select` by script: there
  Enter only prevents the submit (C4, D-03-40); a non-native `Select` is a later EPIC-03 story."
