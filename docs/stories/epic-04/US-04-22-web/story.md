---
id: US-04-22-web
epic: EPIC-04
layer: web
title: Give each Contributions component its own folder
risk: normal
depends_on: US-00-27-web
brd_refs: [NFR-005]
epic_refs: [D-04-35, D-04-36, D-04-39, D-04-40, EPIC_REVIEW F4]
version: 2
---

# US-04-22-web — Give each Contributions component its own folder

**As** a developer reading `apps/web` **I want** the Contributions components grouped into one
folder per component, and one date-shape check **so that** the feature reads like its screens.

- **AC-1** Given `src/features/contributions/components`, then every component has its own
  kebab-case folder with the main component in the index file and the components that belong only
  to it and their tests beside it, flat (no nested sub-folders); a component imported from two
  component folders has its own folder; the feature's `hooks/` and `utils/` files keep their
  paths, as US-00-27-web settled (D-04-35, D-04-39, D-04-40). _(D-04-35, D-04-39, D-04-40)_
- **AC-2** Given a component file placed directly in `features/contributions/components`, then the
  repository test of US-00-27-web fails and names the file. _(D-04-35)_
- **AC-3** Given the Contributions List, its filters, the Add, Edit and Delete dialogs, Restore and
  the Goal Details section, then nothing visible changes: every existing test passes with the
  expectations it had (only import paths changed), and the web `lint typecheck test build` pass
  with no new warning. _(D-04-35)_
- **AC-4** Given a value checked for the `YYYY-MM-DD` shape in the web, then one `isDateShape` in
  `src/lib/utils/` does it: `lib/api/get-today.ts`, `lib/api/get-week-of.ts`,
  `lib/api/get-goal.ts`, the Contributions feature and `app/api/weeks/of/route.ts` use it, and no
  other `DATE_SHAPE` or `ISO_DATE` pattern is left (`lib/utils/is-calendar-date.ts` is a different
  check and stays); its existing tests move with it. _(EPIC_REVIEW F4, D-04-36)_

UI: no visible change. Strings: none.

Notes: feature `features/contributions` (53 components and 45 tests in `components/`); the
feature's `index.ts` and `server.ts` export the same names as before, except `isDateShape`, which
`server.ts` no longer exports. Justified size exception:
a move of the area with import rewrites and one shared helper (F4: `app/api/weeks/of/route.ts`
imports `isDateShape` from the feature today; `lib` never imports a feature, web pattern 08).
Grouping of related parts (e.g. the filter bar, grid, gate and fallback; the Goal Details section
files) follows the rule of US-00-27-web. Before the Project stories (US-04-23…25-web), so they are
written in the new layout (D-04-36).
