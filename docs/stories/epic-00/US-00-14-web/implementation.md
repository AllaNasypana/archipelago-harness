---
artifact_type: implementation_report
story: US-00-14-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-30T10:10:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-14-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-14-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-14-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-14-web/plan.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-14-web/tests.md, version: 2 }
---

# US-00-14-web — Implementation

## Changes

Paths under `apps/web/src/`.

| File | Change | AC |
| --- | --- | --- |
| `lib/utils/is-hidden.ts` (new) | `isHidden(element)`: `hidden` or `display: none` on the element or an ancestor | AC-1, AC-2 |
| `lib/utils/adjacent-tabbable.ts` | `isTabbable` calls `isHidden`; same semantics | refactor |
| `lib/utils/next-form-field.ts` | stub replaced: candidates of the form, radio groups as one stop (checked, else first), skips disabled / readOnly / hidden / button-type inputs; `null` after the last | AC-1, AC-2 |
| `lib/utils/form-enter-keydown.ts` | stub replaced: steps 1 to 6 of spec "Components"; Ctrl/Cmd+Enter calls `requestSubmit()`; focus falls to the first submit button unless disabled | AC-1 to AC-4 |
| `features/projects/components/create-project-form.tsx`, `edit-project-form.tsx` | `onKeyDown={handleFormEnterKeyDown}` on `<form>`; actions row `className="form-actions"` (was `flex-col-reverse` set) | AC-1, 3, 4, 6 |
| `styles/components.css` | `.form-actions { @apply flex flex-col gap-3 sm:flex-row sm:justify-end }` in `@layer components` (REVIEW F1) | AC-6 |

Auth forms, `components/ui`, hooks, fields: untouched (`git status` clean there).

## Deviations from the plan

None.

## Green run

| Command | Result |
| --- | --- |
| `vitest run src/lib/utils src/features/projects src/features/auth` | exit 0, 139 files, 2377 passed (the 2 AC-6 class tests were red before `.form-actions`) |
| `pnpm --filter @archipelago/web test` (whole package) | exit 0, 279 files, 4163 passed |
| `pnpm --filter @archipelago/web lint` | exit 0, 0 errors, 2 warnings (existing) |
| `pnpm --filter @archipelago/web typecheck` | exit 0 |
| `prettier --check` on `styles`, `features/projects` | clean |
| grep `flex-col-reverse\|sm:justify-end` in `features/projects` | empty |
| `git diff --stat` on `features/auth`, `components/ui` | empty |

The 64 route-spec failures of the first round no longer occur in the whole-package run.

## Test repairs

None.

## Notes for review

- `nextFormField` falls back to the first stop after `from` in DOM order when `from` is not itself a candidate (a readOnly field). Not in a test; harmless.
- `Not implemented: navigation to another Document` jsdom messages appear in the run; they come from existing specs.
- No manual check planned (US-00-18-ops owns real-browser focus, IME).
