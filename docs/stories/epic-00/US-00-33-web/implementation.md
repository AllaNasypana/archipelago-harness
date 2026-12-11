---
artifact_type: implementation_report
story: US-00-33-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-12T10:00:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-33-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-33-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-33-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-33-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-33-web/tests.md, version: 1 }
---

# US-00-33-web — Implementation

## Changes

All paths under `apps/web/src/`.

| File                                                                              | Change                                                            | AC         |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ---------- |
| `components/ui/{button-variants,field-surface,popover-surface}.ts` → `styles/`    | `git mv`, content unchanged                                       | AC-1       |
| `components/ui/field-label-id.ts` → `lib/utils/field-label-id.ts`                 | `git mv`, content unchanged                                       | AC-2       |
| 36 importers (code and specs; `components/ui`, `components/layout`, `features/*`) | import path only: `@/styles/<name>`, `@/lib/utils/field-label-id` | AC-1, 2, 4 |
| `components/component-folders.spec.ts`                                            | new guard written by TEST_FIRST, unchanged by me                  | AC-3       |

`toast-pause-context.ts` and its importers untouched. No re-export at an old path.

## Deviations from the plan

None. Rewrites done with `sed` per target, then `prettier --write` on the changed files only
(no wrapping change resulted).

## Green run

| Command                                                                                                    | Result                                                               |
| ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `pnpm --filter @archipelago/web prisma:generate`                                                           | exit 0                                                               |
| `pnpm turbo run lint typecheck test build --filter=@archipelago/web`                                       | exit 0; 6 tasks successful; 560 files, 9818 tests passed             |
| `grep -rnE "components/ui/(button-variants\|field-surface\|popover-surface\|field-label-id)" apps/web/src` | no output                                                            |
| `ls apps/web/src/components/ui` filtered to files                                                          | only `toast-pause-context.ts`                                        |
| `git diff -M --stat`                                                                                       | four renames (`git mv`, content untouched)                           |
| `node scripts/pattern-check.mjs --width` and `node scripts/pattern-check.mjs`                              | nothing found; 0 lines to rewrap or justify                          |
| Tailwind probe (cwd `apps/web`, built `.next/static/**/*.css`)                                             | ok `size-6`; ok `placeholder\:text-muted-foreground`; ok `shadow-md` |

Lint: 3 warnings, all in files this story does not change (`priority-field/index.tsx`,
`edit-goal.spec.tsx`, `edit-project.spec.tsx`); none new from the diff.

## Test repairs

None.

## Notes for review

- The component-folders guard passes (red before the move named the four files).
- The probe used `find ... | xargs grep -lF` because `grep` here is `ugrep` and rejected
  `--include` without a match path.
- Rule-file promotion (patterns 08, 09, 09a, 10a, `apps/web/AGENTS.md`) is left to
  HUMAN_ACCEPTANCE per spec Open points.
