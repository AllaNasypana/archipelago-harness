---
artifact_type: implementation_plan
story: US-00-31-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T18:04:21Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-31-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-31-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-31-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-31-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
---

# US-00-31-web — Plan

## Approach

A pure move: `git mv` each of the 76 files of `features/goals/components` into the folder the spec
gives it (Design → Folder map): main → `<n>/index.tsx`, main spec → `<n>/index.spec.tsx`, part and
part spec keep their names inside the owner folder. Then rewrite only `import` / `export … from`
lines and `vi.mock` targets, as spec → Import rules after the move lists them. The guard
`component-folders.spec.ts` gains the root (AC-2): the one red test before the move, and green
proof on the real tree after. `features/goals/index.ts` and `server.ts` stay untouched, because
`./components/<name>` resolves to `<name>/index.tsx`. No code, markup or expectation changes, so no
abstraction is added.

Order for the implementor: (1) `git mv` all files, (2) rewrite paths, (3)
`pnpm --filter @archipelago/web prisma:generate`, then `typecheck`, `lint`, `test`, `build` until
clean, (4) `git diff -M --stat` shows 76 renames plus the guard edit.

## Changes

Paths under `apps/web/src/features/goals/components/` unless stated. File lists per folder and
rewrites per file are in spec → Design → Folder map and Import rules; not repeated here.
R/H/U/T = role-folder rewrite `../hooks|utils|types|constants` → `../../…`; X = cross-folder
`./x` → `../x` (spec table "Cross-folder rewrites").

| #   | File (create / modify)                                                                                                                                                                                             | What and why                                                                                                                                                                                                                                                                 | AC         |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1   | `src/components/component-folders.spec.ts` (modify)                                                                                                                                                                | Append `'features/goals/components'` to `GUARDED_ROOTS`; add it to the comment's list (lines ≤ 100); add `US-00-31-web` to the `describe` title. First red test.                                                                                                             | AC-2       |
| 2   | Leaf folders with a main only: `create-goal-fallback/`, `edit-goal-fallback/`, `goal-details-fallback/`, `goal-filter-fallback/`, `goal-not-found/`, `goal-status-badge/`, `goal-table-frame/`, `goal-load-error/` | Move main (+ `index.spec.tsx`; `goal-table-frame` has none); spec self-import `./<name>` → `./index`; R where a file imports a role folder.                                                                                                                                  | AC-1, AC-3 |
| 3   | `goal-fields/` (`index.tsx`, `index.spec.tsx`, part `goal-project-text` + spec)                                                                                                                                    | Move; main/spec R; spec `./index`.                                                                                                                                                                                                                                           | AC-1, AC-3 |
| 4   | `goal-filter-bar/`, `goal-filter-gate/`, `goal-list-create-action/`                                                                                                                                                | Move main + spec; R in imports and `vi.mock`; `goal-filter-gate` main and spec X `../goal-filter-bar` (import + `vi.mock`).                                                                                                                                                  | AC-1, AC-3 |
| 5   | `create-goal-form/`, `create-goal-gate/` (+ parts `create-goal-load-error`, `create-goal-no-projects` + specs)                                                                                                     | Move; `create-goal-form` X `../goal-fields`; `create-goal-gate` main and spec X `../create-goal-form` (import + `vi.mock`); R in gate spec `vi.mock`; parts keep `./`.                                                                                                       | AC-1, AC-3 |
| 6   | `edit-goal-gate/` (`index.tsx`, `index.spec.tsx`, parts `edit-goal`, `edit-goal-form` + specs)                                                                                                                     | Move; main and spec X `../goal-load-error` (import + `vi.mock`); `edit-goal-form` X `../goal-fields`; R throughout; parts' `./` mocks stay.                                                                                                                                  | AC-1, AC-3 |
| 7   | `goal-details-gate/` (`index.tsx`, `index.spec.tsx`, 8 parts + specs per Folder map)                                                                                                                               | Move; main and spec X `../goal-load-error`; `goal-details` X `../goal-status-badge`; R in `goal-state-actions`, dialogs etc.; Contributions slot prop untouched (D-04-29).                                                                                                   | AC-1, AC-3 |
| 8   | `goal-list-empty-gate/` (main, spec, 4 parts + specs, `goal-clear-no-goals-yet.spec.tsx`)                                                                                                                          | Move; main and spec X `../goal-list-error`; `goal-clear-no-goals-yet.spec.tsx` X `../goal-filter-bar` (`./goal-list-empty-focus` stays); R incl. `vi.mock` of gate and `goal-list-empty-when`.                                                                               | AC-1, AC-3 |
| 9   | `goal-list-error/`, `goal-table/`, `goal-table-fallback/`, `goal-list/`                                                                                                                                            | Move main + spec; `goal-list-error` R only; `goal-table` X `../goal-status-badge`, `../goal-table-frame`; `goal-table-fallback` X `../goal-table-frame`; `goal-list` X `../goal-list-error`, `../goal-table`, `../goal-table-fallback`; R and `vi.mock` in `goal-list` spec. | AC-1, AC-3 |
| 10  | `features/goals/index.ts`, `server.ts`, `app/[locale]/(protected)/goals/(list)/page.spec.tsx` (no change)                                                                                                          | Verified unchanged: `./components/<name>` and `@/features/goals/components/goal-filter-bar` resolve to the folder; the 31 outside callers keep their imports.                                                                                                                | AC-4       |

## Impact

- Every file under `features/goals/components` changes path; review with `git diff -M --stat`
  (justified size exception, story Notes). Besides row 1 no file outside `components/` changes.
- Existing specs keep every expectation; only import and `vi.mock` paths change (AC-3). A
  `vi.mock` path moves with its import, or the mock silently stops applying: grep each moved
  spec for `vi.mock(` and compare with its imports.
- No spec, scanner or config names a Goals component by literal path (`theme.spec.ts`,
  `intl-scan.spec.ts` descend recursively; Vitest `include` is `src/**/*.spec.{ts,tsx}`).
- Stale paths in `docs/runbooks/keyboard-verification.md` are not edited: Promote item at
  HUMAN_ACCEPTANCE (spec → Open points).
- Spec-review F2 (no direct check of the exact Folder map): owner's choice kept; AC-1 evidence is
  the guard, typecheck, build, the spec count and the listing check under Checks. F3 (packet says
  37 callers, code has 31): the plan uses the spec's rule-based AC-4.

## Patterns

| §   | Topic                                             | How the plan follows it (Changes #)                                                                                                            |
| --- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 08  | File roles, component folders (D-04-35, -39, -40) | One folder per component, parts flat, no sub-folder, hooks/utils stay in the feature's role folders, `index.ts` the only public entry: #2–#10. |
| 08  | Shared component gets its own folder              | `goal-fields`, `goal-load-error`, `goal-status-badge`, `goal-table-frame`, `goal-filter-bar` top-level (several importer folders): #2–#4.      |
| 12  | Tests (ADR-001 specs beside the code)             | Specs move with their component; part specs keep names; guard extended: #1–#9.                                                                 |
| 09  | Styles / interactive elements                     | No class set added or changed; no markup change: all rows.                                                                                     |

Searched for repetition: no new class set, type, helper or file role; no import past a feature's
`index.ts` outside the area except the one deep spec import kept by AC-4.

## Migration

None (no Prisma, no BFF schema).

## Decisions

- No library or pattern is introduced. No Next.js API or file convention is used; imports
  resolving to `<name>/index.tsx` come from `apps/web/tsconfig.json` (`moduleResolution:
"bundler"`) and Vitest `tsconfigPaths`; Next.js leaves folders outside `app/` to the project
  (`apps/web/node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md` →
  "Store project files outside of `app`").
- Use `git mv` (or a script that does), not copy and delete, so rename detection works.
- TEST_FIRST moves the 38 spec files, rewrites their paths (expectations unchanged) and edits the
  guard; IMPLEMENTATION moves the 38 components and may not change any expectation. Until the
  components move, the moved specs fail on "cannot resolve", the right reason.
- Listing check (spec Open points): a command in Checks, not a new test file.

## AC → test matrix

| AC   | Test level | Test file                                                                        | Cases                                                                                                                                                                               |
| ---- | ---------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-2 | unit       | update `apps/web/src/components/component-folders.spec.ts`                       | `it.each` adds root `features/goals/components` (red now: 38 flat files named `features/goals/components/<file>`; green after); existing fixture cases prove naming and non-descent |
| AC-1 | unit       | `apps/web/src/components/component-folders.spec.ts` (same case) + Checks listing | no flat `.tsx`; 21 folders, no sub-folder, 38 specs found in their folders (`pnpm --filter @archipelago/web test` spec count, `git diff -M --stat`: 76 renames)                     |
| AC-3 | component  | the 38 moved `*.spec.tsx` under `features/goals/components/**`                   | all existing cases pass with unchanged expectations; path-only edits; no new lint warning; `typecheck`, `build` pass                                                                |
| AC-4 | static     | `features/goals/index.ts`, `server.ts`, `goals/(list)/page.spec.tsx`             | `git diff --stat -- apps/web/src` lists only the 76 renames and the guard; `typecheck` and `build` resolve each export                                                              |

## Checks

- `pnpm --filter @archipelago/web prisma:generate` then
  `pnpm turbo run lint typecheck test build --filter=@archipelago/web`; read lint warnings of the
  changed files.
- `git diff -M --stat` → 76 renames (38 components, 38 specs), nothing added or deleted besides
  the guard edit; `git diff -- apps/web/src/features/goals/index.ts
apps/web/src/features/goals/server.ts` is empty; same for every file outside
  `features/goals/components` except the guard.
- `find apps/web/src/features/goals/components -maxdepth 1 -type f` prints nothing;
  `find … -mindepth 2 -type d` prints nothing; `find … -maxdepth 1 -type d` shows the 21 folders
  of the Folder map; `find … -name 'index.tsx'` counts 21.
- `grep -rn "vi.mock('\.\./\(utils\|hooks\|types\|constants\)"` under the components finds none.
- `node scripts/pattern-check.mjs --width` clean for the guard comment.
