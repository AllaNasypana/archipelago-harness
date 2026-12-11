---
id: US-00-28-web
epic: EPIC-00
layer: web
title: Give each layout and i18n component its own folder
risk: normal
depends_on: US-00-27-web
brd_refs: [NFR-005]
epic_refs: [D-04-35, D-04-36]
version: 1
---

# US-00-28-web — Give each layout and i18n component its own folder

**As** a developer reading `apps/web` **I want** the components of `src/components/layout` and `features/i18n/components` in one folder per
component **so that** I find all of a component in one place.

- **AC-1** Given `src/components/layout` and `features/i18n/components`, then every component has its own kebab-case folder with the main component
  in the index file and the components that belong only to it and their tests beside it, as
  US-00-27-web settled (D-04-35). _(D-04-35)_
- **AC-2** Given a component file placed directly in `src/components/layout` and `features/i18n/components`, then the repository test of
  US-00-27-web fails and names the file. _(D-04-35)_
- **AC-3** Given the app shell, header, sidebar, navigation drawer, auth layout, the error and not-found pages and the language toggle and menu, then nothing visible changes: every existing test passes with the
  expectations it had (only import paths changed), and the web `lint typecheck test build` pass
  with no new warning. _(D-04-35, NFR-005)_
- **AC-4** Given a caller outside the area, then it imports the same names by the same public path
  as before (`@/components/layout/<name>`; `features/i18n` through its `index.ts`). _(D-04-35)_

UI: no visible change. Strings: none.

Notes: areas `src/components/layout` (18 files, 18 tests) and `features/i18n/components` (3 files, 2 tests); one story for both because i18n has three components that `components/ui` and `components/layout` import (web pattern 08). Justified size exception: a move of every component file of the area with its
import rewrites and no behaviour change; Git shows renames. Placement D-04-36 (to be confirmed).
