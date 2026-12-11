---
artifact_type: specification
story: US-00-27-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T12:32:19Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-00/US-00-27-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-27-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-27-web/clarification.md, version: 1 }
risk: normal
---

# US-00-27-web — Give each shared UI component its own folder

## Summary

Every component of `apps/web/src/components/ui` moves into its own kebab-case folder (main in
`index.tsx`, its spec in `index.spec.tsx`), together with its private parts and the hooks and
helpers of `src/hooks` / `src/lib/utils` that only it uses. Five shared `.ts` files stay flat. A
repository test forbids flat `.tsx` files in `components/ui`. Nothing visible or audible changes;
callers keep `@/components/ui/<name>`.

## Acceptance criteria

- **AC-1** Given `src/components/ui` after the move, then each of the 34 components has its own
  folder named after it with the main in `index.tsx` and its spec (where one exists) in
  `index.spec.tsx`; parts, single-owner hooks and helpers and their specs sit beside it under
  their current file names, exactly as in Design → Move table; the five shared `.ts` files stay
  flat with paths unchanged. _(D-04-35, D-04-37, C3, A1)_
- **AC-2** Given a `.tsx` file (component or spec) directly in a guarded root (`src/components/ui`),
  then `src/components/component-folders.spec.ts` fails and its message names that file; flat
  `.ts` files and files in subfolders pass. A fixture-based case on a temporary root proves both
  the failure (a flat `.tsx`, named) and the pass (a flat `.ts` plus `x/index.tsx`); the real
  `src/components/ui` passes. _(D-04-35, C1)_
- **AC-3** Given every page, dialog and form, then nothing visible or audible changes: every
  existing test passes with the expectations it had, changed only in import paths and in the
  literal paths of `theme.spec.ts` and the DatePicker source guard; the guard reads the same five
  files and fails when any of them is missing. `pnpm --filter @archipelago/web lint typecheck test
build` pass with no new warning. _(D-04-35, NFR-005, NFR-006, NFR-007, C2)_
- **AC-4** Given a caller outside `components/ui`, then its import of a main component or a
  shared `.ts` file is byte-for-byte the same as before (`@/components/ui/<name>`, including
  `vi.mock('@/components/ui/error-toast')`); only paths to moved parts, hooks and helpers change,
  and today no file outside `components/ui` and the moved files imports one of them. _(D-04-35,
  D-04-37)_

## Out of scope

- `components/layout`, every `features/<feature>/components` (US-00-28…31-web, US-04-22-web;
  D-04-36 item 1). Pattern 08's "hooks used only by `components/layout` … live in `src/hooks`"
  still governs layout until US-00-28-web.
- Hooks used by features (`use-form-dialog`, `use-form-dialog-state`, `use-form-dialog-value`,
  `use-error-toast`) and `lib/utils/date-picker-trigger.ts`, `select-trigger.ts` (also used by
  `form-enter-keydown`, `next-form-field`, a feature form): they stay (clarification Out of scope).
- Renaming parts, any change to component code beyond import paths, any docs edit (C4: docs are
  Promote items at HUMAN_ACCEPTANCE).
- An "every subfolder has `index.tsx`" check: C1 did not decide it (Open points).

## Design — web

### Route

None: no `app/` file changes. No Next.js API or file convention is used; `@/components/ui/<name>`
resolving to `<name>/index.tsx` comes from `apps/web/tsconfig.json` (`moduleResolution: "bundler"`,
`paths "@/*"`) and Vitest `resolve.tsconfigPaths`, not from Next.js. Next.js leaves folders outside
`app/` to the project (`apps/web/node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md`
→ "Store project files outside of `app`").

### Move table

All paths under `apps/web/src/`. `git mv` so Git shows renames; file contents change only in
import lines (and the items under Tests and literal paths).

**Single-file components (32)** — `components/ui/<n>.tsx` → `components/ui/<n>/index.tsx`, and
`<n>.spec.tsx` → `<n>/index.spec.tsx`:

- With spec (24): `banner`, `button`, `button-link`, `clear-filters-link`, `confirm-dialog`,
  `description-field`, `dropdown-menu`, `error-toast`, `field`, `form-dialog`, `guarded-link`,
  `input`, `load-more`, `page-header`, `page-state-block`, `password-input`, `pill-link`,
  `pill-link-skeleton-row`, `priority-field`, `progress-bar`, `state-block`, `textarea`,
  `toaster`, `unsaved-changes-dialog`.
- Without spec (8): `description-text`, `detail-row`, `details-skeleton`, `dialog-overlay` (used
  by `confirm-dialog`, `form-dialog`, `sheet`: own folder, R5), `label`, `priority-badge`,
  `sheet`, `tooltip`.

**Multi-file folders** — the main as above, plus (names kept, C3):

- `date-picker/`: `date-picker-calendar.tsx`, `date-picker-caption.tsx` + `.spec.tsx`,
  `date-picker-day.tsx`, `date-picker-month-caption.tsx`, `date-picker-weekdays.tsx`; from
  `hooks/`: `use-date-picker.ts` + `.spec.tsx`; from `lib/utils/`: `calendar-date.ts` + `.spec.ts`
  (A1: its other users are the folder's own files and the guard).
- `select/`: `select-no-matches.tsx`, `select-search-field.tsx`, `select-search.spec.tsx` (tests
  `Select`, keeps its name); from `hooks/`: `use-select.ts` + `.spec.tsx`; from `lib/utils/`:
  `select-search.ts` + `select-search.spec.ts` (tests the helper). Two distinct specs, `.tsx` and
  `.ts`.
- From `hooks/` (each with its spec where one exists): `dropdown-menu/use-dropdown-menu.ts`,
  `password-input/use-password-visibility.ts`, `toaster/use-toast-pause.ts`,
  `error-toast/use-toast-lifetime.ts`, `guarded-link/use-guarded-navigate.ts`,
  `form-dialog/use-form-dialog-content.ts`.
- From `lib/utils/`: `priority-badge/priority-badge-class.ts` + `.spec.ts`.

**Stay flat in `components/ui/`, paths unchanged (D-04-37):**

| File                     | Why shared                                                                                      |
| ------------------------ | ----------------------------------------------------------------------------------------------- |
| `button-variants.ts`     | `button`, `button-link`, `error-toast`, `date-picker-calendar`; layout, features, feature specs |
| `field-surface.ts`       | `input`, `textarea`, `select`, `select-search-field`, `date-picker`                             |
| `popover-surface.ts`     | `date-picker`, `dropdown-menu`, `select`                                                        |
| `field-label-id.ts`      | `field`, `date-picker`; `features/contributions/components/contribution-filter-bar.tsx`         |
| `toast-pause-context.ts` | `toaster/index.tsx` and `error-toast/use-toast-lifetime.ts`: two components                     |

Totals: 46 non-spec files = 34 mains + 7 parts + 5 flat; 28 specs of `components/ui`, plus 8 `hooks/` files (6 with a spec) and 3 `lib/utils/` files (each with a spec).

### Import rules after the move

| Importer → target                                           | Form                                                              |
| ----------------------------------------------------------- | ----------------------------------------------------------------- |
| File → another file in the same folder                      | `./<file>` (e.g. `./date-picker-calendar`, `./use-select`)        |
| File in a folder → its own folder's main (only specs today) | `./index`                                                         |
| File in a folder → another component or a flat `.ts`        | `@/components/ui/<name>` (e.g. `@/components/ui/button-variants`) |
| Moved hook → a hook that stays in `src/hooks`               | `@/hooks/<name>`                                                  |
| Anything outside `components/ui`                            | unchanged (AC-4)                                                  |

Imports that must change (from the import graph at 50121c0):

- Every `./<x>` import inside `components/ui` whose target is now in another folder or flat, per
  the table above (e.g. `confirm-dialog` → `./dialog-overlay` becomes `@/components/ui/dialog-overlay`;
  `date-picker-caption` → `./button`, `./select`).
- Spec self-imports (`./banner` → `./index`, …; `date-picker-caption.spec`, `select-search.spec.tsx`
  → `./index`).
- `@/hooks/use-date-picker|use-select|use-dropdown-menu|use-password-visibility|use-toast-pause|use-toast-lifetime|use-guarded-navigate|use-form-dialog-content`
  and `@/lib/utils/calendar-date|select-search|priority-badge-class` in `components/ui` → `./<file>`.
- `use-date-picker.ts` → `@/lib/utils/calendar-date` becomes `./calendar-date`.
- `use-guarded-navigate.ts` → `./use-leave-guard` becomes `@/hooks/use-leave-guard`.
- `use-form-dialog-content.ts` → `./use-form-dialog-value` becomes `@/hooks/use-form-dialog-value`.
- Grep at 50121c0: no file outside `components/ui` and the moved files imports a moved part, hook
  or helper; `vi.mock('@/components/ui/error-toast')` (25 specs) resolves to the same module id.

### Tests and literal paths

| File                                                    | Change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/components/component-folders.spec.ts` (new)        | Guarded roots list `['src/components/ui']` (later stories append). Per root: `readdirSync` of the root only (no descent); any entry that is a file ending `.tsx` is a violation; the test fails listing the violations by path relative to `src/`. Fixture cases on a `mkdtempSync` root as `server-entries.spec.ts` `tempRoot`: one with `a.tsx`, `a.spec.tsx`, `shared.ts` → reports exactly `a.tsx`, `a.spec.tsx`; one with `shared.ts`, `x/index.tsx`, `x/index.spec.tsx` → reports none. Temp roots removed after. |
| `src/styles/theme.spec.ts:236`                          | `components/ui/state-block.tsx` → `components/ui/state-block/index.tsx`, `components/ui/page-state-block.tsx` → `components/ui/page-state-block/index.tsx`; assertions unchanged (C2)                                                                                                                                                                                                                                                                                                                                   |
| `date-picker/index.spec.tsx` "DatePicker source guards" | `FILES` → `./index.tsx`, `./date-picker-calendar.tsx`, `./date-picker-caption.tsx`, `./use-date-picker.ts`, `./calendar-date.ts` (same five files); add one expectation that every listed file exists (e.g. `sources` length equals `FILES` length), so a missing file fails (C2)                                                                                                                                                                                                                                       |
| `date-picker/use-date-picker.spec.tsx:6` (comment)      | Path in the comment → `components/ui/date-picker/index.spec.tsx` (code comment kept true, AGENTS.md §5; not a doc under C4)                                                                                                                                                                                                                                                                                                                                                                                             |

Directory scanners (`theme.spec.ts` `sourceFiles`, `intl-scan.spec.ts`, `server-only.spec.ts`,
`session-gating.spec.ts`) descend recursively or are rooted elsewhere: unchanged (context →
Existing code). Vitest `include: ['src/**/*.spec.{ts,tsx}']` already finds specs in subfolders.

### Components

No component is added or changed; each file keeps its role (pattern 08). `'use client'` lines
stay as they are in each moved file.

### Form, UI states, BFF and data

None: no form, state, request, route handler or session change.

### Design

None: no visible change; no token or class added; `components.css` untouched.

### Strings

None: no `en`/`uk` key added or changed.

### Accessibility

Unchanged; carried by the moved specs of `confirm-dialog`, `form-dialog`, `unsaved-changes-dialog`,
`dropdown-menu`, `select`, `date-picker`, `field`, `password-input` (NFR-005, NFR-006, NFR-007).

## Open points

- AC-1 evidence: the AC-2 guard (no flat `.tsx`), typecheck and build resolving every import, the
  two literal-path specs, and the test run. An extra check "every subfolder of a guarded root has
  `index.tsx`" is not decided (C1); planning may propose it only as an owner question.
- Promote at HUMAN_ACCEPTANCE (C4, story Notes): the rule of D-04-35 and D-04-37 into web pattern 08
  (replacing "No `index.ts` inside subfolders" for component folders and the two lines on where
  `components/ui` hooks and helpers live) and its line in `web-patterns.md`; stale paths in
  patterns 03, 07, 09, 09a, 10a (e.g. `components/ui/select.tsx`, `lib/utils/select-search.ts`),
  `docs/architecture/module-map.md:76`, `apps/web/README.md:33,57`; the owner edits the
  `components/ui/` tree line of `apps/web/AGENTS.md`. Optionally the internal import rules above.
- Size exception (story Notes): the diff is a mass rename; reviewers read it with rename detection
  (`git diff -M --stat`).
