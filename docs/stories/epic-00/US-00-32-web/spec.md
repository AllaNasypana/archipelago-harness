---
artifact_type: specification
story: US-00-32-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T16:59:50Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-00/US-00-32-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-32-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-32-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
risk: normal
---

# US-00-32-web — Give each layout, i18n and provider component its own folder

## Summary

Every component of `apps/web/src/components/layout`, `src/features/i18n/components` and
`src/providers` moves into its own kebab-case folder (main in `index.tsx`, its spec in
`index.spec.tsx`), with its parts flat beside it (D-04-40 shape) and the `src/hooks` /
`src/lib/utils` files only it uses. The two provider contexts stay flat. The folder guard of
US-00-27-web gains the three roots. Nothing visible changes; callers keep their import paths.

## Acceptance criteria

- **AC-1** Given the three areas after the move, then `components/layout` has exactly the 13
  folders, `features/i18n/components` the 3 and `src/providers` the 2 of Design → Move table, each
  with the main in `index.tsx` and its spec (where one exists) in `index.spec.tsx`; parts,
  single-owner hooks and helpers and their specs sit beside it under their current names;
  `form-dialog-context.ts` and `leave-guard-context.ts` stay flat in `src/providers` with paths
  unchanged; no file of the areas is left flat except those two. _(D-04-35, D-04-37, D-04-38,
  D-04-40, C2, C3)_
- **AC-2** Given a `.tsx` file (component or spec) placed directly in `src/components/layout`,
  `src/features/i18n/components` or `src/providers`, then `src/components/component-folders.spec.ts`
  fails and its message names that file; the real three roots pass (flat `.ts` contexts allowed).
  _(D-04-35, D-04-38, context R1)_
- **AC-3** Given the app shell, header, sidebar, navigation drawer, auth layout, the error and
  not-found pages, the language toggle and menu, the TanStack Query provider and the leave guard
  provider, then nothing visible changes: every existing test passes with the expectations it
  had, changed only in import paths and in the two literal paths of `styles/theme.spec.ts`
  (assertions unchanged); `pnpm --filter @archipelago/web lint typecheck test build` pass with no
  new warning. _(D-04-35, D-04-38, NFR-005, C1)_
- **AC-4** Given a caller outside the three areas and the moved files, then its import line is
  byte-for-byte the same as before (`@/components/layout/<name>`, `@/features/i18n` and
  `./components/<name>` in `features/i18n/index.ts`, `../components/i18n-provider` in
  `features/i18n/hooks`, `@/providers/<name>`); no file outside imports a moved part, hook or
  helper. _(D-04-35, D-04-38, context R7)_

## Out of scope

- Splitting `I18nContext` out of `i18n-provider` (R9); fixing the deep import
  `@/features/i18n/components/locale-toggle` in four feature specs (R7); anything in
  `features/i18n/hooks`, `utils`, `actions`, `messages` (D-04-39) — clarification Out of scope.
- Shared files that stay (R5): `lib/utils/reload-page.ts`, `next-macrotask.ts`, `restore-focus.ts`,
  `cn.ts`; every other `src/hooks` file (e.g. `use-leave-guard`, `use-unsaved-changes-guard`).
- `features/auth`, `projects`, `goals` component folders (US-00-29/30/31-web, D-04-36 item 1).
- Any change to component code beyond import lines; renaming files; any doc edit (pattern 05, 08,
  09, 09a, 13, `apps/web/AGENTS.md`, `apps/web/README.md`, module map): Promote at
  HUMAN_ACCEPTANCE (Open points).
- A check "every subfolder has `index.tsx`": not decided (US-00-27-web Open points).

## Design — web

### Route

None: no `app/` file changes. `@/<path>/<name>` resolving to `<name>/index.tsx` comes from
`apps/web/tsconfig.json` `paths` and Vitest `tsconfigPaths`, not from Next.js; folders outside
`app/` belong to the project
(`apps/web/node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md` →
"Store project files outside of `app`").

### Move table

All paths under `apps/web/src/`; `git mv` so Git shows renames. `M` = main `<n>.tsx` →
`<n>/index.tsx`, `S` = its spec `<n>.spec.tsx` → `<n>/index.spec.tsx`.

**`components/layout/` — 13 folders (C2, R2):**

- M + S each: `access-denied-page`, `app-error-boundary`, `app-error-page`, `app-shell`,
  `auth-frame`, `auth-layout`, `brand-link`, `global-error-document`, `logo-mark`,
  `not-found-page`, `page-error-page`, `profile-menu`, `sidebar-nav`; extra files below.
- `app-shell/`: parts `app-header.tsx`, `app-sidebar.tsx`, `nav-drawer.tsx`, each with its
  `.spec.tsx` (from `components/layout/`); `use-nav-drawer.ts` (from `hooks/`, no spec);
  `use-sidebar-collapse.ts` + `.spec.ts` (from `hooks/`); `run-quietly.ts` (from `lib/utils/`, no
  spec).
- `auth-layout/`: part `logo.tsx` + `.spec.tsx`.
- `sidebar-nav/`: `nav-items.ts` + `.spec.ts` (from `components/layout/`); `use-nav-items.ts`
  (from `hooks/`, no spec); `active-path.ts` + `.spec.ts` (from `lib/utils/`).
- `page-error-page/`: `use-page-retry.ts` + `.spec.ts` (from `hooks/`).
- `global-error-document/`: `use-url-locale.ts` + `.spec.ts` (from `hooks/`).
- `profile-menu/`: `initials.ts` + `.spec.ts` (from `lib/utils/`).

Why each folder: an importer outside the area or in two folders (R2; e.g. `logo-mark` ←
`logo`, `brand-link`, `app-error-page`, `app/global-not-found.tsx`; `sidebar-nav` ←
`app-sidebar`, `nav-drawer`, four feature specs). Parts have one importer inside one folder (R3).

**`features/i18n/components/` — 3 folders:** `i18n-provider/` (M, no spec; keeps
`I18nContext`, R9), `locale-menu/` (M + S), `locale-toggle/` (M + S).

**`providers/` — 2 folders (D-04-38):** `query-provider/` (M + S; keeps `QUERY_DEFAULTS`),
`leave-guard-provider/` (M + S) with `use-leave-guard-state.ts` + `.spec.tsx` (from `hooks/`),
`history-sentinel.ts` + `.spec.ts`, `leave-listeners.ts` + `.spec.ts` (from `lib/utils/`, C3).
Stay flat: `form-dialog-context.ts`, `leave-guard-context.ts` (R6).

Totals: layout 18 files + 18 specs; i18n 3 + 2; providers 2 + 2; from `hooks/` 6 files (4
specs); from `lib/utils/` 5 files (4 specs).

### Import rules after the move

| Importer → target                                | Form                                                  |
| ------------------------------------------------ | ----------------------------------------------------- |
| Any file → file in the same folder               | `./<file>`                                            |
| Spec → its own folder's main                     | `./index`                                             |
| Layout or provider file → another folder or flat | `@/components/layout/<name>`, `@/providers/<name>`    |
| i18n component file → another component folder   | `../<folder>` (US-04-22-web precedent in a feature)   |
| i18n component file → `actions/hooks/utils/…`    | `../../<role>/<file>`                                 |
| Moved hook or helper → a file that stays         | `@/hooks/<name>`, `@/lib/utils/<name>`, `@/providers` |
| Anything outside the areas                       | unchanged (AC-4)                                      |

Lines that change (grep at `f3db4d6`):

- `app-shell/app-header.tsx`: `./brand-link` → `@/components/layout/brand-link`; `./nav-drawer`
  stays.
- `app-shell/app-sidebar.tsx`: `@/hooks/use-sidebar-collapse` → `./use-sidebar-collapse`;
  `./sidebar-nav` → `@/components/layout/sidebar-nav`.
- `app-shell/nav-drawer.tsx`: `@/hooks/use-nav-drawer` → `./use-nav-drawer`; `./sidebar-nav` →
  `@/components/layout/sidebar-nav`.
- `app-shell/use-sidebar-collapse.ts`: `@/lib/utils/run-quietly` → `./run-quietly`.
- `auth-layout/index.tsx`: `./auth-frame` → `@/components/layout/auth-frame`; `./logo` stays.
- `auth-layout/logo.tsx`, `brand-link/index.tsx`: `./logo-mark` → `@/components/layout/logo-mark`.
- `sidebar-nav/index.tsx`: `@/hooks/use-nav-items` → `./use-nav-items`.
- `sidebar-nav/use-nav-items.ts`: `@/components/layout/nav-items` → `./nav-items`;
  `@/lib/utils/active-path` → `./active-path`.
- `page-error-page/index.tsx`: `@/hooks/use-page-retry` → `./use-page-retry`.
- `global-error-document/index.tsx`: `@/hooks/use-url-locale` → `./use-url-locale`.
- `profile-menu/index.tsx`: `@/lib/utils/initials` → `./initials`.
- `leave-guard-provider/index.tsx`: `@/hooks/use-leave-guard-state` → `./use-leave-guard-state`;
  `./leave-guard-context` → `@/providers/leave-guard-context`.
- `leave-guard-provider/use-leave-guard-state.ts`: `@/lib/utils/history-sentinel` →
  `./history-sentinel`, `@/lib/utils/leave-listeners` → `./leave-listeners`;
  `@/lib/utils/next-macrotask`, `@/lib/utils/restore-focus`, `@/providers/leave-guard-context`
  stay.
- `i18n-provider/index.tsx`: `../types` → `../../types`.
- `locale-menu/index.tsx`, `locale-toggle/index.tsx`: `../hooks/…` → `../../hooks/…`.
- `locale-menu/index.spec.tsx`: `../utils/messages`, `../actions/set-locale-cookie`,
  `../utils/pending-locale-focus` and `vi.mock('../actions/set-locale-cookie')` → `../../…`;
  `./i18n-provider` → `../i18n-provider`; `./locale-menu` → `./index`.
- `locale-toggle/index.spec.tsx`: `../messages/en.json`, `../actions/…`, `../hooks/use-i18n`,
  `../utils/pending-locale-focus` → `../../…`, including both strings of
  `vi.mock('../utils/pending-locale-focus', …)` (the path and `typeof import('…')`) and
  `vi.mock('../actions/set-locale-cookie')`; `./i18n-provider` → `../i18n-provider`;
  `./locale-toggle` → `./index`.
- Spec self-imports `./<n>` → `./index` for the 13 layout mains and `query-provider`;
  `leave-guard-provider.spec.tsx` has none (renders through `renderWithI18n`). Parts' and moved
  hooks'/helpers' specs keep `./<file>`.
- Unchanged and still resolving: `app-error-boundary` and `global-error-document` →
  `@/components/layout/app-error-page`; `app-error-page` → `auth-frame`, `logo-mark` by alias;
  `vi.mock('@/lib/utils/reload-page')` in `app-error-boundary` spec; every `@/features/i18n`
  import in the areas.

AC-4 callers (unchanged lines): `app/` layouts, pages, `error.tsx`, `forbidden.tsx`,
`global-error.tsx`, `global-not-found.tsx` and their specs; `features/auth/components/shell-profile-menu.tsx`;
four form specs of `projects`/`goals` (`brand-link`, `sidebar-nav`, deep `locale-toggle`);
`QUERY_DEFAULTS` in 8 specs; `LeaveGuardProvider` in `src/test/*` harnesses and feature specs;
`features/i18n/index.ts`; `features/i18n/hooks/use-i18n.ts` and `use-locale-toggle.spec.tsx`
(`../components/i18n-provider`). No file outside imports `nav-items`, a moved hook or helper.

### Tests and literal paths

- `components/component-folders.spec.ts`: `GUARDED_ROOTS` appends `'components/layout'`,
  `'features/i18n/components'`, `'providers'` (R1); its comment lists the five roots; the
  `describe` title adds US-00-32-web AC-1, AC-2. `it.each` gives one case per new root; the
  existing fixture cases (flat `.tsx` fails and is named; flat `.ts` + `x/index.tsx` pass) prove
  AC-2's rule.
- `styles/theme.spec.ts:131`, `:146`: `components/layout/logo-mark.tsx` →
  `components/layout/logo-mark/index.tsx` in both; assertions unchanged (C1).

Recursive scanners need no change (they descend): `theme.spec.ts` `sourceFiles`,
`features/i18n/utils/intl-scan.spec.ts`, `features/server-entries.spec.ts`,
`app/[locale]/session-gating.spec.ts`. Vitest `include: ['src/**/*.spec.{ts,tsx}']` finds specs in
subfolders. No comment in a moved file names an old path (grep).

### Components

No component is added or changed; each file keeps its role (pattern 08) and its `'use client'`
line (R11). `components/layout` still imports only `@/features/i18n` (its `index.ts`).

### Form, UI states, BFF and data, Design, Strings

None: no form, state, request, route handler, session, token, class or `en`/`uk` key (R11).

### Accessibility and other context sources

Unchanged, carried by moved specs that keep their assertions: NFR-005 and FR-045 menus —
`locale-menu`, `profile-menu`; NFR-005 dialogs and FR-050 — `leave-guard-provider`,
`use-leave-guard-state`, `locale-toggle`; NFR-006 — no markup or class changes (R11);
NFR-007 — `theme.spec.ts` (logo mark in accent-bright). ADR-001 Decision 1: every spec stays
beside its code. No browser or keyboard check (no visible change; ADR-021 is Proposed).

## Open points

- AC-1 evidence: the guard (no flat `.tsx`), typecheck and build resolving every import, the
  `theme.spec.ts` paths, the test run; reviewers read the diff with `git diff -M --stat`
  (justified size exception, story Notes).
- Promote at HUMAN_ACCEPTANCE (context → Promote): pattern 08 — the `src/providers` folder rule
  (D-04-38), `components/layout` under the folder rule, replace "Hooks used only by
  `components/layout` … live in `src/hooks`" (D-04-37), the `components/locale-toggle.spec.tsx`
  and `runQuietly` examples; the `providers/` line of `apps/web/AGENTS.md`; stale paths in
  pattern 05 (`query-provider.tsx`), 09a (`sidebar-nav.tsx`, `brand-link.tsx`), 13
  (`src/hooks/use-leave-guard-state.ts`), `apps/web/README.md:34`, module map line 75.
