---
id: US-07-04-web
epic: EPIC-07
layer: web
title: Open Add Contribution on the Contributions page from a link
risk: normal
depends_on: US-07-03-web
brd_refs: [FR-022, FR-038, NFR-005]
epic_refs: [AD-AC-51, D57]
version: 2
---

# US-07-04-web — Open Add Contribution on the Contributions page from a link

**As** a signed-in user **I want** a link that opens the Contributions page ready to add time **so
that** I can record time in one step from the Dashboard.

- **AC-1** Given the link other pages use for Add Contribution and a Goal that can receive a
  Contribution, when it is followed, then `/contributions` opens with the Add Contribution dialog
  open over the list of the current week. _(AD-AC-51; FR-022, FR-038; D57)_
- **AC-2** Given the dialog opened from the link, when it is saved or closed, then it behaves as
  when opened by its button, the list is shown, the focus is on the page title, and the dialog
  does not open again on refresh, Back or Forward. _(NFR-005; D57)_
- **AC-3** Given an unknown value in the part of the URL that opens the dialog, or no Goal that can
  receive a Contribution, or a failed read of the form data, then the list is shown without a
  dialog, its filters are kept and that part leaves the URL. _(EPIC-04 §5; FR-038; D71)_
- **AC-4** Given the Add Contribution dialog open with unchanged values, opened by the link or by
  its button, when the user leaves the page and comes back by Back or Forward, then the dialog is
  closed; a changed form asks first. _(FR-050; D35)_

UI: `docs/design/mockups/epic-04-contributions/06-add-contribution.html` — the Add Contribution
dialog as delivered; nothing new is drawn. Strings: none expected.

Notes: feature `contributions`. The dialog keeps its local state and gets no route of its own
(EPIC-04 §5; web-patterns §3); D57 only adds a way to arrive with it open. The form of the URL and
how it is cleaned are fixed at SPECIFICATION (web-patterns §4, §13). The Dashboard links that use
it come with US-07-05-web and US-07-06-web.
