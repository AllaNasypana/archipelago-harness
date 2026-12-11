---
id: US-00-33-web
epic: EPIC-00
layer: web
title: Move the shared style and helper files out of components/ui
risk: normal
depends_on: US-00-27-web
brd_refs: [NFR-005]
epic_refs: [D-04-46, D-04-37, D-04-38]
version: 2
---

# US-00-33-web — Move the shared style and helper files out of components/ui

**As** a developer reading `apps/web` **I want** the shared class strings next to the CSS in
`src/styles` and the shared helper in `src/lib/utils` **so that** `src/components/ui` holds
components, with only the toast context flat beside them.

- **AC-1** Given `src/styles`, then `field-surface.ts` (`fieldSurface`), `popover-surface.ts`
  (`popoverSurface`, `popoverItem`) and `button-variants.ts` (`buttonVariants`, built with `cva`)
  are there next to the CSS files, with the same exports and the same values as before; every
  caller imports them from `@/styles/<name>`. _(D-04-46 item 1)_
- **AC-2** Given `src/lib/utils`, then `field-label-id.ts` (`fieldLabelId`) is there with the same
  export and value; every caller imports it from `@/lib/utils/field-label-id`. _(D-04-46 item 2)_
- **AC-3** Given `src/components/ui`, then its only flat file is `toast-pause-context.ts`, at its
  path; nothing is left at the four old paths (no file, no re-export); the repository guard
  (`src/components/component-folders.spec.ts`) asserts that flat-file list. _(D-04-46 items 1–3;
  D-04-38)_
- **AC-4** Given every screen that uses a button, a field, a select, a menu, the date picker or a
  toast, then nothing visible changes: every existing test passes with the expectations it had
  (only import paths changed), and the web `lint typecheck test build` pass with no new warning.
  _(D-04-46 item 4, NFR-005)_

UI: no visible change. Strings: none.

Notes: owner's feedback at HUMAN_EPIC_ACCEPTANCE, 2026-12-12 (D-04-46); it amends D-04-37 for the
four moved files. Importers today (code and specs): `button-variants.ts` 24 (`components/ui`,
`components/layout`, `features/auth`, `features/i18n` and specs of `goals`, `projects`,
`contributions`), `field-surface.ts` 8, `popover-surface.ts` 3, `field-label-id.ts` 4 (one in
`features/contributions`). `toast-pause-context.ts` and its 3 importers do not change. No moved
file contains `accent-bright`, so the users list of `src/styles/theme.spec.ts` is unchanged. The
repository guard (`src/components/component-folders.spec.ts`) checks flat `.tsx` only today; it
gets one assertion for the flat files of `components/ui` (clarification C1). At HUMAN_ACCEPTANCE the lines that name the old paths are promoted: web patterns 08
(the flat-file bullet), 09 (`popover-surface.ts`, `button-variants.ts`, and the table row that
puts variants in `src/components/ui`), 09a (the Button row) and 10a (`field-surface.ts`), and the
`styles/` line and the Styles paragraph of `apps/web/AGENTS.md`. The design README names these
files by file name only (`mockup.js` copies), so it stays true. Justified size exception: a move
of four files with their import rewrites and no behaviour change; Git shows renames. Placement:
after the folder stories, as no story depends on it.
