---
id: US-00-29-web
epic: EPIC-00
layer: web
title: Give each Auth component its own folder
risk: normal
depends_on: US-00-27-web
brd_refs: [NFR-005]
epic_refs: [D-04-35, D-04-36]
version: 2
---

# US-00-29-web — Give each Auth component its own folder

**As** a developer reading `apps/web` **I want** the components of `features/auth/components` in one folder per
component **so that** I find all of a component in one place.

- **AC-1** Given `features/auth/components`, then every component has its own kebab-case folder with the main component
  in the index file and the components that belong only to it and their tests beside it, as
  US-00-27-web settled (D-04-35). _(D-04-35)_
- **AC-2** Given a component file placed directly in `features/auth/components`, then the repository test of
  US-00-27-web fails and names the file. _(D-04-35)_
- **AC-3** Given sign in, registration, the password pages, Continue with Google and the session pages, then nothing visible changes: every existing test passes with the
  expectations it had (only import paths changed), and the web `lint typecheck test build` pass
  with no new warning. _(D-04-35, NFR-005)_
- **AC-4** Given a caller outside the area, then it imports the same names by the same public path
  as before (through the feature's `index.ts` / `server.ts`). _(D-04-35)_

UI: no visible change. Strings: none.

Notes: feature `features/auth` (32 files, 22 tests in `components/`). Justified size exception: a move of every component file of the area with its
import rewrites and no behaviour change; Git shows renames. Placement D-04-36 (to be confirmed). Risk `normal`: only
`features/auth/components` (UI) moves; the session, cookie and BFF token code (`lib/auth`,
`app/api`, the feature's requests and actions) is not touched, so `story_rules.risk` does not
apply; confirmed by the owner at CLARIFICATION (C1). AC-3 needs no manual browser pass (C2).
