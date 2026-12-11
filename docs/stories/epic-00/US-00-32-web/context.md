---
artifact_type: context
story: US-00-32-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T16:50:45Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-32-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 700953901e46 }
  - { path: docs/architecture/module-map.md, commit: 50121c065dd6 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 700953901e46 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
  - { path: apps/web/docs/patterns/05-context.md, commit: e493a51aa9c2 }
---

# US-00-32-web — Context

## Story in one line

A move with import rewrites and no visible change: every component of `src/components/layout`,
`src/features/i18n/components` and `src/providers` goes into its own kebab-case folder (main in
`index.tsx`, spec in `index.spec.tsx`), with the parts, hooks and helpers only it uses beside it,
and the repository guard of US-00-27-web extended to the three roots (D-04-35, D-04-37, D-04-38,
D-04-39, D-04-40).

## Sources

### docs/stories/epic-04/decisions.md

#### D-04-35

> - **Decision:** Every component under `apps/web/src/components/ui`, `components/layout` and every
>   `features/<feature>/components` has its own kebab-case folder named after it (e.g.
>   `components/ui/date-picker/`): the main component in the folder's index file, the components
>   that belong only to it and their tests in the same folder. Import paths of the main component
>   stay as they are (`@/components/ui/date-picker` resolves to the folder). This supersedes, for
>   component folders only, the line "No `index.ts` inside subfolders" of web pattern 08: a
>   component folder's index file is the component, not a public API; the feature's `index.ts` /
>   `server.ts` stay its only public entries and files inside a feature still import each other
>   directly. No behaviour changes. Where a non-component file used by one component (a hook, a
>   variants or surface file, a context) goes is settled at the clarification of US-00-27-web and
>   promoted with the rule. Delivered area by area (D-04-36).

#### D-04-36 item 1

> 1. One web story per area (`story_rules.small`: one feature folder), each a move with import
>    rewrites and no visible change: `components/ui` first (US-00-27-web, it sets and promotes
>    the rule), then `features/contributions` (US-04-22-web) before the Project stories so they
>    are written in the new layout, then `components/layout` with `features/i18n`
>    (US-00-28-web; i18n has three components; replaced by US-00-32-web, which adds
>    `src/providers`, D-04-38), `features/auth` (US-00-29-web),
>    `features/projects` (US-00-30-web), `features/goals` (US-00-31-web). Foundation IDs except
>    `contributions`, which is this epic's feature.

#### D-04-37

> - **Decision:** A non-component file (a hook, a helper, a variants or surface file, a context)
>   used by one component only lives in that component's folder with its test (e.g.
>   `components/ui/date-picker/use-date-picker.ts`, `calendar-date.ts`), also when it lives in
>   `src/hooks` or `src/lib/utils` today. A non-component file shared by two or more components, or
>   imported from outside the area, stays where it is with its path unchanged (in `components/ui`:
>   `button-variants.ts`, `field-surface.ts`, `popover-surface.ts`, `field-label-id.ts`,
>   `toast-pause-context.ts`, flat). This replaces, for single-owner files, the lines "Hooks used
>   only by `components/layout` or `components/ui` live in `src/hooks`" and "A helper for
>   `components/ui`, `components/layout` or `src/hooks` lives in `src/lib/utils/`" of web pattern 08;
>   promoted with the rule of D-04-35 at US-00-27-web's HUMAN_ACCEPTANCE.

#### D-04-38

> - **Decision:** D-04-35 applies to `apps/web/src/providers` too: `query-provider.tsx` and
>   `leave-guard-provider.tsx` each get their own kebab-case folder with the provider in the index
>   file and its test beside it; `@/providers/<name>` stays the import path. The non-component files
>   there (`form-dialog-context.ts`, `leave-guard-context.ts`) follow D-04-37. Delivered with
>   `components/layout` and `features/i18n` by US-00-32-web, which replaces US-00-28-web (`READY`,
>   so not rewritten; dropped on approval). Promoted to web pattern 08 and the `providers/` line of
>   the `apps/web/AGENTS.md` tree at the acceptance of US-00-32-web.

#### D-04-39

> - **Decision:** In `features/<feature>`, a hook or util used by one component only stays in the
>   feature's `hooks/` or `utils/` (pattern 08's feature tree), with its spec beside it; it does not
>   move into the component's folder. D-04-37's move of single-owner files concerns `src/hooks` and
>   `src/lib/utils` (code of `components/ui`, `components/layout`, `src/providers`), not a feature's
>   own role folders. The component folders of a feature hold components and their tests only.

#### D-04-40

> - **Decision:** Under `features/<feature>/components`, a component whose only importers are in one
>   component folder is a part of that folder and sits flat in it, also when it is a part of a
>   part (`goal-contributions/` holds its gate, view and table side by side): no nested
>   sub-folders. A component imported from two or more component folders gets its own top-level
>   folder (the `dialog-overlay` precedent of US-00-27-web). Test harnesses in `src/test/` do not
>   count as importers.

### docs/product/archipelago-business-requirements.md

#### NFR-005 — Requirement

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — Menus

> - Menus: arrow-key navigation as in FR-045.

#### NFR-005 — Dialogs

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### FR-045 — header menus

> - Given a menu of the header (the profile menu, the languages menu at 320–359 px) is opened from the keyboard, then the focus moves to its first option; the Up and Down arrows move between the options, Home and End go to the first and the last one, Enter or Space chooses, Escape closes the menu and returns the focus to its button, and Tab closes it and moves on (D38).

#### FR-050 — leave guard

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/adr/ADR-001-web-testing.md

#### Decision 1 — specs next to the code

> - Same runner, versions and conventions as `apps/api`: `*.spec.ts(x)` next to the code,
>   Vitest globals, `pnpm test`.

## Existing code

All paths under `apps/web/src/`; import graph read at `f3db4d6`.

| What                                | Where                                                                                                                                                                                                                                                                                    | Use                                                                                                       |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Folder guard                        | `components/component-folders.spec.ts`: `GUARDED_ROOTS` (relative to `src/`) = `['components/ui', 'features/contributions/components']`; it reads only the root and flags `.tsx`, never `.ts`; fixture cases on a `mkdtempSync` root                                                     | AC-2: append `'components/layout'`, `'features/i18n/components'`, `'providers'` (R1)                      |
| Dependency contract                 | `docs/stories/epic-00/US-00-27-web/spec.md` → Move table, Import rules after the move, Tests and literal paths                                                                                                                                                                           | Same main/spec naming, the same import forms and the same `git mv` method. Do not quote it; read it whole |
| Precedent for parts                 | `features/contributions/components/` after US-04-22-web (e.g. `contribution-edit-gate/` holds its dialog, form and their specs flat)                                                                                                                                                     | D-04-40 shape                                                                                             |
| Layout files (18 + 18 specs)        | `components/layout/`: 17 `.tsx` + `nav-items.ts`, each with a spec                                                                                                                                                                                                                       | Move table: R2–R4                                                                                         |
| i18n components (3 + 2 specs)       | `features/i18n/components/`: `i18n-provider.tsx` (no spec; also exports `I18nContext`), `locale-menu.tsx`, `locale-toggle.tsx`                                                                                                                                                           | Each goes to its own folder (importers: `features/i18n/index.ts`, `hooks/use-i18n.ts`)                    |
| Providers (2 + 2 specs, 2 contexts) | `providers/`: `query-provider.tsx`, `leave-guard-provider.tsx`; `form-dialog-context.ts`, `leave-guard-context.ts`                                                                                                                                                                       | Providers each get a folder; contexts stay flat (R6)                                                      |
| Literal paths in tests              | `styles/theme.spec.ts:131` reads `src/components/layout/logo-mark.tsx`; `:146` expects `'components/layout/logo-mark.tsx'` in a `toEqual`                                                                                                                                                | Becomes `…/logo-mark/index.tsx` (Q1)                                                                      |
| Recursive scanners                  | `styles/theme.spec.ts` `sourceFiles`, `features/i18n/utils/intl-scan.spec.ts` (`OWN_FOLDER` = `features/i18n/`), `features/server-entries.spec.ts` (regex `/features/[^/]+/(components\|hooks)/`), `app/[locale]/session-gating.spec.ts`                                                 | They descend into subfolders, so they need no change                                                      |
| Next.js                             | Folders outside `app/` belong to the project (`apps/web/node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md` → "Store project files outside of `app`"). `@/…/<name>` resolves to `<name>/index.tsx` through `tsconfig.json` `paths` and Vitest `tsconfigPaths` | No Next.js API or file convention changes, and no `app/` file changes                                     |

## Answered by the repository

| #   | Question                                                        | Answer                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Source                                                                                  |
| --- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| R1  | How does the guard reach `src/providers` (story Notes)?         | `GUARDED_ROOTS` already holds `src/`-relative roots since US-04-22-web. Append `'providers'` the same way as the other two roots; no new mechanism is needed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `component-folders.spec.ts:9`; pattern 08 "`GUARDED_ROOTS` holds `src/`-relative roots" |
| R2  | Which layout components get their own folder?                   | Components with an importer outside `components/layout`, or with importers in two component folders, get their own folder. That gives 13 folders: `access-denied-page`, `app-error-boundary`, `app-error-page` (← `app-error-boundary`, `global-error-document`), `app-shell`, `auth-frame` (← `app-error-page`, `auth-layout`, `app/global-not-found.tsx`), `auth-layout`, `brand-link`, `global-error-document`, `logo-mark` (← `logo`, `brand-link`, `app-error-page`, `app/global-not-found.tsx`), `not-found-page`, `page-error-page`, `profile-menu` (← `features/auth/components/shell-profile-menu.tsx`), `sidebar-nav`. `brand-link` and `sidebar-nav` count only if Q2 says yes                                              | D-04-35, D-04-40, AC-4; import graph                                                    |
| R3  | Which are parts (flat in the owner, Q2)?                        | `app-shell/` holds `app-header.tsx`, `app-sidebar.tsx` and `nav-drawer.tsx` (a part of `app-header`), each with its spec. `auth-layout/` holds `logo.tsx` and its spec. Each of these has a single importer inside the area                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | D-04-35 "components that belong only to it", D-04-40; import graph                      |
| R4  | Which `src/hooks` and `src/lib/utils` files move?               | Files whose only users are one owner's files move with that owner, also transitively, as `calendar-date.ts` did in US-00-27-web (A1). `sidebar-nav/` gets `hooks/use-nav-items.ts`, `lib/utils/active-path.ts` + spec and `components/layout/nav-items.ts` + spec. `app-shell/` gets `hooks/use-nav-drawer.ts`, `hooks/use-sidebar-collapse.ts` + spec and `lib/utils/run-quietly.ts`. `page-error-page/` gets `hooks/use-page-retry.ts` + spec. `global-error-document/` gets `hooks/use-url-locale.ts` + spec. `profile-menu/` gets `lib/utils/initials.ts` + spec. `providers/leave-guard-provider/` gets `hooks/use-leave-guard-state.ts` + spec, `lib/utils/history-sentinel.ts` + spec and `lib/utils/leave-listeners.ts` + spec | D-04-37; grep at `f3db4d6`                                                              |
| R5  | Which shared files stay where they are?                         | These files stay: `lib/utils/reload-page.ts` (two layout components, plus `vi.mock` in `app/[locale]/error.spec.tsx`), `lib/utils/next-macrotask.ts`, `lib/utils/restore-focus.ts` and `lib/utils/cn.ts` (features and `components/ui`). In `features/i18n`, `hooks/` and `utils/` stay too (D-04-39)                                                                                                                                                                                                                                                                                                                                                                                                                                  | D-04-37, D-04-39                                                                        |
| R6  | What happens to the provider contexts?                          | `form-dialog-context.ts` and `leave-guard-context.ts` stay flat with unchanged paths. Their importers outside the area are `components/ui/form-dialog`, `src/hooks/*`, feature hooks and `test/fake-leave-guard.tsx`. The guard ignores `.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | D-04-38, D-04-37                                                                        |
| R7  | Do callers outside the area change (AC-4)?                      | No. `app/` layouts and pages, `features/auth/components/shell-profile-menu.tsx` and the feature specs that import `@/components/layout/brand-link`, `@/components/layout/sidebar-nav` and `@/features/i18n/components/locale-toggle` all resolve the folder index unchanged. That last deep import into i18n is an existing bypass of `index.ts`; leave it as it is. `@/providers/query-provider`, `@/providers/leave-guard-provider` and `@/hooks/use-*` imports by other modules do not change                                                                                                                                                                                                                                       | AC-4; grep                                                                              |
| R8  | Which imports inside moved files must change?                   | Sibling imports `./x` become `@/components/layout/x` when the target is in another folder. They stay `./x` inside one folder (e.g. `app-shell` → `./app-header`). `@/hooks/…` and `@/lib/utils/…` imports of a moved file become `./…`. A moved hook's own imports of shared files become `@/lib/utils/…`; `use-nav-items` imports `./nav-items`. The i18n components and their specs import `../hooks`, `../types`, `../actions`, `../utils` and `../messages`; after the move each becomes `../../…`. The relative `vi.mock('../actions/set-locale-cookie')` and `vi.mock('../utils/pending-locale-focus')` must name the same module the component imports. Spec self-imports become `./index`                                      | US-00-27-web spec → Import rules                                                        |
| R9  | Does `I18nContext` move out of `i18n-provider`?                 | No. It stays in `i18n-provider/index.tsx`, and `hooks/use-i18n.ts` keeps `../components/i18n-provider` (which resolves to the folder). Splitting it would be a refactor, which is out of scope                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | D-04-35 "No behaviour changes"                                                          |
| R10 | Do the pattern 08 lines on layout hooks and helpers still bind? | No, not for single-owner files: D-04-37 replaces "Hooks used only by `components/layout` … live in `src/hooks`" and "A helper for `components/layout` … lives in `src/lib/utils/`". The pinned rule file is updated only at HUMAN_ACCEPTANCE                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | D-04-37                                                                                 |
| R11 | Do strings, routes or UI change?                                | No: there is no `en`/`uk` key, no `app/` file, no class and no token. The `'use client'` lines stay in each moved file                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | story "UI: no visible change. Strings: none."                                           |

## Questions for the human

### Q1 [acceptance] — blocking

- **Question:** `styles/theme.spec.ts` names `components/layout/logo-mark.tsx` twice: it reads the
  file at line 131 and has an expected value at line 146. After the move both must read
  `components/layout/logo-mark/index.tsx`. AC-3 says "every existing test passes with the
  expectations it had (only import paths changed)", so changing the expected value at line 146 is
  not an import path. May AC-3 also allow the literal paths of `theme.spec.ts`, as US-00-27-web's
  AC-3 did?
- **Why it matters:** As AC-3 is worded, that test cannot pass after the move unless its expected
  value changes. REVIEW would block on a changed expectation that no AC allows.
- **Recommended:** Yes. Add to AC-3: "and in the literal paths of `theme.spec.ts`; the
  assertions are unchanged". This is the precedent of US-00-27-web, C2.

### Q2 [design] — blocking

- **Question:** AC-1 says "every component has its own kebab-case folder". D-04-35 says "the
  components that belong only to it … in the same folder", and D-04-40 (features) puts a part
  flat in its owner's folder. Does `components/layout` follow D-04-40? That means `app-header`,
  `app-sidebar` and `nav-drawer` sit flat in `app-shell/`, and `logo` in `auth-layout/` (R3).
  `brand-link` and `sidebar-nav` keep their own folders, because four feature specs
  (`create-project-form`, `edit-project-form`, `create-goal-form`, `edit-goal-form`) import them
  by path and AC-4 keeps that path. The other choice is a folder for each of the 17 components.
- **Why it matters:** The answer fixes the move table, the import rewrites, and the paths the
  single-owner hooks move to (R4: `use-nav-drawer` and `use-sidebar-collapse` go to `app-shell/`
  or to their own folders).
- **Recommended:** Use D-04-40: parts sit flat in the owner, and every component with an
  importer outside the area keeps its own folder. That is 13 folders (R2). This matches
  US-04-22-web and keeps every public path in AC-4.

### Q3 [scope] — non-blocking

- **Question:** Do helpers that a moved hook uses only through that hook move with it
  (`active-path`, `run-quietly`, `history-sentinel` and `leave-listeners`, R4)?
- **Why it matters:** The answer adds 4 files and 3 specs to the move. It also takes the leave
  guard's history helpers out of `src/lib/utils`, which pattern 13 names through
  `use-leave-guard-state`.
- **Recommended:** Yes. D-04-37 covers any file "used by one component only", and US-00-27-web
  moved `calendar-date.ts` the same way (A1).

## Needs an ADR

None. ADR-021 (browser checks) is `Proposed` and does not bind. There is no visible change, so
no browser or keyboard check is planned.

## Drift

None.

## Mockups (web)

None. This story has no visible change.

## Promote at HUMAN_ACCEPTANCE

Stages do not edit docs. These items are for the human:

- Pattern 08: the `src/providers` folder rule (D-04-38). Replace the "Hooks used only by
  `components/layout` … live in `src/hooks`" line (D-04-37). Update the example path
  `components/locale-toggle.spec.tsx` and the `runQuietly` example, which lives in `lib/utils`
  today.
- `apps/web/AGENTS.md`: the `providers/` line of the tree (D-04-38).
- Stale paths: pattern 05 (`src/providers/query-provider.tsx`), pattern 09a
  (`components/layout/sidebar-nav.tsx`, `brand-link.tsx`), pattern 13
  (`src/hooks/use-leave-guard-state.ts`), and `docs/architecture/module-map.md:75`
  (`providers/leave-guard-provider`, which still resolves).
