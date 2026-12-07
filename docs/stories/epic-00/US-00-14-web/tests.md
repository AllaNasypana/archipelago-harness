---
artifact_type: test_report
story: US-00-14-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-30T09:30:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-14-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-14-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-14-web/plan.md, version: 2 }
feedback:
  - { at: 2026-11-30T09:02:38Z, from: REVIEW, key: specification_gap }
---

# US-00-14-web — Tests

Paths under `apps/web/src/`. Vitest + Testing Library; `userEvent` for flows, `fireEvent.keyDown` (its return value is `false` when the keydown was prevented) for `repeat`, `isComposing`, `keyCode: 229`, plain-Enter-left-alone. Test-only forms live in the spec file.

## Tests

| AC               | Test file                                                  | Test name (group)                                                                                                                                                            | Level     |
| ---------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| AC-1, AC-2       | `lib/utils/next-form-field.spec.ts`                        | `nextFormField`: 5 field kinds, radio group (checked / first / first disabled), leave group, nameless radios, 11 skipped kinds, `null` after last field or group, other form | unit (24) |
| AC-1             | `lib/utils/form-enter-keydown.spec.tsx`                    | moves the focus: Enter/Shift/Alt in text and radio, checked radio, arrows, checkbox, held key                                                                                | unit      |
| AC-2             | same                                                       | last field: to Submit (text, radio group), Enter on Submit submits, busy Submit keeps focus                                                                                  | unit      |
| AC-3             | same                                                       | textarea: newline for Enter/Shift+Enter, keydown not prevented for Enter/Shift/Alt                                                                                           | unit      |
| AC-4             | same                                                       | Ctrl/Cmd+Enter submits once from text, radio, checkbox, select, textarea; busy Submit; held Enter on Submit; type-less button; button/link/select/IME left alone            | unit      |
| AC-5             | same                                                       | a form without the handler still submits on Enter                                                                                                                            | unit      |
| AC-1, 3, 4, 6    | `features/projects/components/create-project-form.spec.tsx` | `CreateProjectForm keyboard` incl. `uses the shared form-actions row with Cancel before Submit in the DOM (AC-6)` (class `form-actions`, no raw utilities); `validates a too short Name on Ctrl+Enter` (replaces `submits on Enter in Name`)                                                               | component |
| AC-1, 3, 4, 6    | `features/projects/components/edit-project-form.spec.tsx`   | `EditProjectForm keyboard` incl. `uses the shared form-actions row with Cancel before Save in the DOM (AC-6)`                                                                | component |
| AC-5             | `features/auth/**` four specs, `lib/utils/adjacent-tabbable.spec.ts` | unchanged; pass                                                                                                                                                     | guard     |

Note: the old create test `submits on Enter in Name (AC-2)` (and its `'A{Enter}'` trigger) is rewritten to Ctrl+Enter (plan Impact). Edit spec had no Enter-submit.

## Stubs

None this round: the implementation of `next-form-field.ts`, `form-enter-keydown.ts`, `is-hidden.ts` already exists from the first round.

## Red run

Re-entry (REVIEW F1, `specification_gap`): the AC-6 class tests assert `form-actions` instead of `flex-col`/`sm:flex-row`/`sm:justify-end`; production code from the first round is in the tree, so only the changed tests are red.

`pnpm exec vitest run src/features/projects src/lib/utils src/features/auth` (in `apps/web`): exit 1, 2 failed, 2375 passed.

- `create-project-form.spec.tsx` > `uses the shared form-actions row with Cancel before Submit in the DOM (AC-6)`: actions row lacks class `form-actions` (it still has the copied utility set; `.form-actions` not added to `components.css`, forms not switched).
- `edit-project-form.spec.tsx` > `uses the shared form-actions row with Cancel before Save in the DOM (AC-6)`: same reason.

jsdom does not load `components.css`; the CSS definition of `.form-actions` is checked by the plan's grep check and review, not by a test.

## Green on entry

Regression guards that pass on the old behaviour by design (they protect what the implementation must not break; the "not submitted" proofs that can fail first are in the red list above):

- Enter on Submit submits (AC-2); busy Submit keeps focus and sends nothing (AC-2): user-event's click on a disabled button does nothing.
- Enter/Shift+Enter in a textarea adds a line; Enter/Shift/Alt keydown not prevented in a textarea, select, button, link; IME (`isComposing`, `keyCode 229`) left alone; Ctrl+Enter ignored while composing; Ctrl+Enter on a button or link left alone (AC-3, AC-4).
- A form without the handler submits on Enter (AC-5); keys other than Enter.
- `Tab` from Description reaches Cancel then Submit (AC-6): the DOM order already gives it; the `form-actions` class assertion is the red one.
- Auth specs and `adjacent-tabbable.spec.ts` (AC-5, refactor guard).

Known jsdom limits: user-event sends no `keypress` with Alt held, so Alt+Enter in a textarea is asserted by `keydown` not prevented only; real-browser focus, `:focus-visible` and IME stay with US-00-18-ops (spec Out of scope).

## Test file hashes

| Test file                                                   | SHA-256                                                            |
| ----------------------------------------------------------- | ------------------------------------------------------------------ |
| `lib/utils/next-form-field.spec.ts`                         | d36bdff94fd8412d5c52cf45060ebc732d9c2944aaccabbce32c8d1fb831545f   |
| `lib/utils/form-enter-keydown.spec.tsx`                     | 41371ed62c884c13a5a3d67ebc5bdb154d1a30c51fa789391030fb573871248c   |
| `features/projects/components/create-project-form.spec.tsx` | 050c28b00775d19a8a8a1692b5fcae12987a9ca3e5bbf08e7f15b9246e3a1866   |
| `features/projects/components/edit-project-form.spec.tsx`   | cd73d655fea0b0a63a84e87737bf739f0caeac43f1ee422bb11eb2a580038ef9   |
