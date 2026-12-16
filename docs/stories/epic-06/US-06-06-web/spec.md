---
artifact_type: specification
story: US-06-06-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-16T19:30:26Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-06-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-06-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-02-web/spec.md, version: 2 }
feedback:
  - { at: 2026-12-16T19:18:48Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-16T19:26:58Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-16T19:28:51Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-06-web — Reorder the Focus Goals

## Summary

Each row of the plan form (`PlanForm`, feature `focus`) gets a drag handle first in the row. The
user reorders the Focus Goals by pointer, touch or keyboard. Every keyboard step shows in one line
under the table, and that line is also the live region. The order commits only on a drop. It then
keys the Expected read and the Confirm body; the api stores the positions (D-06-11) and does the
BR-023 tie-break (D-06-07). There is no new api call and no BFF change.

## Acceptance criteria

- **AC-1** Given the plan form with two or more rows:
  - Each row starts with a handle: a `type="button"` icon button named "Reorder: <goal>", described
    by the reorder help text.
  - A pointer or touch drag of the handle moves the row. On release, the order commits as a
    keyboard drop does (AC-2), with the drop text. A drag start empties the line; the release
    shows the drop text even when the handle has no focus (Safari), and it then stays until the
    next pick-up or the next focus leave. The click that ends a drag does not pick the row up.
    Only that release click is ignored: a drag that ends with no click on the handle (released
    off it, or a touch drag) leaves the next click, tap, Space or Enter picking the row up as
    AC-2 says.
  - With one row the handle is natively `disabled`.
  - While a confirm runs, the handle is `aria-disabled="true"` and keeps the focus. No key, click
    or drag picks up a row.

  _(FR-028 D41; README → EPIC-06 → Reordering, Foundations → Actions; C1, C5)_

- **AC-2** Given an enabled handle:
  - Activating it picks the row up: Space, Enter, a click without a drag, or a screen-reader
    activation (VoiceOver VO+Space, NVDA Enter), which all reach the button as one `click`. The
    handle takes the focus, gets `aria-pressed="true"`, and the row is tinted. The line shows the
    "Moving" text for the row's position.
  - Arrow Up and Arrow Down move the shown row one place (its `tr` moves in the DOM), and the line
    follows. At the first or last place, the arrow changes nothing and the line keeps the same
    position. Left and Right do nothing. Arrows do not scroll the page while a row is picked up.
  - Activating it again (Space, Enter, click) or Tab / Shift+Tab drops the row. The order commits
    and the line shows the drop text. Tab here is the drop key: it does not move the focus; the
    next Tab does.
  - Esc cancels: the rows return to the order before the pick-up, nothing commits and the line
    shows the cancel text.
  - Any focus leave while a row is picked up (a click on a field, Remove, Add a goal, Cancel or
    Confirm) cancels it: the rows return, nothing commits, no read is sent, and the line is empty.
    So Confirm clicked mid-move sends the shown order, which is the last dropped one (C2).
  - The picked handle keeps the focus through every move, the drop and the cancel; a focus loss
    caused by its own row moving is restored at once and is not a leave.
  - The committed order changes only on a drop. Until then the Expected values, the read and the
    Confirm body keep the last dropped order.
  - The drop or cancel text stays until the focus leaves the handle; a new pick-up replaces it.
  - The handle never submits the form, and Ctrl/Cmd+Enter on it does nothing: no pick-up, no
    drop, no submit (FR-051).

  _(NFR-005; README → Reordering, Precedence (mockup note R4); C2, C3, C5; R6, R7)_

- **AC-3** Given a drop that changes the order:
  - One Expected read is sent with the Goal IDs in the new order, and the rows show its answer
    (loading first, as today).
  - Confirm sends `goals` in the new order.
  - A pick-up, an arrow move, an Esc, a focus-leave cancel or a drop at the original place sends
    no read.

  _(BR-020 D41; BR-023; WF-AC-33; D-06-07; D-06-11; R1, R2; C2)_

- **AC-4** Given any width:
  - The plan stays a native table. `table`, `tr`, `th` and `td` keep their table display.
  - The columns are: Order (sr-only), Goal, Expected (`hidden sm:table-cell`), Planned and
    Actions (sr-only). Below `sm` that leaves four: handle, Goal (Project and Expected under its
    name, as today), Planned and Remove.
  - Nothing scrolls the page horizontally at 320 px.

  _(NFR-006; NFR-005 Tables; README → Foundations → Tables, Mobile; C1)_

## Out of scope

Context quotes not met here:

- README "Where the order lives": Save Changes, the order-only hint and no new version →
  US-06-07-web. Snapshots in History, listed in the current order → US-06-10-web. The read view
  shows the api's order already (US-06-03-web).
- The handle on Conflict (`disabled`, as in the mockup's `form.conflict`) → US-06-07-web.
- FR-050 Unsaved Changes for a reordered draft → US-06-08-web (R9).
- Epic §4.1 "a carried draft starts in the order of the plan it comes from" → US-06-09-web.
- D-01-09, the onboarding reuse: met through the one `PlanForm`. The wizard step is US-06-15-web.
- The BR-023 / §3 D3 / WF-AC-33 arithmetic: the api computes it (D-06-07). The web only sends the
  order (AC-3).
- D-06-01 item 5 and the Shared MVP mobile gate: the real-browser rows go to US-06-16-ops (its
  AC-1 covers "reordering from the keyboard with its announcements" and every deferred check, and
  its AC-3 covers the five-Goal form at 320 px).
- Met by the design: FR-028; BR-020, D41 (AC-3); epic §3 Order; §7 state 02; §12 (C1–C5);
  NFR-007 (existing tokens); BR-032, ADR-020 (Strings); ADR-001 Decision 2 (Tests); README →
  Precedence, Plan form (amended by C1, Open points), Foundations → Forms (R7).

## Design — web

### Route

Unchanged: `/[locale]/weekly-focus` under `(protected)`. No Next.js API, file convention or
config flag, no BFF route handler, no `lib/api` change.

### Components (`features/focus/`, pattern 08)

- `utils/plan-reorder.ts` (new) — The pure step `planReorderStep(state, action) → state`. Input: the committed IDs (always `rows`). State: the picked Goal or `null`, the shown IDs during a pick-up, the line (`moving` / `dropped` / `cancelled` + Goal + position, or `null`). Actions: `activate` (pick up when idle, drop when picked), `move` (−1 / +1, no wrap), `drop`, `drop_at(index)` (pointer release), `cancel` (Esc), `leave` (focus leave or drag start: a pick-up is cancelled and the line emptied).
- `hooks/use-plan-reorder.ts` (new) — Holds that state. The handle's `onClick` → `activate`, then focuses the handle. `onKeyDown`, only while picked up: Arrow Up/Down → `move` + `preventDefault`; Tab / Shift+Tab → `drop` + `preventDefault`; Esc → `cancel`. Ctrl/Cmd+Enter and a repeated Enter → `preventDefault` (no click). `onBlur` to outside the handle → `leave`, unless its own row's move caused it. The library sensor calls the hook's drag-start (→ `leave`) and drag-end (→ `drop_at`) handlers; only the click that belongs to that release is ignored. The ignore ends with the release: it is cleared after the drag end's event turn, or on the next `pointerdown` / `keydown` (PLANNING picks the mechanism), so a drag that ends with no click never swallows a later activation. Commits through `onCommit(ids)` on a drop that changes the order; refocuses the handle after rows re-render. Ignores everything while `isSaving` or with one row.
- `hooks/use-plan-form.ts` (changed) — `rows` stays the committed order. New `reorder(ids)` sets `rows` in that order. Calls `usePlanReorder` and returns its small API (`shownRows`, handle props per row, line) to `PlanForm`. `expectedOf` and the Confirm body still read `rows`.
- `components/week-tab-gate/plan-form.tsx` (changed) — Renders `shownRows`; adds the Order header first, the sr-only help `p` (with an `id`) and the reorder line under the table card.
- `components/week-tab-gate/plan-form-row.tsx` (changed) — A first `td` holds `PlanReorderHandle`. The row takes `isPickedUp` → `bg-primary-soft shadow-md`. Its hooks (`useId` ×2 and the library's per-row binding) go into one feature hook, chosen at PLANNING (pattern 08).
- `components/week-tab-gate/plan-reorder-handle.tsx` (new) — `Button type="button" variant="grip" size="icon" className="mt-0.5"`, `GripVertical` (`aria-hidden`), `aria-label`, `aria-describedby`, `aria-pressed` only while picked up, `keepFocus={isSaving}`, `disabled={rows < 2 || isSaving}`.
- `components/week-tab-gate/plan-reorder-line.tsx` (new) — `<div role="status" className="empty:-mt-5">`, always mounted with the table. Holds a `PlanNoticeLine tone="neutral"` with the line's text, or nothing.
- `components/week-tab-gate/plan-notice-line.tsx` (changed) — New tone `neutral`: `GripVertical`, `border-border bg-muted` (mockup `reorder`).
- `src/styles/button-variants.ts` (changed) — New `variant: grip` (§9a: a new look is a variant). Rest: `ghost`'s hover and pressed states, `text-muted-foreground cursor-grab touch-none`. `aria-pressed:`: `bg-muted text-foreground ring-2 ring-ring cursor-grabbing`. Existing tokens only.
- `apps/web/package.json` (changed) — One drag-and-drop library, chosen and pinned at PLANNING (C4). No other dependency.

Rules for the library (C3, C4; pattern 9a Motion; README → Foundations → Tables):

- Its own announcer and screen-reader instructions are not used. Only `PlanReorderLine` speaks.
- It renders no DOM inside the `table` that is not table markup. It adds no overlay outside the
  table, so the moving row stays its `tr`.
- No transition animates a row's position. Under the pointer, the row follows it, and the other
  rows take their places without animation.
- It adds no ARIA attribute to the handle: role, name, description and `aria-pressed` are this spec's.
- Its keyboard sensor is not used; the keys are the hook's (above). Decisions go through
  `planReorderStep`.

### UI states

- One row: The handle is `disabled` and the line is empty.
- Idle (≥2 rows): Handles enabled, `aria-pressed` absent. The line is empty, or holds the last drop or cancel text (AC-2).
- Picked up: `aria-pressed="true"`, the `grip` pressed look, row tinted, the "Moving" text. Expected and the body use the committed order.
- After drop: The drop text; Expected loading, then the new values (AC-3).
- Saving: The handle is `aria-disabled`; keys, clicks and drags do nothing.
- Pointer drag: The line is empty while dragging; the drop text on release (C3), kept as in AC-1 when the handle has no focus.

### Design

- **Mockups:** `01-plan-draft.html`, states `reorder` (three Goals, the second picked up), `full`
  and `max`. Markup from `weekly-focus.js` → `planForm` (handle cell, `reorder-help`, the Moving
  line). Its `max-sm:block` / `max-sm:grid` / `thead max-sm:sr-only` stacking is not built (C1).
- **Header:** a first `th scope="col"` `w-11`, holding `<span class="sr-only">` Order. Then the
  existing Goal, Expected, Planned and Actions headers.
- **Handle cell:** `td`, `py-3 pl-2` (widths and paddings stay in the JSX, pattern 09). The
  existing cells keep `CELL`.
- **Handle look:** the mockup's resting `text-muted-foreground cursor-grab` and picked-up
  `bg-muted ring-2 ring-ring cursor-grabbing` live in the `grip` variant; `mt-0.5` stays in the
  JSX. On `--muted` the icon turns `foreground`, as `ghost` does (§9a contrast).
- **Row tint while picked up:** `bg-primary-soft shadow-md`. The state is also `aria-pressed` and
  the line text, never color alone (NFR-005).
- **Line:** `.notice-line` + `notice-line-icon` through `PlanNoticeLine`, under the table card
  and before Add a goal / Total.
- **Styles:** existing tokens only (`--primary-soft`, `--muted`, `--border`, `--ring`); no new
  class in `components.css`.

### Strings (`focus.plan.form.*`, en / uk)

| Key                | en                                                                                                                        | uk                                                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `order`            | Order                                                                                                                     | Порядок                                                                                                                           |
| `reorder`          | Reorder: {goal}                                                                                                           | Змінити порядок: {goal}                                                                                                           |
| `reorderHelp`      | Press Space or Enter to pick the goal up, the arrow keys to move it, Space or Enter to drop it, Escape to cancel.         | Натисніть пробіл або Enter, щоб узяти ціль, стрілки — щоб перемістити, пробіл або Enter — щоб відпустити, Escape — щоб скасувати. |
| `reorderMoving`    | Moving "{goal}": position {position} of {count}. Use the arrow keys to move it, Space or Enter to drop it, Esc to cancel. | Переміщення «{goal}»: позиція {position} з {count}. Стрілки переміщують, пробіл або Enter відпускає, Esc скасовує.                |
| `reorderDropped`   | Dropped "{goal}": position {position} of {count}.                                                                         | «{goal}» відпущено: позиція {position} з {count}.                                                                                 |
| `reorderCancelled` | Move cancelled. "{goal}" is back at position {position} of {count}.                                                       | Переміщення скасовано. «{goal}» знову на позиції {position} з {count}.                                                            |

- `{position}` (1-based) and `{count}` go through `formatInteger`; `{goal}` is the user's text,
  never translated (BR-032).
- In `en.json`, the ASCII `"` are escaped.
- Copy comes from the mockup (R5) and C3.

### BFF and data

- No new request. The Expected read (`useExpectedAttention(rows ids)`, query key = ordered IDs) and
  `postConfirmPlan` are unchanged; their input order is the committed `rows` (R1, R2).
- Every confirm outcome keeps its current mapping and toasts (US-06-02/04-web).

### Accessibility

- **Tab order per row:** handle, Planned field, Remove. Then Add a goal, Cancel, Confirm.
  `handleFormEnterKeyDown` leaves the handle alone because it is `type="button"`, not a field or
  a submit button (R7).
- **Activation:** pick-up and drop listen to the button's `click`, so keyboard, mouse and
  screen-reader activations take one path.
- **Arrows:** they act only on a picked-up handle and move the row, not the focus. Cells keep no
  arrow navigation (NFR-005 Tables; R6).
- **Not color alone:** `aria-pressed`, plus the line text.
- **Target:** the handle is 36 px (`size="icon"`, WCAG 2.5.8). Touch: `touch-none` on the handle
  only, so the rest of the row still scrolls the page.
- **320 px:** AC-4. The real-browser check is a deferred row.

## Tests (for planning)

New tests unless marked otherwise. Paths are under `features/focus/`. State is asserted by role,
name and `aria-*`, never by class (ADR-001).

- **AC-1**
  - `components/week-tab-gate/plan-form.spec.tsx`:
    - Handle names in `en` and `uk`, `type="button"`, and `aria-describedby` points at the help.
    - Natively `disabled` with one row, enabled with two.
    - While a confirm is pending: `aria-disabled="true"`, not `disabled`, keeps the focus; Space
      and a click do not pick up.
  - `utils/plan-reorder.spec.ts`: `drop_at` commits the order and gives the drop line; `leave`
    while idle empties the line.
- **AC-2**
  - `utils/plan-reorder.spec.ts`: `activate` picks up and drops, each move, no wrap at either end,
    `drop`, `cancel` (order restored), `leave` while picked (order restored, line empty).
  - `hooks/use-plan-reorder.spec.tsx` (`renderHook`): click → `activate`; Arrow Up/Down,
    Left/Right ignored, Tab and Shift+Tab drop, Esc cancel — only while picked up; arrows and Tab
    `preventDefault`; Ctrl+Enter and Meta+Enter `preventDefault` and change nothing; one
    `onCommit` per changing drop; nothing while saving.
  - `hooks/use-plan-reorder.spec.tsx` (AC-1): call the drag-end handler, then the handle's
    click in the same event turn: nothing is picked up (`aria-pressed` absent); a further click
    picks the row up.
  - `hooks/use-plan-reorder.spec.tsx` (AC-1): call the drag-end handler with no click after it;
    in a later event turn, one click picks the row up (`aria-pressed="true"`).
  - `plan-form.spec.tsx` (user-event):
    - One Space leaves `aria-pressed="true"`; one Enter likewise; `user.click` picks up and a
      second click drops at the same place with no read.
    - After each arrow: the `tr` order, `aria-pressed` still `true`, and `document.activeElement`
      is the handle.
    - The line text after each step, in `en` and `uk`, inside one `role="status"` that stays
      mounted.
    - After a drop, the focus is on the handle and the rows are in the new DOM order.
    - `user.tab()` while picked up: drop text, focus on the handle; the next `user.tab()` reaches
      the Planned field. The same with Shift+Tab (the next one reaches the previous control).
    - Ctrl+Enter and Meta+Enter on the handle: no `aria-pressed`, no request.
    - Pick up, Arrow Down, click the Planned field: `tr` order restored, no extra read, line
      empty.
    - The line clears when the focus leaves the handle after a drop.
    - Enter on the handle sends no request.
- **AC-3**
  - `plan-form.spec.tsx`:
    - After a keyboard drop: exactly one more Expected read, with the IDs in the new order; the
      Confirm body follows the new order.
    - No read on a pick-up, a move, an Esc or a drop at the original place.
    - Pick up, Arrow Down, click Confirm: the body has the last dropped order (C2).
  - `hooks/use-plan-form.spec.tsx`: `reorder(ids)` reorders `rows` and the body.
- **AC-4**
  - `plan-form.spec.tsx`:
    - The existing test `puts an Expected column header between Goal and Planned in %s (AC-1)`
      changes: headers become `[order, goal, expected, planned, actions]` in both locales.
    - New: each row's first cell holds the handle and its second is the row header.
    - No `table`, `tr`, `th` or `td` has a `block`, `grid` or `flex` display class; only the
      Expected cells carry `hidden sm:table-cell`.
- **Existing tests:** `features/i18n/utils/messages.spec.ts` (key parity) and
  `features/i18n/utils/intl-scan.spec.ts` pass.
- **Deferred** (to `tests.md` → Deferred manual checks, for US-06-16-ops AC-1 and AC-3):
  - A mouse drag in Chrome, Firefox and Safari: the row follows, the others make room, the line
    is empty while dragging, release commits and shows the drop text, and the row is not picked
    up by the release click (no `aria-pressed`). A drag released with the pointer off the
    handle, then one click on the handle, picks the row up.
  - A touch drag on the handle does not scroll the page; a touch elsewhere on the row scrolls.
    A tap on the handle after a touch drag picks the row up.
  - The keyboard model with a screen reader (VoiceOver VO+Space, NVDA Enter): pick-up and drop
    work, each step is announced once, with no second announcer.
  - The handle's picked-up look (ring, muted surface) and the visible focus while picked up and
    after a drop.
  - The picked-up row's tint (`bg-primary-soft`) and shadow (`shadow-md`) draw in Chrome,
    Firefox and Safari; the table is `border-collapse: collapse`, where a `tr` shadow may not.
  - Five Goals at 320 px in `en` and `uk`: four columns and no horizontal page scroll.

## Open points

- **README amendment (promote at HUMAN_ACCEPTANCE, C1).** The README Plan form sentence "Below
  `sm` a row stacks: handle, Goal and Remove on the first line, the field with its label under the
  Goal." becomes "Below `sm` the table keeps four columns: handle, Goal (Project and Expected
  under its name), Planned, Remove."
- **Pattern §9a (promote at HUMAN_ACCEPTANCE).** Its `buttonVariants` list gains `grip`: a drag
  handle, `ghost` at rest with a grab cursor and `touch-none`, a muted surface and ring while
  `aria-pressed`.
- **jsdom geometry.** A library sensor that computes moves from element rects sees 0 × 0 in
  jsdom. That is why the moves go through `planReorderStep` and the hook's handlers, which tests
  drive without the library.

## Feedback addressed

- F13: AC-1 states that only the release click is ignored and that a drag ending with no click
  leaves the next activation working. Components bounds the ignore (cleared after the drag end's
  event turn or on the next `pointerdown` / `keydown`; PLANNING picks). Tests → AC-2 adds the
  `use-plan-reorder.spec.tsx` case "drag end with no click, then one click picks up". The deferred
  mouse row adds "released off the handle, then a click picks up"; the touch row adds "a tap after
  a touch drag picks up".
- F10 (non-blocking): not changed; the choice stays with the owner or PLANNING.
