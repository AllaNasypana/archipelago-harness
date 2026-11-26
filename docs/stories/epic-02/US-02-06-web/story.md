---
id: US-02-06-web
epic: EPIC-02
layer: web
title: Align the Create Project page with the approved mockup
risk: normal
depends_on: null
brd_refs: [FR-012, NFR-005, NFR-006, BR-032]
epic_refs: [PRJ-AC-005, PRJ-AC-007]
version: 2
---

# US-02-06-web — Align the Create Project page with the approved mockup

**As** a signed-in user **I want** the Create Project page to sit at the same left edge as every
other page and to offer a way back to Projects **so that** the app feels consistent and I can
leave the form without hunting for the sidebar.

- **AC-1** Given `/<locale>/projects/create` on a wide viewport, then the title starts at the
  left edge of the page column shared by every page, and the form card is no wider than the form
  width, not a centered narrow page. _(design README → Foundations "Page column")_ Checked manually at
  acceptance (wide viewport, screenshot).
- **AC-2** Given the page, then a back link labelled "Projects" (`en`) / "Проєкти" (`uk`) sits
  above the title and opens `/<locale>/projects`; it is reachable by keyboard with a visible
  focus. _(design README → Foundations "Page header"; NFR-005, BR-032)_
- **AC-3** Given the form, then there is no divider line above its actions; Cancel stays left of
  Create Project. _(design README → Foundations "Templates", EPIC-02 "Create and Edit")_
- **AC-4** Given everything US-02-01-web delivered (fields, validation, submit, duplicate and
  failure handling, navigation), then it behaves exactly as before and no other string changes.
  _(PRJ-AC-005, PRJ-AC-007; US-02-01-web AC-1…5)_
- **AC-5** Given a 360 px wide viewport, then the page has no horizontal page scroll. _(NFR-006)_ Checked manually at
  acceptance (360 px, screenshot).

UI: `docs/design/mockups/epic-02-projects/02-create-project.html` (Default), content area only
(app shell per D17): page column `mx-auto flex w-full max-w-6xl flex-col gap-6`, card
`w-full max-w-3xl p-6 sm:p-8`, back link with `arrow-left` icon (`link` utility). Strings: none
new; the back link reuses `appShell.nav.projects` (R1).

Notes: feature `projects`; corrects the page built by US-02-01-web (DONE, not rewritten). The
divider sits in the shared form, so Edit (US-02-04-web) and the EPIC-06 onboarding step inherit
its removal. Details and Edit need the same back link and page column (US-02-03-web,
US-02-04-web): whether the header with a back link gets one shared home (web-patterns §9) is
settled at PLANNING. No behavior, validation or api change.
