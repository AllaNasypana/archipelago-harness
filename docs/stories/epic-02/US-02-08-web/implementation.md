---
artifact_type: implementation_report
story: US-02-08-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-28T18:30:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-02/US-02-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-08-web/context.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-08-web/spec.md, version: 4 }
  - { path: docs/stories/epic-02/US-02-08-web/plan.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-08-web/tests.md, version: 1 }
---

# US-02-08-web — Implementation

## Changes

Paths under `apps/web/src/`.

| File | Change | AC |
|---|---|---|
| `lib/utils/leave-listeners.ts` | `attachLeaveListeners` replaced by `attachUnloadConfirm()` and `attachBackListener(onBack)` (stubs filled) | 2, 5 |
| `providers/leave-guard-context.ts`, `test/fake-leave-guard.tsx` | `dropSentinel` on `LeaveGuard` / fake (already added by TEST_FIRST) | 5 |
| `hooks/use-leave-guard-state.ts` | `heldRef` mirror via `holdRequest`; `disarm()` closes a held request (focus kept); `popSentinel()` shared pending pop; `leave()` = `disarm()` + `popSentinel()`; `dropSentinel()` (acts as Stay, detaches Back only, keeps `beforeunload`); `activate()` attaches each missing remover; Discard drops its exit when another `disarm`/`leave`/`arm` bumped `version` while it waits | 1, 2, 4, 5 |
| `features/projects/hooks/use-edit-project-form.ts` | `useWatch` on three fields, raw `hasChanges`, `useUnsavedChangesGuard(hasChanges, () => {})`; `leaveFor` async with `await leave()`; `handleCancel` (stub filled); `stale` → `isSentinelDown`, `await dropSentinel()`, visibility check, `onStale()`; re-arm layout effect on `[isStale, hasChanges]` | 1, 3, 4, 5 |
| `features/projects/components/edit-project-form.tsx` | Cancel `onClick` runs `handleCancel` unless `isModifiedClick`; `href` kept | 3 |

## Deviations from the plan

None. No Next.js API added (`router.replace` as before); no new string, route, BFF or api change.

## Green run

| Command | Result |
|---|---|
| `pnpm exec vitest run` (apps/web), 3 runs | exit 0, 274 files, 4010 passed, 0 failed (stable) |
| `pnpm --filter @archipelago/web lint` | exit 0, 0 errors, 2 warnings (existing `priority-field.tsx`, `jsx-a11y`; untouched) |
| `pnpm --filter @archipelago/web typecheck` | exit 0 |
| `pnpm --filter @archipelago/web test` | exit 0, 274 files, 4010 passed |
| `pnpm format:check` | exit 0 |

Grep: no `attachLeaveListeners` left. Manual checks (AC-2, 3, 5) in `tests.md` need a real browser: not performed, stay `not met` for `HUMAN_ACCEPTANCE`. `prisma:generate` not rerun (no Prisma change; typecheck green).

## Test repairs

All technical; no expectation, call count or case set changed.

| File | What changed | Why technical |
|---|---|---|
| `features/projects/hooks/use-edit-project-form.spec.tsx` ("a form hidden during the pop runs no onStale") | Submit started in a sync `act`, then hide, then release the pop inside an async `act` (pattern of the neighbouring "resolves while hidden" test) instead of one outer async `act` held open across the `rerender` | Setup: inside an open outer `act` the nested `rerender` is not flushed, so the Activity hide (cleanup, `isVisible=false`) could never run before the release; the assertion (`onStale` not called) is unchanged |
| `features/projects/components/edit-project-form.spec.tsx` (back link / sidebar / logo / toggle) | Final value check queries the textbox with `hidden: true` | Selector: the open modal sets `aria-hidden` on the form, so the role query cannot see it; expected value unchanged |
| same file, `renderPage` | `<Toaster />` added to the tree | Setup: the archived-Save test asserts a toast text but this tree rendered no Toaster |
| `features/projects/components/edit-project.spec.tsx` ("stale_write with the dialog open") | Final click finds the back link by `reloaded.name` | Accessible name: after the reload the link label is the reloaded Project name, not "Health Plan" |
| same file, 3 existing "changed elsewhere" cases (first value check, "keeps the banner...", "keeps the list return target...") | A `waitFor` on the reloaded Name value (before the Save click or around the value check) | Missing await: `onStale` now runs after the sentinel pop (a real jsdom `history.back`, one macrotask, outside the click's act), so the banner can commit one task before the transitioned project; asserted values unchanged |

## Notes for review

- Test repair 1 and 5 trace to the same spec decision (`onStale` only after the pop, spec "stale"); in a browser the gap is one `popstate` task.
- `leave()`'s 500 ms fallback and Refresh-vs-Back are unchanged (plan Impact).
- For `HUMAN_ACCEPTANCE` per plan: F10 (Discard per exit kind), F13 (record F9 as D-02-26), F14 (Cancel replace, promotion to web-patterns §8).
