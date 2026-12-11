---
artifact_type: implementation_report
story: US-00-27-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T14:50:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-27-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-27-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/tests.md, version: 1 }
---

# US-00-27-web — Implementation

Paths under `apps/web/`. No Next.js API used (spec → Route).

## Changes

| File | Change | AC |
| --- | --- | --- |
| `src/components/ui/<n>.tsx` (34) | `git mv` to `<n>/index.tsx` (34 folders incl. `date-picker`, `select`) | AC-1 |
| `src/components/ui/<n>.spec.tsx` | `git mv` to `<n>/index.spec.tsx`; `date-picker-caption.spec.tsx`, `select-search.spec.tsx` keep names | AC-1, 3 |
| 5 `date-picker-*.tsx` parts, 2 `select-*.tsx` parts | moved into `date-picker/`, `select/`, names kept | AC-1 |
| 11 hook/helper files + 9 specs from `hooks/`, `lib/utils/` | moved into owner folder per spec Move table | AC-1, 4 |
| all moved files | import lines only, per spec Import rules (script, then typecheck) | AC-3, 4 |
| `components/ui/date-picker/use-date-picker.spec.tsx` | comment path now `components/ui/date-picker/index.spec.tsx` | AC-3 |
| `button-variants.ts`, `field-surface.ts`, `popover-surface.ts`, `field-label-id.ts`, `toast-pause-context.ts` | untouched, flat | AC-1 |
| `components/component-folders.spec.ts`, `styles/theme.spec.ts`, DatePicker guard | written by TEST_FIRST; guard spec moved to `date-picker/index.spec.tsx` unchanged | AC-2, 3 |

## Deviations from the plan

None. Count note: 34 mains = 41 non-spec `.tsx` minus 7 parts; the spec's with/without-spec lists omit `page-state-block` (it has a spec), the Move totals still hold.

## Green run

| Command | Result |
| --- | --- |
| `pnpm --filter @archipelago/web prisma:generate` | exit 0 |
| `pnpm typecheck` (apps/web) | exit 0 |
| `pnpm test` | exit 0; 558 files, 9735 tests passed, 0 failed |
| `pnpm lint` | exit 0, 3 warnings, none new (below) |
| `pnpm build` | exit 0 |
| `pnpm format:check` (root) | exit 0 |
| `node scripts/pattern-check.mjs` | 3 lines (below) |

AC-1 evidence (manual row): `git diff -M --name-status 50121c0 -- apps/web` = 89 `R`, 1 `A` (`component-folders.spec.ts`), 1 `M` (`theme.spec.ts`); no non-`R` entry otherwise. `ls src/components/ui` = 34 folders + 5 flat `.ts` (`button-variants`, `field-label-id`, `field-surface`, `popover-surface`, `toast-pause-context`).

AC-4 evidence (manual row): every `R` source is in `components/ui` or is one of the moved hook/helper files; no file under `app/`, `features/`, `components/layout` changed; `vi.mock('@/components/ui/error-toast')` text unchanged; remaining `vi.mock` calls are `next/*` only.

## Test repairs

None.

## Notes for review

- Lint warnings are in unchanged content: `ui/priority-field/index.tsx:37` (jsx-a11y, moved line), `edit-goal.spec.tsx:41`, `edit-project.spec.tsx:36` (not touched).
- `pattern-check` prints §8 for `dropdown-menu/index.tsx:14` (`useMenuState`) and `error-toast/index.tsx:70,77` (`showErrorToast`, `dismissErrorToast`): pre-existing lines that appear as added only because the file is renamed; the story forbids code changes beyond imports (spec Out of scope).
- Stale doc references to `components/ui/<file>.tsx` and `hooks/use-*` paths remain until HUMAN_ACCEPTANCE (spec Promote; C4); not edited.
- Moves staged in the index by `git mv` (and `git add -N` for the diff); no commit made.
