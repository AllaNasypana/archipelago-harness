---
artifact_type: implementation_plan
story: US-00-33-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-12T08:00:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-33-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-33-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-33-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-33-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
---

# US-00-33-web — Plan

## Approach

A pure move (spec → Move table): four `git mv` renames, then one mechanical import-line rewrite
of the 39 importers (spec → Import rewrites), then one new guard `it`. No file content changes,
so Git shows renames and no test expectation changes. The guard assertion is the only new test
code (AC-3); it fails before the move (four extra flat files) and passes after. Tailwind keeps
finding the class strings because `src/styles` is under the same scanned `src/` root (spec →
Verification), proved by a CSS probe after the build. Simplest way: no re-export, no alias, no
config change.

## Changes

All paths under `apps/web/src/`. Order: guard test first (TEST_FIRST), then moves, then imports.

| #   | File (create / modify)                                                                      | What and why                                                                                                                                                                                                                                                                                                                                                                    | AC      |
| --- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| 1   | `components/component-folders.spec.ts` (modify)                                             | Add one `it` in the existing `describe` (spec → Tests): flat files of `components/ui` (`readdirSync`, files only, `.`-prefixed ignored, sorted) `toEqual(['toast-pause-context.ts'])`. Title carries `US-00-33-web` and `AC-3`; add `AC-3` to the describe title list. Reuse `srcRoot`; no new helper unless the filter would repeat `flatComponentFiles` (it differs: any ext) | AC-3    |
| 2   | `components/ui/button-variants.ts` → `styles/button-variants.ts` (`git mv`)                 | `buttonVariants` (`cva`), content unchanged, stays directive-free                                                                                                                                                                                                                                                                                                               | AC-1    |
| 3   | `components/ui/field-surface.ts` → `styles/field-surface.ts` (`git mv`)                     | `fieldSurface`, unchanged                                                                                                                                                                                                                                                                                                                                                       | AC-1    |
| 4   | `components/ui/popover-surface.ts` → `styles/popover-surface.ts` (`git mv`)                 | `popoverSurface`, `popoverItem`, unchanged                                                                                                                                                                                                                                                                                                                                      | AC-1    |
| 5   | `components/ui/field-label-id.ts` → `lib/utils/field-label-id.ts` (`git mv`)                | `fieldLabelId`, unchanged                                                                                                                                                                                                                                                                                                                                                       | AC-2    |
| 6   | 24 importers of `button-variants` (modify; list in spec → Import rewrites)                  | `@/components/ui/button-variants` → `@/styles/button-variants`; import line only                                                                                                                                                                                                                                                                                                | AC-1, 4 |
| 7   | 8 importers of `field-surface` (modify)                                                     | `@/components/ui/field-surface` → `@/styles/field-surface`                                                                                                                                                                                                                                                                                                                      | AC-1, 4 |
| 8   | 3 importers of `popover-surface`: `date-picker/index.tsx`, `dropdown-menu`, `select` (mod.) | `@/components/ui/popover-surface` → `@/styles/popover-surface`                                                                                                                                                                                                                                                                                                                  | AC-1, 4 |
| 9   | 4 importers of `field-label-id` (modify)                                                    | `@/components/ui/field-label-id` → `@/lib/utils/field-label-id`; includes `features/contributions/.../contribution-filter-bar.tsx`                                                                                                                                                                                                                                              | AC-2, 4 |

Rows 6–9 are done with one scripted replace per target over `apps/web/src` (e.g. `grep -rlE` piped
to `sed -i ''`), then `pnpm exec prettier --write` on the changed files only: shorter paths can
change import wrapping or sort order. `toast-pause-context.ts` and its 3 importers are untouched.

## Impact

- Existing code: 39 import lines in 36-odd files; no export, value or behavior changes. Server
  Components keep using `buttonVariants` (no `'use client'` anywhere in the moved files).
- Existing tests: none changes an expectation, so no `update` row. Specs that import a moved
  file (`button/index.spec`, `input`, `select`, `textarea`, `field` specs; `goals`, `projects`,
  `contributions` component specs) change the import line only, which is setup, done by the
  implementor with the importers (rows 6–9).
- Scanners: `styles/theme.spec.ts` (`sourceFiles`, recursive) now also reads the three new `.ts`
  files in `styles/`; none contains `accent-bright`, so its list holds. `server-entries.spec.ts`
  and the DatePicker `FILES` guard need no change (spec → Tests).
- Rule files naming the old paths (patterns 08, 09, 09a, 10a, `apps/web/AGENTS.md`) are not edited
  here; promoted at HUMAN_ACCEPTANCE (spec → Open points).
- Spec-review notes: F2 answered in Checks (scan base); F3 kept as option (a), no spec for
  `field-label-id.ts`; F4 the guard ignores dotfiles (spec Tests row), no tracked dotfile exists.

## Patterns

| §   | Topic                | How the plan follows it (Changes #)                                                                                                                                                                |
| --- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 08  | File roles           | `field-label-id.ts` is a `util` in `lib/utils` (pure function); the three class-string files go to `styles/` as `.ts` next to the CSS; only the toast context stays flat in `components/ui`: #2–#5 |
| 09  | Styles               | No new class set or token; the moved strings keep their single home, now `styles/`. The CSS files are untouched; `buttonVariants` stays directive-free for `ButtonLink` on the server: #2–#4       |
| 09a | Interactive elements | Button row unchanged in behavior; only the path of `buttonVariants` changes (promoted later): #2, #6                                                                                               |
| 10a | Form primitives      | `fieldSurface` stays the one shared field class; only its path changes: #3, #7                                                                                                                     |
| 12  | Tests                | The one new test is a repository guard in the existing `component-folders.spec.ts`, story ID and AC in the title, no new file, no mock; no existing expectation edited: #1                         |

## Migration

None (no Prisma, no `bff` change).

## Decisions

- No library, no Next.js API or file convention. `src/styles` and `src/lib/utils` are project
  folders outside `app/`
  (`apps/web/node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md` →
  "Store project files outside of `app`"); the `@/*` alias in `tsconfig.json` resolves both new
  paths, no config change.
- `git mv` (not copy and delete) so Git shows renames (`git diff -M --stat`).
- No re-export at an old path (story AC-3).

## AC → test matrix

| AC   | Test level              | Test file / check                                                                                                     | Cases (incl. boundaries)                                                                                                                                                                           |
| ---- | ----------------------- | --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | repository check        | `git diff -M --stat` + grep (Checks)                                                                                  | three files at `styles/` as renames (100% similarity); old-path grep finds nothing; `typecheck` fails on any missed import                                                                         |
| AC-2 | repository check        | `git diff -M --stat` + grep (Checks)                                                                                  | `lib/utils/field-label-id.ts` rename, 100%; old-path grep finds nothing                                                                                                                            |
| AC-3 | unit (repository guard) | `apps/web/src/components/component-folders.spec.ts`                                                                   | flat files of `components/ui` equal `['toast-pause-context.ts']` (fails before the move naming the four files; dotfiles ignored; subfolders not descended); existing 8-root `.tsx` cases unchanged |
| AC-4 | existing suite + build  | all existing web specs (unchanged expectations); `pnpm turbo run lint typecheck test build --filter=@archipelago/web` | every existing test passes as before; no new lint warning in changed files; built CSS contains `size-6`, `placeholder:text-muted-foreground`, `shadow-md` (Checks)                                 |

## Checks

Run from the repository root unless stated, in this order:

1. `pnpm --filter @archipelago/web prisma:generate`
2. `pnpm turbo run lint typecheck test build --filter=@archipelago/web` (read the lint warnings for
   the changed files, not only the exit code).
3. `grep -rnE "components/ui/(button-variants|field-surface|popover-surface|field-label-id)" apps/web/src`
   returns nothing; `ls apps/web/src/components/ui | grep -E '\.[a-z]+$'` lists only
   `toast-pause-context.ts`.
4. `git diff -M --stat` shows the four renames at 100% similarity.
5. Tailwind probe, cwd `apps/web` (the scan base: `docs/design/mockups/_shared/mockup.js` holds all
   three classes, so a scan from the repo root would be vacuous; spec-review F2): after the build,
   `for c in 'size-6' 'placeholder\\:text-muted-foreground' 'shadow-md'; do grep -rlF "$c" .next/static --include='*.css' >/dev/null && echo "ok $c" || echo "MISSING $c"; done`
   (CSS escapes `:` as `\:`, so adjust the second pattern to what the emitted file holds). Record
   the three results in `implementation.md`.
6. `node scripts/pattern-check.mjs --width` and `pnpm exec prettier --check` on changed files.
