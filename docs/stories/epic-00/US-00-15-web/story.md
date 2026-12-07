---
id: US-00-15-web
epic: EPIC-00
layer: web
title: Make the Projects table semantic and test the dialog focus
risk: normal
depends_on: null
brd_refs: [NFR-005, NFR-006]
epic_refs: [D-03-01, D-03-08, EPIC-02 PRJ-AC-009, EPIC-02 PRJ-AC-022, EPIC-02 PRJ-AC-043]
version: 2
---

# US-00-15-web — Make the Projects table semantic and test the dialog focus

**As** a user of a screen reader or the keyboard **I want** the Projects table to name itself and
its rows, and every dialog to keep and return my focus **so that** I always know where I am.

- **AC-1** Given the Projects List (and its loading state), then the table is named by
  `aria-labelledby` the page title ("Projects" / "Проєкти"), has column headers, and the
  Project's name cell is the row header; the table elements keep their table display at every
  width, including the narrow layout where the Goals value is a muted line under the name.
  _(NFR-005 D39; D-03-08; design README → Foundations "Tables")_
- **AC-2** Given the Projects List, then its links and actions are reached with Tab in the visual
  order, a row is not clickable as a whole and the cells have no arrow-key navigation. _(NFR-005)_
- **AC-3** Given the Archive dialog on Project Details, when it opens, then the focus is on Cancel,
  stays inside the dialog (Tab and Shift+Tab wrap) and the page behind it cannot be reached (content
  outside the dialog is `aria-hidden` and no outside control can take the focus, D-03-08); Cancel, Escape and a click
  outside close it with no change and return the focus to the Archive button. _(NFR-005; design
  README → Foundations "Dialogs")_
- **AC-4** Given the Archive dialog, when Archive succeeds and the Archive button no longer exists,
  then the focus moves to the page title. _(NFR-005)_
- **AC-5** Given the Unsaved Changes dialog over Create or Edit Project, then it opens with the
  focus on Stay on Page, keeps the focus inside (Tab and Shift+Tab wrap) and the page inert (content outside is
  `aria-hidden` and no outside control can take the focus, D-03-08); Stay returns the focus to the
  control that started the exit, or to the page title when it is gone. _(NFR-005; D-02-24)_

UI: `docs/design/mockups/epic-02-projects/01-projects-list.html` (table, narrow layout),
`03-project-details.html` (Archive dialog), `02-create-project.html` and `04-edit-project.html`
(Unsaved changes). Strings: none (the table reuses the page heading).

Notes: owner items 4 and 5 folded into one story (D-03-01); justified size exception: the
table change is small and the dialog part is mostly tests of the delivered `components/ui`
dialogs (Radix provides the trap), with a code change only where a test fails. The Goals table
(US-03-04-web) and the Goal dialogs (US-03-07-web, US-03-08-web) follow the same rules. Promotes
to `09a-interactive-elements.md`.
