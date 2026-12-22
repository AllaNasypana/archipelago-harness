---
artifact_type: review
story: US-06-06-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-16T20:29:25Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-06-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-06-web/spec.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-06-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-06-web/tests.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-06-web/implementation.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-02-web/spec.md, version: 2 }
verdict: PASS
---

# US-06-06-web — Review

## Verdict

PASS. Every REVIEW check passes and every AC has a passing test. For a mouse, the three items of
the acceptance comment hold in the browser's event order (see below). The touch tap (F13) and
F6 stay with the owner as non-blocking.

## Checks

Base `3b1351b`; logs are in the reviewer's scratchpad.

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build --continue` | 0 | 12/12 tasks (11 cached; the cache keys on current inputs). Web test: 656 files, 12055 tests. Api test: 158 files, 3599 tests. Lint: 0 errors; 3 web warnings, all outside the diff (`priority-field`, `edit-goal.spec`, `edit-project.spec`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 379 tests |
| `node scripts/pattern-check.mjs 3b1351b` | 0 | nothing found (11 files; 15 checked for comment width) |
| `git diff 3b1351b --stat -- pnpm-lock.yaml` | — | +53 lines, all `@dnd-kit/*`. CI runs `pnpm install --frozen-lockfile` (`ci.yml:29`) |
| Test SHA-256 vs `tests.md` v3 | — | 4 of 4 identical; no test repairs |

## Acceptance comment in browser event order

| Item | Trace through the code | Status |
| ---- | ---------------------- | ------ |
| (1) Mouse press on Confirm, Cancel or Remove | (a) Form `onPointerDown` → `handlePress` sets `press` (`use-plan-reorder.ts:94-108`). (b) `mousedown` moves the focus; the handle's `onBlur` (`:142-146`) and the form's `onFocus` (`:110-113`, the after-drop line) both reach `leave()`, which only sets `isLeavePending` (`:89-92`). No state change, so no re-render and no shift. (c) `pointerup` on `document` → `settle` queues `setTimeout(0)`. (d) `mouseup` and `click` run in the same input task, on unchanged layout. (e) The timer resets the state (`:103`). Same in Safari, where the focus goes to `body` on `mousedown` | met (mouse); the deferred row proves it per browser |
| (2) Safari second click on the picked handle | (a) `pointerdown` sets `press`. (b) The blur has a null `relatedTarget`, so `leave()` is pending. (c) `onClick` clears the pending flag (`:118`). `run(activate)` runs on the still-picked `state` → `dropped`, then the commit and `focus()`. (d) The timer finds nothing pending. This matches the order the round-3 test simulates | consistent with the Safari order; the deferred Safari row proves it |
| F8 | `plan-form-row.tsx:68` passes `keepFocus={isSaving && rowCount > 1}`. `Button` sets `disabled={keepFocus ? undefined : isDisabled}` (`components/ui/button/index.tsx:30`), so one row is natively `disabled` | met |
| `pnpm-lock.yaml` | Not code. The lock is `M` in the tree, and the diff holds only `@dnd-kit/*` | for the acceptance commit |

## AC coverage

| AC | Test | Passing |
| -- | ---- | ------- |
| AC-1 | `plan-form.spec.tsx`: names en/uk, `type`, description; one row `disabled`; `aria-disabled` while saving; round 3, one row natively disabled while saving (F8). `use-plan-reorder.spec.tsx`: drag end, release click ignored, later-task click, keydown clears. `plan-reorder.spec.ts`: `drop_at`, `leave` | yes |
| AC-2 | `plan-reorder.spec.ts` (step model); `use-plan-reorder.spec.tsx` (keys, Tab, Esc, blur, Ctrl/Meta/repeat Enter, deferred-leave `update`). `plan-form.spec.tsx`: user-event steps, one live line en/uk, focus kept; round 3, press on Confirm/Cancel/Remove holds rows and line (×3, plus ×3 after a drop), Safari second click drops, guards for a non-focusable spot and another handle | yes |
| AC-3 | `plan-form.spec.tsx` (one read in the new order, Confirm body, no read on pick-up/move/Esc/same place, Confirm mid-move); `use-plan-form.spec.tsx` (`reorder`) | yes |
| AC-4 | `plan-form.spec.tsx` (handle `td` first, row header second, five headers, no block/grid/flex, only Expected `hidden sm:table-cell`) | yes |

## Findings

Status of earlier findings (F1–F5 and F11 were blocking; all of them were resolved in v3 and stay resolved):

| # | Status | Evidence |
| - | ------ | -------- |
| F1–F5, F7, F9–F11 | resolved | Unchanged since v3 (lock diff `@dnd-kit/*` only, `startOrder` shared, types in `types.ts`, no wrapper `div`, ids from `usePlanForm`, `PlanReorderHandleProps`) |
| F8 | resolved | See the F8 row above. Spec → Components still says `keepFocus={isSaving}`, but the acceptance comment supersedes it. Spec → UI states ("One row: `disabled`") now holds |

Open findings (none blocking):

| # | Severity | Part | File:line | Finding | Fix |
| - | -------- | ---- | --------- | ------- | --- |
| F6 | non-blocking | Patterns §9 | `hooks/use-plan-form-row.ts:25-29` | The drag translate is written to `node.style.transform` in an effect. That meets the letter of §9 but not its intent. Plan → Decisions flagged it | Owner: accept and promote P2, or ask for another mechanism |
| F13 | non-blocking | Correctness | `use-plan-reorder.ts:98-107` | On a touch tap, the compatibility `mousedown`, the focus move and the `click` come after `pointerup`, in Chrome probably in a later task than the `setTimeout(0)`. `press` would then be null at the blur: the line clears and Confirm shifts up before the click, which is item (1) on touch. Not provable in jsdom. No deferred row covers it (the hold row is mouse only) | Owner: accept it, or add a deferred touch row to US-06-16-ops. If it reproduces, end the press on the `click` (document capture) with a timeout fallback |
| F14 | non-blocking | Correctness | `use-plan-reorder.ts:94-95` | `handlePress` tracks any button. A right-click that opens a context menu may never send `pointerup`; `press` then stays set, and keyboard leaves wait for the next `pointerup` | Track only `event.button === 0` |
| F15 | non-blocking | Correctness | `plan-reorder-line.tsx:26` | Remove on the picked row leaves `line.goalId` pointing at a removed Goal for one task, so the live region may read `Moving ""` once | Accept, or clear the line in `remove` |

## Promote

- **P1**: in `apps/web/docs/patterns/09a-interactive-elements.md`, find the `buttonVariants`
  sentence. After `` `destructive` (…US-04-08-web)`` insert: "or `grip` (a drag handle: `ghost`
  at rest with `text-muted-foreground`, `touch-none` and a grab cursor; muted surface and ring
  while `aria-pressed`; US-06-06-web)". No new index line.
- **P2** (only if the owner accepts F6): in `apps/web/docs/patterns/09-styles.md`, after "Not
  used: `style={{}}`…" insert: "Exception: a per-frame drag offset is written to its node by the
  hook that owns the drag (`node.style.transform`, one axis), never as a `style` prop.
  (US-06-06-web)"
- **Module map**, web `focus` row (status `delivered`): before "; later Weekly Focus parts"
  insert "; the plan form reorders rows by a `grip` handle per row (`usePlanReorder`,
  `planReorderStep`; `@dnd-kit/core` + `sortable` for pointer and touch only, its announcer
  silenced and portalled to `body`). Keyboard pick-up, arrows, drop and Esc are shown in one
  `role="status"` line under the table. Only a changing drop reorders `rows`, so the Expected key
  and the Confirm body follow (US-06-06-web)".

## For the human

- **Acceptance commit:** stage `pnpm-lock.yaml` together with `apps/web/package.json`. CI runs
  `pnpm install --frozen-lockfile`, so without the lock the install fails.
- Deferred to the epic's verification pass: 9 check(s), `tests.md` → Deferred manual checks.
  Items (1) and (2) of the acceptance comment are proven in a real browser only by its hold row
  and its Safari row.
- Decide F13 (touch tap on Confirm, Cancel or Remove while a row is picked up or the drop line
  shows) and F6 (inline transform, P2). F14 and F15 are small edge cases.
- A press outside the form (page navigation) is not tracked, so the line still clears on its
  `mousedown`. That is outside the comment's scope.
- The README Plan form amendment (spec → Open points, C1) is applied at acceptance. It is a design
  doc edit, not a pattern.
- The handle appears in every `PlanForm` (Edit, onboarding). Its Conflict state is US-06-07-web.
- No jsdom test covers the pointer path (`PointerSensor`, the row translate, `closestCenter`).
  Only the deferred rows prove it.
