---
id: US-00-10-web
epic: EPIC-00
layer: web
title: Show an Error page for unexpected failures
risk: normal
depends_on: null
brd_refs: [FR-045, FR-044, BR-032, NFR-004, NFR-005, NFR-006]
epic_refs: [design README System pages 03]
version: 2
---

# US-00-10-web — Show an Error page for unexpected failures

**As** a signed-in user **I want** an unexpected failure of a page to show a calm message with a
way to retry **so that** I can recover without losing my place in the app.

- **AC-1** Given an error is thrown while a page inside the app shell renders, then the shell and
  the active sidebar item stay, and the content is the page-level Error block: status icon, title
  "Something went wrong", one sentence, **Try again** (primary) and **Go to Dashboard**
  (`outline`), with no code. _(System pages 03 "Page error", PROPOSAL; FR-045)_
- **AC-2** Given I press Try again, then the button shows a pending state and the page renders
  again; when it succeeds, the page content replaces the block. _(System pages 03 "Retrying",
  PROPOSAL)_
- **AC-3** Given the shell layout, the root layout, or a page outside the shell (`(auth)`,
  `(public)`, `(onboarding)`) fails, then a page without the shell (logo and card of the auth
  layout, no language toggle) shows the title, one sentence and **Try again** only, which reloads
  the document; its text follows the locale of the URL, or `en` when the URL has no supported
  locale (D-02-21). _(System pages 03 "App error", PROPOSAL)_
- **AC-4** Given either page, then it shows no error message, code, digest or stack, and an
  expected read failure still shows the Error state block of its own page, not this page.
  _(AGENTS.md §7, NFR-004; design README "Error is not the load-error state")_
- **AC-5** Given either page, then every string exists in `en` and `uk`, there is no horizontal
  page scroll at 360 px, and the actions are keyboard-operable with visible focus. _(BR-032,
  FR-044, NFR-006, NFR-005)_

UI: `docs/design/mockups/system-pages/03-error.html` — states Page error, Retrying, App error.
Reuses the page-level block and the frame without the shell of US-00-09-web. Corrections: none
yet — owner review pending, every decision is a **PROPOSAL** the clarification confirms.
Strings: `en` + `uk`.

Notes: foundation work, no feature folder. Comes after US-00-09-web (reuses its block and frame).
Next.js conventions (`error`, `global-error`, which renders its own document):
`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/error.md`.
web-patterns §6 says no `error.tsx` exists today; this story updates that line in the same
change. Boundaries: `(protected)/error.tsx`, `[locale]/error.tsx`, `app/global-error.tsx`
(clarification C1). No client logging of the caught error (clarification A3).
