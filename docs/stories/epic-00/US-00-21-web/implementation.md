---
artifact_type: implementation_report
story: US-00-21-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-06T23:05:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-21-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-21-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-21-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-21-web/plan.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-21-web/tests.md, version: 2 }
feedback:
  - { at: 2026-12-06, from: IMPLEMENTATION, key: STALE_INPUT }
---

# US-00-21-web — Implementation

## Changes

| File | Change | AC |
|---|---|---|
| `apps/web/src/lib/utils/select-enter-keydown.ts` | `openSelectOnEnter(event: KeyboardEvent<HTMLSelectElement>): void` replaces the stub: ignores non-Enter, IME (`isComposing`, keyCode 229) and Ctrl/Cmd+Enter; otherwise `preventDefault()`; a repeated Enter stops there; `showPicker()` is feature-detected and wrapped in `try/catch`; no `stopPropagation`. | AC-1, AC-2, AC-4 |
| `apps/web/src/components/ui/select.tsx` | `'use client'`; `onKeyDown` destructured; `handleKeyDown` runs the caller's handler, then `openSelectOnEnter`; set after `{...props}`. No class, prop or string change. | AC-1, AC-2, AC-3, AC-4 |

Callers (`goal-fields.tsx`, `goal-filter-bar.tsx`, `handleFormEnterKeyDown`) are unchanged.
Safari (C4, D-03-40) needs no branch: `showPicker()` is called, the list may stay closed, the
Enter stays prevented.

## Deviations from the plan

None. Spec F4 (skip when the caller prevented) stays dropped, as plan Decisions say.

## Green run

| Command | Result |
|---|---|
| `pnpm --filter @archipelago/web test` | exit 0, 389 files, 6696 passed, 0 failed |
| `pnpm --filter @archipelago/web typecheck` | exit 0 |
| `pnpm --filter @archipelago/web lint` | exit 0, 0 errors, 3 warnings in files this story does not touch (`priority-field.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx`) |
| `pnpm exec prettier --check` on the 2 changed source files | clean |
| `grep -rln showPicker apps/web/src` outside specs | only `select-enter-keydown.ts` |

The five story spec files match the SHA-256 hashes in `tests.md` (unchanged since TEST_FIRST).
`pnpm build` not run: no boundary error is expected, every `Select` caller is already a Client
Component (plan Impact).

## Test repairs

None.

## Notes for review

- Manual check (tests.md, Chrome / Firefox / Safari): not performed here, no real browser
  available; stays `not met`. The owner's 2026-12-06 check (opens in Chrome and Firefox, closed
  in Safari, no submit anywhere) is not instrumented evidence. Non-blocking: jsdom rows pass.
- Open point (plan Decisions, spec F3): no guard for an Enter sent to an already open list;
  Chrome sends it to the popup, Firefox unproven. Manual step 2 decides.
- Pattern self-check: no `useCallback`/`useMemo`, no new class or type outside the component,
  helper in `lib/utils/` with its spec, no import past a feature `index.ts`, no string added.
