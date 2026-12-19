---
artifact_type: implementation_report
story: US-00-36-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-19T22:24:28Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-36-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-36-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-36-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-36-web/tests.md, version: 1 }
---

# US-00-36-web — Implementation

## Changes

Paths under `apps/web/src/`.

| File | Change | AC |
| ---- | ------ | -- |
| providers/query-provider/index.tsx | `QUERY_DEFAULTS.mutations = { networkMode: 'always' }`; doc comment names reads (D-03-42) and mutations (D-06-26) | AC-1..AC-4 |
| features/projects/hooks/use-project-state.ts | `run`: after the failure state is set, `unexpected` and offline returns before `pending` / `startRefresh` | AC-4 |
| features/goals/hooks/use-goal-state.ts | `run`: `unexpected` and offline: `setBusyAction(null)`, return before `pending` / `startRefresh` | AC-4 |
| features/contributions/hooks/use-restore-contribution-state.ts | `run`: `unexpected` and offline: toast `errors.unexpected`, `clearCall()`, no refresh | AC-4 |
| features/goals/hooks/use-update-progress-form.ts | `onSettled`: `reread('settle')` for `unexpected` only while `navigator.onLine`; `field_errors` unchanged | AC-1, AC-2 |

No stubs existed. Online behaviour is unchanged (AC-5); the `navigator` reads sit in handlers
(pattern 13), inline, no helper (spec).

## Deviations from the plan

None.

## Green run

- `pnpm turbo run lint typecheck test --filter=@archipelago/web`: exit 0, 5 tasks successful; test: 665 files, 12334 passed, 0 failed. Lint printed no warning.
- `node scripts/pattern-check.mjs --gate`: nothing found.
- Prettier run on the five changed files.

## Test repairs

None.

## Notes for review

- Deferred manual checks of `tests.md` are left untouched.
- Pre-existing, out of scope (spec Open points): the `usePageReread` focus re-read offline.
- Promotions at HUMAN_ACCEPTANCE: 05-context QueryProvider line, 13-browser-navigation.
