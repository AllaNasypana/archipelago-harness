---
artifact_type: specification
story: US-00-31-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-11T18:01:33Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-00/US-00-31-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-31-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-31-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
feedback:
  - { at: 2026-12-11T18:00:59Z, from: SPEC_REVIEW, key: changes_required }
risk: normal
---

# US-00-31-web — Give each Goals component its own folder

## Summary

The 38 component files of `apps/web/src/features/goals/components` (and their 38 specs) move into
21 kebab-case top-level folders, main in `index.tsx`, the 17 single-owner parts flat beside it
(D-04-35, D-04-40). `features/goals/components` joins the flat-`.tsx` guard of US-00-27-web. Only
import paths change; nothing visible changes, the Contributions slot of Goal Details stays a prop
(D-04-29), and every caller keeps its import.

## Acceptance criteria

- **AC-1** Given `src/features/goals/components` after the move, then it holds exactly the 21
  folders of Design → Folder map, each with its main in `index.tsx` and the main's spec (where one
  exists) in `index.spec.tsx`; each part and its spec sit flat in the folder named there under
  their current file names; no folder has a sub-folder; `hooks/`, `utils/`, `requests/`,
  `schemas/`, `constants.ts`, `types.ts` are unchanged. _(D-04-35, D-04-39, D-04-40, C1, R1–R6)_
- **AC-2** Given a `.tsx` file directly in `src/features/goals/components`, then
  `src/components/component-folders.spec.ts` fails and names it as
  `features/goals/components/<file>`; the real root passes. _(D-04-35)_
- **AC-3** Given the Goals List, Goal Details with its Contributions slot, Create and Edit Goal,
  Complete, Reopen, Archive and Restore, and the Goals section of Project Details, then nothing
  visible changes: every existing test passes with the expectations it had, changed only in import
  and `vi.mock` paths, and `pnpm --filter @archipelago/web lint typecheck test build` pass with no
  new warning. _(D-04-35, D-04-29, NFR-005)_
- **AC-4** Given a caller outside `features/goals/components`, then its import is byte-for-byte
  the same: `features/goals/index.ts` and `server.ts` unchanged, every file outside
  `features/goals/` that imports `@/features/goals` or `@/features/goals/server` unchanged, and
  `app/[locale]/(protected)/goals/(list)/page.spec.tsx:14`
  (`@/features/goals/components/goal-filter-bar`) unchanged. _(D-04-35, C1)_

## Out of scope

- Moving the feature's `hooks/`, `utils/`, `requests/`, `schemas/`, `constants.ts`, `types.ts`
  (D-04-39, clarification Out of scope).
- Any change to the Contributions slot (D-04-29): `GoalDetailsGate` / `GoalDetails` keep the
  `contributions: ReactNode` prop; `features/goals` still imports nothing of
  `features/contributions` (R7).
- Behaviour, markup, strings, styles; renaming any file other than main → `index.tsx` and main's
  spec → `index.spec.tsx`.
- `docs/runbooks/keyboard-verification.md` (R8): Promote item at HUMAN_ACCEPTANCE (Open points).
- NFR-006, NFR-007, FR-050, FR-051 (quoted in context): their behaviour is unchanged and stays
  proved by the moved specs (`create-goal-form`, `edit-goal-form`, `goal-fields`); no new test.

## Design — web

### Route

None: no `app/` file changes. No Next.js API or file convention is used; `./components/<name>`
and `@/features/goals/components/goal-filter-bar` resolve to `<name>/index.tsx` through
`apps/web/tsconfig.json` (`moduleResolution: "bundler"`) and Vitest `tsconfigPaths`. Folders
outside `app/` are the project's
(`apps/web/node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md` →
"Store project files outside of `app`").

### Folder map

All paths under `apps/web/src/features/goals/components/`. `git mv` so Git shows renames. For each
folder `<n>/`: `<n>.tsx` → `<n>/index.tsx`, `<n>.spec.tsx` → `<n>/index.spec.tsx`; each part
`<p>.tsx` and `<p>.spec.tsx` → `<n>/<p>.tsx`, `<n>/<p>.spec.tsx`.

| Folder (main)              | Why top-level (R1, C1)                                    | Flat parts (R2, R4)                                                                                                                                                   |
| -------------------------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `create-goal-fallback/`    | `index.ts`                                                | —                                                                                                                                                                     |
| `create-goal-form/`        | `index.ts`, `create-goal-gate`                            | —                                                                                                                                                                     |
| `create-goal-gate/`        | `index.ts`                                                | `create-goal-load-error`, `create-goal-no-projects`                                                                                                                   |
| `edit-goal-fallback/`      | `index.ts`                                                | —                                                                                                                                                                     |
| `edit-goal-gate/`          | `index.ts`                                                | `edit-goal`, `edit-goal-form`                                                                                                                                         |
| `goal-details-fallback/`   | `index.ts`                                                | —                                                                                                                                                                     |
| `goal-details-gate/`       | `index.ts`                                                | `goal-details`, `goal-banner`, `goal-edit-link`, `goal-overdue-badge`, `goal-progress`, `goal-state-actions`, `archive-goal-dialog`, `complete-goal-dialog`           |
| `goal-filter-fallback/`    | `index.ts`                                                | —                                                                                                                                                                     |
| `goal-filter-gate/`        | `index.ts`                                                | —                                                                                                                                                                     |
| `goal-list/`               | `index.ts`                                                | —                                                                                                                                                                     |
| `goal-list-create-action/` | `index.ts`                                                | —                                                                                                                                                                     |
| `goal-list-empty-gate/`    | `index.ts`                                                | `goal-list-empty`, `goal-list-empty-when`, `goal-list-empty-focus`, `goal-list-filtered-empty`; plus `goal-clear-no-goals-yet.spec.tsx` (no component of its own, R4) |
| `goal-list-error/`         | `index.ts`, `goal-list`, `goal-list-empty-gate`           | —                                                                                                                                                                     |
| `goal-not-found/`          | `index.ts`                                                | —                                                                                                                                                                     |
| `goal-table/`              | `index.ts`, `goal-list`                                   | —                                                                                                                                                                     |
| `goal-table-fallback/`     | `index.ts`, `goal-list`                                   | —                                                                                                                                                                     |
| `goal-fields/`             | `create-goal-form/`, `edit-goal-gate/` (`edit-goal-form`) | `goal-project-text`                                                                                                                                                   |
| `goal-load-error/`         | `edit-goal-gate/`, `goal-details-gate/`                   | —                                                                                                                                                                     |
| `goal-status-badge/`       | `goal-details-gate/` (`goal-details`), `goal-table/`      | —                                                                                                                                                                     |
| `goal-table-frame/`        | `goal-table/`, `goal-table-fallback/` (no spec)           | —                                                                                                                                                                     |
| `goal-filter-bar/`         | `goal-filter-gate/`, `app/…/goals/(list)/page.spec.tsx`   | —                                                                                                                                                                     |

Totals: 21 mains + 17 parts = 38 component files; 20 `index.spec.tsx` + 17 part specs + 1
(`goal-clear-no-goals-yet.spec.tsx`) = 38 specs. Nothing stays flat in the root.

### Import rules after the move

Only `import` / `export … from` lines and `vi.mock(...)` targets change, in moved files only.

| Importer → target                                                  | Form                                                                            |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| Main's spec → its main                                             | `./index` (20 specs)                                                            |
| Part or its spec → itself / a part in the same folder; main → part | `./<p>` (unchanged)                                                             |
| Any file → a component in another top folder                       | `../<n>`                                                                        |
| Any file → the feature's role folders                              | `../../hooks/…`, `../../utils/…`, `../../types`, `../../constants` (was `../…`) |
| `@/…` imports (`@/components/ui/…`, `@/hooks/…`, other features)   | unchanged                                                                       |

Cross-folder rewrites (from the import scan at c2a9997; same edit for import and `vi.mock`):

| File (new place)                                                        | `./x` → `../x`                                         |
| ----------------------------------------------------------------------- | ------------------------------------------------------ |
| `create-goal-form/index.tsx`                                            | `goal-fields`                                          |
| `create-goal-gate/index.tsx`, `create-goal-gate/index.spec.tsx`         | `create-goal-form`                                     |
| `edit-goal-gate/edit-goal-form.tsx`                                     | `goal-fields`                                          |
| `edit-goal-gate/index.tsx`, `edit-goal-gate/index.spec.tsx`             | `goal-load-error`                                      |
| `goal-details-gate/index.tsx`, `goal-details-gate/index.spec.tsx`       | `goal-load-error`                                      |
| `goal-details-gate/goal-details.tsx`                                    | `goal-status-badge`                                    |
| `goal-filter-gate/index.tsx`, `goal-filter-gate/index.spec.tsx`         | `goal-filter-bar`                                      |
| `goal-list-empty-gate/index.tsx`, `goal-list-empty-gate/index.spec.tsx` | `goal-list-error`                                      |
| `goal-list-empty-gate/goal-clear-no-goals-yet.spec.tsx`                 | `goal-filter-bar` (`./goal-list-empty-focus` stays)    |
| `goal-list/index.tsx`                                                   | `goal-list-error`, `goal-table`, `goal-table-fallback` |
| `goal-table/index.tsx`                                                  | `goal-status-badge`, `goal-table-frame`                |
| `goal-table-fallback/index.tsx`                                         | `goal-table-frame`                                     |

Role-folder rewrites: the 33 files that import `../utils/*`, `../hooks/*`, `../types`,
`../constants` (context → Existing code), including the `vi.mock('../…')` targets of the specs of
`create-goal-gate`, `edit-goal-gate`, `goal-details-gate`, `goal-filter-gate`,
`goal-list-create-action`, `goal-list-empty-gate`, `goal-list-empty-when`, `goal-list`.

Unchanged byte-for-byte (AC-4): `features/goals/index.ts` (its `./components/<name>` exports now
resolve to the folder), `server.ts`, every file outside `features/goals/components`. No file
under `hooks/`, `utils/`, `requests/`, `schemas/`, `constants.ts`, `types.ts` imports a component
(context → Existing code), so none changes.

### Tests and literal paths

| File                                       | Change                                                                                                                                                                                                     |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/components/component-folders.spec.ts` | Append `'features/goals/components'` to `GUARDED_ROOTS`; the comment above it names the new root; the `describe` title adds `US-00-31-web`. The existing `it.each` and fixture cases cover AC-2 unchanged. |
| Moved specs                                | Import and `vi.mock` paths only, per the rules above; no expectation, case or count changes (AC-3)                                                                                                         |

No spec, scanner or config names a Goals component file by literal path (`readFileSync`, Vitest
and ESLint configs checked at c2a9997); `theme.spec.ts`, `intl-scan.spec.ts` descend recursively;
Vitest `include: ['src/**/*.spec.{ts,tsx}']` finds specs in sub-folders.

### Components

No component is added or changed; each file keeps its role (pattern 08) and its `'use client'`
line. The Contributions slot (`contributions` prop of `GoalDetailsGate` → `GoalDetails`) is
untouched (D-04-29, R7).

### Form, UI states, BFF and data

None: no form, state, request, route handler or session change.

### Design

None: no visible change; no token or class added.

### Strings

None: no `en` / `uk` key added or changed.

### Accessibility

Unchanged (NFR-005); carried by the moved specs of `archive-goal-dialog`, `complete-goal-dialog`,
`goal-state-actions`, `create-goal-form`, `edit-goal-form`, `goal-fields`, `goal-table`,
`goal-list-empty-focus`, `goal-clear-no-goals-yet`.

## Open points

- AC-1 evidence: the AC-2 guard (no flat `.tsx`), typecheck and build resolving every import, and
  the full test run (38 specs found in their new places). Planning may add a listing check of the
  folder map only if it stays inside the guard's existing style.
- Size exception (story Notes, R10): a mass rename; reviewers read it with `git diff -M --stat`.
- Promote at HUMAN_ACCEPTANCE (R8): `docs/runbooks/keyboard-verification.md` names
  `create-goal-form.spec.tsx`, `goal-fields.spec.tsx`, `goal-table.spec.tsx` (GF-3, GF-4, GF-5,
  GF-15, GL-8 and the two `n/a` lines) — now `create-goal-form/index.spec.tsx`,
  `goal-fields/index.spec.tsx`, `goal-table/index.spec.tsx`. Pattern 08 already covers feature
  component folders (US-04-22-web); no pattern or module-map line names a Goals component file.

## Feedback addressed

- F1 (blocking): AC-4 drops the count (37 came from context; a scan at c2a9997 finds 31 files
  outside `features/goals/`: 29 via `@/features/goals`, 2 via `/server`) and names the set by
  rule: every file outside `features/goals/` importing either entry point.
- F2 (non-blocking, owner's choice): kept as in Open points (AC-1 evidence).
