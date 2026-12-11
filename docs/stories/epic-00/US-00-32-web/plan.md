---
artifact_type: implementation_plan
story: US-00-32-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T17:10:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-32-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-32-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-32-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-32-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
---

# US-00-32-web — Plan

## Approach

A mechanical move, no new code. `git mv` every file of spec → Design → Move table into its folder,
then rewrite only import lines (spec → "Import rules after the move", "Lines that change"). The
guard `component-folders.spec.ts` gets three roots and a `providers` naming case; `theme.spec.ts`
gets its two literal paths. These two are the only tests whose text changes at TEST_FIRST, and both
fail before the move (flat `.tsx` found; `logo-mark/index.tsx` missing). Every other moved spec
keeps its cases and changes only import lines, so it moves with its file at IMPLEMENTATION. No
abstraction, no new file role, no `app/` change. Order: guard, `providers`, `features/i18n`,
`components/layout` (leaf folders first); typecheck after each area.

## Changes

Paths under `apps/web/src/`. `mv` = `git mv`. "+ spec" = `<n>.spec.tsx` → `<n>/index.spec.tsx`
with self-import `./<n>` → `./index`. Parts, hooks and helpers keep their names and their specs'
`./<file>` import. All rows carry AC-1; the AC column adds the others.

| #   | File                                                                                                                                                                                  | What and why                                                                                                                                                                                                | AC   |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| 1   | `components/component-folders.spec.ts` (TEST_FIRST)                                                                                                                                   | `GUARDED_ROOTS` += `components/layout`, `features/i18n/components`, `providers`; comment and `describe` title; one `providers/x.tsx` naming case (F3)                                                       | 2    |
| 2   | `styles/theme.spec.ts` (TEST_FIRST)                                                                                                                                                   | Lines 131, 146: `components/layout/logo-mark.tsx` → `…/logo-mark/index.tsx`; assertions unchanged                                                                                                           | 3    |
| 3   | `providers/query-provider.tsx` + spec                                                                                                                                                 | mv to `query-provider/`; keeps `QUERY_DEFAULTS`                                                                                                                                                             | 3, 4 |
| 4   | `providers/leave-guard-provider.tsx` + spec                                                                                                                                           | mv to `leave-guard-provider/`; `@/hooks/use-leave-guard-state` → `./use-leave-guard-state`; `./leave-guard-context` → `@/providers/leave-guard-context`; spec has no self-import                            | 3, 4 |
| 5   | `hooks/use-leave-guard-state.ts` + `.spec.tsx`                                                                                                                                        | mv into `leave-guard-provider/`; `@/lib/utils/history-sentinel`, `leave-listeners` → `./…`; other imports unchanged                                                                                         | 3    |
| 6   | `lib/utils/history-sentinel.ts`, `leave-listeners.ts` + `.spec.ts`                                                                                                                    | mv into `leave-guard-provider/` (C3)                                                                                                                                                                        | 3    |
| 7   | `providers/form-dialog-context.ts`, `leave-guard-context.ts`                                                                                                                          | untouched, flat                                                                                                                                                                                             | 4    |
| 8   | `features/i18n/components/i18n-provider.tsx`                                                                                                                                          | mv to `i18n-provider/index.tsx` (no spec); `../types` → `../../types`; keeps `I18nContext` (R9)                                                                                                             | 4    |
| 9   | `…/components/locale-menu.tsx` + spec                                                                                                                                                 | mv to `locale-menu/`; `../hooks/…` → `../../hooks/…`; spec: `../utils/*`, `../actions/set-locale-cookie` (import and `vi.mock`) → `../../…`; `./i18n-provider` → `../i18n-provider`                         | 3    |
| 10  | `…/components/locale-toggle.tsx` + spec                                                                                                                                               | as #9; spec also `../messages/en.json`, `../hooks/use-i18n`, both strings of `vi.mock('../utils/pending-locale-focus', …)` (path and `typeof import`) → `../../…`                                           | 3    |
| 11  | `components/layout/sidebar-nav.tsx` + spec; `nav-items.ts` + `.spec.ts`; `hooks/use-nav-items.ts`; `lib/utils/active-path.ts` + `.spec.ts`                                            | mv into `sidebar-nav/`; main `@/hooks/use-nav-items` → `./use-nav-items`; hook `./nav-items`, `./active-path`                                                                                               | 3, 4 |
| 12  | `layout/logo-mark.tsx` + spec; `brand-link.tsx` + spec                                                                                                                                | mv to `logo-mark/`, `brand-link/`; `brand-link` `./logo-mark` → `@/components/layout/logo-mark`                                                                                                             | 3, 4 |
| 13  | `layout/auth-frame.tsx` + spec                                                                                                                                                        | mv to `auth-frame/`                                                                                                                                                                                         | 3, 4 |
| 14  | `layout/auth-layout.tsx` + spec; `logo.tsx` + spec                                                                                                                                    | mv into `auth-layout/` (`logo` is a part, spec keeps `./logo`); main `./auth-frame` → `@/components/layout/auth-frame`; `logo` `./logo-mark` → alias                                                        | 3, 4 |
| 15  | `layout/app-shell.tsx` + spec; `app-header`, `app-sidebar`, `nav-drawer` + specs; `hooks/use-nav-drawer.ts`; `hooks/use-sidebar-collapse.ts` + `.spec.ts`; `lib/utils/run-quietly.ts` | mv into `app-shell/`; `app-header` `./brand-link` → alias (`./nav-drawer` stays); `app-sidebar`, `nav-drawer`: `@/hooks/use-*` → `./use-*`, `./sidebar-nav` → alias; `use-sidebar-collapse` `./run-quietly` | 3, 4 |
| 16  | `layout/profile-menu.tsx` + spec; `lib/utils/initials.ts` + `.spec.ts`                                                                                                                | mv into `profile-menu/`; `@/lib/utils/initials` → `./initials`                                                                                                                                              | 3, 4 |
| 17  | `layout/page-error-page.tsx` + spec; `hooks/use-page-retry.ts` + `.spec.ts`                                                                                                           | mv into `page-error-page/`; `./use-page-retry`                                                                                                                                                              | 3    |
| 18  | `layout/global-error-document.tsx` + spec; `hooks/use-url-locale.ts` + `.spec.ts`                                                                                                     | mv into `global-error-document/`; `./use-url-locale`; `@/components/layout/app-error-page` unchanged                                                                                                        | 3, 4 |
| 19  | `layout/app-error-page`, `app-error-boundary`, `access-denied-page`, `not-found-page` (+ specs)                                                                                       | mv each to its folder; imports already by alias; `@/lib/utils/reload-page` and its `vi.mock` unchanged (R5)                                                                                                 | 3, 4 |
| 20  | Moved files, grep pass                                                                                                                                                                | no `from './x'` whose target left the folder, no relative `vi.mock` naming an old path, no comment naming an old path, `'use client'` kept                                                                  | 3    |

Unchanged: `lib/utils/reload-page.ts`, `next-macrotask.ts`, `restore-focus.ts`, `cn.ts`, other
`src/hooks`, `features/i18n/index.ts`, `hooks/use-i18n.ts` (`../components/i18n-provider` resolves
the folder), `app/`, `features/auth/components/shell-profile-menu.tsx`, the four form specs,
`src/test/*`.

## Impact

- Callers outside the areas keep their import line byte for byte (spec AC-4 list). Outside the
  moved files only rows 1 and 2 change; `git diff --name-only -M` must show exactly that.
- Moved specs are not `update` rows: cases and expectations are kept, only import lines and relative
  `vi.mock` paths change (import-only; `implementation.md` lists them). They move at
  IMPLEMENTATION because `x/index.spec.tsx` importing `./index` cannot run before its main moves, so
  TEST_FIRST would fail for the wrong reason.
- A relative `vi.mock` must name the module the component imports (R8); `@/…` mock ids resolve to
  the same file through the folder index.
- Recursive scanners (`theme.spec.ts`, `intl-scan.spec.ts`, `server-entries.spec.ts`,
  `session-gating.spec.ts`) descend: no edit.
- No behaviour, string, class, markup change. Docs (patterns 05, 08, 09a, 13, `apps/web/AGENTS.md`,
  module map) are Promote items at HUMAN_ACCEPTANCE. Size exception: read `git diff -M --stat`.

## Patterns

| §   | Topic                                | How the plan follows it (Changes #)                                                                                            |
| --- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| 08  | Component folders (D-04-35/37/38/40) | main in `index.tsx`, spec `index.spec.tsx`, single-owner hooks and helpers beside the owner, parts flat, contexts flat: #3–#19 |
| 08  | `GUARDED_ROOTS` `src/`-relative      | three relative roots appended, no new mechanism: #1                                                                            |
| 08  | Layout imports only i18n index       | no feature import added; the deep `locale-toggle` import in four specs stays (R7): #9–#19                                      |
| 12  | Tests                                | specs beside code (ADR-001 D1); guard fixture on a temp root as in the file: #1; no DB, no new level                           |
| 05  | Context                              | `I18nContext` stays in `i18n-provider/index.tsx`; contexts stay flat: #7, #8                                                   |

## Migration

None: no Prisma, no BFF schema, no data.

## Decisions

- No library, Next.js API or file convention is introduced. `@/…/<name>` → `<name>/index.tsx` comes
  from `tsconfig.json` `paths` and Vitest `tsconfigPaths`; folders outside `app/` belong to the
  project (`apps/web/node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md`
  → "Store project files outside of `app`").
- Only rows 1 and 2 are written at TEST_FIRST; moved specs travel at IMPLEMENTATION (Impact).
- Spec-review F3: one extra `providers` naming case (the helper is root-independent). F1: Checks use
  `pnpm turbo run … --filter`, which runs all four scripts. F2 (README:34) is for HUMAN_ACCEPTANCE.
- No "every subfolder has `index.tsx`" check (undecided; spec Out of scope).

## AC → test matrix

| AC   | Level               | Test file                                                        | Cases                                                                                                                                                                       |
| ---- | ------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | unit (repository)   | `update` `components/component-folders.spec.ts`                  | `it.each` over five roots: no flat `.tsx` in `components/layout`, `features/i18n/components`, `providers` (fails before the move, lists files); flat `.ts` contexts allowed |
| AC-1 | typecheck, build    | `pnpm turbo run typecheck build --filter=@archipelago/web`       | every moved import resolves; `ls` per area: 13, 3, 2 folders (+ two `.ts` contexts in `providers`), contents as the Move table                                              |
| AC-2 | unit (fixture)      | `update` `components/component-folders.spec.ts`                  | existing: `a.tsx`/`a.spec.tsx` named, flat `.ts` + `x/index.tsx` pass, no descent; new: `providers/x.tsx` named relative to `src/`                                          |
| AC-3 | unit                | `update` `styles/theme.spec.ts`                                  | reads `logo-mark/index.tsx`; `toEqual` expects `'components/layout/logo-mark/index.tsx'`; assertions unchanged                                                              |
| AC-3 | unit, component     | every moved spec of the areas, `hooks/`, `lib/utils/` (existing) | same cases pass; mocks of `set-locale-cookie`, `pending-locale-focus`, `reload-page` hold; FR-045 menus, FR-050 guard, NFR-005 dialogs keep their assertions                |
| AC-3 | lint                | `pnpm turbo run lint --filter=@archipelago/web`                  | no new warning in a moved or changed file                                                                                                                                   |
| AC-4 | static (diff, grep) | `git diff -M --name-status`; grep of the three import forms      | no outside file in the diff but rows 1, 2; no outside file imports a moved part, hook or helper; typecheck and build prove resolution                                       |

Manual checks: none (no visible change; ADR-021 is Proposed).

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then
  `pnpm turbo run lint typecheck test build --filter=@archipelago/web`.
- `node scripts/pattern-check.mjs --width`; `pnpm exec prettier --check` on changed files.
- `git diff -M --stat` and `--name-only -M`: renames as renames; outside the moved set only rows 1, 2.
- `grep -rn "layout/logo-mark\.tsx" src` is empty; the three roots hold folders and the two
  `.ts` contexts only.
