---
artifact_type: implementation_plan
story: US-06-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-16T19:55:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-06-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-06-web/spec.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-06-web/spec-review.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-02-web/spec.md, version: 2 }
---

# US-06-06-web — Plan

## Approach

`rows` in `usePlanForm` stays the committed order. A pure step `planReorderStep` holds the pick-up
model (picked Goal, shown order, line); the hook `usePlanReorder` drives it from the handle's
`click`, `keydown` and `blur` and from the library's drag start and end. Only a drop that changes
the order calls `reorder(ids)`, so the Expected key and the Confirm body (both read `rows`) follow
with no change to either. The library is `@dnd-kit` (`core` + `sortable`), used for the pointer and
touch drag only: `PointerSensor` on the handle, `useSortable` per row, no keyboard sensor, no
`DragOverlay`. Keys, line and focus are ours, so the library speaks nothing.

## Changes

Paths are under `apps/web/src/` unless noted. Order = build order.

1. `apps/web/package.json`, `pnpm-lock.yaml` (modify / regenerate): add `@dnd-kit/core` 6.3.1 and
   `@dnd-kit/sortable` 10.0.0, exact like `next` and `react`; `sortable` has `core` as a peer, so
   it is one library. No other dependency (`utilities`, `modifiers` are not imported). AC-1.
2. `features/focus/types.ts` (modify): `PlanReorderLine = { kind: 'moving' | 'dropped' | 'cancelled';
goalId: string; position: number }`; `PlanReorderState = { pickedId: string | null; shown:
string[] | null; line: PlanReorderLine | null }`; `PlanReorderAction` (`activate`; `move` with
   `delta: -1 | 1`; `drop`; `drop_at` with `goalId`, `index`; `cancel`; `leave`);
   `PlanReorderHandleProps = { onClick; onKeyDown; onBlur }` (the handle's React handlers). AC-1, 2.
3. `features/focus/utils/plan-reorder.ts` (create): `initialReorderState`;
   `planReorderStep(committed: string[], state, action): PlanReorderState` (`activate` picks up, or
   drops when picked; `move` one place, no wrap; `drop`; `drop_at` moves `goalId` to `index` of
   `committed`; `cancel` restores; `leave` goes idle with no line; positions 1-based);
   `sameOrder(a: string[], b: string[]): boolean`. AC-1, 2, 3.
4. `features/focus/hooks/use-plan-reorder.ts` (create): `usePlanReorder({ rows: PlanRow[], isSaving:
boolean, onCommit: (ids: string[]) => void })` returns `{ shownRows, pickedId, line, sensors,
handleDragStart, handleDragEnd, handleFocusIn, handleFor(goalId): PlanReorderHandleProps,
registerHandle(goalId): Ref<HTMLButtonElement> }`. Behavior: "Reorder hook" below. AC-1, 2, 3.
5. `features/focus/hooks/use-plan-form-row.ts` (create): `usePlanFormRow(goalId, isDisabled,
registerHandle)` returns `{ refusedId, rangeId, rowRef, handleRef, dragListeners }`: the two
   `useId`, `useSortable({ id, disabled, transition: null })`, a handle ref feeding both
   `setActivatorNodeRef` and `registerHandle`, and the row translate (Decisions → Inline style). AC-1.
6. `features/focus/hooks/use-plan-form.ts` (modify): `reorder(ids: string[])` sets `rows` in that
   order (unknown ids ignored); calls `usePlanReorder({ rows, isSaving, onCommit: reorder })` and
   returns its `shownRows`, `pickedId`, `line`, `sensors`, `handleDragStart`, `handleDragEnd`,
   `handleFocusIn`, `handleFor`, `registerHandle`. `expectedOf`, the lock and the body read `rows`. AC-3.
7. `styles/button-variants.ts` (modify): `variant: grip` (classes in Decisions). AC-1, 2.
8. `features/i18n/messages/en.json`, `uk.json` (modify): `focus.plan.form` keys `order`, `reorder`,
   `reorderHelp`, `reorderMoving`, `reorderDropped`, `reorderCancelled`, texts from spec → Strings. AC-1, 2.
9. `…/week-tab-gate/plan-notice-line.tsx` (modify): tone `neutral` (`GripVertical`, line
   `border-border bg-muted`, icon class `''`) in the prop type and `TONES`. AC-2.
10. `…/week-tab-gate/plan-reorder-handle.tsx` (create): `PlanReorderHandle({ goalName, helpId,
isPickedUp, isDisabled, isSaving, handlerProps, dragListeners, handleRef })`: `Button
type="button" variant="grip" size="icon" className="mt-0.5" keepFocus={isSaving}
disabled={isDisabled}`, `GripVertical aria-hidden`, `aria-label` (`reorder`), `aria-describedby`,
    `aria-pressed="true"` only while picked, no other ARIA. `isDisabled` = fewer than 2 rows or
    saving (keepFocus makes the saving case `aria-disabled`). AC-1, 2.
11. `…/week-tab-gate/plan-reorder-line.tsx` (create): `PlanReorderLine({ line, count, nameOf })`:
    `<div role="status" className="empty:-mt-5">` always rendered; inside, `PlanNoticeLine
tone="neutral"` with the message of `line.kind` (`position`, `count` through `formatInteger`),
    or nothing for `null`. AC-2.
12. `…/week-tab-gate/plan-form-row.tsx` (modify): first `td` (`py-3 pl-2`) holds the handle; new
    props `isPickedUp`, `isSaving`, `rowCount`, `helpId`, `handlerProps`, `registerHandle`; `tr`
    takes `rowRef` and `bg-primary-soft shadow-md` while picked; `useId` ×2 move into #5. AC-1, 4.
13. `…/week-tab-gate/plan-form.tsx` (modify): `DndContext` (`sensors`, `onDragStart`, `onDragEnd`,
    `collisionDetection={closestCenter}`, silent `accessibility`) and `SortableContext` (`items` =
    shown ids, `verticalListSortingStrategy`) around the table; first header `th scope="col"
w-11` with sr-only Order; renders `shownRows`; sr-only `p` with an `id` (`reorderHelp`) and
    `PlanReorderLine` after the card; `<form onFocus={handleFocusIn}>`. AC-1, 2, 4.
14. `…/week-tab-gate/plan-form.spec.tsx`, `hooks/use-plan-form.spec.tsx`, new specs (TEST_FIRST).

### Reorder hook (#4)

- State: `useState<PlanReorderState>`. A handler computes `next = planReorderStep(ids, state,
action)` and sets it. A drop (`activate` while picked, `drop`, `drop_at`) calls
  `onCommit(next.shown)` when `!sameOrder(next.shown, ids)`. `shownRows` = `shown` mapped to rows,
  else `rows`. Every handler returns at once when `isSaving` or `rows.length < 2`.
- `onClick`: return while `ignoreClick.current`; else `activate`, and mark the handle for focus.
- `onKeyDown`, only while this handle is picked: ArrowUp / ArrowDown → `move` + `preventDefault`;
  Tab / Shift+Tab → `drop` + `preventDefault`; Escape → `cancel`; Enter with `ctrlKey`, `metaKey`
  or `repeat` → `preventDefault`. Every `keydown` on the handle also clears `ignoreClick`.
- `onBlur`: ignore when `relatedTarget` is the handle or `refocusing.current` is set (by `move`,
  `cancel`, a committing drop); else `leave`.
- Restore: a `useEffect` keyed on the shown order (`ids.join()`) focuses the marked handle (a
  `Map` registry like `fieldRefs` in `usePlanForm`) and clears the flags. Moving the focused `tr`
  may or may not blur in a browser; the flag covers both.
- Ignored click (F13, F14): `handleDragEnd` sets `ignoreClick` and clears it with
  `setTimeout(…, 0)` (a task, never a microtask); a handle `keydown` clears it too. No `pointerdown`
  clear: it would sit beside the library's own listener.
- `handleDragStart` → `leave`. `handleDragEnd({ active, over })` → `drop_at` (`over`'s index in
  `ids`; nothing when `over` is null); the drop line shows even when the handle has no focus.
- `handleFocusIn(event)`: idle with a line and the target not a registered handle → `leave` (the
  Safari case, AC-1 "next focus leave").
- `sensors`: `PointerSensor` with `activationConstraint: { distance: 4 }`, so a plain click is
  never a drag. `DndContext` still portals a hidden description and an empty live region into
  `body`, outside the table; `accessibility` gives it no announcements and no instructions.

## Impact

- `PlanForm` is shared with the Edit and onboarding stories: the handle appears there too. The
  handle on Conflict is US-06-07-web. `PlanFormRow` has no other caller.
- `usePlanForm` only gains returned keys; `use-plan-form.spec.tsx` calls through `renderHook`.
- The Expected cell and the field keep their markup; their column index moves by one.
- `plan-form.spec.tsx`: the helper `expectedCell` (`rowOf(goal).querySelector('td')`) would find
  the handle cell; it needs `querySelectorAll('td')[1]` (setup, listed as `update`). `liveRegions()`
  (l. 1301) now also sees the empty reorder line and the library's empty region (both empty text);
  its assertion holds. The `getAllByRole('button')` loop (l. 1428) sees the handles; their names
  do not match `/expected/i`.
- jsdom: `DndContext` measures with `ResizeObserver` (stubbed in `src/test/setup.ts`). If
  `PointerSensor` needs `PointerEvent` at construction, the spec stubs it locally. No jsdom test
  drags (spec → Open points). Queries of `role="status"` are scoped to the form, because the
  library's region is in `body`.
- No api, `bff`, OpenAPI or generated-file change.

## Patterns

- §01 React Compiler: no `useMemo` / `useCallback`; refs are read in handlers and effects only: #4, #5.
- §08 File roles: types in `types.ts` (#2); pure step in `utils/` (#3); state and effects in hooks
  (#4–6); components render and take props (#10–13); `PlanFormRow` has one hook call; single-owner
  components stay flat in `week-tab-gate/`.
- §09 Styles: one home per style: handle look = `grip` variant (#7), neutral line = `PlanNoticeLine`
  tone (#9), no new class in `components.css`, widths and paddings in JSX. One deviation: Decisions
  → Inline style.
- §09a Interactive elements: a new look is a variant, hover / pressed by color only, `focus-ring`,
  `aria-disabled` looks like `disabled`, 36 px target, `keepFocus` while saving: #7, #10.
- §10 / §10a Localization, forms: both locales with real `uk`; numbers through `formatInteger`;
  `{goal}` never translated; no `Intl` call; the handle is `type="button"`, so
  `handleFormEnterKeyDown` leaves it: #8, #10, #11.
- §12 Tests: role / name / `aria-*` queries, no class assertions; the keyboard logic is proven in
  jsdom, the real drag is deferred.

## Decisions

- **Library: `@dnd-kit/core` 6.3.1 + `@dnd-kit/sortable` 10.0.0** (named in the mockup note; Q4
  approved a dependency chosen here). It meets the spec's rules: `DndContext` and `SortableContext`
  render no DOM in the table; no `DragOverlay`, so the moving row is its `tr`; `useSortable` adds
  `role`, `aria-roledescription`, `aria-describedby` only through `attributes`, which are not
  spread; no keyboard sensor; `transition: null`. Its capture-phase click stop after a drag already
  covers most release clicks; the hook's ignore is the spec's guard. Rejected: `@dnd-kit/react`
  (0.x), `pragmatic-drag-and-drop` (HTML5 drag events, weak touch, other handle model), a
  hand-written pointer sorter (more code and risk).
- **Inline style.** Pattern 09 bans `style={{}}`, but a drag translate is a per-frame pixel value
  no class holds. Chosen: #5 writes `translate3d(0, Ypx, 0)` to the row node (`node.style.transform`)
  in an effect, cleared when the transform ends: no `style` prop, vertical axis only. The owner
  sees this at the plan gate; no ADR.
- **`grip` classes.** `bg-transparent text-muted-foreground touch-none hover:bg-muted
hover:text-foreground active:bg-pressed active:text-foreground enabled:cursor-grab
aria-pressed:bg-muted aria-pressed:text-foreground aria-pressed:ring-2 aria-pressed:ring-ring
aria-pressed:cursor-grabbing`. A bare `cursor-grab` would tie with the base `cursor-pointer` and
  may lose; the `enabled:` / `aria-pressed:` variants add specificity. The implementor checks the built CSS.
- **Step returns state only**, as spec says; the drop decision (`!sameOrder`) is in the hook.
- **F10** (non-blocking): the plan does not depend on it. **Next.js:** no Next.js API, file
  convention or flag is used, so no guide is cited. No ADR: a UI dependency changes no boundary.

## AC → test matrix

Paths under `apps/web/src/features/focus/`. State by role, name and `aria-*`, never class.

- **AC-1**
  - component `components/week-tab-gate/plan-form.spec.tsx`: names "Reorder: <goal>" /
    "Змінити порядок: <goal>"; `type="button"`; `aria-describedby` → help; one row natively
    `disabled`, two enabled; confirm pending → `aria-disabled="true"`, not `disabled`, focus kept,
    Space and click pick nothing up.
  - unit `utils/plan-reorder.spec.ts`: `drop_at` commits and gives the drop line; same index;
    `leave` while idle empties the line.
  - hook `hooks/use-plan-reorder.spec.tsx`: drag end then a synchronous click → no pick-up, a
    further click picks up; drag end, no click, a macrotask later one click picks up; drag start
    empties the line and cancels a pick-up; the drop line stays with no focused handle and
    `handleFocusIn` elsewhere empties it.
- **AC-2**
  - unit `utils/plan-reorder.spec.ts`: `activate` picks up and drops; each move; no wrap at either
    end; `drop`; `cancel` restores; `leave` while picked restores and empties; 1-based positions.
  - hook `hooks/use-plan-reorder.spec.tsx`: click → pick-up; ArrowUp / Down move; Left / Right
    ignored; Tab, Shift+Tab drop; Esc cancels, all only while picked; arrows and Tab
    `preventDefault`; Ctrl+Enter, Meta+Enter, repeated Enter `preventDefault` and change nothing;
    one `onCommit` per changing drop, none for pick-up, move, Esc, leave or a same-place drop;
    nothing while `isSaving` or with one row.
  - component `plan-form.spec.tsx` (user-event): one Space and one Enter leave `aria-pressed="true"`;
    `user.click` picks up and a second click drops in place, no read; after each arrow the `tr`
    order, `aria-pressed` and `activeElement` = the handle; the line text after each step, `en` and
    `uk`, inside one `role="status"` that stays mounted; after a drop focus on the handle and the new
    DOM order; `user.tab()` while picked drops, the next one reaches the Planned field, Shift+Tab
    likewise; Ctrl / Meta+Enter → no `aria-pressed`, no request; pick up, Arrow Down, click the
    Planned field → order restored, no read, line empty; the line clears when focus leaves after a
    drop; Enter sends no request.
- **AC-3**
  - component `plan-form.spec.tsx`: keyboard drop → exactly one more read with the new ID order,
    Confirm body in the new order; no read on pick-up, move, Esc or same-place drop; pick up, Arrow
    Down, click Confirm → body has the last dropped order.
  - hook `hooks/use-plan-form.spec.tsx`: `reorder(ids)` reorders `rows`, body and `expectedOf`
    follow; unknown ids ignored.
- **AC-4**
  - component `plan-form.spec.tsx`: each row's first cell is the handle, the second the row
    header; no `table`, `tr`, `th`, `td` has `block`, `grid` or `flex`; only Expected cells carry
    `hidden sm:table-cell`.
  - `update` `plan-form.spec.tsx`, `puts an Expected column header between Goal and Planned in %s
(AC-1)`: headers become `[order, goal, expected, planned, actions]`, `en` and `uk`.
  - `update` `plan-form.spec.tsx`, helper `expectedCell` → second `td` (setup only).
- **AC-1, AC-2** unit (existing, run only) `features/i18n/utils/messages.spec.ts`, `intl-scan.spec.ts`.
- **Deferred, `manual, deferred`** (→ `tests.md`, US-06-16-ops):
  - AC-1: Chrome, Firefox, Safari mouse drag: row follows, others make room, line empty while
    dragging, release commits with the drop text, no `aria-pressed`; release off the handle, then a
    click picks up. Touch drag on the handle does not scroll, elsewhere it does; a tap after it picks up.
  - AC-2: VoiceOver (VO+Space) and NVDA (Enter): pick-up and drop work, each step announced once,
    no second announcer; the picked-up look, visible focus, row tint and shadow in the three browsers.
  - AC-4: five Goals at 320 px in `en` and `uk`: four columns, no horizontal page scroll.

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then
  `pnpm turbo run lint typecheck test --filter=@archipelago/web`.
- `pnpm --filter @archipelago/web build` (the library and the `grip` classes compile).
- `pnpm format:check`; `node scripts/pattern-check.mjs --gate`.
- `git diff --stat pnpm-lock.yaml`: only the two packages and their dependencies
  (`@dnd-kit/accessibility`, `@dnd-kit/utilities`, `tslib`).
