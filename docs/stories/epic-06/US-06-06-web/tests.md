---
artifact_type: test_report
story: US-06-06-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-16T20:20:36Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-06-web/spec.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-06-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-02-web/spec.md, version: 2 }
feedback:
  - { at: 2026-12-16T19:54:36Z, from: REVIEW, key: test_gap }
  - { at: 2026-12-16T20:14:25Z, from: HUMAN_ACCEPTANCE, comment: "Reorder: (1) mousedown on Confirm, Cancel or Remove must not shift the layout before the click lands; (2) in Safari a second click on a picked-up handle must drop the row, not cancel it (AC-2). Also F8: one row while saving is natively disabled include pnpm-lock.yaml" }
---

# US-06-06-web — Tests

Paths under `apps/web/src/features/focus/`. Component tests use user-event and query by role, name
and `aria-*`; the only class assertion is the AC-4 table-display check. The real drag is not
driven in jsdom (spec → Open points): the pointer path goes through `handleDragStart` / `handleDragEnd`.

## Tests

| AC | Test file | Test name | Level |
| -- | --------- | --------- | ----- |
| AC-3 | utils/plan-reorder.spec.ts | `sameOrder` compares (4 cases) | unit |
| AC-2 | utils/plan-reorder.spec.ts | activate picks up / drops / replaces the line; move down and up, no wrap, idle no-op; drop; cancel; leave while picked; next pick-up from the committed order | unit |
| AC-1 | utils/plan-reorder.spec.ts | `drop_at` (3 indexes, same index, drop line); `leave` while idle empties the line | unit |
| AC-2 | hooks/use-plan-reorder.spec.tsx | click picks up; arrows move + `preventDefault`; other keys ignored; keys ignored idle; Tab / Shift+Tab drop + commit once; second click drops; same-place drop no commit; Esc cancels; blur onto own handle does not cancel; Ctrl/Meta/repeat Enter; pick-up from changed rows | hook |
| AC-2 | hooks/use-plan-reorder.spec.tsx | `update`: `cancels a pick-up when the focus leaves for another control` asserts after `nextTask()` | hook |
| AC-1, AC-3 | hooks/use-plan-reorder.spec.tsx | nothing while saving / one row; drag end commits; same row / `over: null`; drag start cancels; drop line until `handleFocusIn` elsewhere; release click ignored, later task picks up; keydown clears the ignore | hook |
| AC-3 | hooks/use-plan-form.spec.tsx | `reorder(ids)` reorders rows, keeps values; unknown id ignored; body and Expected follow | hook |
| AC-1 | components/week-tab-gate/plan-form.spec.tsx | names, `type`, description in `en` / `uk`; `disabled` with one row; `aria-disabled`, focusable, inert while saving | component |
| AC-1 | components/week-tab-gate/plan-form.spec.tsx | `keeps the handle of a single row natively disabled while a confirm runs (AC-1, F8)` (round 3) | component |
| AC-2 | components/week-tab-gate/plan-form.spec.tsx | Space / Enter / click pick up; arrows; Space/Enter drop; one mounted line in `en` / `uk`; Esc; Tab / Shift+Tab drop; Ctrl/Meta+Enter and Enter send nothing | component |
| AC-2 | components/week-tab-gate/plan-form.spec.tsx | `update`: `cancels a pick-up when the focus moves to a field` and `empties the line when the focus leaves the handle after a drop` assert in `waitFor` | component |
| AC-2 | components/week-tab-gate/plan-form.spec.tsx | round 3, `describe('PlanForm reorder and a press on another control')`: `keeps the moved rows and the line while %s is held, and ends the pick-up after its click` (Confirm, Cancel, Remove); `keeps the drop line while %s is held after a drop, and empties it after the click` (same three); `drops the row when its focused handle is clicked again and blurs on the press, as in Safari`; guards `still cancels a pick-up after a click on a spot that takes no focus`, `cancels the pick-up and picks up the clicked other handle` | component |
| AC-3 | components/week-tab-gate/plan-form.spec.tsx | a drop sends one read in the new order, Confirm posts it; no read on pick-up, move, Esc, same place; Confirm mid-move posts the last dropped order | component |
| AC-4 | components/week-tab-gate/plan-form.spec.tsx | handle `td` first, row header second; five headers; no `block`/`grid`/`flex`; only Expected `hidden sm:table-cell`; header test and `expectedCell` updated (round 1) | component |

Existing and run only: `features/i18n/utils/messages.spec.ts`, `intl-scan.spec.ts`.

## Contract the tests fix

- Round 1 and 2 (unchanged): `PlanReorderAction` by `type`; a drop leaves `pickedId: null`;
  every step starts from the committed order; the hook harness feeds `onCommit` into `rows`; the
  release click is ignored only in the drag end's task.
- **A press elsewhere (round 3).** Between the press on another control (pointerdown, mousedown,
  the focus move with its blur and `focusin`) and its click, the shown order and the line stay
  as they were. Once that click has run (a `waitFor` allows a macrotask), the pick-up is
  cancelled, the drop or cancel text is gone, and nothing commits. The leave must also run when
  the click starts a confirm (`isSaving` true) or removes a row.
  The window comes from the acceptance comment (1). AC-2 "any focus leave cancels" and "stays
  until the focus leaves" still hold: the leave runs once that click lands, and no spec line asks
  for it before the click.
- **The own handle (Safari).** A press on the picked handle that blurs it with `relatedTarget`
  null, then its click, is a drop: no `aria-pressed`, the drop text, one read in the new order.
- **Not every null blur.** A click on a spot that takes no focus still cancels; a click on another
  handle cancels the first pick-up and picks up the clicked row (Moving text, committed position).
- A blur with no press still leaves; the tests allow it to run one task later.
- **F8.** One row while a confirm runs: natively `disabled`, no `aria-disabled`.

The Safari press uses user-event for the press and release and `button.blur()` between them:
user-event focuses a button on mousedown, which Safari does not.

## Stubs

None this round. The round 1 stubs are filled by IMPLEMENTATION.

## Red run

Round 3. `node_modules/.bin/vitest run` on the four files, from `apps/web`: exit 1, 8 failed,
235 passed. Every other test of the four files passes, including the three `update` tests.

- `keeps the handle of a single row natively disabled…`: `toBeDisabled()` fails ("Received element is not disabled": `keepFocus` gives `aria-disabled`).
- `keeps the moved rows and the line while %s is held…` (3): `rowNames()` between press and
  release, expected `[Ship the app, Read books, Run a marathon]`, received the committed order.
- `keeps the drop line while %s is held after a drop…` (3): the line between press and release,
  expected the drop text, received `''`.
- `drops the row when its focused handle is clicked again…`: expected no `aria-pressed`, received
  `"true"` (the blur cancelled, the click picked the row up again).

Satisfiability: a throwaway change to `hooks/use-plan-reorder.ts` and `plan-form-row.tsx`
(defer the leave from a press until its click; `keepFocus` only with two rows) turned all 726
tests of `features/focus` green. The two files were restored byte for byte (SHA-1 checked).

Checks on the test files: `tsc --noEmit` exit 0, `eslint src/features/focus` exit 0 with no
warning, `node scripts/pattern-check.mjs --gate` nothing to fix, Prettier on the two changed files.

## Green on entry

- `still cancels a pick-up after a click on a spot that takes no focus`: the code leaves on every
  blur. It is a guard: a fix that ignores every null-`relatedTarget` blur would break it.
- `cancels the pick-up and picks up the clicked other handle`: the blur to another handle leaves
  at once, then the click picks up. It is a guard: a deferred leave must run before that click activates.
- The three `update` tests: their expectations are unchanged, only the wait is.

## Deferred manual checks

Run by US-06-16-ops (AC-1 keyboard and announcements, AC-3 five Goals at 320 px). Start on
`/en/weekly-focus` (then `/uk/weekly-focus`) for a week with no plan, open the plan form, add five Goals.

| AC | Steps | Expected | Evidence to capture |
| -- | ----- | -------- | ------------------- |
| AC-1 | Chrome, Firefox, Safari: drag a handle with the mouse over other rows, release on a row | The row follows the pointer, the others make room, the line is empty while dragging; on release the order commits, the line says "Dropped ...", no `aria-pressed` | Screenshot mid-drag and after release per browser |
| AC-1 | Same: drag, release with the pointer off the handle, then click the handle once | The click picks the row up (`aria-pressed="true"`, "Moving ..." line) | Screenshot of the picked-up row |
| AC-1 | Touch device or emulation: drag a handle, then drag on another part of a row, then tap the handle after a touch drag | The handle drag does not scroll the page; the other part scrolls it; the tap picks the row up | Short screen recording |
| AC-2 | VoiceOver (VO+Space) and NVDA (Enter): pick a row up, move with the arrows, drop; repeat with Esc | Pick-up and drop work; each step is announced once from the line; no second announcer | Recording or the speech log per reader |
| AC-2 | Chrome, Firefox, Safari: pick a row up with Space, then drop | Ring and muted surface on the handle and a visible focus while picked up and after the drop | Screenshot per browser |
| AC-2 | Same: pick a row up | The row tint (`bg-primary-soft`) and shadow draw in all three browsers (`border-collapse: collapse`) | Screenshot per browser |
| AC-2 | Chrome, Firefox, Safari: pick a row up and press Arrow Down; press and hold the mouse on Confirm, then release. Repeat with Cancel and with Remove of another row, and again after a drop (the "Dropped ..." line shown) | While the button is held, no row and no button moves and the line keeps its text; on release the pressed button acts (Confirm posts, Cancel closes, Remove removes), then the pick-up ends | Screen recording per browser |
| AC-2 | Safari: click a handle (picked up), press Arrow Down, click the same handle again | The row drops: "Dropped ..." line, the new order kept, no `aria-pressed`; it is not cancelled or picked up again | Screen recording |
| AC-4 | 320 px viewport, `en` and `uk`, five Goals | Four columns (handle, Goal with Project and Expected, Planned, Remove); no horizontal page scroll | Screenshot per locale and the page's scroll width |

## Feedback addressed

- (1) Press on Confirm, Cancel or Remove: six new component tests pin the state between press and
  release (red) and the cancel after the click. Three existing tests asserted a leave at once;
  they now wait (`waitFor`, `nextTask()`), because the leave from a press moves to after the click.
- (2) Safari second click: one new red test (press, `blur()` with null `relatedTarget`, release →
  drop). Two guards keep a click on a non-focusable spot and on another handle working.
- F8: one new red test, one row natively `disabled` while saving.
- "include pnpm-lock.yaml": the acceptance commit, not this stage; no test.

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| apps/web/src/features/focus/utils/plan-reorder.spec.ts | 0947860c37158930b06365b600412a8b5c04e245d46e40386759e3acdaab4d21 |
| apps/web/src/features/focus/hooks/use-plan-reorder.spec.tsx | defcda9c674a69a29a6ed09010ccfbbf344630d0eba96ecdedfc8c8bb9298327 |
| apps/web/src/features/focus/hooks/use-plan-form.spec.tsx | 3d3c003d9bdc19daaf712b1c5e951f0e68f52c66151bbfa59c0030743bc534c7 |
| apps/web/src/features/focus/components/week-tab-gate/plan-form.spec.tsx | bf4f74729cfdb8bd27afcbbb9b95eb577bba8a436ca208c97032ea4f71d87eca |
