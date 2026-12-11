---
artifact_type: implementation_report
story: US-00-30-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T18:00:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-30-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-30-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-30-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-30-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-30-web/tests.md, version: 1 }
---

# US-00-30-web — Implementation

## Changes

| File | Change | AC |
| ---- | ------ | -- |
| 14 mains in `features/projects/components/` | `git mv <n>.tsx <n>/index.tsx` (14 folders) | AC-1 |
| 12 parts (`edit-project`, `edit-project-form`, `project-details`, `project-edit-link`, `project-goals-gate`, `project-goals-section`, `project-goals-empty`, `project-state-actions`, `archive-project-dialog`, `project-list-empty`, `project-list-error`, `project-table`) | `git mv` flat into the owner folder, names kept (spec → Move table) | AC-1 |
| Moved components | Import paths only: `../hooks\|utils\|types` → `../../…`; cross-folder `./project-fields`, `./project-load-error`, `./project-table-fallback`, `./project-table-frame` → `../<name>` | AC-3 |
| `features/projects/index.ts`, `server.ts` | Unchanged; `./components/<name>` resolves to `<name>/index.tsx` | AC-4 |
| `components/component-folders.spec.ts` | Guard extension was done in TEST_FIRST; now green on the real tree | AC-2 |

`git diff -M --stat HEAD -- apps/web/src`: 52 files (51 renames + the guard); no file outside
`components/` changed except the guard; no flat file in the root; no sub-folder in a component folder.

## Deviations from the plan

None.

## Green run

- `pnpm --filter @archipelago/web prisma:generate` → exit 0.
- `pnpm turbo run lint typecheck test build --filter=@archipelago/web` → exit 0, 6 tasks
  successful; test: 560 files passed, 9816 tests passed, 0 failed.
- `node scripts/pattern-check.mjs --width` → clean after rewrapping 3 doc-comment lines (`edit-project-gate`, `project-state-actions`, `project-list-create-action`; words unchanged); lint typecheck test re-run green.

## Test repairs

None. (TEST_FIRST already rewrote the spec paths; no spec changed here.)

## Notes for review

- Lint: the only warning in a moved file is the `_project` unused var in
  `edit-project-gate/edit-project.spec.tsx`, existing and listed in `tests.md`.
- `node scripts/pattern-check.mjs` prints §8 and §9 lines for the moved files (for example
  `ProjectFields`, `ProjectList` "declares only its component"; repeated class sets in
  `project-table`, `project-table-frame`, `project-table-fallback`). A rename counts as
  an added line, but the code is byte-identical to 9337cdd: a move story must not change
  component code (spec → Out of scope). Left as is under the "existing code not touched" rule.
- Promote at HUMAN_ACCEPTANCE: stale path `09a-interactive-elements.md:50` →
  `features/projects/components/project-list/project-table.tsx` (spec → Open points).
