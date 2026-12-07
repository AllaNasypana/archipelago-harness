---
artifact_type: implementation_report
story: US-00-15-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-30T14:30:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-15-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-15-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-15-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-15-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-15-web/tests.md, version: 1 }
---

# US-00-15-web — Implementation

Paths are under `apps/web/src/features/projects/components/`.

## Changes

| File                      | Change                                                                                                                      | AC                 |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| `project-table-frame.tsx` | `<table>` gets `aria-labelledby={PROJECT_TITLE_ID}` (import from `../constants`); the loading fallback inherits it          | AC-1, AC-2         |
| `project-table.tsx`       | Name cell `td` -> `th scope="row"`, classes `px-4 py-3 text-left font-normal`; content unchanged; other cells stay `td`      | AC-1, AC-3         |
| dialog sources            | Not changed: the Radix focus trap, `aria-hidden` and focus pull-back tests passed on entry (AC-7), as in `tests.md` Green on entry | AC-4, AC-5, AC-7 |

No new file, string, dependency, api or BFF change. No Next.js API used, so no Next doc cited.

## Deviations from the plan

None.

## Green run

| Command                                      | Exit | Result                                 |
| -------------------------------------------- | ---- | -------------------------------------- |
| `pnpm --filter @archipelago/web lint`        | 0    | 0 errors, 2 warnings (existing code)   |
| `pnpm --filter @archipelago/web typecheck`   | 0    | clean                                  |
| `pnpm --filter @archipelago/web test`        | 0    | 279 files, 4180 passed, 0 failed       |

- The 13 tests red in `tests.md` now pass.
- `prettier --write` on the two source files: unchanged.
- `grep "getAllByRole('cell')"` in `features/projects`: the remaining reads are Priority/Goals/Actions cells (`cell[1]`, `td` checks), no name-cell read. Line 361 clicks `cell[0]`, which is now Priority, inside the "no row clickable" test.
- `git diff --stat`: no change in `confirm-dialog.tsx`, `archive-project-dialog.tsx` or `unsaved-changes-dialog.tsx`.
- Not run: `pnpm format:check` (whole repo), `pnpm build`.

## Test repairs

None.

## Notes for review

- The two lint warnings are in `priority-field.tsx` (not touched).
- The row header's accessible text includes the Archived badge and, below `sm`, the Goals line (spec Open points); tests name rows by the link.
- jsdom does not prove Safari's table rendering or real browser keyboard use: US-00-18-ops (spec Out of scope).
- Promotion into `09a-interactive-elements.md` happens at `HUMAN_ACCEPTANCE` (spec Promotion).
