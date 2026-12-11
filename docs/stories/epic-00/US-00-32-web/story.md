---
id: US-00-32-web
epic: EPIC-00
layer: web
title: Give each layout, i18n and provider component its own folder
risk: normal
depends_on: US-00-27-web
brd_refs: [NFR-005]
epic_refs: [D-04-35, D-04-36, D-04-38]
version: 2
---

# US-00-32-web — Give each layout, i18n and provider component its own folder

**As** a developer reading `apps/web` **I want** the components of `src/components/layout`,
`features/i18n/components` and `src/providers` in one folder per component **so that** I find all
of a component in one place.

- **AC-1** Given `src/components/layout`, `features/i18n/components` and `src/providers`, then
  every component has its own kebab-case folder with the main component in the index file and the
  components, hooks and helpers that belong only to it and their tests beside it, as US-00-27-web
  settled (D-04-35, D-04-37). _(D-04-35, D-04-38)_
- **AC-2** Given a component file placed directly in `src/components/layout`,
  `features/i18n/components` or `src/providers`, then the repository test of US-00-27-web fails
  and names the file. _(D-04-35, D-04-38)_
- **AC-3** Given the app shell, header, sidebar, navigation drawer, auth layout, the error and
  not-found pages, the language toggle and menu, the TanStack Query provider and the leave guard
  provider, then nothing visible changes: every existing test passes with the expectations it had
  (only import paths changed, and the literal paths of `theme.spec.ts`; the assertions are
  unchanged), and the web `lint typecheck test build` pass with no new warning.
  _(D-04-35, D-04-38, NFR-005)_
- **AC-4** Given a caller outside the area, then it imports the same names by the same public path
  as before (`@/components/layout/<name>`; `features/i18n` through its `index.ts`;
  `@/providers/<name>`). _(D-04-35, D-04-38)_

UI: no visible change. Strings: none.

Notes: replaces US-00-28-web (`READY`, dropped on approval), widened by the owner to
`src/providers` (D-04-38). Areas `src/components/layout` (18 files, 18 tests),
`features/i18n/components` (3 files, 2 tests) and `src/providers` (2 components,
`query-provider.tsx` and `leave-guard-provider.tsx`, 2 tests; 2 contexts,
`form-dialog-context.ts` and `leave-guard-context.ts`, which D-04-37 places). One story for the
three because i18n has three components that `components/ui` and `components/layout` import (web
pattern 08) and `src/providers` has two. The repository guard of US-00-27-web lists roots under
`src/components` only; how it reaches `src/providers` is settled at SPECIFICATION. At
HUMAN_ACCEPTANCE web pattern 08 and the `providers/` line of the `apps/web/AGENTS.md` tree name
the folder rule for `src/providers`. Justified size exception: a move of every component file of
the areas with its import rewrites and no behaviour change; Git shows renames. Placement D-04-36.
