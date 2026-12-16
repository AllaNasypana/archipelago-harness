---
artifact_type: implementation_report
story: US-06-06-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-16T20:40:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-06-web/spec.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-06-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-06-web/tests.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-02-web/spec.md, version: 2 }
feedback:
  - { at: 2026-12-16T19:53:44Z, from: REVIEW, key: test_gap }
  - { at: 2026-12-16T20:01:32Z, from: REVIEW, key: implementation_issues }
  - { at: 2026-12-16T20:14:25Z, from: HUMAN_ACCEPTANCE, comment: "Reorder: (1) mousedown on Confirm, Cancel or Remove must not shift the layout before the click lands; (2) in Safari a second click on a picked-up handle must drop the row, not cancel it (AC-2). Also F8: one row while saving is natively disabled include pnpm-lock.yaml" }
---

# US-06-06-web — Implementation

## Changes

Paths under `apps/web/` (`F` = `src/features/focus`).

| File | Change | AC |
| ---- | ------ | -- |
| `package.json`, `pnpm-lock.yaml` | `@dnd-kit/core` 6.3.1, `@dnd-kit/sortable` 10.0.0, exact; lock holds only `@dnd-kit/*` (+53 lines) | 1 |
| `F/utils/plan-reorder.ts` | `planReorderStep`, `sameOrder`, `startOrder` (exported); stubs removed | 1-3 |
| `F/hooks/use-plan-reorder.ts` | Pick-up, keys, blur, drag start / end, ignored release click, refocus; leave deferred to after a press's click (`handlePress`) | 1-3 |
| `F/hooks/use-plan-form-row.ts` (new) | Row `useId` x2, `useSortable`, handle ref, row translate | 1 |
| `F/hooks/use-plan-form.ts` | `reorder(ids)`; spreads `usePlanReorder` result; stub removed | 3 |
| `F/components/week-tab-gate/plan-form.tsx` | `DndContext` + `SortableContext`, Order header, `shownRows`, help `p`, line, `onFocus` | 1, 2, 4 |
| `F/components/week-tab-gate/plan-form-row.tsx` | Handle cell first, picked tint, one hook call | 1, 4 |
| `F/components/week-tab-gate/plan-reorder-handle.tsx` (new) | `grip` button, `aria-pressed` only when picked, `keepFocus` while saving | 1, 2 |
| `F/components/week-tab-gate/plan-reorder-line.tsx` (new) | The one `role="status"` line | 2 |
| `F/components/week-tab-gate/plan-notice-line.tsx` | Tone `neutral` | 2 |
| `src/styles/button-variants.ts` | Variant `grip` | 1, 2 |
| `src/features/i18n/messages/en.json`, `uk.json` | Six `focus.plan.form` keys | 1, 2 |

`F/types.ts`: `UsePlanReorder.handlePress`; the bundle is `PlanReorderHandlers`; `UsePlanReorder`, `UsePlanReorderOptions`, `PlanDragEnd` moved in from the hook (F3, F7).

## Deviations from the plan

- **Library announcer container.** The plan said `DndContext` portals its hidden text and live
  region into `body`. In 6.3.1 it renders them inline unless `accessibility.container` is set, and
  the tests need exactly one empty `role="status"` in the form. `plan-form.tsx` passes
  `container: document.body` (guarded for the server; the region draws only after mount).
- **Hook returns.** `registerHandle(goalId)` is typed as a plain ref callback, not `Ref`, so the row
  hook can call it. `usePlanForm` returns the whole `usePlanReorder` result by spread.

## Feedback addressed

Round 4 (tests.md v3, acceptance comment):

- (1) Press on Confirm, Cancel or Remove: `use-plan-reorder.ts` tracks a pointer press (form
  `onPointerDown` -> `handlePress`, ends on document `pointerup` / `pointercancel`). A blur or
  focus-in leave during a press only sets `isLeavePending`; one task after the release (after the
  click, so a confirm or Remove has run) the state resets. No row or line changes while held.
- (2) Safari: the own handle's blur during a press is deferred, so its click sees the picked row
  and drops it. A click on a handle clears the pending leave; a click on another handle starts
  from the initial state (cancel, then pick up the clicked row). A click on a spot that takes no
  focus still ends in the leave.
- F8: `plan-form-row.tsx` passes `keepFocus={isSaving && rowCount > 1}`; the handle prop is renamed
  `keepFocus` (one row stays natively `disabled`).
- `pnpm-lock.yaml`: acceptance commit, not this stage.

## Green run

| Command | Result |
| ------- | ------ |
| `vitest run src/features/focus` (apps/web) | 40 files, 726 passed (8 red of round 3 now green) |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0; 5/5 tasks; 656 files, 12055 passed; lint 0 errors |
| `node scripts/pattern-check.mjs --gate` | 0 lines to fix |
| `pnpm exec prettier --write` (five changed files) | done |

Deferred manual checks (`tests.md`) are not made.

## Test repairs

None. The four test files are byte-identical to the hashes in `tests.md`.

## Notes for review

- **Inline style (plan Decisions).** `use-plan-form-row.ts` writes the drag translate with
  `node.style.transform` in an effect, not a `style` prop (pattern 09 bans it for a per-frame
  pixel value). No `style={{}}` is in the diff.
- **`grip` classes** are as in the plan; `touch-none` and the cursor variants live only there.
- **jsdom.** No test drags with a pointer; the `PointerSensor` path (distance 4, `useSortable`
  translate, `closestCenter`) is proven only by the deferred real-browser rows.
- **Pattern §9a promotion** (`grip` in the variant list) and the README Plan form amendment stay for
  HUMAN_ACCEPTANCE (spec Open points).
- `PlanFormRow` is shared by Edit and onboarding stories: the handle shows there too (plan Impact).
