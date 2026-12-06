---
artifact_type: test_report
story: US-00-21-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-06T23:00:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-21-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-21-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-21-web/plan.md, version: 2 }
feedback:
  - { at: 2026-12-06, from: IMPLEMENTATION, key: STALE_INPUT }
---

# US-00-21-web — Tests

jsdom has no `showPicker`: each spec defines a `vi.fn<() => void>()` on `HTMLSelectElement.prototype` in `beforeEach` and deletes it in `afterEach`. Red evidence is `fireEvent.keyDown` returning `true` (not prevented) and the `showPicker` call count.

## Tests

| AC | Test file | Test name | Level |
|---|---|---|---|
| AC-1 | apps/web/src/lib/utils/select-enter-keydown.spec.ts | prevents Enter / Shift+Enter / Alt+Enter and opens the list once, focus stays | unit |
| AC-1 | same | prevents a repeated Enter and does not open the list again | unit |
| AC-1 | same | prevents Enter without throwing where showPicker is missing | unit |
| AC-1 | same | prevents Enter and swallows a NotAllowedError from showPicker | unit |
| AC-3, AC-4 | same | ignores ArrowUp, ArrowDown, Space, Tab, a | unit |
| AC-4 | same | leaves Ctrl+Enter, Cmd+Enter, isComposing, keyCode 229 alone | unit |
| AC-4 | same | never stops the event from bubbling | unit |
| AC-1 | apps/web/src/components/ui/select.spec.tsx | opens the list on Enter / Shift+Enter / Alt+Enter: prevented, one call, focus stays | component |
| AC-1 | same | prevents Enter where showPicker is missing | component |
| AC-3 | same | does not prevent ArrowUp, ArrowDown, Space; still fires onChange on a choice | component |
| AC-4 | same | leaves Ctrl+Enter, Cmd+Enter, isComposing, keyCode 229 alone | component |
| AC-4 | same | calls a caller onKeyDown once, still opens the list, bubbles to the parent | component |
| AC-1 | apps/web/src/features/goals/components/create-goal-form.spec.tsx | Enter on the Project select opens the list, sends nothing, keeps the focus | component |
| AC-2 | apps/web/src/features/goals/components/goal-filter-bar.spec.tsx | opens the Status / Project / Priority list, leaves the URL alone, keeps the focus | component |
| AC-3 | same | still pushes the href when an option is chosen afterwards | component |
| AC-4 | apps/web/src/lib/utils/form-enter-keydown.spec.tsx | Ctrl+Enter / Cmd+Enter submit and open no list; plain Enter opens the list, no submit | component |
| AC-1, AC-2, AC-3 | manual (A1) | Spec "Manual check" steps 1–4 in Chrome, Firefox, Safari | manual |

Modified existing files (new `describe` appended, no existing case edited; no `update` row in the plan): `select.spec.tsx`, `create-goal-form.spec.tsx`, `goal-filter-bar.spec.tsx`, `form-enter-keydown.spec.tsx` (the case "leaves a plain Enter in a native select alone" is unedited).

## Manual check

| Check | Steps and evidence | Status |
|---|---|---|
| Chrome / Firefox / Safari: Create Goal Project select and the three filter selects | Spec "Manual check" 1–4: Enter, Escape (list opens, no submit, focus stays; same with Shift/Alt+Enter; held Enter does not reopen); choose with Arrows + Enter or Space (value taken, list closes, focus stays, filter changes URL, no reopen); Ctrl/Cmd+Enter submits. Evidence per browser: name, version, opened yes/no. | not met (owner's 2026-12-06 check: list opens in Chrome and Firefox, stays closed in Safari, no submit in any; no versions given, not instrumented evidence) |

## Stubs

- `apps/web/src/lib/utils/select-enter-keydown.ts`: exports `openSelectOnEnter(_event: KeyboardEvent<HTMLSelectElement>): void` as a no-op (a throwing stub would surface as an unhandled React error, not an assertion). IMPLEMENTATION fills it.

## Red run

`pnpm --filter @archipelago/web test -- select-enter-keydown select form-enter-keydown goal-filter-bar create-goal-form` → exit 1 (the filter ran the whole suite): 16 failed, 6680 passed. `tsc --noEmit` clean. All 16 fail with `expected true to be false` (keydown not prevented), because Enter is not handled yet:

- select-enter-keydown.spec.ts: 6 (Enter, Shift+Enter, Alt+Enter, repeat, showPicker missing, throwing showPicker)
- select.spec.tsx: 5 (Enter, Shift+Enter, Alt+Enter, showPicker missing, caller onKeyDown + bubbling)
- goal-filter-bar.spec.tsx: 3 (Status, Project, Priority Enter)
- create-goal-form.spec.tsx: 1 (Enter on Project select)
- form-enter-keydown.spec.tsx: 1 (plain Enter in a Select opens the list)

Pass on entry by design (regression guards for behavior that must stay): non-Enter keys, Ctrl/Cmd+Enter, IME, bubbling of the helper, `onChange` still firing, Ctrl/Cmd+Enter submitting in a form with a `Select`.

## Feedback addressed

- STALE_INPUT (spec v2, plan v2: Safari keeps the list closed, C4 / D-03-40): spec v2 changes AC wording, Summary, Out of scope and the manual check only; the helper table, design and jsdom matrix are unchanged, so no test changes. jsdom stubs `showPicker`, so the same cases hold for Safari (call made, keydown prevented). Manual row reading updated (expected yes, yes, no). The five spec files are byte-identical (hashes below re-verified).
- Production code now exists (`select-enter-keydown.ts` implemented, `select.tsx` edited), so the red run cannot be repeated. The red run above is from v1 and stays the proof. Current run: the five files, 203 passed (exit 0). The stub entry above is now filled by IMPLEMENTATION.

## Test file hashes

| Test file | SHA-256 |
|---|---|
| apps/web/src/lib/utils/select-enter-keydown.spec.ts | 8fc73d86a38a87284ad6c8060ed3d360f21ca848d1544c31d7451b3affa9e687 |
| apps/web/src/components/ui/select.spec.tsx | 4835d14a4993bc98f4c62143b46feadbc31ca208f6b71174ad8e4b6ad3a4efcb |
| apps/web/src/lib/utils/form-enter-keydown.spec.tsx | 2391aa400dc25f0395b00e2780879f4d91a35804d56c2fed450769f2bec1aad1 |
| apps/web/src/features/goals/components/goal-filter-bar.spec.tsx | 0de75e7545a92a2eea293b67369564fe2c9c2551c8d4ec3389b04e7cc89d3211 |
| apps/web/src/features/goals/components/create-goal-form.spec.tsx | 4288fefeb8aa9c7d5dc0b56a83f7bce9c0e4ba6c65adbf40fc80a460cf7d8e1f |
