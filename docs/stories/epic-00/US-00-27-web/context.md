---
artifact_type: context
story: US-00-27-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-11T11:51:31Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-27-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: ff9a7380b0f6 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: a35ed0ab8180 }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 5cbca0676551 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
  - { path: docs/architecture/module-map.md, commit: 50121c065dd6 }
---

# US-00-27-web — Context

## Story in one line

A pure move: every component of `apps/web/src/components/ui` (46 files, 28 specs today) goes
into its own kebab-case folder with its main component in the folder's index file and its
private parts and tests beside it, guarded by a repository test against flat component files;
no behaviour, visible or audible, changes, and callers keep `@/components/ui/<name>` (D-04-35).
It sets the layout rule the later area stories (US-04-22-web, US-00-28…31-web) follow and is
promoted to web pattern 08 at its HUMAN_ACCEPTANCE.

## Sources

### docs/stories/epic-04/decisions.md

#### D-04-35 — Decision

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
>    (US-00-28-web; i18n has three components), `features/auth` (US-00-29-web),
>    `features/projects` (US-00-30-web), `features/goals` (US-00-31-web). Foundation IDs except
>    `contributions`, which is this epic's feature.

#### D-04-37 — Decision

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

### docs/product/archipelago-business-requirements.md

#### NFR-005 — Requirement

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — Keyboard operation: Forms, Menus, Dialogs, Tables

> - Forms: the Tab order follows the visual order; Enter follows FR-051.
> - Menus: arrow-key navigation as in FR-045.
> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.
> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/adr/ADR-001-web-testing.md

#### Decision 1 — specs next to the code

> - Same runner, versions and conventions as `apps/api`: `*.spec.ts(x)` next to the code,
>   Vitest globals, `pnpm test`.

## Binding rules outside the quotes

- NFR-005/006/007 bind only as "nothing changes" (AC-3): the moved `confirm-dialog`,
  `form-dialog`, `sheet`, `dropdown-menu`, `select`, `date-picker` and field primitives keep
  their existing tests, which carry these rules.
- Web pattern 08 lines this story touches (read the topic in full): "No `index.ts` inside
  subfolders" (superseded for component folders by D-04-35); "Hooks used only by
  `components/layout` or `components/ui` live in `src/hooks`"; "A helper for `components/ui`,
  `components/layout` or `src/hooks` lives in `src/lib/utils/`"; "Tests sit next to the file
  they test". D-04-35 supersedes only the first; the other two collide with "parts beside the
  component" only if the human moves hooks or helpers (Q1).
- Pattern 09 names `button-variants.ts`, `popover-surface.ts` as style homes; pattern 10a names
  `field-surface.ts`. Their location is Q1.
- No ADR other than ADR-001 binds a file move. ADR-021 is `Proposed` (not binding). The epic,
  PRD and design README say nothing about folder layout.

## Existing code

Inventory of `apps/web/src/components/ui` (`ls`, 2026-12-11): 46 non-spec files, 28 specs.

### Components and their parts (from the import graph inside `ui`)

| Main component                   | Parts used only by it                                                              | Specs today                                                                              |
| -------------------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `DatePicker` (`date-picker.tsx`) | `date-picker-calendar`, `-caption`, `-day`, `-month-caption`, `-weekdays` (`.tsx`) | `date-picker.spec.tsx`, `date-picker-caption.spec.tsx`                                   |
| `Select` (`select.tsx`)          | `select-no-matches.tsx`, `select-search-field.tsx`                                 | `select.spec.tsx`, `select-search.spec.tsx` (tests `Select`; name does not match a file) |
| All others (one file each)       | —                                                                                  | a same-named `.spec.tsx` where one exists                                                |

Single-file components: `banner`, `button`, `button-link`, `clear-filters-link`, `confirm-dialog`,
`description-field`, `description-text`, `detail-row`, `details-skeleton`, `dialog-overlay`,
`dropdown-menu`, `error-toast`, `field`, `form-dialog`, `guarded-link`, `input`, `label`,
`load-more`, `page-header`, `page-state-block`, `password-input`, `pill-link`,
`pill-link-skeleton-row`, `priority-badge`, `priority-field`, `progress-bar`, `sheet`,
`state-block`, `textarea`, `toaster`, `tooltip`, `unsaved-changes-dialog`.

### Shared inside `ui` (no single owner)

| File                     | Kind      | Used by                                                                                                                                                                                                                     |
| ------------------------ | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dialog-overlay.tsx`     | component | `confirm-dialog`, `form-dialog`, `sheet` (its own folder by AC-1; Q1 if treated as a part)                                                                                                                                  |
| `button-variants.ts`     | variants  | `button`, `button-link`, `error-toast`, `date-picker-calendar`; outside `ui`: `components/layout/{app-error-page,brand-link}`, `features/i18n/.../locale-toggle`, `features/auth/.../resend-verification`, 15 feature specs |
| `field-surface.ts`       | surface   | `input`, `textarea`, `select`, `select-search-field`, `date-picker`; specs of input/textarea/select                                                                                                                         |
| `popover-surface.ts`     | surface   | `date-picker`, `dropdown-menu`, `select`                                                                                                                                                                                    |
| `field-label-id.ts`      | helper    | `field`, `date-picker`, `field.spec`; outside `ui`: `features/contributions/components/contribution-filter-bar.tsx`                                                                                                         |
| `toast-pause-context.ts` | context   | `toaster`; outside `ui`: `src/hooks/use-toast-lifetime.ts` (+ its spec)                                                                                                                                                     |

`label`, `description-text`, `page-header` (`PAGE_TITLE_ID`, also from
`src/test/{delete,restore}-contribution-harness.tsx`), `pill-link-skeleton-row` are imported from
outside `ui`: own folders, paths unchanged (AC-4).

### `src/hooks` and `src/lib/utils` used by exactly one `ui` component

| File                                                    | Only user                                                                                                                     |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `hooks/use-date-picker.ts` (+ spec)                     | `date-picker`                                                                                                                 |
| `hooks/use-select.ts` (+ spec)                          | `select`                                                                                                                      |
| `hooks/use-dropdown-menu.ts`                            | `dropdown-menu`                                                                                                               |
| `hooks/use-password-visibility.ts` (+ spec)             | `password-input`                                                                                                              |
| `hooks/use-toast-pause.ts` (+ spec)                     | `toaster`                                                                                                                     |
| `hooks/use-toast-lifetime.ts` (+ spec)                  | `error-toast`                                                                                                                 |
| `hooks/use-guarded-navigate.ts` (+ spec)                | `guarded-link`                                                                                                                |
| `hooks/use-form-dialog-content.ts`                      | `form-dialog`                                                                                                                 |
| `lib/utils/priority-badge-class.ts` (+ spec)            | `priority-badge`                                                                                                              |
| `lib/utils/calendar-date.ts` (+ spec)                   | the DatePicker family (`date-picker-calendar`, `date-picker-caption`, `use-date-picker`); also in the DatePicker source guard |
| `lib/utils/select-search.ts` (+ spec)                   | `select`                                                                                                                      |
| `lib/utils/date-picker-trigger.ts`, `select-trigger.ts` | not single-owner: also `lib/utils/form-enter-keydown`, `next-form-field`, a feature form                                      |

`use-form-dialog`, `use-form-dialog-state`, `use-form-dialog-value`, `use-error-toast` are used
by features too: they stay in `src/hooks` whatever Q1 decides.

### Tests and tooling the move touches

| What                                                                                          | Where                                                                                                                                                | Effect of the move                                                                                                                                         |
| --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repository test model for AC-2                                                                | `src/features/server-entries.spec.ts`                                                                                                                | Already resolves `/index.ts` and `/index.tsx`; proves its scanner on temp fixtures (`tempRoot`) — the model for AC-2's negative case                       |
| File read by literal path (not an import)                                                     | `src/styles/theme.spec.ts:236` (`components/ui/state-block.tsx`, `components/ui/page-state-block.tsx`)                                               | Fails after the move unless the path changes (Q3)                                                                                                          |
| Source guard that silently skips missing files                                                | `src/components/ui/date-picker.spec.tsx` "DatePicker source guards" (`FILES` relative to the spec, filtered by `existsSync`)                         | After the move the relative paths no longer exist and the guard passes **vacuously** with fewer files; the paths must be rewritten and the count kept (Q3) |
| `vi.mock('@/components/ui/error-toast')` (25 specs) and every `@/components/ui/<name>` import | features, layout, `app/`, providers, hooks, tests                                                                                                    | Unchanged: `moduleResolution: "bundler"` (`apps/web/tsconfig.json`) resolves the folder's `index.tsx`                                                      |
| Relative imports inside `ui` (`./button-variants`, `./field-surface`, …)                      | `src/components/ui/*`                                                                                                                                | Rewritten (AC-4 allows part paths to change)                                                                                                               |
| Comment naming a path                                                                         | `src/hooks/use-date-picker.spec.tsx:6`                                                                                                               | Stale text only                                                                                                                                            |
| Docs naming `components/ui/<file>.tsx`                                                        | patterns 03, 07, 09, 09a, 10a; `docs/architecture/module-map.md:76`; `apps/web/README.md:33,57`; `apps/web/AGENTS.md` tree                           | Stale paths after the move (Q5)                                                                                                                            |
| Directory scanners                                                                            | `styles/theme.spec.ts` `sourceFiles`, `features/i18n/utils/intl-scan.spec.ts`, `lib/auth/server-only.spec.ts`, `app/[locale]/session-gating.spec.ts` | Recursive (`readdirSync` with descent into folders) or rooted outside `components/ui`: unaffected                                                          |
| ESLint                                                                                        | `apps/web/eslint.config.mjs`                                                                                                                         | No rule on index files or `components/ui` paths                                                                                                            |

## Answered by the repository

| #   | Question                                                    | Answer                                                                                                       | Source                                          |
| --- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------- |
| R1  | Does the main component live in an index file?              | Yes, the folder's index file is the component; `@/components/ui/<name>` resolves to it                       | D-04-35                                         |
| R2  | Does this supersede "No `index.ts` inside subfolders"?      | Only for component folders; feature `index.ts` / `server.ts` stay the only public entries                    | D-04-35                                         |
| R3  | Do callers outside `ui` change their imports?               | No for main components; only part paths may change                                                           | story AC-4, D-04-35                             |
| R4  | Do other areas move in this story?                          | No: `components/layout`, features are US-00-28…31-web and US-04-22-web                                       | D-04-36 item 1                                  |
| R5  | Does a shared part (`dialog-overlay`) belong to one folder? | It is a component used by three: by AC-1 it gets its own folder (`dialog-overlay/index.tsx`), path unchanged | story AC-1, import graph                        |
| R6  | Do tests stay next to their file?                           | Yes, they move with it                                                                                       | ADR-001 Decision 1, pattern 08                  |
| R7  | Any visible change, string or BFF call?                     | None; no `en`/`uk` keys                                                                                      | story ("UI: no visible change. Strings: none.") |
| R8  | Are folder names kebab-case named after the component?      | Yes (`date-picker/` for `DatePicker`)                                                                        | D-04-35, apps/web/AGENTS.md naming              |

## Questions for the human

### Q1 [scope] — blocking

- **Question:** Where do the non-component files go? (a) `button-variants.ts`,
  `field-surface.ts`, `popover-surface.ts` (shared by several components; `button-variants` also
  imported by layout, two features and 15 feature specs); (b) `field-label-id.ts` (used by
  `field`, `date-picker` and `features/contributions`' filter bar); (c) `toast-pause-context.ts`
  (used by `toaster` and `src/hooks/use-toast-lifetime.ts`); (d) the eight `src/hooks` files used
  only by one `ui` component (table above), `lib/utils/priority-badge-class.ts` and
  `lib/utils/calendar-date.ts`.
- **Why it matters:** D-04-35 leaves it to this story. Moving (a)/(b) changes import paths outside
  `ui` (AC-4 allows only part paths to change); moving (d) touches `src/hooks` and `src/lib/utils`
  outside the story's area and collides with pattern 08's "Hooks used only by … `components/ui`
  live in `src/hooks`" and "A helper for `components/ui` … lives in `src/lib/utils/`", which
  D-04-35 does not supersede. The answer becomes the promoted rule for every later area story.
- **Recommended:** A non-component file used by one component only goes into that component's
  folder; none in `ui` qualifies today (`toast-pause-context` is shared by `toaster` and, through
  `use-toast-lifetime`, `error-toast`). A non-component file shared by two or more components or
  imported from outside `ui` (`button-variants`, `field-surface`, `popover-surface`,
  `field-label-id`, `toast-pause-context`) stays flat in `src/components/ui/` as a `.ts` file,
  paths unchanged. Hooks and `lib/utils` helpers stay
  where pattern 08 puts them (no change to `src/hooks` / `src/lib/utils` in this story); a later
  story may revisit. This keeps the move inside the area and AC-4 literal.

### Q2 [acceptance] — blocking

- **Question:** What does the AC-2 test count as "a component file placed directly in
  `src/components/ui`", and where does it live?
- **Why it matters:** If any `.tsx` at the root fails and `.ts` passes, Q1's flat shared `.ts`
  files are allowed by construction; a stricter rule (every file in a folder) contradicts a "stay
  flat" answer to Q1. Later area stories extend the same test (story Notes), so its home and shape
  are shared.
- **Recommended:** Fail on any `.tsx` file (spec or not) directly in `src/components/ui`, naming
  it; allow `.ts` files there only if Q1 keeps shared non-component files flat. One file
  `src/components/component-folders.spec.ts` with a list of guarded roots (`components/ui` now;
  later stories add theirs), plus a fixture-based negative case built like
  `server-entries.spec.ts` (`tempRoot`) proving that a flat `.tsx` is reported by name.

### Q3 [acceptance] — blocking

- **Question:** AC-3 says an existing test changes "only its import paths". Two specs read files
  by literal path: `src/styles/theme.spec.ts:236` (`components/ui/state-block.tsx`,
  `page-state-block.tsx`) and the "DatePicker source guards" of `date-picker.spec.tsx` (relative
  `FILES`, filtered by `existsSync`). May their file paths be rewritten too, and must the DatePicker
  guard assert that every listed file exists?
- **Why it matters:** Without the change `theme.spec.ts` fails; the DatePicker guard does not fail
  but silently checks fewer files, which hides a weakened test (AGENTS.md §6 "Do not modify or
  delete tests merely to conceal a defect").
- **Recommended:** Yes: treat a path to a moved file as an import path; rewrite both lists to the
  new locations, keep the same files and assertions, and add to the DatePicker guard an
  expectation that all listed files are read (so a later move cannot empty it).

### Q4 [terminology] — non-blocking

- **Question:** Name of a moved spec and of the index: `date-picker/index.tsx` with
  `date-picker/index.spec.tsx`, or with `date-picker/date-picker.spec.tsx`? And part files keep
  their names (`date-picker/date-picker-calendar.tsx`) or drop the prefix (`date-picker/calendar.tsx`)?
- **Why it matters:** Git rename detection, readability in editors (many `index.tsx` tabs), and the
  promoted rule.
- **Recommended:** `index.tsx` (D-04-35, story Notes); the main spec `index.spec.tsx` (sits next
  to the file it tests, pattern 08); parts and their specs keep their current file names, so Git
  shows pure renames and `select-search.spec.tsx` keeps its name.

### Q5 [scope] — non-blocking

- **Question:** Who updates the docs that name `components/ui/<file>.tsx` paths (patterns 03, 07,
  09, 09a, 10a; `module-map.md:76`; `apps/web/README.md`; the `apps/web/AGENTS.md` tree line)?
- **Why it matters:** After the move they point at files that no longer exist; the story only
  plans pattern 08, `web-patterns.md` and the `AGENTS.md` tree line for promotion.
- **Recommended:** At this story's HUMAN_ACCEPTANCE promotion, together with pattern 08: replace
  each `components/ui/<name>.tsx` by `components/ui/<name>/`; the human edits `AGENTS.md`.

## Needs an ADR

None. The layout is an owner decision (D-04-35) promoted to web pattern 08.

## Drift

None.

## Mockups (web)

None: no visible change.
