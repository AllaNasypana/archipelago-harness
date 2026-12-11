---
artifact_type: specification
story: US-00-33-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-11T23:21:33Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-00/US-00-33-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-33-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-33-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
risk: normal
feedback:
  - { at: 2026-12-11T23:21:06Z, from: SPEC_REVIEW, key: changes_required }
---

# US-00-33-web — Move the shared style and helper files out of components/ui

## Summary

Three shared class-string files move from `src/components/ui` to `src/styles` (next to the CSS)
and one shared helper to `src/lib/utils`, unchanged; every importer switches to the new path.
`toast-pause-context.ts` stays as the only flat file of `components/ui`, and the folder guard
asserts that. Nothing visible changes (D-04-46, amending D-04-37).

## Acceptance criteria

- **AC-1** Given `src/styles`, then `field-surface.ts` (`fieldSurface`), `popover-surface.ts`
  (`popoverSurface`, `popoverItem`) and `button-variants.ts` (`buttonVariants`, `cva`) are there,
  byte-for-byte the content they had at `components/ui/<name>.ts` (Git shows renames); every
  importer imports `@/styles/<name>`. _(D-04-46 item 1; story AC-1)_
- **AC-2** Given `src/lib/utils`, then `field-label-id.ts` (`fieldLabelId`) is there with the
  content it had; every importer imports `@/lib/utils/field-label-id`. _(D-04-46 item 2; story
  AC-2)_
- **AC-3** Given `src/components/ui`, then its flat files (files directly in it, any extension)
  are exactly `['toast-pause-context.ts']`, at its path, with its content and importers
  unchanged; nothing exists at the four old paths (no file, no re-export). A new test in
  `src/components/component-folders.spec.ts` asserts that list and fails naming any other flat
  file. _(D-04-46 items 1–3, D-04-38, C1; story AC-3)_
- **AC-4** Given every screen with a button, field, select, menu, date picker or toast, then
  nothing visible changes: every existing test passes with its expectations unchanged (only
  import lines change), the class strings of the moved style files still appear in the built
  CSS (Design → Verification), and, after `pnpm --filter @archipelago/web prisma:generate`
  (AGENTS.md §6), `pnpm turbo run lint typecheck test build --filter=@archipelago/web` passes
  with no new warning. _(D-04-46 item 4, D-04-35, NFR-005, NFR-006, NFR-007, ADR-001; story
  AC-4)_

## Out of scope

- Any change to the content of the moved files, to `toast-pause-context.ts` or its importers
  (D-04-46 items 3–4).
- A re-export at an old path (story AC-3).
- A flat-file list for any other guarded root; the new assertion covers `components/ui` only
  (clarification Out of scope).
- Edits to patterns 08, 09, 09a, 10a and `apps/web/AGENTS.md` in the story stages: promoted at
  HUMAN_ACCEPTANCE (D-04-46 Amends; Open points).
- `docs/design/` and its `mockup.js` copies: named by file name only, stories never write
  `docs/design/` (design README "HTML mockups — shared copies", context R8).
- Any other file of `src/components/ui`, `src/styles` or `src/lib/utils`.

## Design — web

### Route

None: no `app/` file changes and no Next.js API or file convention is used. `src/styles` and
`src/lib/utils` are project folders outside `app/`
(`apps/web/node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md` →
"Store project files outside of `app`"); `@/styles/<name>` and `@/lib/utils/<name>` resolve
through the existing `tsconfig.json` `paths "@/*": ["./src/*"]`, no config change.

### Move table

All paths under `apps/web/src/`; moved with `git mv`, content unchanged.

| Old path                               | New path                      | Exports                         |
| -------------------------------------- | ----------------------------- | ------------------------------- |
| `components/ui/button-variants.ts`     | `styles/button-variants.ts`   | `buttonVariants` (`cva`)        |
| `components/ui/field-surface.ts`       | `styles/field-surface.ts`     | `fieldSurface`                  |
| `components/ui/popover-surface.ts`     | `styles/popover-surface.ts`   | `popoverSurface`, `popoverItem` |
| `components/ui/field-label-id.ts`      | `lib/utils/field-label-id.ts` | `fieldLabelId`                  |
| `components/ui/toast-pause-context.ts` | stays                         | unchanged                       |

None of the four has a `'use client'` directive; `buttonVariants` stays directive-free so Server
Components keep using it (pattern 09, `ButtonLink` bullet). None contains `accent-bright`, so
`styles/theme.spec.ts` "uses accent-bright only in the field-focus utility and the logo" keeps
its list (its `sourceFiles` scan skips nothing new).

### Import rewrites

One rule for every importer, inside or outside `components/ui`: `@/components/ui/<name>` →
`@/styles/<name>` (three style files) or `@/lib/utils/field-label-id`. No relative path, no
other change to the import line. Importers (grep of `src` at `eabcdfb`, code and specs):

| Target            | Importers                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `button-variants` | `components/ui`: `button/index.tsx` + `index.spec.tsx`, `button-link/index.tsx`, `error-toast/index.tsx`, `date-picker/date-picker-calendar.tsx`; `components/layout`: `app-error-page/index.tsx`, `brand-link/index.tsx`; `features/auth/components/account-email-gate/resend-verification.tsx`; `features/i18n/components/locale-toggle/index.tsx`; specs in `features/goals/components`, `features/projects/components`, `features/contributions/components` |
| `field-surface`   | `components/ui`: `date-picker/index.tsx`, `input/index.tsx` + spec, `select/index.tsx` + spec, `select/select-search-field.tsx`, `textarea/index.tsx` + spec                                                                                                                                                                                                                                                                                                    |
| `popover-surface` | `components/ui`: `date-picker/index.tsx`, `dropdown-menu/index.tsx`, `select/index.tsx`                                                                                                                                                                                                                                                                                                                                                                         |
| `field-label-id`  | `components/ui`: `date-picker/index.tsx`, `field/index.tsx` + `index.spec.tsx`; `features/contributions/components/contribution-filter-gate/contribution-filter-bar.tsx`                                                                                                                                                                                                                                                                                        |

Done when `grep -rnE "components/ui/(button-variants|field-surface|popover-surface|field-label-id)" apps/web/src`
finds nothing. No other file in `src` names the four paths (context R4); `vi.mock` of them: none.

### Tests

| File                                       | Change                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/components/component-folders.spec.ts` | One new `it` (C1): `readdirSync` of `src/components/ui` only (no descent), entries that are files (any extension; names starting with `.`, such as `.DS_Store`, ignored), names sorted, `toEqual(['toast-pause-context.ts'])`, so a stray flat file is named in the diff. Story ID `US-00-33-web` and `AC-3` in its title. Existing cases and `GUARDED_ROOTS` unchanged |
| every importer above                       | import line only (AC-4)                                                                                                                                                                                                                                                                                                                                                 |

No test file is added and no expectation changes. Directory scanners (`theme.spec.ts`
`sourceFiles`, `features/server-entries.spec.ts`, the DatePicker "source guards" `FILES`) need no
change: they recurse over `src` or list date-picker files only (context → Existing code).

### Verification (AC-4, Tailwind)

The moved strings are found today by Tailwind's automatic source detection; `src/styles` is under
the same `src/` root, not git-ignored, and `globals.css` has no `@source` line (context R10). jsdom
cannot see a missing class, so after the build of AC-4 the emitted CSS under
`apps/web/.next/static/` is checked to contain one class used only in each moved style file
(grep at `eabcdfb` of every file Git tracks or does not ignore under `apps/web`, specs and docs included, so no other file can supply the class):

| Moved file           | Class only it uses                  |
| -------------------- | ----------------------------------- |
| `button-variants.ts` | `size-6`                            |
| `field-surface.ts`   | `placeholder:text-muted-foreground` |
| `popover-surface.ts` | `shadow-md`                         |

The plan names the exact command; the result is recorded in `implementation.md`.

### Components

No component added or changed; each file keeps its role (pattern 08: a shared helper of several
`components/ui` components lives in `src/lib/utils`).

### Form, UI states, BFF and data

None: no form, state, request, route handler or session change.

### Design

None: no visible change, no token or class added; the CSS files of `src/styles` are untouched.
No mockup applies (context → Mockups).

### Strings

None.

### Accessibility

Unchanged; carried by the existing specs of `button`, `input`, `textarea`, `select`, `field`,
`dropdown-menu`, `date-picker` and the toasts, run as they are (NFR-005, NFR-006, NFR-007).

## Open points

- Promote at HUMAN_ACCEPTANCE (D-04-46 Amends, story Notes), so the rule files name the new
  paths:
  - pattern 08: the flat-file bullet ("stays flat as `.ts` (`button-variants.ts`)") → only
    `toast-pause-context.ts` stays flat; style strings go to `src/styles`, shared helpers to
    `src/lib/utils`; the guard asserts the flat-file list of `components/ui`.
  - pattern 09: the table row "An interactive element … `src/components/ui/<name>.tsx` (variants
    via `cva`)" (variants now in `src/styles`), the `popoverSurface` bullet and the
    `buttonVariants` sentence of the `ButtonLink` bullet.
  - pattern 09a: the Button row (`components/ui/button-variants.ts`).
  - pattern 10a: the `fieldSurface` bullet (`components/ui/field-surface.ts`).
  - `apps/web/AGENTS.md`: the `styles/` tree line and the Styling paragraph ("interactive
    elements with variants in `src/components/ui`").
- Size exception (story Notes): four renames plus import-line rewrites; read the diff with
  `git diff -M --stat`.

## Feedback addressed

| Finding           | Change                                                                                                                                                                                                                                                                       |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1 (blocking)     | AC-4 now names `pnpm --filter @archipelago/web prisma:generate` first (AGENTS.md §6; `turbo.json` has no task depending on it), then `pnpm turbo run lint typecheck test build --filter=@archipelago/web`. Verification refers to that build instead of repeating a command. |
| F2 (non-blocking) | No spec change, as the review says; the plan states the scan base (cwd `apps/web`) next to the CSS check.                                                                                                                                                                    |
| F3 (non-blocking) | No change: the move stays pure per D-04-46 ("as they are"), option (a).                                                                                                                                                                                                      |
