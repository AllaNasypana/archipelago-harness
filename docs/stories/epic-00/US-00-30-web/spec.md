---
artifact_type: specification
story: US-00-30-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T17:39:58Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-00/US-00-30-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-30-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-30-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
risk: normal
---

# US-00-30-web — Give each Projects component its own folder

## Summary

The 26 component files of `apps/web/src/features/projects/components` move into 14 kebab-case
top-level folders (main in `index.tsx`, its spec in `index.spec.tsx`); the 12 parts sit flat in
their owner's folder under their own names. The flat-`.tsx` guard of US-00-27-web gains the root.
Only import paths change; nothing visible changes and `features/projects/index.ts` stays as is.

## Acceptance criteria

- **AC-1** Given `src/features/projects/components` after the move, then it holds exactly the 14
  folders of Design → Move table and no file; each folder holds its main as `index.tsx`, the
  main's spec (where one exists) as `index.spec.tsx`, and the parts listed for it with their
  specs under their current names; no folder has a sub-folder; `hooks/`, `utils/`, `types.ts`,
  `requests/`, `schemas/` of the feature are unchanged. _(D-04-35, D-04-39, D-04-40, ADR-001
  Decision 1)_
- **AC-2** Given a `.tsx` file (component or spec) directly in `src/features/projects/components`,
  then `src/components/component-folders.spec.ts` fails and names it as
  `features/projects/components/<file>`; the real root passes. _(D-04-35)_
- **AC-3** Given the Projects List, Project Details, Create and Edit Project, Archive and Restore,
  then nothing visible changes: every existing test passes with the expectations it had, changed
  only in import and `vi.mock` paths (Design → Import rewrites); `pnpm --filter @archipelago/web
lint typecheck test build` pass with no new warning. _(D-04-35, NFR-005)_
- **AC-4** Given a caller outside `features/projects/components`, then its imports are
  byte-for-byte the same as before: `features/projects/index.ts` and `server.ts` are unchanged
  (each `./components/<name>` export now resolves to `<name>/index.tsx`), and no file outside
  the feature's `components/` changes except the guard of AC-2. _(D-04-35)_

## Out of scope

- Moving the feature's `hooks/`, `utils/`, `requests/`, `schemas/`, `types.ts`, `constants.ts`
  (D-04-39; clarification Out of scope).
- D-04-37 (single-owner hooks and helpers move into the component folder): it concerns
  `src/hooks` and `src/lib/utils`; D-04-39 keeps a feature's single-owner hooks and utils in its
  role folders, so nothing moves under it here.
- Renaming a part, any change to component code, markup, strings or test expectations beyond the
  paths of Design → Import rewrites.
- Docs edits (`apps/web/docs/patterns/09a-interactive-elements.md:50` path
  `features/projects/components/project-table.tsx`): a Promote item at HUMAN_ACCEPTANCE, as in
  US-00-27-web (clarification Out of scope; context R6). `12-tests.md:28` names
  `project-state-actions.spec.tsx` without a folder; the part keeps that name, so it stays true.
- Other areas: `features/goals` (US-00-31-web, D-04-36 item 1).
- NFR-006, NFR-007, FR-050, FR-051 (context → Sources): met by leaving the behaviour untouched;
  carried by the moved specs (AC-3), nothing new to specify.

## Design — web

### Route

None: no `app/` file changes. No Next.js API or file convention is used; `./components/<name>`
and `./<name>` resolving to `<name>/index.tsx` come from `apps/web/tsconfig.json`
(`moduleResolution: "bundler"`) and Vitest `tsconfigPaths`. Next.js leaves folders outside `app/`
to the project (`apps/web/node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md`
→ "Store project files outside of `app`").

### Move table

All paths under `apps/web/src/features/projects/components/`. `git mv` so Git shows renames.
Main: `<n>.tsx` → `<n>/index.tsx`, `<n>.spec.tsx` → `<n>/index.spec.tsx`. Parts keep their file
names (`<part>.tsx`, `<part>.spec.tsx`) inside the owner folder (context R1–R3).

Folders (`*` = main has no spec); parts flat beside the main, each with its spec; why
top-level (D-04-40) in brackets:

- `create-project-form/`, `edit-project-fallback/`, `project-details-fallback/`,
  `project-list-create-action/`, `project-not-found/`, `project-status-filter/`,
  `project-status-filter-fallback/` — no parts [`index.ts` export].
- `edit-project-gate/` — parts `edit-project`, `edit-project-form` (part of a part) [`index.ts`].
- `project-details-gate/` — parts `project-details`, `project-edit-link`, `project-goals-gate`,
  `project-goals-section`, `project-goals-empty`, `project-state-actions`,
  `archive-project-dialog` [`index.ts`].
- `project-list/` — parts `project-list-empty`, `project-list-error`, `project-table` [`index.ts`].
- `project-table-fallback/` — no parts [`index.ts`; also imported by `project-list`].
- `project-fields/` — no parts [imported from `create-project-form/`, `edit-project-gate/`].
- `project-load-error/` — no parts [imported from `edit-project-gate/`, `project-details-gate/`].
- `project-table-frame/`\* — no parts [imported from `project-list/`, `project-table-fallback/`].

Totals: 14 mains + 12 parts = 26 component files; 13 main specs + 12 part specs = 25 specs.

### Import rewrites

Rules (precedent `features/contributions`, `features/auth`):

| Importer → target                                    | Form                                            |
| ---------------------------------------------------- | ----------------------------------------------- |
| Any moved file → feature `hooks/`, `utils/`, `types` | `../../hooks/…`, `../../utils/…`, `../../types` |
| File → a part in the same folder                     | `./<part>` (unchanged)                          |
| File → another top-level folder's main               | `../<name>`                                     |
| Main's spec → its main                               | `./index`                                       |
| Part's spec → its part                               | `./<part>` (unchanged)                          |

Every change, from the import graph at 9337cdd (a `vi.mock` path changes with its import);
`H`/`U`/`T` = `../hooks/…`/`../utils/…`/`../types` → `../../hooks/…`/`../../utils/…`/`../../types`:

- `create-project-form/index.tsx`: H `use-create-project-form`; `./project-fields` → `../project-fields`.
- `edit-project-gate/index.tsx`: U `edit-return-target`, `require-project`; `./project-load-error`
  → `../project-load-error`.
- `edit-project-gate/index.spec.tsx`: U `require-project` (import, `vi.mock`);
  `./edit-project-gate` → `./index`; `./project-load-error` (import, `vi.mock`) → `../project-load-error`.
- `edit-project-gate/edit-project.tsx` and its spec: T.
- `edit-project-gate/edit-project-form.tsx`: H `use-edit-project-form`; `./project-fields` →
  `../project-fields`.
- `project-details-gate/index.tsx`: U `require-project`; `./project-load-error` → `../project-load-error`.
- `project-details-gate/index.spec.tsx`: U `require-project` (import, `vi.mock`);
  `./project-details-gate` → `./index`; `./project-load-error` (import, `vi.mock`) → `../project-load-error`.
- `project-details-gate/project-goals-empty.tsx`, `project-goals-section.tsx`: U `create-goal-href`.
- `project-details-gate/project-state-actions.tsx`: H `use-project-state`.
- `project-fields/index.tsx`: T. Its spec: T; `./project-fields` → `./index`.
- `project-list-create-action/index.tsx`: H `use-project-list-create-visibility`. Its spec: the
  same H (import, `vi.mock`); `./project-list-create-action` → `./index`.
- `project-list/index.tsx`: H `use-project-list`; `./project-table-fallback` → `../project-table-fallback`.
- `project-list/index.spec.tsx`: H `use-project-list` (import, `vi.mock`), T; `./project-list` → `./index`.
- `project-list/project-list-empty.tsx`: T. `project-list/project-table.tsx`: T;
  `./project-table-frame` → `../project-table-frame`. `project-list/project-table.spec.tsx`: T.
- `project-status-filter/index.tsx`: H `use-project-status-filter`. Its spec: the same H (import,
  `vi.mock`); `./project-status-filter` → `./index`.
- `project-table-fallback/index.tsx`: `./project-table-frame` → `../project-table-frame`.
- Self-import `./<name>` → `./index` in the main specs of `create-project-form`,
  `edit-project-fallback`, `project-details-fallback`, `project-load-error`, `project-not-found`,
  `project-status-filter-fallback`, `project-table-fallback`.

Unchanged: every `./<part>` import and `vi.mock` inside one folder (e.g. `project-details.spec`
→ `./project-goals-gate`, `project-goals-gate.spec` → `./project-goals-section`,
`./project-goals-empty`, each gate spec → its own part `./edit-project` / `./project-details`); every `@/…`
import. Grep at 9337cdd: no file outside `features/projects/components` imports a Projects
component except through `index.ts`; the feature's hooks import no component; `src/test/` has
none; no source comment or literal path names a Projects component file.

### Tests and literal paths

`src/components/component-folders.spec.ts`: append `'features/projects/components'` to
`GUARDED_ROOTS`; add it to the roots named in the comment above (lines ≤ 100 chars); add
`US-00-30-web` to the `describe` title. The `it.each` case on the new root proves AC-2 on the real
tree; the existing fixture cases prove the naming and the non-descent.

No other spec or config has a literal path into this root (context → Existing code):
`theme.spec.ts`, `intl-scan.spec.ts` descend recursively; Vitest `include`
`src/**/*.spec.{ts,tsx}` finds specs in sub-folders.

### Components

No component is added or changed; each file keeps its role (pattern 08) and its `'use client'`
line as it is.

### Form, UI states, BFF and data

None: no form, state, request, route handler or session change.

### Design

None: no visible change; no token or class added.

### Strings

None: no `en`/`uk` key added or changed.

### Accessibility

Unchanged (NFR-005); carried by the moved specs of `archive-project-dialog`,
`project-state-actions` (dialog focus), `project-table` (table semantics), `create-project-form`,
`edit-project-form`, `project-fields` (Enter, FR-051; unsaved changes, FR-050).

## Open points

- AC-1 evidence: the AC-2 guard (no flat `.tsx`), typecheck and build resolving every import, the
  test run finding 25 specs under the new folders, and `git diff -M --stat` showing 51 renames.
  An "every sub-folder has `index.tsx`" check stays undecided (US-00-27-web Open points).
- Promote at HUMAN_ACCEPTANCE: the stale path in `09a-interactive-elements.md:50` →
  `features/projects/components/project-list/project-table.tsx`. Pattern 08 already carries
  D-04-39 and D-04-40 (US-04-22-web): nothing new to promote.
- Size exception (story Notes): a mass rename; reviewers read it with rename detection.
