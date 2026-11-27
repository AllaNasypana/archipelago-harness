---
id: US-00-09-web
epic: EPIC-00
layer: web
title: Show a Not Found page for unknown URLs
risk: normal
depends_on: null
brd_refs: [FR-045, FR-044, BR-032, NFR-005, NFR-006]
epic_refs: [design README System pages 01, D-01-10]
version: 3
feedback:
  - {
      at: 2026-11-27T15:07:14Z,
      from: HUMAN_BACKLOG_APPROVAL,
      comment: 'Note on moving StateBlock to components/ui; US-00-09-web first, before US-02-04-web',
    }
  - {
      at: 2026-11-27T15:45:00Z,
      from: CLARIFICATION,
      comment: 'AC-1, AC-4 and UI line per clarification v1',
    }
---

# US-00-09-web — Show a Not Found page for unknown URLs

**As** a signed-in user who follows a wrong or outdated link **I want** a clear "page not found"
inside the app, with a way back to my Dashboard **so that** I am not dropped out of the product.

- **AC-1** Given I am signed in, when I open a localized URL that matches no route, then the app
  shell stays and the content is the page-level Not Found block: status icon, `404`, title "Page
  not found", one sentence and **Go to Dashboard** (primary) to `/<locale>/dashboard`. The sidebar
  item follows the URL: no item is active when the URL is under no sidebar destination (e.g.
  `/<locale>/unknown-page`), and the matching item is active under one (e.g. `/<locale>/goals`).
  _(System pages 01 "Unknown page"; FR-045; D-02-19)_
- **AC-2** Given I am not signed in, when I open the same kind of URL, then I am sent to Login as
  today and never see the in-shell page. _(System pages 01 note; D-01-10)_
- **AC-3** Given a URL with no usable locale, then the existing no-locale page is restyled to the
  frame without the shell: the logo and card of the auth layout, `404`, "Page not found", one
  sentence and **Go to home page** to `/en`, in English with no language toggle. _(System pages
  01 "No locale"; D-02-19)_
- **AC-4** Given the in-shell page, then its title, sentence and action exist in `en` and `uk`,
  and the document title is "Page not found · Archipelago" / "Сторінку не знайдено · Archipelago";
  the no-locale page's title uses " · " too. _(BR-032, FR-044; US-00-09-web clarification C1)_
- **AC-5** Given a 360 px wide viewport, then neither frame has a horizontal page scroll; the
  action is full width below `sm`, and the block is keyboard-operable with visible focus.
  _(NFR-006, NFR-005)_

UI: `docs/design/mockups/system-pages/01-not-found.html` — states Unknown page, No locale; the
state "Resource" is the Project not-found page as built (US-02-03-web) and does not change.
Foundations (page column, `.card`), app shell per D17. The mockup PROPOSALs for states Unknown page and
No locale are confirmed by the clarification (D-02-19). Strings: `en` + `uk` (the no-locale frame is English only, because no locale is known:
web-patterns §10).

Notes: foundation work, no feature folder of its own (`components/` for the shared parts). It
moves `StateBlock` from `features/projects/components` to `components/ui` (its second user,
AGENTS.md "Shared code moves … after a second feature needs it") and updates its importers in
`features/projects` (List Empty and Error, Details, load error, Project not-found); this is in
scope, not a scope breach, and changes no Projects behavior. This story builds the page-level
state block (icon, code, title, sentence, at most two actions) and the frame without the shell
that US-00-10-web and US-00-11-web reuse ("One block, two frames"). It is the first of the
remaining EPIC-02 stories, because the sidebar already links to pages that do not exist yet. It
changes no resource not-found behavior and no proxy rule; Next.js conventions:
`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/not-found.md`.
