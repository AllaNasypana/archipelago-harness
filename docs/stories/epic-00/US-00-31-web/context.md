---
artifact_type: context
story: US-00-31-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T17:52:37Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-31-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 3bd01bc80b2e }
  - { path: apps/web/docs/web-patterns.md, commit: 3bd01bc80b2e }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 3bd01bc80b2e }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
  - { path: docs/architecture/module-map.md, commit: 50121c065dd6 }
---

# US-00-31-web — Context

## Story in one line

Move the 38 component files (and 38 specs) of `apps/web/src/features/goals/components` into one
kebab-case folder per top-level component, parts flat inside their owner's folder (D-04-35,
D-04-40), add the root to the flat-`.tsx` guard of US-00-27-web, rewrite only import paths; no
visible change, the Contributions slot of Goal Details stays a prop (D-04-29), and the same public
imports through `features/goals/index.ts`.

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

#### D-04-29 — Goal Details takes the Contributions section as a slot

> - **Decision:** `features/goals` never imports `features/contributions` (which already imports
>   `@/features/goals`). The `app/` Goal Details page (or `GoalDetailsGate`) passes the
>   Contributions section into `GoalDetails` as a slot prop, rendered after Progress only when the
>   Goal loaded — the one-way direction `projects` → `goals` already has. Later Goal Details work
>   (Add Contribution, US-04-12-web) goes through that slot.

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

#### FR-050 — Unsaved changes in create and edit forms (Create / Edit Goal keep it)

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.

> - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.

> - Given the user presses **Cancel** on the form, then the form is left without a question.

> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.

#### FR-051 — Enter in create and edit forms (Create / Edit Goal keep it)

> - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.

> - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).

> - Given a multi-line text field, then Enter adds a new line.

> - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.

### docs/adr/ADR-001-web-testing.md

#### Decision 1 — specs next to the code

> - Same runner, versions and conventions as `apps/api`: `*.spec.ts(x)` next to the code,
>   Vitest globals, `pnpm test`.

Not quoted: the EPIC-04 epic (§1–§10 hold no passage on code layout), the PRD and the design
README; the story changes nothing visible, so no design correction or mockup binds it. ADR-021 is
`Proposed` (not binding). No other ADR applies to a move without behaviour change.

## Existing code

All paths under `apps/web/src/`; importer map from a scan of `src/` at c2a9997.

| What                                                                    | Where                                                                                                                                 | Use                                                                                                                                                                                                                                |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Flat-`.tsx` guard, `GUARDED_ROOTS` (7)                                  | `components/component-folders.spec.ts`                                                                                                | append `features/goals/components`; update its comment and `describe` title (AC-2)                                                                                                                                                 |
| Public entries                                                          | `features/goals/index.ts` (16 component exports, all `./components/<name>`, plus utils/constants), `server.ts` (no component)         | lines stay byte-for-byte (AC-4): each component export targets a top-level folder (R1)                                                                                                                                             |
| Callers through `@/features/goals`                                      | 37 files in `app/**`, `features/projects`, `features/contributions` (Project Details Goals section uses `GoalTable`, `GoalListError`) | unchanged                                                                                                                                                                                                                          |
| Deep import from outside (one spec)                                     | `app/[locale]/(protected)/goals/(list)/page.spec.tsx:14` → `@/features/goals/components/goal-filter-bar`                              | stays byte-for-byte (R11); no other file outside the feature imports `features/goals/components/*`                                                                                                                                 |
| Role-folder imports in components                                       | 33 files: `../utils/*` (47), `../hooks/*` (10), `../types` (10), `../constants` (6)                                                   | all become `../../…`, also the `vi.mock('../…')` of 8 specs: `create-goal-gate`, `edit-goal-gate`, `goal-details-gate`, `goal-filter-gate`, `goal-list-create-action`, `goal-list-empty-gate`, `goal-list-empty-when`, `goal-list` |
| Specs with `./` component mocks                                         | `create-goal-gate`, `edit-goal-gate`, `goal-details-gate`, `goal-filter-gate`, `goal-list-empty-gate` specs                           | a mock whose target moves to another top folder becomes `../<name>`: `./create-goal-form`, `./goal-load-error` (two gate specs), `./goal-list-error`, and `./goal-filter-bar` (R11); the rest stay `./` (same folder)              |
| Contributions slot (D-04-29)                                            | `goal-details-gate.tsx`, `goal-details.tsx` (`contributions: ReactNode`)                                                              | unchanged; `features/goals` still imports nothing of `features/contributions`                                                                                                                                                      |
| `hooks/`, `utils/`, `requests/`, `schemas/`, `constants.ts`, `types.ts` | `features/goals/*`                                                                                                                    | stay where they are (D-04-39); none imports `../components/*`                                                                                                                                                                      |
| Directory scanners, Vitest `include`                                    | `styles/theme.spec.ts`, `intl-scan.spec.ts`, Vitest `src/**/*.spec.{ts,tsx}`                                                          | descend recursively; no literal path to a Goals component in `src/`, the ESLint or Vitest config                                                                                                                                   |
| `@/` resolving to `<name>/index.tsx`                                    | `apps/web/tsconfig.json` (`moduleResolution: "bundler"`), Vitest `tsconfigPaths`                                                      | no Next.js API involved; folders outside `app/` are the project's (`apps/web/node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md` → "Store project files outside of `app`")                              |
| Import style after a move (precedent)                                   | `features/projects/components/*`, `features/contributions/components/*`                                                               | sibling top folder `../<name>`; role folders `../../hooks/…`, `../../utils/…`, `../../types`, `../../constants`; same-folder part `./<name>`; main's spec `./index`                                                                |

## Answered by the repository

`index.ts` exports count as importers outside any component folder (US-00-30-web R1 precedent).

| #   | Question                                             | Answer                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Source                                                              |
| --- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| R1  | Which components get a top-level folder?             | The 16 exported by `index.ts` (`create-goal-fallback`, `create-goal-form`, `create-goal-gate`, `edit-goal-fallback`, `edit-goal-gate`, `goal-details-fallback`, `goal-details-gate`, `goal-filter-fallback`, `goal-filter-gate`, `goal-list`, `goal-list-create-action`, `goal-list-empty-gate`, `goal-list-error`, `goal-not-found`, `goal-table`, `goal-table-fallback`) plus 4 shared: `goal-fields` (`create-goal-form/`, `edit-goal-gate/` via `edit-goal-form`), `goal-load-error` (both `edit-goal-gate/` and `goal-details-gate/`), `goal-status-badge` (`goal-details-gate/` via `goal-details`, and `goal-table/`), `goal-table-frame` (`goal-table/`, `goal-table-fallback/`); `goal-filter-bar`: R11. 21 folders | D-04-40, importer map                                               |
| R2  | Which are flat parts, and of which folder?           | `create-goal-gate/`: `create-goal-load-error`, `create-goal-no-projects`. `edit-goal-gate/`: `edit-goal`, `edit-goal-form` (part of a part). `goal-details-gate/`: `goal-details`, `goal-banner`, `goal-edit-link`, `goal-overdue-badge`, `goal-progress`, `goal-state-actions`, `archive-goal-dialog`, `complete-goal-dialog`. `goal-list-empty-gate/`: `goal-list-empty`, `goal-list-empty-when`, `goal-list-empty-focus`, `goal-list-filtered-empty`. `goal-fields/`: `goal-project-text`. 17 parts; 21 + 17 = 38 files                                                                                                                                                                                                   | D-04-40                                                             |
| R3  | Spec file names?                                     | Main's spec → `index.spec.tsx`; a part keeps its name. 37 component specs (`goal-table-frame` has none) + 1 spec matching no component                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | pattern 08; projects/auth precedent                                 |
| R4  | Where does `goal-clear-no-goals-yet.spec.tsx` go?    | It renders `GoalFilterBar` and `GoalListEmptyFocus` and proves the focus landing of the latter: beside `goal-list-empty-focus` in `goal-list-empty-gate/`, keeping its name; its `./goal-filter-bar` import becomes `../goal-filter-bar` (R11)                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | US-04-22-web clarification (R3: "beside the component they render") |
| R5  | Do the feature's single-owner hooks/utils move?      | No                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | D-04-39                                                             |
| R6  | Nested sub-folders?                                  | None                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | D-04-40                                                             |
| R7  | Does the Contributions slot change?                  | No: `GoalDetailsGate` / `GoalDetails` keep the `contributions` prop; only their files move                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | D-04-29, story Notes                                                |
| R8  | Stale doc paths?                                     | `docs/runbooks/keyboard-verification.md` names `create-goal-form.spec.tsx`, `goal-fields.spec.tsx`, `goal-table.spec.tsx` (become `index.spec.tsx`; GF-3/4/5/15, GL-8, §n/a lines). Web stories do not write runbooks: Promote item at HUMAN_ACCEPTANCE, as US-00-30-web R6. No web pattern or module-map line names a Goals component file                                                                                                                                                                                                                                                                                                                                                                                  | grep; US-00-30-web clarification                                    |
| R9  | Is the placement of D-04-36 still "to be confirmed"? | No: D-04-36 is `DECIDED`; the backlog row is `ACTIVE`. Story change for the clarifier: `epic_refs` gain D-04-37, D-04-39, D-04-40 (and D-04-29 for the slot), as US-00-30-web did                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `decisions.md`, `backlog.md`                                        |
| R10 | Git renames?                                         | A mass rename; reviewers read it with `git diff -M --stat` (justified size exception, story Notes)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | story; `dependency_spec` Open points                                |
| R11 | Is `goal-filter-bar` a part of `goal-filter-gate/`?  | No: its own top-level folder. Besides `goal-filter-gate/` it is deep-imported by `app/[locale]/(protected)/goals/(list)/page.spec.tsx:14`, an importer outside any component folder that D-04-40 does not exempt (only `src/test/` harnesses), so not all its importers are in one folder; and AC-4 is read as "outside deep imports unchanged byte-for-byte" (US-00-29-web). The human may veto at CLARIFICATION (then: a part of `goal-filter-gate/`, 20 + 18, and that spec's import rewritten)                                                                                                                                                                                                                           | D-04-40; US-00-29-web clarification → Spec checklist                |

## Questions for the human

None: D-04-35, D-04-39, D-04-40 and D-04-29 with the importer map (R1, R2, R4, R11) settle every
placement.

## Needs an ADR

None.

## Drift

None. (Story Notes "Placement D-04-36 (to be confirmed)" is outdated, not a conflict: R9.)

## Mockups (web)

None: no visible change.
