---
id: US-00-11-web
epic: EPIC-00
layer: web
title: Show Access Denied for another Workspace's resource
risk: normal
depends_on: null
brd_refs: [NFR-002, FR-045, FR-044, BR-032, NFR-005, NFR-006]
epic_refs: [EPIC-02 PRJ-AC-036, ADR-011, design README System pages 02]
version: 2
---

# US-00-11-web — Show Access Denied for another Workspace's resource

**As** a signed-in user who opens a link to something in another Workspace **I want** to be told
that I have no access, not that it does not exist **so that** I understand why I cannot open it.

- **AC-1** Given a resource page by ID (Project Details and, once built, Edit Project), when
  NestJS answers `403 forbidden` for the read, then the app shell stays with the section's
  sidebar item active, and the content is the page-level Access Denied block: lock icon, `403`,
  title "You don't have access to this page", the sentence "It belongs to another workspace. Check
  the link, or go back to your Dashboard." and **Go to Dashboard** (primary).
  _(System pages 02, D-02-18, D-02-19; ADR-011; PRJ-AC-036)_
- **AC-2** Given that page, then it names no resource and shows no Name, Priority, Description or
  other detail of it, and no action on it. _(NFR-002, ADR-011 "no detail about the resource")_
- **AC-3** Given an ID with no resource or a malformed ID, then the page shows the resource's
  "not found" page as built (US-02-03-web), with the sentence "Check the link, or open it from
  your Projects." _(PRJ-AC-036, C4)_
- **AC-4** Given the Access Denied page, then every string exists in `en` and `uk`, and the
  document title is "Access denied · Archipelago" (localized). _(BR-032, FR-044, C3)_
- **AC-5** Given a 360 px wide viewport, then there is no horizontal page scroll, and the action is
  keyboard-operable with visible focus. _(NFR-006, NFR-005)_

UI: `docs/design/mockups/system-pages/02-access-denied.html` — state Access denied. Reuses the
page-level block of US-00-09-web. Showing `403` as its own page is decided (D-02-18); mockup 02 is
confirmed as drawn (C2). Strings: `en` + `uk`.

Notes: comes after US-00-09-web (reuses its block) and after US-02-04-web (Edit reads the
Project by ID too). It changes the built rule of web-patterns §6 ("403, 404 and 400 alike") and
updates §6 in the same change, so later resource pages (Goals, Contributions) follow it. It
supersedes US-02-03-web AC-3 for `403` only; that story is DONE and is not rewritten. The built Project
not-found sentence changes (C4). `403` reaches the page through `forbidden()` (C1). The api already answers `403 forbidden` (US-02-03-api); no api
change.
