---
artifact_type: specification
story: US-04-22-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T13:18:20Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-04/US-04-22-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-22-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-22-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
risk: normal
---

# US-04-22-web — Give each Contributions component its own folder

## Summary

The 49 components of `apps/web/src/features/contributions/components` move into 20 kebab-case
folders, each holding its main in `index.tsx` and, flat beside it, the parts only it uses and
their specs. The four `*-context.ts` files stay flat. The folder guard of US-00-27-web is
extended to this root. One `isDateShape` in `src/lib/utils/` replaces the four copies of the
`YYYY-MM-DD` shape check. Nothing visible changes.

## Acceptance criteria

- **AC-1** Given `src/features/contributions/components` after the move, then it holds exactly
  the 20 folders of Design → Move table, each with its main in `index.tsx`, its main's spec in
  `index.spec.tsx`, and its parts and their specs flat beside it under their current names (no
  nested sub-folder); the four `*-context.ts` files stay flat with paths unchanged; no file of
  `hooks/`, `utils/`, `requests/`, `schemas/`, `types.ts` or `constants.ts` moves (except
  AC-4). _(D-04-35, D-04-39, D-04-40, context R1–R3)_
- **AC-2** Given a `.tsx` file directly in `src/features/contributions/components` or
  `src/components/ui`, then `src/components/component-folders.spec.ts` fails and its message names
  the file by its path relative to `src/`; flat `.ts` files and files in sub-folders pass; both
  real roots pass. _(D-04-35, US-00-27-web AC-2)_
- **AC-3** Given the Contributions List, its filters, the Add, Edit, Delete dialogs, Restore and
  the Goal Details section, then nothing visible changes: every existing spec passes with the
  expectations it had, changed only in import and `vi.mock` paths (the guard spec of AC-2 is the
  one spec whose cases change); `features/contributions/index.ts` is byte-for-byte unchanged;
  `pnpm --filter @archipelago/web lint typecheck test build` pass with no new warning.
  _(D-04-35, NFR-005, NFR-006, NFR-007)_
- **AC-4** Given a value checked for the `YYYY-MM-DD` shape in the web, then
  `src/lib/utils/is-date-shape.ts` exports `isDateShape(value: unknown): value is string`, used by
  `lib/api/get-today.ts`, `lib/api/get-week-of.ts`, `lib/api/get-goal.ts` (`deadline`),
  `features/contributions/requests/get-week-of-date.ts` and `app/api/weeks/of/route.ts`;
  `features/contributions/server.ts` no longer exports it; no `DATE_SHAPE`, `ISO_DATE` or other
  copy of the shape regex is left in `src/`; `lib/utils/is-calendar-date.ts` is unchanged; the
  existing spec moves with it, expectations unchanged. _(EPIC_REVIEW F4, D-04-36 item 2, C1, C2,
  ADR-006, ADR-014)_

## Out of scope

- Moving any `hooks/`, `utils/`, `requests/`, `schemas/` file of the feature (D-04-39), except
  `utils/is-date-shape.ts` and its spec (AC-4).
- Renaming a component, a part or a spec; any change to component code beyond import lines.
- `lib/utils/is-calendar-date.ts` (D-03-16): a real-date check, not the shape check.
- Other areas (`components/layout`, `features/i18n|auth|projects|goals`): US-00-28…32-web
  (D-04-36 item 1).
- D-04-29 (Goal Details slot): kept as is; `GoalContributions` keeps its export and path, and
  `features/goals` still imports nothing from contributions.
- Docs edits: promotions are made at HUMAN_ACCEPTANCE (Open points).

## Design — web

### Route

None. No `app/` page or layout changes. Only `app/api/weeks/of/route.ts` changes, and only its
import line (AC-4). `./components/<name>` → `<name>/index.tsx` resolution comes from
`apps/web/tsconfig.json` (`moduleResolution: "bundler"`) and Vitest, not from Next.js. Next.js
leaves folders outside `app/` to the project
(`apps/web/node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md` →
"Store project files outside of `app`").

### Move table

All paths are under `src/features/contributions/components/`. Use `git mv` so Git shows renames.
Rules:

- A main `<m>.tsx` becomes `<m>/index.tsx`, and `<m>.spec.tsx` becomes `<m>/index.spec.tsx`.
- A part `<p>.tsx` becomes `<folder>/<p>.tsx`, with `<p>.spec.tsx` beside it under the same name.
- A part is a component whose only non-spec importers are files of one folder. A component with
  importers in two folders, or one exported from `index.ts`, is a main (D-04-40).
- Importers in `src/test/` harnesses and in `hooks/` specs do not count.

Mains exported from `index.ts` (14), with their parts and extra specs:

- `contribution-list/`: `contribution-list-filtered-empty`, `contribution-table`,
  `contribution-row-restriction`, `contribution-restore-action`, `contribution-delete-action`,
  `contribution-edit-action`.
- `contribution-form-gate/`: `add-contribution-dialog`.
- `contribution-list-empty-gate/`: `contribution-list-empty`, `contribution-no-goal`.
- `contribution-filter-gate/`: `contribution-filter-bar`, `contribution-clear-focus`.
- `contribution-range-total-gate/`: `contribution-range-total`.
- `contribution-saved-region/`: `contribution-saved-gate`, `contribution-saved-line`; extra spec
  `saved-contribution-activity.spec.tsx`.
- `goal-contributions/`: `goal-contributions-gate`, `goal-contributions-skeleton`,
  `goal-add-contribution`, `goal-contributions-view`, `goal-contribution-dialog`,
  `goal-contribution-locked`, `goal-contribution-table`, `goal-contributions-frame`,
  `goal-contributions-skeleton-body`.
- `contribution-edit-gate/`: `edit-contribution`, `edit-contribution-dialog`,
  `edit-contribution-form`; extra spec `edit-contribution-states.spec.tsx`.
- `delete-contribution/`: `delete-contribution-dialog`; extra spec
  `delete-contribution-states.spec.tsx`.
- No parts: `contribution-table-fallback/`, `add-contribution/`, `contribution-add-action/`,
  `contribution-filter-fallback/`, `restore-contribution/`.

Mains because two folders import them (6), each with its importing folders:

- `add-contribution-trigger/`: `contribution-add-action`, `contribution-list-empty-gate`,
  `goal-contributions`.
- `contribution-filter-grid/`: `contribution-filter-gate`, `contribution-filter-fallback`.
- `contribution-form/`: `contribution-form-gate`, `goal-contributions`; extra spec
  `contribution-form-fixed.spec.tsx`.
- `contribution-form-view/`: `contribution-form`, `contribution-edit-gate`. Parts:
  `cross-week-line`, `day-total-warning`.
- `contribution-list-error/`: `contribution-list`, `goal-contributions`.
- `contribution-table-frame/`: `contribution-list`, `contribution-table-fallback`.

Each part keeps its spec where one exists. Parts without a spec: `add-contribution-dialog`,
`contribution-edit-action`, `cross-week-line`, `edit-contribution-form`, `goal-add-contribution`,
`goal-contributions-frame`, `goal-contributions-skeleton-body`. The one main without a spec is
`contribution-form-view`.

**Extra specs**: these four specs match no component's name. Each keeps its name and goes in the
folder of the component its `describe` blocks test (context R3):

- `contribution-form-fixed`: ContributionForm with a fixed Goal.
- `edit-contribution-states`: the Edit flow's states.
- `delete-contribution-states`: Delete refusals.
- `saved-contribution-activity`: the saved line.

**Stay flat, paths unchanged** (context R2, D-04-37): `delete-contribution-context.ts`,
`edit-contribution-context.ts`, `restore-contribution-context.ts`,
`saved-contribution-context.ts`.

Totals: 49 `.tsx` = 20 mains + 29 parts. 45 specs, all `.spec.tsx`: 19 `index.spec.tsx`, 22 part
specs and 4 extra specs. 4 flat `.ts`. After the move, `components/` holds no `.tsx` file directly.

### Import rules after the move

- Same folder: `./<file>`.
- A spec importing its own folder's main: `./index`.
- Another folder's main, or a flat context: `../<name>` (e.g. `../add-contribution-trigger`,
  `../delete-contribution-context`).
- `hooks/`, `utils/`, `types`, `constants`: `../../<role>/…`. Each of today's `../` imports goes
  one level up.
- `@/…` and package imports: unchanged.
- Anything outside `components/`: unchanged, except the list below.

`vi.mock` paths change the same way, and the plan and review check each one, because a stale
string is not typechecked and silently stops mocking:

- `vi.mock('../utils/require-contribution-form')` in the specs of `contribution-add-action`,
  `contribution-form-gate` and `contribution-list-empty-gate`.
- `vi.mock('../hooks/use-contribution-list')` (`contribution-list`) and
  `vi.mock('../hooks/use-goal-contributions')` (`goal-contributions-view`).
- `vi.mock('./add-contribution-trigger')` in the specs of `contribution-add-action`,
  `contribution-list-empty-gate` and `goal-contributions-gate`. Each becomes
  `../add-contribution-trigger`.

Each mock path must resolve to the same file that the component under test imports.

Import paths that change outside `components/`:

- `src/test/contribution-form-harness.tsx`: `add-contribution-dialog` → `contribution-form-gate/add-contribution-dialog`.
- `src/test/edit-contribution-harness.tsx`: the same `add-contribution-dialog` change;
  `contribution-edit-action` → `contribution-list/…`; `edit-contribution` →
  `contribution-edit-gate/…`.
- `src/test/delete-contribution-harness.tsx`: `contribution-delete-action` →
  `contribution-list/…`.
- `src/test/goal-contribution-harness.tsx`: `goal-add-contribution` and
  `goal-contribution-dialog` → `goal-contributions/…`.
- `src/test/restore-contribution-harness.tsx`: `contribution-table` → `contribution-list/…`.
- `hooks/use-contribution-form-saved.spec.tsx`: `../components/add-contribution-dialog` →
  `../components/contribution-form-gate/add-contribution-dialog`.

The following imports stay byte-for-byte the same:

- every import of a main or a context: the harnesses, `hooks/*.ts`, the other `hooks/` specs and
  `saved-contribution-harness.tsx`;
- the 14 component lines of `index.ts`;
- every `app/` import.

### Tests and guard

- `src/components/component-folders.spec.ts`:
  - `GUARDED_ROOTS = ['components/ui', 'features/contributions/components']`, resolved against
    `src/` (`new URL('..', import.meta.url)`).
  - The case title and the reported entries use the path relative to `src/`
    (`features/contributions/components/x.tsx`).
  - The header comment names both roots.
  - The three fixture cases are unchanged.
  - A missing root still throws, so a wrong path fails.
- `utils/is-date-shape.spec.ts`: `git mv` to `src/lib/utils/`. Its cases and its
  `./is-date-shape` import are unchanged.
- Every other spec: only its import and `vi.mock` paths change (above).

Scanners that need no change, because they descend directories or classify by path:

- `features/server-entries.spec.ts`
- `styles/theme.spec.ts`
- `intl-scan.spec.ts`
- `session-gating.spec.ts`

No spec under `features/contributions` reads a source file (`readFileSync`).

### `isDateShape` (AC-4)

- `lib/utils/is-date-shape.ts`: `git mv` from `features/contributions/utils/`. Content and doc
  comment are unchanged. It is not `server-only`, because the browser-side request uses it.
- `lib/api/get-today.ts`, `lib/api/get-week-of.ts`: remove the private `DATE_SHAPE` and
  `isDate`. Import `isDateShape` from `@/lib/utils/is-date-shape` and call it in their place.
  `import 'server-only'` stays first.
- `lib/api/get-goal.ts`: remove `ISO_DATE`. `deadline` is valid when
  `deadline === null || isDateShape(deadline)` (C2).
- `features/contributions/requests/get-week-of-date.ts`: `../utils/is-date-shape` →
  `@/lib/utils/is-date-shape`.
- `app/api/weeks/of/route.ts`: `@/features/contributions/server` → `@/lib/utils/is-date-shape`.
- `features/contributions/server.ts`: delete the `isDateShape` line (C1). Every other line is
  unchanged.

The direction rule holds: `lib` imports `lib/utils` only, never a feature (pattern 08).

Proof:

- The moved spec covers the helper's behaviour.
- The existing `get-today`, `get-week-of` and `get-goal` specs, and the specs of
  `requests/get-week-of-date` and `weeks/of`, cover the callers with unchanged expectations.
- "No other copy left" is proven by a command recorded in `implementation.md`, not by a new spec:
  `grep -rnE 'DATE_SHAPE|ISO_DATE|d\{4\}-' apps/web/src` must list only
  `lib/utils/is-date-shape.ts`. The grouped regex `(\d{4})-` in `is-calendar-date.ts` does not
  match this pattern. A one-off grep is enough here, because the
  check is a rule of this story's diff, not a lasting repository rule.

### Components, Form, UI states, BFF and data

- No component is added or changed beyond its import lines, and each file keeps its role
  (pattern 08). Every `'use client'` line stays where it is.
- No form, state, request, route-handler behaviour or session change. The `weeks/of` handler
  answers the same `400 validation_failed` for a malformed `date`.

### Design, Strings

None: no visible change, no token or class, no `en`/`uk` key.

### Accessibility

Unchanged; carried by the moved specs (dialog focus, filter keyboard, Goal Details section)
(NFR-005, NFR-006, NFR-007).

## Open points

- **Context drift (non-blocking).** `context.md` counts `delete-contribution.spec.ts` as one
  `.ts` spec. The file is `delete-contribution.spec.tsx`, so all 45 specs are `.tsx`. There is no
  `.spec.ts` in `components/`.
- **AC-1 evidence:**
  - the AC-2 guard (no flat `.tsx`);
  - `typecheck` and `build` resolving every import;
  - the test run with every `vi.mock` above still mocking;
  - `git diff -M --stat`, which shows renames only, plus import-line edits.
- **Size exception (story Notes):** a mass rename. Read it with rename detection.
- **Promote at HUMAN_ACCEPTANCE** (context R10). These go into web pattern 08:
  - D-04-39: a feature's single-owner hooks and utils stay in its role folders.
  - D-04-40: parts sit flat in the top owner's folder, and a component imported from two folders
    gets its own folder.
  - The guard covers feature roots too: `GUARDED_ROOTS` holds `src/`-relative paths, and each
    later area appends its root.
  - Optionally, a line saying `isDateShape` in `lib/utils` is the one shape check.

  A grep of `docs/architecture/module-map.md`, `apps/web/docs`, `apps/web/README.md` and
  `apps/web/AGENTS.md` finds no stale path to a Contributions component or to `is-date-shape`.
