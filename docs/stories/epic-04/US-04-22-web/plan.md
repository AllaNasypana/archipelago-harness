---
artifact_type: implementation_plan
story: US-04-22-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T13:30:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-22-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-22-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-22-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-22-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
---

# US-04-22-web — Plan

All paths are under `apps/web/src/` unless stated. `C/` = `features/contributions/components/`.

## Approach

A mass rename with import rewrites and no behaviour change. TEST_FIRST makes two things red: the
guard spec (re-rooted at `src/`, now also guarding `C/`) and the `is-date-shape` spec at its new
home `lib/utils/`. IMPLEMENTATION then does the folder moves of the spec's Move table (`git mv`,
mains to `<m>/index.tsx`, parts flat beside them), rewrites imports and `vi.mock` strings, and
extracts `isDateShape` to `lib/utils`. The simplest way: no new abstraction, only the helper that
three `lib/api` files and the feature already copy (EPIC_REVIEW F4). Order: helper first (small,
isolated), then moves, then harness and hook-spec imports, then the checks.

## Changes

Order: AC-4 helper → guard → moves → outside importers. One item per row; `C/` as above.

1. `lib/utils/is-date-shape.ts` (create, `git mv` from `features/contributions/utils/`):
   `isDateShape(value: unknown): value is string`, content and doc comment unchanged, not
   `server-only`. AC-4.
2. `lib/utils/is-date-shape.spec.ts`: moved from `features/contributions/utils/` by TEST_FIRST,
   cases and `./is-date-shape` import unchanged; red until #1. AC-4.
3. `lib/api/get-today.ts`, `lib/api/get-week-of.ts`: remove private `DATE_SHAPE` and `isDate`;
   import `isDateShape` from `@/lib/utils/is-date-shape`; `import 'server-only'` stays first.
   AC-4.
4. `lib/api/get-goal.ts`: remove `ISO_DATE`; `deadline` valid when
   `deadline === null || isDateShape(deadline)` (spec C2). AC-4.
5. `features/contributions/requests/get-week-of-date.ts`: `../utils/is-date-shape` →
   `@/lib/utils/is-date-shape`. AC-4.
6. `app/api/weeks/of/route.ts`: `@/features/contributions/server` → `@/lib/utils/is-date-shape`,
   import line only. AC-4.
7. `features/contributions/server.ts`: delete the `isDateShape` export line only (C1). AC-4.
8. `components/component-folders.spec.ts` (`update`, by TEST_FIRST): `GUARDED_ROOTS` becomes
   `['components/ui', 'features/contributions/components']`, resolved against `src/`
   (`new URL('..', import.meta.url)`); case title and reported entries use the `src/`-relative
   path; header comment names both roots; the three fixture cases unchanged. AC-2.
9. Moves (`git mv`; main `<m>.tsx` → `<m>/index.tsx`, its spec → `<m>/index.spec.tsx`; parts and
   their specs flat in the folder under their names). AC-1:
   - `C/contribution-list/`: parts `contribution-list-filtered-empty`, `contribution-table`,
     `contribution-row-restriction`, `contribution-restore-action`, `contribution-delete-action`,
     `contribution-edit-action`.
   - `C/contribution-form-gate/`: part `add-contribution-dialog` (no spec).
   - `C/contribution-list-empty-gate/`: parts `contribution-list-empty`, `contribution-no-goal`.
   - `C/contribution-filter-gate/`: parts `contribution-filter-bar`, `contribution-clear-focus`.
   - `C/contribution-range-total-gate/`: part `contribution-range-total`.
   - `C/contribution-saved-region/`: parts `contribution-saved-gate`, `contribution-saved-line`;
     extra spec `saved-contribution-activity.spec.tsx`.
   - `C/goal-contributions/`: parts `goal-contributions-gate`, `-skeleton`, `-skeleton-body`,
     `-view`, `-frame`, `goal-add-contribution`, `goal-contribution-dialog`,
     `goal-contribution-locked`, `goal-contribution-table`.
   - `C/contribution-edit-gate/`: parts `edit-contribution`, `edit-contribution-dialog`,
     `edit-contribution-form`; extra spec `edit-contribution-states.spec.tsx`.
   - `C/delete-contribution/`: part `delete-contribution-dialog`; extra spec
     `delete-contribution-states.spec.tsx`.
   - `C/contribution-form/` (two importers): extra spec `contribution-form-fixed.spec.tsx`.
   - `C/contribution-form-view/` (two importers; main has no spec): parts `cross-week-line`,
     `day-total-warning`.
   - Main only, no parts: `contribution-table-fallback`, `add-contribution`,
     `contribution-add-action`, `contribution-filter-fallback`, `restore-contribution`, and the
     two-importer mains `add-contribution-trigger`, `contribution-filter-grid`,
     `contribution-list-error`, `contribution-table-frame`.
10. `C/*-context.ts` (4 files): stay flat, paths unchanged (D-04-37, context R2). AC-1.
11. Every moved `.tsx` and spec, import lines only, per spec "Import rules": same folder
    `./<file>`; own main from its spec `./index`; another folder's main or a context `../<name>`;
    `hooks/`, `utils/`, `types`, `constants` one level up (`../../<role>/…`); `@/…` unchanged.
    AC-1, AC-3.
12. `vi.mock` strings (spec "Import rules"). AC-3:
    - `../utils/require-contribution-form` → `../../utils/…` in the specs of
      `contribution-add-action`, `contribution-form-gate`, `contribution-list-empty-gate`.
    - `../hooks/use-contribution-list` (`contribution-list` spec) and
      `../hooks/use-goal-contributions` (`goal-contributions-view` spec) → `../../hooks/…`.
    - `./add-contribution-trigger` → `../add-contribution-trigger` in the specs of
      `contribution-add-action`, `contribution-list-empty-gate`, `goal-contributions-gate`.
    - Same-folder mocks (`./contribution-filter-bar`, `./goal-contributions-view`, …) stay.
13. `test/contribution-form-harness.tsx`, `edit-contribution-harness.tsx`,
    `delete-contribution-harness.tsx`, `goal-contribution-harness.tsx`,
    `restore-contribution-harness.tsx`: import paths of parts only (spec "Import paths that change
    outside `components/`"). `saved-contribution-harness.tsx` is unchanged. AC-3.
14. `features/contributions/hooks/use-contribution-form-saved.spec.tsx`:
    `../components/add-contribution-dialog` →
    `../components/contribution-form-gate/add-contribution-dialog`. Other `hooks/` specs import
    mains or contexts and stay. AC-3.

Not changed: `features/contributions/index.ts` (byte-for-byte), `server.ts` except #7, every `app/`
page and layout, `hooks/`, `utils/`, `requests/`, `schemas/`, `types.ts`, `constants.ts` (except
#1, #5), `lib/utils/is-calendar-date.ts`.

## Impact

- The 45 component specs, the harness users and the `hooks/` specs keep every expectation; only
  import and `vi.mock` strings change (spec AC-3). A stale `vi.mock` string is not typechecked and
  mocks nothing silently: IMPLEMENTATION re-resolves each string of #12 to the file the component
  under test imports; REVIEW does the same.
- No edit needed in `get-today.spec.ts`, `get-week-of.spec.ts`, `get-goal.spec.ts`,
  `get-week-of-date.spec.ts`, `app/api/weeks/of/route.spec.ts`: they test behaviour, not the
  import. If `route.spec.ts` mocks `@/features/contributions/server`, IMPLEMENTATION reports a
  `test_gap` instead of changing it.
- `server-entries.spec.ts`, `theme.spec.ts`, `intl-scan.spec.ts`, `session-gating.spec.ts` descend
  directories; no change (spec "Tests and guard").
- Unchanged behaviour: `weeks/of` answers the same `400 validation_failed`; no string, class or
  `'use client'` line moves.
- Size exception (story Notes): read the diff with `git diff -M --stat`.
- Spec files move with their component in IMPLEMENTATION (path-only repair, recorded in
  `implementation.md` as "moved, imports only"). TEST_FIRST touches only #2 and #8.

## Patterns

| §   | Topic                       | How the plan follows it (Changes #)                                                         |
| --- | --------------------------- | ------------------------------------------------------------------------------------------- |
| 8   | Component folders (D-04-35) | Main `index.tsx`, spec `index.spec.tsx`, parts flat, no nested folder: #9                   |
| 8   | Contexts, role folders      | 4 contexts flat (imported from `hooks/`, harnesses): #10; `hooks/`, `utils/` stay (D-04-39) |
| 8   | `lib` never imports feature | `isDateShape` in `lib/utils`, used by `lib/api` and the feature: #1, #3–#7                  |
| 8   | One home for a helper       | Shape regex written once: #1; `DATE_SHAPE`, `ISO_DATE` removed: #3, #4; grep check below    |
| 8   | `index.ts` exports only use | `isDateShape` leaves `server.ts`, nothing outside uses it after #6: #7                      |
| 12  | Tests next to the code      | Each spec moves into its component's folder, the helper spec to `lib/utils/`: #2, #9        |

Other topics (styles, i18n, forms, queries) are not touched: no visible change, string or class.
Pattern check: no new type outside `types.ts`, no logic in a UI file, no import past a feature's
`index.ts` that is not already there (harnesses deep-import as today). The spec contradicts none.

## Migration

None (no Prisma or `bff` change).

## Decisions

- `./components/<name>` → `<name>/index.tsx` is resolved by `tsconfig.json`
  (`moduleResolution: "bundler"`) and Vitest's tsconfig paths, not by Next.js, which leaves
  folders outside `app/` to the project:
  `apps/web/node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md` →
  "Store project files outside of `app`". No Next.js API, convention or flag is used.
- Guard: keep US-00-27-web's flat-`.tsx` scan; only the root becomes `src/` and `GUARDED_ROOTS`
  holds `src/`-relative paths (spec "Tests and guard"). No new option.
- No new library, ADR or abstraction. `isDateShape` follows ADR-006 (calendar-date shape) and
  ADR-014 (the web computes no week).

## AC → test matrix

| AC   | Level    | Test file or command                                                   | Cases                                                                                                                                                 |
| ---- | -------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | unit     | `components/component-folders.spec.ts`                                 | real root `features/contributions/components` has no flat `.tsx`                                                                                      |
| AC-1 | check    | `ls`, `git diff -M --stat`                                             | 20 folders + 4 `*-context.ts`, no `.tsx` directly; `hooks/`, `utils/`, `requests/` unchanged except #1, #5                                            |
| AC-2 | unit     | `update` `components/component-folders.spec.ts`                        | both real roots pass; flat `.tsx` and flat spec reported by `src/`-relative path; flat `.ts` and sub-folder files pass; no descent; wrong root throws |
| AC-3 | existing | the 45 moved specs, `test/` harness users, `hooks/` specs              | expectations unchanged; each `vi.mock` of #12 still stubs (a real component rendering fails the spec)                                                 |
| AC-3 | check    | `git diff --stat -- apps/web/src/features/contributions/index.ts`      | empty                                                                                                                                                 |
| AC-3 | check    | `pnpm --filter @archipelago/web lint typecheck test build`             | exit 0, no new warning in changed files                                                                                                               |
| AC-4 | unit     | `lib/utils/is-date-shape.spec.ts` (moved)                              | 3 accepts, 10 rejects, unchanged                                                                                                                      |
| AC-4 | existing | `lib/api/get-today.spec.ts`, `get-week-of.spec.ts`, `get-goal.spec.ts` | malformed `today`/`weekStart`/`weekEnd`/`deadline` → unexpected failure; valid body passes (unchanged)                                                |
| AC-4 | existing | `requests/get-week-of-date.spec.ts`, `app/api/weeks/of/route.spec.ts`  | unchanged; route `400 validation_failed` for a malformed `date`                                                                                       |
| AC-4 | check    | `grep -rnE 'DATE_SHAPE\|ISO_DATE\|d\{4\}-' apps/web/src` (spec F1)     | lists only `lib/utils/is-date-shape.ts` (`is-calendar-date.ts` has `(\d{4})-`, no match)                                                              |
| AC-4 | check    | `grep -n isDateShape apps/web/src/features/contributions/server.ts`    | no output                                                                                                                                             |

## Checks

Beyond the baseline (`lint`, `typecheck`, `test`, `build` for `@archipelago/web` after
`prisma:generate`; `pnpm format:check`):

- The two AC-4 `grep` rows and `git diff -M --stat` (every move shows as a rename), recorded in
  `implementation.md`; REVIEW re-runs them.
- Each `vi.mock` string of #12 read against the component's import, not assumed.
