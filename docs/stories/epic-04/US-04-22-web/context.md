---
artifact_type: context
story: US-04-22-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T13:10:04Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-22-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 7a400c55fabc }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 7a400c55fabc }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
  - { path: docs/architecture/module-map.md, commit: 50121c065dd6 }
---

# US-04-22-web — Context

## Story in one line

A move with no visible change. Each component in `apps/web/src/features/contributions/components`
gets its own kebab-case folder, following the rule US-00-27-web set and promoted to web pattern 08
(D-04-35, D-04-37). The repository guard is extended to this folder. A single `isDateShape` in
`src/lib/utils/` replaces the three copies of the `YYYY-MM-DD` shape check (EPIC_REVIEW F4,
D-04-36 item 2). This puts the area in the new layout before the Project stories US-04-23…25-web.

## Sources

### docs/stories/epic-04/decisions.md

#### D-04-35 — One folder per component in `apps/web`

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

#### D-04-36 item 1 — one story per area

> 1. One web story per area (`story_rules.small`: one feature folder), each a move with import
>    rewrites and no visible change: `components/ui` first (US-00-27-web, it sets and promotes
>    the rule), then `features/contributions` (US-04-22-web) before the Project stories so they
>    are written in the new layout, then `components/layout` with `features/i18n`
>    (US-00-28-web; i18n has three components; replaced by US-00-32-web, which adds
>    `src/providers`, D-04-38), `features/auth` (US-00-29-web),
>    `features/projects` (US-00-30-web), `features/goals` (US-00-31-web). Foundation IDs except
>    `contributions`, which is this epic's feature.

#### D-04-36 item 2 — F4

> 2. Epic review F4 (`DATE_SHAPE` written three times) is fixed in US-04-22-web: one
>    `isDateShape` in `src/lib/utils/`, used by `lib/api/get-today.ts`, `lib/api/get-week-of.ts`,
>    the Contributions feature and `app/api/weeks/of/route.ts`.

#### D-04-37 — Where a component's hooks, helpers and shared files live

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

#### D-04-29 — the Goal Details slot (direction kept by the move)

> - **Decision:** `features/goals` never imports `features/contributions` (which already imports
>   `@/features/goals`). The `app/` Goal Details page (or `GoalDetailsGate`) passes the
>   Contributions section into `GoalDetails` as a slot prop, rendered after Progress only when the
>   Goal loaded — the one-way direction `projects` → `goals` already has. Later Goal Details work
>   (Add Contribution, US-04-12-web) goes through that slot.

### docs/product/archipelago-business-requirements.md

#### NFR-005 — Accessibility

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-006 — Devices

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007 — Visual direction

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/adr/ADR-014-weeks-module.md

#### Decision → Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — calendar dates

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
>   name (e.g. `Europe/Kyiv`) is stored next to it.

### docs/adr/ADR-001-web-testing.md

#### Decision 1 — tests next to the code

> - Same runner, versions and conventions as `apps/api`: `*.spec.ts(x)` next to the code,
>   Vitest globals, `pnpm test`.

## Existing code

All paths are under `apps/web/src/`. The data comes from the tree at the base commit 7a400c5.

### The dependency (US-00-27-web, DONE)

Later stages read its `spec.md` in full. This story reuses the following from it:

| What                                        | Where                                                                                                                                          | Use                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Folder rule, promoted                       | pattern 08: "Every component of `components/ui` has its own kebab-case folder …"; "No `index.ts` inside subfolders, except a component folder" | Same shape here: main in `index.tsx`, its spec in `index.spec.tsx`, parts and their specs beside it under their current names (spec → Move table)                                                                                                                                                                                                                                                                                               |
| Guard                                       | `components/component-folders.spec.ts`                                                                                                         | `GUARDED_ROOTS = ['ui']` is resolved against `src/components/` (`fileURLToPath(new URL('.', import.meta.url))`). `features/contributions/components` sits outside that root, so it cannot be appended as a sibling name; the spec must change how it builds the root path. The guard flags only flat `.tsx` files. Flat `.ts` files (contexts, `delete-contribution.spec.ts`) pass. Pattern 08: "a later area adds its root to `GUARDED_ROOTS`" |
| Import rules                                | dependency spec → "Import rules after the move"                                                                                                | Same folder → `./<file>`. A spec importing its own main → `./index`. Callers outside the folder keep their import path                                                                                                                                                                                                                                                                                                                          |
| Resolution of `<name>` → `<name>/index.tsx` | `apps/web/tsconfig.json` (`moduleResolution: "bundler"`, `paths "@/*"`), Vitest `resolve.tsconfigPaths`                                        | Nothing in Next.js is involved. Next.js leaves folders outside `app/` to the project: `apps/web/node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md` → "Store project files outside of `app`"                                                                                                                                                                                                                         |
| Size exception                              | dependency spec → Open points                                                                                                                  | The diff is a mass rename; read it with `git diff -M --stat`                                                                                                                                                                                                                                                                                                                                                                                    |

### `features/contributions/components` today

The folder holds 49 `.tsx` components and 4 `.ts` contexts, the "53 components" of the story. It
also holds 45 specs: 44 `.spec.tsx` and `delete-contribution.spec.ts`.

The table lists each component's importers. Spec files are left out. **P** marks a component
exported from `features/contributions/index.ts`; its path there (`./components/<name>`) stays
valid after the move.

| Component                                                                                | Non-spec importers                                                                                 |
| ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `contribution-list` **P**                                                                | — (layout)                                                                                         |
| `contribution-table-fallback` **P**                                                      | `contribution-list`                                                                                |
| `add-contribution` **P**                                                                 | harnesses                                                                                          |
| `contribution-add-action` **P**                                                          | —                                                                                                  |
| `contribution-form-gate` **P**                                                           | —                                                                                                  |
| `contribution-list-empty-gate` **P**                                                     | —                                                                                                  |
| `contribution-filter-gate` **P**                                                         | —                                                                                                  |
| `contribution-filter-fallback` **P**                                                     | —                                                                                                  |
| `contribution-range-total-gate` **P**                                                    | —                                                                                                  |
| `contribution-saved-region` **P**                                                        | —                                                                                                  |
| `goal-contributions` **P**                                                               | — (Goal Details page, D-04-29)                                                                     |
| `contribution-edit-gate` **P**                                                           | —                                                                                                  |
| `delete-contribution` **P**                                                              | harness                                                                                            |
| `restore-contribution` **P**                                                             | harness                                                                                            |
| `add-contribution-trigger`                                                               | `goal-contributions-gate`, `contribution-list-empty-gate`, `contribution-add-action`, harnesses    |
| `add-contribution-dialog`                                                                | `contribution-form-gate`, harnesses                                                                |
| `contribution-clear-focus`                                                               | `contribution-filter-gate`                                                                         |
| `contribution-filter-bar`                                                                | `contribution-filter-gate`                                                                         |
| `contribution-filter-grid`                                                               | `contribution-filter-bar`, `contribution-filter-fallback`                                          |
| `contribution-form`                                                                      | `add-contribution-dialog`, `goal-contribution-dialog`                                              |
| `contribution-form-view`                                                                 | `contribution-form`, `edit-contribution-form`                                                      |
| `cross-week-line`, `day-total-warning`                                                   | `contribution-form-view`                                                                           |
| `contribution-list-empty`, `contribution-no-goal`                                        | `contribution-list-empty-gate`                                                                     |
| `contribution-list-error`                                                                | `contribution-list`, `goal-contributions-view`                                                     |
| `contribution-list-filtered-empty`                                                       | `contribution-list`                                                                                |
| `contribution-table`                                                                     | `contribution-list`, harness                                                                       |
| `contribution-table-frame`                                                               | `contribution-table`, `contribution-table-fallback`                                                |
| `contribution-row-restriction`, `contribution-delete-action`, `contribution-edit-action` | `contribution-table` (the two actions: harnesses as well)                                          |
| `contribution-restore-action`                                                            | `contribution-row-restriction`                                                                     |
| `contribution-range-total`                                                               | `contribution-range-total-gate`                                                                    |
| `contribution-saved-gate`                                                                | `contribution-saved-region`                                                                        |
| `contribution-saved-line`                                                                | `contribution-saved-gate`                                                                          |
| `edit-contribution`                                                                      | `contribution-edit-gate`, harness                                                                  |
| `edit-contribution-dialog`                                                               | `edit-contribution`                                                                                |
| `edit-contribution-form`                                                                 | `edit-contribution-dialog`                                                                         |
| `delete-contribution-dialog`                                                             | `delete-contribution`                                                                              |
| `goal-contributions-gate`, `goal-contributions-skeleton`, `goal-add-contribution`        | `goal-contributions` (`goal-add-contribution`: harness as well)                                    |
| `goal-contributions-view`, `goal-contribution-dialog`, `goal-contribution-locked`        | `goal-contributions-gate` (dialog: harness as well)                                                |
| `goal-contribution-table`                                                                | `goal-contributions-view`                                                                          |
| `goal-contributions-frame`, `goal-contributions-skeleton-body`                           | `goal-contributions-skeleton`, `goal-contributions-view`                                           |
| `delete-contribution-context.ts`                                                         | `delete-contribution`, `hooks/use-delete-contribution.ts`, `test/restore-contribution-harness.tsx` |
| `edit-contribution-context.ts`                                                           | `edit-contribution`, `hooks/use-edit-contribution.ts`, `test/restore-contribution-harness.tsx`     |
| `restore-contribution-context.ts`                                                        | `restore-contribution`, `hooks/use-restore-contribution.ts`                                        |
| `saved-contribution-context.ts`                                                          | `add-contribution`, `hooks/use-saved-contribution.ts`                                              |

- **Specs whose name matches no component.** `contribution-form-fixed.spec.tsx`,
  `delete-contribution-states.spec.tsx`, `edit-contribution-states.spec.tsx` and
  `saved-contribution-activity.spec.tsx` (the last renders `ContributionSavedLine`).
- **Deep importers outside the feature.** Six harnesses in `src/test/` import
  `@/features/contributions/components/<name>` (and `hooks/`, `utils/`, `types`):
  `saved-contribution-harness`, `delete-contribution-harness`, `edit-contribution-harness`,
  `contribution-form-harness`, `restore-contribution-harness` and `goal-contribution-harness`.
  Their import paths change for every component that becomes a part.
- **Relative imports from the feature's other folders.** These import `../components/<x>`: the
  hooks `use-edit-contribution`, `use-restore-contribution`, `use-saved-contribution` and
  `use-delete-contribution` (the contexts), and the specs `use-contribution-form-saved`,
  `use-saved-contribution-state`, `use-restore-contribution-state`, `use-delete-contribution` and
  `use-restore-contribution`.
- **Outside callers.** `app/` imports the feature only through `index.ts` / `server.ts`
  (`goals/[id]/page`, `contributions/(list)/layout` and `page`, and the `app/api/contributions*`
  and `weeks/of` route handlers). Those imports do not change.
- **Single-owner hooks and utils (for Q1).** These files have one component as their only
  non-spec importer: `hooks/` `use-contribution-clear-focus`, `-filters`, `-form`, `-list`,
  `-range-total`, `-saved-line`, `use-delete-contribution`, `use-edit-contribution-form`,
  `-state`, `use-edit-contribution`, `use-goal-contributions`, `use-restore-contribution-state`,
  `use-restore-contribution` and `use-saved-contribution-state`; `utils/`
  `contribution-restriction`, `goal-add-state` and `to-goal-contribution-form`.
- **Scanners that need no change.** `features/server-entries.spec.ts` resolves
  `/index.ts(x)` and classifies by the path `/features/<f>/(components|hooks)/`.
  `theme.spec.ts`, `intl-scan.spec.ts` and `session-gating.spec.ts` descend directory trees. No
  spec reads a literal path under `features/contributions/components`.

### The date-shape check (AC-4)

| Where                                                 | What                                                                                                                                                                        | Notes                                                                                                           |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `features/contributions/utils/is-date-shape.ts`       | `isDateShape(value: unknown): value is string` over `DATE_SHAPE = /^\d{4}-\d{2}-\d{2}$/`. Doc: "The `YYYY-MM-DD` shape only; whether it is a real day is the api's to say." | The function to move. Its spec `is-date-shape.spec.ts` (US-04-13-web AC-1: 3 accepts, 10 rejects) moves with it |
| `features/contributions/requests/get-week-of-date.ts` | imports `../utils/is-date-shape`                                                                                                                                            | The feature's only user                                                                                         |
| `features/contributions/server.ts:10`                 | `export { isDateShape } from './utils/is-date-shape';`                                                                                                                      | Its only consumer is `app/api/weeks/of/route.ts` (Q2)                                                           |
| `app/api/weeks/of/route.ts:2`                         | `import { isDateShape } from '@/features/contributions/server'`                                                                                                             | AC-4: import from `@/lib/utils/is-date-shape`                                                                   |
| `lib/api/get-today.ts:9-15`                           | private `DATE_SHAPE` + `isDate`                                                                                                                                             | Replace with `isDateShape`. `lib` may import `lib/utils`, but never a feature (pattern 08)                      |
| `lib/api/get-week-of.ts:9-13`                         | private `DATE_SHAPE` + `isDate`                                                                                                                                             | Same as `get-today.ts`                                                                                          |
| `lib/api/get-goal.ts:34,69`                           | `ISO_DATE = /^\d{4}-\d{2}-\d{2}$/` for `deadline`                                                                                                                           | The same regex under another name. AC-4 does not list it (Q3)                                                   |
| `lib/utils/is-calendar-date.ts`                       | `DATE = /^(\d{4})-(\d{2})-(\d{2})$/` plus a real-date check (D-03-16)                                                                                                       | A different check that Zod schemas use. It is out of AC-4 and stays                                             |

`lib/utils/` holds plain files named by role, each with its spec beside it (`is-calendar-date.ts`
plus `.spec.ts`). It is not `server-only`. `lib/auth/server-only.spec.ts` checks only `lib/auth`,
`lib/db` and `lib/api`.

## Answered by the repository

| #   | Question                                              | Answer                                                                                                                                                                                                                                                   | Source                                        |
| --- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| R1  | What does a component folder look like?               | The main is `index.tsx`, its spec `index.spec.tsx`. Parts and their specs sit beside it under their current names; part names are not changed                                                                                                            | D-04-35; pattern 08; dependency spec AC-1     |
| R2  | Where do the four `*-context.ts` files go?            | They stay flat in `components/`, path unchanged. Each one is imported from `hooks/` (outside the components area) and, for two of them, from a test harness: "imported from outside the area" (D-04-37). The guard flags only `.tsx`, so they pass       | D-04-37; importer table                       |
| R3  | Where does a spec go whose name matches no component? | Beside the component it renders, keeping its name (`select/select-search.spec.tsx` precedent)                                                                                                                                                            | dependency spec → Move table                  |
| R4  | Do `index.ts` and `server.ts` change?                 | `index.ts` keeps its 14 component lines unchanged: `./components/<name>` resolves to the folder. `server.ts` exports no component                                                                                                                        | D-04-35; tsconfig resolution                  |
| R5  | Do callers in `app/` change?                          | No. Only the `src/test/` harnesses and the feature's own relative imports change                                                                                                                                                                         | importer table                                |
| R6  | Is a part's part nested in a sub-folder?              | US-00-27-web had flat parts in the main's folder (`date-picker/` holds five parts). A nested chain is not covered there; see Q4                                                                                                                          | dependency spec                               |
| R7  | Strings, design, mockups, BFF?                        | None. No visible change; no `en`/`uk` key                                                                                                                                                                                                                | story "UI: no visible change. Strings: none." |
| R8  | Does a browser check apply?                           | No ADR requires one: ADR-021 is Proposed and not binding. AC-3 is proven by the unchanged specs plus `lint`, `typecheck`, `test` and `build`                                                                                                             | ADR-021 status; AGENTS.md §6                  |
| R9  | Does an epic section bind this story?                 | No. The story's refs are epic decisions (D-04-35…37) and the epic review's F4 as D-04-36 records it. No CON-AC changes                                                                                                                                   | story `epic_refs`                             |
| R10 | Promotion at acceptance?                              | The folder rule is already in pattern 08 (US-00-27-web). What to promote: the guard covering feature roots (if the spec changes its mechanism), and `isDateShape` in `lib/utils` (one line where pattern 08 lists shared helpers, if the owner wants it) | pattern 08; AGENTS.md §8                      |

## Questions for the human

### Q1 [scope] — blocking

- **Question:** Do the hooks and utils in `features/contributions/hooks/` and `utils/` that only
  one component uses move into that component's folder (17 files, listed under Existing code)?
  Or do they stay in the feature's role folders?
- **Why it matters:** D-04-37 says a single-owner hook or helper lives in the component's folder
  "also when it lives in `src/hooks` or `src/lib/utils` today". It does not name a feature's own
  `hooks/` or `utils/`. AC-1 names only "the components that belong only to it". Pattern 08's
  feature tree keeps `hooks/`, `utils/`, `requests/` and `schemas/` as role folders. Moving them
  roughly doubles the diff, changes the paths of their specs, and is the rule US-00-29…31-web
  will copy.
- **Recommended:** They stay. AC-1 covers components only, and pattern 08's feature layout keeps
  role folders. D-04-37's `src/hooks` / `src/lib/utils` lines concern code shared across the app.

### Q2 [scope]

- **Question:** Does `features/contributions/server.ts` drop `isDateShape` once the route imports
  it from `@/lib/utils/is-date-shape`? The alternative is to keep a re-export so that "`server.ts`
  export[s] the same names as before" (story Notes).
- **Why it matters:** The story Notes and AC-4 pull in opposite directions. Pattern 08 says
  "`index.ts` exports only what other modules use". After AC-4 nothing outside the feature uses
  it.
- **Recommended:** Drop it, and read the Notes as "no component export changes". The Contributions
  feature imports the helper from `@/lib/utils/is-date-shape` directly.

### Q3 [acceptance]

- **Question:** AC-4 says "no other `DATE_SHAPE` pattern is left". `lib/api/get-goal.ts:34` has
  the same regex as `ISO_DATE`, used to check `deadline`. Does it switch to `isDateShape` too?
- **Why it matters:** AC-4 lists four users and omits this one. A grep-based test of "no other
  pattern" would find it.
- **Recommended:** Include it: it is the same check (shape only, ADR-006 calendar date), and the
  change is one line in `lib/api`. Leave `lib/utils/is-calendar-date.ts` unchanged; it is a
  different rule (D-03-16).

### Q4 [terminology]

- **Question:** For a chain of single-owner components (`goal-contributions` → `-gate` → `-view`
  → `goal-contribution-table`; `contribution-list` → `contribution-table` → `-row-restriction` →
  `contribution-restore-action`), do all the descendants sit flat in the top owner's folder? Does
  a component used by two folders get its own top-level folder?
- **Why it matters:** The story Notes say grouping "follows the rule of US-00-27-web", which had
  only one level. This answer sets the tree: about 20 top-level folders, namely the 14 public
  components plus `add-contribution-trigger`, `contribution-filter-grid`, `contribution-form`,
  `contribution-form-view`, `contribution-list-error` and `contribution-table-frame`, with the
  other 29 components as flat parts.
- **Recommended:** Flat in the top owner's folder, with no nested sub-folders. A component with
  importers in two folders gets its own folder (the `dialog-overlay` precedent, dependency spec
  R5). So `contribution-filter-bar` and `contribution-clear-focus` go in `contribution-filter-gate/`.
  `contribution-filter-grid` (used by the bar and by the fallback) gets its own folder, and the
  Goal Details files go in `goal-contributions/`.

## Needs an ADR

None.

## Drift

None. The story's "53 components" counts the 49 `.tsx` components and the 4 `.ts` contexts. The
"45 tests" are 44 `.spec.tsx` and 1 `.spec.ts`.

## Mockups (web)

None: no visible change.
