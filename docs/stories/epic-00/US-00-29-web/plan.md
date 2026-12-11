---
artifact_type: implementation_plan
story: US-00-29-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T17:30:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-29-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-29-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-29-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-29-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
---

# US-00-29-web — Plan

## Approach

A mechanical move, no new code. `git mv` every file of spec → Design → Move table into its folder,
then rewrite only import lines and relative `vi.mock` ids (spec → "Import rules after the move").
The guard `component-folders.spec.ts` gets the root `features/auth/components`: the only test whose
text changes at TEST_FIRST, and it fails before the move (22 flat `.tsx` listed by path). Every
moved spec keeps its cases and changes only import lines, so it moves at IMPLEMENTATION (an
`index.spec.tsx` importing `./index` cannot run before its main moves). No abstraction, no new
file role, no `app/` change. Order: leaf folders first (parts, `new-tab-link`,
`password-checklist`, `shell-profile-menu`, `google-sign-in*`, `sign-in-form`), then the importers
(`session-recovery`, `shell-profile`, `register-form`, `reset-password`), then the rest;
`pnpm --filter @archipelago/web typecheck` after each batch.

## Changes

Paths under `apps/web/src/`. `mv` = `git mv`. "Main" `<n>.tsx` → `<n>/index.tsx`; "+ spec"
`<n>.spec.tsx` → `<n>/index.spec.tsx` with self-import `./<n>` → `./index`. Parts keep their
names, their spec (if any) and their `./<part>` import text. `R` = role-folder rewrite: every
`../hooks|utils|requests|types|constants` import, `vi.mock` id and `typeof import` string →
`../../…`. All rows carry AC-1; the AC column adds the others.

| #   | File (under `features/auth/components/` unless stated)                                       | What and why                                                                                                       | AC   |
| --- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ---- |
| 1   | `components/component-folders.spec.ts` (TEST_FIRST)                                          | `GUARDED_ROOTS` += `'features/auth/components'`; root comment; `describe` title += `US-00-29-web`; no new fixture | 2, 3 |
| 2   | `new-tab-link.tsx`                                                                           | mv to `new-tab-link/index.tsx` (no spec); no import changes                                                        | 3, 4 |
| 3   | `password-checklist.tsx` + spec                                                              | main + spec; R                                                                                                     | 3, 4 |
| 4   | `shell-profile-menu.tsx` + spec                                                              | main + spec; R (spec `vi.mock('../requests/post-sign-out')`)                                                       | 3, 4 |
| 5   | `google-sign-in.tsx` + spec; parts `google-button`, `google-consent`, `or-divider`           | main + spec into `google-sign-in/`; parts flat; `google-consent` `./new-tab-link` → `../new-tab-link`; spec `../register-form`, `../sign-in-form`; R | 3, 4 |
| 6   | `google-sign-in-alert.tsx` + spec                                                            | main + spec; spec `../sign-in-form`; R                                                                             | 3, 4 |
| 7   | `sign-in-form.tsx` + spec                                                                    | main + spec; R                                                                                                     | 3, 4 |
| 8   | `session-recovery.tsx` + spec                                                                | main + spec; `./google-sign-in`, `./google-sign-in-alert`, `./sign-in-form` → `../<folder>`; R                     | 3, 4 |
| 9   | `shell-profile.tsx` + spec                                                                   | main + spec; `./shell-profile-menu` → `../shell-profile-menu` (file and spec); R (spec `vi.mock('../utils/require-account')`) | 3, 4 |
| 10  | `register-form.tsx` + spec; parts `registration-incomplete`, `terms-consent`                 | main + spec into `register-form/`; main `./password-checklist` → `../password-checklist`; `terms-consent` `./new-tab-link` → `../new-tab-link`; R | 3, 4 |
| 11  | `reset-password.tsx` + spec; part `reset-password-form`                                      | main + spec into `reset-password/`; part `./password-checklist` → `../password-checklist`; R                       | 3, 4 |
| 12  | `forgot-password.tsx` + spec; parts `check-inbox`, `forgot-password-form`                    | main + spec into `forgot-password/`; R                                                                             | 3, 4 |
| 13  | `account-email-gate.tsx` + spec; parts `account-email` + spec, `resend-verification` + spec | into `account-email-gate/`; spec `vi.mock('./account-email')` text unchanged; `vi.mock('../utils/require-account')` → `../../`; R | 3, 4 |
| 14  | `unverified-banner-gate.tsx` + spec; part `unverified-banner` + spec                        | into `unverified-banner-gate/`; spec `vi.mock('./unverified-banner')` unchanged; R incl. `typeof import` strings   | 3, 4 |
| 15  | `verify-email-gate.tsx` + spec; part `verify-email` + spec                                   | into `verify-email-gate/`; spec `vi.mock('./verify-email')` unchanged; R                                           | 3, 4 |
| 16  | `session-gate`, `account-email-fallback`, `verify-email-fallback`, `login-notice`, `welcome-feature` (+ specs) | each main + spec into its folder; R only                                                                           | 3, 4 |
| 17  | `signed-out-listener.tsx`                                                                    | mv to `signed-out-listener/index.tsx` (no spec); R                                                                 | 3, 4 |
| 18  | Moved files, grep pass                                                                       | no `from './x'` whose target left the folder, no relative `vi.mock` or comment naming an old path, `'use client'` kept in the 23 files | 3    |

Unchanged: `features/auth/index.ts`, `server.ts`, `hooks/`, `utils/`, `requests/`, `schemas/`,
`actions/`, `types.ts`, `constants.ts`, `lib/auth`, `app/` (incl. its 8 deep-import specs),
`features/goals` and `features/projects` specs (`shell-profile-menu` deep import/mocks), scanners.

## Impact

- Outside the moved set only row 1 changes: `git diff --name-only -M 3bd01bc` shows 54 renames
  into the 20 folders plus the guard spec. Callers outside keep import and `vi.mock` text byte
  for byte (AC-4): every target is a top-level folder.
- Moved specs are not `update` rows: cases and expectations are kept, only import lines and
  relative mock ids change (import-only; `implementation.md` lists them).
- A relative `vi.mock` must name the module the component imports: `./account-email`,
  `./unverified-banner`, `./verify-email` stay valid (part in the same folder); `../utils/…`,
  `../requests/…` become `../../…` (also `typeof import('…')` strings, if relative).
- `session-gating.spec.ts` walks `features/auth` recursively: descends into folders, no edit.
  Files `session-gate`, `account-email-gate`, `shell-profile-menu`, `signed-out-listener` change
  only import lines; no session, cookie or token logic moves (C1).
- Spec-review F1 (no listing assertion): accepted as in US-00-27-web and US-04-22-web; AC-1 proven
  by guard + typecheck + build + `ls` and `git diff -M --stat`. No new test, no new check.
- No behaviour, string, class, markup change; no docs edit (R8). Size exception: read the diff
  with rename detection.

## Patterns

| §   | Topic                                | How the plan follows it (Changes #)                                                                                              |
| --- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| 08  | Component folders (D-04-35, D-04-40) | main in `index.tsx`, spec `index.spec.tsx`, single-owner parts flat, two-owner components top level, no nesting: #2–#17          |
| 08  | Feature roles (D-04-39)              | `hooks/`, `utils/`, `requests/` stay in the feature; components reach them as `../../<role>`; `index.ts`/`server.ts` untouched: all |
| 08  | `GUARDED_ROOTS` `src/`-relative      | one relative root appended, no new mechanism: #1                                                                                 |
| 12  | Tests                                | specs beside code (ADR-001 D1); guard fixture on a temp root as in the file; no DB, no new level: #1                             |

## Migration

None: no Prisma, no BFF schema, no data.

## Decisions

- No library, Next.js API or file convention is introduced. `@/…/<name>` → `<name>/index.tsx` comes
  from `tsconfig.json` `paths` (`moduleResolution: "bundler"`) and Vitest tsconfig paths; folders
  outside `app/` belong to the project
  (`apps/web/node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md` →
  "Store project files outside of `app`").
- Only row 1 is written at TEST_FIRST; moved specs travel at IMPLEMENTATION (Impact).
- Spec spells `shell-profile.spec` importing `../shell-profile-menu`: row 9 keeps it as the spec
  says (graph at 3bd01bc).
- No "every subfolder has `index.tsx`" check (spec-review F1 accepted).

## AC → test matrix

| AC   | Level               | Test file                                                      | Cases                                                                                                                                                        |
| ---- | ------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC-1 | unit (repository)   | `update` `components/component-folders.spec.ts`                | `it.each` over six roots: no flat `.tsx` in `features/auth/components` (fails before the move, lists `features/auth/components/<file>`)                      |
| AC-1 | typecheck, build    | `pnpm turbo run typecheck build --filter=@archipelago/web`     | every moved import resolves; `ls` shows exactly the 20 folders and contents of the Move table; 54 renames in `git diff -M --stat`                            |
| AC-2 | unit (fixture)      | `update` `components/component-folders.spec.ts`                | existing fixtures: feature-root file named relative to `src/`, `a.tsx`/`a.spec.tsx` named, flat `.ts` and `x/index.tsx` pass, no descent; real root passes   |
| AC-3 | unit, component     | the 22 moved specs (existing, import-only change)              | same cases pass: sign-in, register, forgot/reset password forms (FR-051 Enter submits), shell-profile menu (FR-045), Google sign-in, gates, session pages    |
| AC-3 | lint, build         | `pnpm turbo run lint typecheck test build --filter=@archipelago/web` | no new warning in a moved or changed file                                                                                                              |
| AC-4 | static (diff, grep) | `git diff -M --name-status 3bd01bc`; grep of import forms      | no file outside the moved set but row 1 in the diff; `grep -rn "features/auth/components/[a-z-]*/" src` outside the folders is empty; typecheck proves resolution |

Manual checks: none (no visible change, C2; ADR-021 is Proposed).

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then
  `pnpm turbo run lint typecheck test build --filter=@archipelago/web`.
- `node scripts/pattern-check.mjs --width`; `pnpm exec prettier --check` on changed files.
- `git diff -M --stat` and `--name-only -M`: renames as renames; outside the moved set only row 1.
- `ls src/features/auth/components` lists 20 directories and no file.
