---
artifact_type: context
story: US-00-30-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T17:34:48Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-30-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 3bd01bc80b2e }
  - { path: apps/web/docs/web-patterns.md, commit: 3bd01bc80b2e }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 3bd01bc80b2e }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
  - { path: docs/architecture/module-map.md, commit: 50121c065dd6 }
---

# US-00-30-web — Context

## Story in one line

Move the 26 component files (and 25 specs) of `apps/web/src/features/projects/components` into
one kebab-case folder per top-level component, parts flat inside their owner's folder (D-04-35,
D-04-40), add the root to the flat-`.tsx` guard of US-00-27-web, rewrite only import paths; no
visible change and the same public imports through `features/projects/index.ts`.

## Sources

### docs/stories/epic-04/decisions.md

#### D-04-35 — One folder per component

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

#### D-04-36 — item 1 (placement)

> 1. One web story per area (`story_rules.small`: one feature folder), each a move with import
>    rewrites and no visible change: `components/ui` first (US-00-27-web, it sets and promotes
>    the rule), then `features/contributions` (US-04-22-web) before the Project stories so they
>    are written in the new layout, then `components/layout` with `features/i18n`
>    (US-00-28-web; i18n has three components; replaced by US-00-32-web, which adds
>    `src/providers`, D-04-38), `features/auth` (US-00-29-web),
>    `features/projects` (US-00-30-web), `features/goals` (US-00-31-web). Foundation IDs except
>    `contributions`, which is this epic's feature.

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

#### D-04-39 — A feature's single-owner hooks and utils stay in its role folders

> - **Decision:** In `features/<feature>`, a hook or util used by one component only stays in the
>   feature's `hooks/` or `utils/` (pattern 08's feature tree), with its spec beside it; it does not
>   move into the component's folder. D-04-37's move of single-owner files concerns `src/hooks` and
>   `src/lib/utils` (code of `components/ui`, `components/layout`, `src/providers`), not a feature's
>   own role folders. The component folders of a feature hold components and their tests only.

#### D-04-40 — Parts of a component folder are flat; a shared component gets its own folder

> - **Decision:** Under `features/<feature>/components`, a component whose only importers are in one
>   component folder is a part of that folder and sits flat in it, also when it is a part of a
>   part (`goal-contributions/` holds its gate, view and table side by side): no nested
>   sub-folders. A component imported from two or more component folders gets its own top-level
>   folder (the `dialog-overlay` precedent of US-00-27-web). Test harnesses in `src/test/` do not
>   count as importers.

### docs/product/archipelago-business-requirements.md

#### NFR-005 — Accessibility (requirement, Forms, Dialogs, Tables)

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

#### NFR-006 — Devices

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007 — Visual direction

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### FR-050 — Unsaved changes in create and edit forms (Create / Edit Project keep it)

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.

> - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.

> - Given the user presses **Cancel** on the form, then the form is left without a question.

> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.

#### FR-051 — Enter in create and edit forms (Create / Edit Project keep it)

> - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.

> - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).

> - Given a multi-line text field, then Enter adds a new line.

> - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.

### docs/adr/ADR-001-web-testing.md

#### Decision 1 — specs next to the code

> - Same runner, versions and conventions as `apps/api`: `*.spec.ts(x)` next to the code,
>   Vitest globals, `pnpm test`.

Not quoted: the EPIC-04 epic, the PRD and the design README have no passage on code layout; the
story changes nothing visible, so no design correction or mockup binds it. ADR-021 is `Proposed`
(not binding). No other ADR applies to a move without behaviour change.

## Existing code

| What                                                                | Where                                                                                                        | Use                                                                                                                                                                                                               |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Flat-`.tsx` guard, `GUARDED_ROOTS` (6 roots today, `src/`-relative) | `apps/web/src/components/component-folders.spec.ts`                                                          | append `features/projects/components`; update its comment and `describe` title (AC-2)                                                                                                                             |
| Public entries                                                      | `features/projects/index.ts` (11 component exports, all `./components/<name>`), `server.ts` (no component)   | lines stay byte-for-byte (AC-4): each export targets a top-level folder                                                                                                                                           |
| External callers                                                    | `app/[locale]/(protected)/projects/**` pages, layouts and their specs; `app/api/projects/**` via `server.ts` | unchanged; no file outside the feature imports `features/projects/components/*`                                                                                                                                   |
| Import style after a move (precedent)                               | `features/contributions/components/*`, `features/auth/components/*`                                          | sibling top folder `../<name>`; role folders `../../hooks/…`, `../../utils/…`, `../../types`; same-folder part `./<name>`                                                                                         |
| Role-folder imports in components today                             | 10 targets: `../hooks/*` (6), `../types` (8 files), `../utils/*` (3)                                         | all become `../../…` (also in `vi.mock` of 5 specs: `project-status-filter`, `project-list`, `project-list-create-action`, `edit-project-gate`, `project-details-gate`)                                           |
| Specs with relative component mocks                                 | `project-goals-gate.spec`, `project-details.spec`, `edit-project-gate.spec`, `project-details-gate.spec`     | `vi.mock('./project-load-error')` → `'../project-load-error'` in the two gate specs; the other `./` mocks stay in the same folder                                                                                 |
| Directory scanners, Vitest `include`                                | `theme.spec.ts`, `intl-scan.spec.ts`, Vitest `src/**/*.spec.{ts,tsx}`                                        | descend recursively; no literal path to a Projects component exists in `src/` or the ESLint config (grep)                                                                                                         |
| `@/` resolving to `<name>/index.tsx`                                | `apps/web/tsconfig.json` (`moduleResolution: "bundler"`), Vitest `tsconfigPaths`                             | no Next.js API involved; Next.js leaves folders outside `app/` to the project (`apps/web/node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md` → "Store project files outside of `app`") |
| `hooks/`, `utils/`, `requests/`, `schemas/` of the feature          | `features/projects/*`                                                                                        | stay where they are (D-04-39)                                                                                                                                                                                     |

## Answered by the repository

Importer map at 9337cdd (grep of `apps/web/src`; `index.ts` exports are public mains).

| #   | Question                                                                                                                                                        | Answer                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Source                               |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| R1  | Which components get a top-level folder?                                                                                                                        | 14: the 11 exported by `index.ts` (`create-project-form`, `edit-project-fallback`, `edit-project-gate`, `project-details-fallback`, `project-details-gate`, `project-list-create-action`, `project-list`, `project-not-found`, `project-status-filter`, `project-status-filter-fallback`, `project-table-fallback`) plus `project-fields` (importers in `create-project-form/` and `edit-project-gate/`), `project-load-error` (both gates), `project-table-frame` (`project-list/` via `project-table`, and `project-table-fallback/`; precedent `contribution-table-frame`) | D-04-40, importer map                |
| R2  | Which are flat parts, and of which folder?                                                                                                                      | `edit-project-gate/`: `edit-project`, `edit-project-form` (part of a part). `project-details-gate/`: `project-details`, `project-edit-link`, `project-goals-gate`, `project-goals-section` (imported by `project-details` and `project-goals-gate`, both parts), `project-goals-empty`, `project-state-actions`, `archive-project-dialog`. `project-list/`: `project-list-empty`, `project-list-error`, `project-table`. 14 + 12 = 26 files                                                                                                                                   | D-04-40                              |
| R3  | Spec file names?                                                                                                                                                | Main's spec → `index.spec.tsx`; a part keeps its name (`project-details.spec.tsx`). 13 `index.spec.tsx` (`project-table-frame` has none) + 12 part specs = 25                                                                                                                                                                                                                                                                                                                                                                                                                 | pattern 08; auth precedent           |
| R4  | Do the feature's single-owner hooks/utils move?                                                                                                                 | No                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | D-04-39                              |
| R5  | Nested sub-folders?                                                                                                                                             | None                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | D-04-40                              |
| R6  | Stale doc paths (`09a-interactive-elements.md:50` `features/projects/components/project-table.tsx`; `12-tests.md:28` example `project-state-actions.spec.tsx`)? | Not edited by the story: Promote items at HUMAN_ACCEPTANCE, as US-00-27-web (spec → Out of scope, Open points)                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `dependency_spec`                    |
| R7  | Is the placement of D-04-36 still "to be confirmed"?                                                                                                            | No: D-04-36 is `DECIDED` and the backlog row is `ACTIVE`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `decisions.md`, `backlog.md`         |
| R8  | Git renames?                                                                                                                                                    | The diff is a mass rename; reviewers read it with `git diff -M --stat` (justified size exception, story Notes)                                                                                                                                                                                                                                                                                                                                                                                                                                                                | story; `dependency_spec` Open points |

## Questions for the human

None: D-04-35, D-04-39 and D-04-40 with the importer map (R1–R2) settle every placement.

## Needs an ADR

None.

## Drift

None.

## Mockups (web)

None: no visible change.
