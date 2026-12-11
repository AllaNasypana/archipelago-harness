---
artifact_type: implementation_plan
story: US-00-30-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T17:50:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-30-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-30-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-30-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-30-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
---

# US-00-30-web — Plan

## Approach

A pure move: `git mv` each of the 51 files of `features/projects/components` into the folder the
spec's Move table gives it (main → `<n>/index.tsx`, main spec → `<n>/index.spec.tsx`, part and its
spec keep their names inside the owner folder), then rewrite only the import and `vi.mock` paths
of spec → Import rewrites. The guard `component-folders.spec.ts` gains the root (AC-2), which is
the one red test before the move and proves AC-1 on the real tree. `features/projects/index.ts`
and `server.ts` stay untouched: `./components/<name>` resolves to the folder (`moduleResolution:
"bundler"`). No code, markup or expectation changes, so no new abstraction.

Order for the implementor: (1) `git mv` all files, (2) rewrite paths per the spec list, (3) run
`pnpm --filter @archipelago/web prisma:generate`, then `typecheck`, `lint`, `test`, `build`
until clean, (4) `git diff -M --stat` shows 51 renames plus the guard edit.

## Changes

Paths under `apps/web/src/features/projects/components/` unless stated. The exact file list per
folder, the rewrite per file and the counts (14 mains + 12 parts, 13 + 12 specs) are in spec →
Design → Move table and Import rewrites; they are not repeated here.

| #   | File (create / modify)                                                                                                                                                                                                  | What and why                                                                                                                                                                                                                  | AC            |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| 1   | `src/components/component-folders.spec.ts` (modify)                                                                                                                                                                     | Append `'features/projects/components'` to `GUARDED_ROOTS`; add it to the comment's list (lines ≤ 100); add `US-00-30-web` to the `describe` title. First red test.                                                           | AC-2          |
| 2   | Folders with no parts and no external hook/util import: `edit-project-fallback/`, `project-details-fallback/`, `project-not-found/`, `project-status-filter-fallback/`, `project-load-error/`, `project-table-frame/`    | Move main (+ `index.spec.tsx`; `project-table-frame` has none); spec self-import `./<name>` → `./index`. `project-table-frame` is the leaf imported by `project-table` and `project-table-fallback`.                           | AC-1, AC-3    |
| 3   | `project-fields/`, `create-project-form/`, `project-table-fallback/`                                                                                                                                                    | Move main + spec; `project-fields`: T → `../../types`; `create-project-form`: H and `../project-fields`; `project-table-fallback`: `../project-table-frame`; specs `./index`.                                                 | AC-1, AC-3    |
| 4   | `project-list-create-action/`, `project-status-filter/`                                                                                                                                                                 | Move main + spec; H `../../hooks/…` in import and `vi.mock` of both files; spec `./index`.                                                                                                                                   | AC-1, AC-3    |
| 5   | `project-list/` (`index.tsx`, `index.spec.tsx`, parts `project-list-empty`, `project-list-error`, `project-table` + specs)                                                                                              | Move; main: H, `../project-table-fallback`; spec: H (import + `vi.mock`), T, `./index`; `project-list-empty`, `project-table` and spec: T; `project-table`: `../project-table-frame`.                                         | AC-1, AC-3    |
| 6   | `edit-project-gate/` (`index.tsx`, `index.spec.tsx`, parts `edit-project`, `edit-project-form` + specs)                                                                                                                 | Move; main: U, `../project-load-error`; spec: U (import + `vi.mock`), `./index`, `../project-load-error` (import + `vi.mock`); `edit-project` + spec: T; `edit-project-form`: H, `../project-fields`. Parts' `./` mocks stay. | AC-1, AC-3    |
| 7   | `project-details-gate/` (`index.tsx`, `index.spec.tsx`, parts `project-details`, `project-edit-link`, `project-goals-gate`, `project-goals-section`, `project-goals-empty`, `project-state-actions`, `archive-project-dialog` + specs) | Move; main: U, `../project-load-error`; spec: U (import + `vi.mock`), `./index`, `../project-load-error`; `project-goals-empty`, `project-goals-section`: U `create-goal-href`; `project-state-actions`: H. `./` imports stay. | AC-1, AC-3    |
| 8   | `features/projects/index.ts`, `server.ts` (no change)                                                                                                                                                                   | Verified unchanged: each `./components/<name>` export now resolves to `<name>/index.tsx`.                                                                                                                                     | AC-4          |

H/U/T = `../hooks|utils|types` → `../../hooks|utils|types`, as in the spec.

## Impact

- Every file under `features/projects/components` changes path; Git shows renames, review with
  `git diff -M --stat` (justified size exception, story Notes). No file outside `components/`
  changes except row 1; callers (`app/[locale]/(protected)/projects/**`, `app/api/projects/**`)
  import through `index.ts` / `server.ts` and stay as they are.
- Existing specs keep every expectation; only import and `vi.mock` paths change (AC-3). A
  `vi.mock` path moves with its import, or the mock stops applying and a test fails silently
  against the real module.
- Stale doc path `09a-interactive-elements.md:50` is not edited: Promote item at
  HUMAN_ACCEPTANCE (spec → Open points). Spec-review F1 (no direct check that each folder has
  `index.tsx`) stays an owner choice, as in US-00-27-web; here AC-1 is evidenced by the guard,
  typecheck, build and the spec count.
- No other test, config or scanner has a literal path into this root (`theme.spec.ts`,
  `intl-scan.spec.ts` descend recursively; Vitest `include` is `src/**/*.spec.{ts,tsx}`).

## Patterns

| §   | Topic                                                 | How the plan follows it (Changes #)                                                                                                                                  |
| --- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 08  | File roles, component folders (D-04-35, -39, -40)     | One folder per component, parts flat, no sub-folder, hooks/utils stay in the feature's role folders, `index.ts` the only public entry: #2–#8.                       |
| 08  | Shared component gets its own folder                  | `project-fields`, `project-load-error`, `project-table-frame` top-level (two importer folders each): #2, #3.                                                         |
| 12  | Tests (ADR-001 specs beside the code)                 | Specs move with their component; part specs keep names (`project-state-actions.spec.tsx` named in 12-tests stays true): #2–#7. Guard extended: #1.                   |
| 09  | Styles / interactive elements                         | No class set added or changed; no markup change: all rows.                                                                                                           |

Searched for repetition: no new class set, type, helper or file role is created; no import past a
feature's `index.ts` exists outside the area.

## Migration

None (no Prisma, no BFF schema).

## Decisions

- No library or pattern is introduced. No Next.js API or file convention is used; `@/…` and
  relative imports resolving to `<name>/index.tsx` come from `apps/web/tsconfig.json`
  (`moduleResolution: "bundler"`) and Vitest `tsconfigPaths`; Next.js leaves folders outside
  `app/` to the project (`apps/web/node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md`
  → "Store project files outside of `app`").
- Use `git mv` (or a script that does) rather than copy and delete, so rename detection works.
- TEST_FIRST moves the 25 spec files and rewrites their paths (expectations unchanged) and edits
  the guard; IMPLEMENTATION moves the 26 components and may not change any expectation. Until the
  components move, the moved specs fail on "cannot resolve", the right reason.

## AC → test matrix

| AC   | Test level | Test file                                                                    | Cases                                                                                                                                                                                                  |
| ---- | ---------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-2 | unit       | update `apps/web/src/components/component-folders.spec.ts`                   | `it.each` adds root `features/projects/components` (red now: 26 flat files named as `features/projects/components/<file>`; green after); existing fixture cases prove the naming and non-descent       |
| AC-1 | unit       | `apps/web/src/components/component-folders.spec.ts` (same case)              | no flat `.tsx`; tree (14 folders, no file, no sub-folder) and 25 specs found under the folders: checked by `git diff -M --stat` (51 renames) and `pnpm --filter @archipelago/web test` spec count     |
| AC-3 | component  | the 25 moved `*.spec.tsx` under `features/projects/components/**`            | all existing cases pass with unchanged expectations; path-only edits (Import rewrites); no new lint warning; `typecheck`, `build` pass                                                               |
| AC-4 | static     | `features/projects/index.ts`, `server.ts`; `git diff --stat -- apps/web/src` | both files and every file outside `components/` unchanged except the guard; `typecheck` and `build` resolve each export                                                                              |

## Checks

- `pnpm --filter @archipelago/web prisma:generate` then
  `pnpm turbo run lint typecheck test build --filter=@archipelago/web`; read lint warnings for
  the changed files.
- `git diff -M --stat` → 51 renames (26 components, 25 specs), 0 files added or deleted besides
  the guard edit; `git diff -- apps/web/src/features/projects/index.ts apps/web/src/features/projects/server.ts` is empty.
- `find apps/web/src/features/projects/components -maxdepth 1 -type f` prints nothing;
  `find … -mindepth 2 -type d` prints nothing.
- `node scripts/pattern-check.mjs --width` clean for the guard comment.
