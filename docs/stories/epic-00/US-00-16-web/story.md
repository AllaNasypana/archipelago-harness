---
id: US-00-16-web
epic: EPIC-00
layer: web
title: Fit the delivered pages at 320 px
risk: normal
depends_on: null
brd_refs: [NFR-006, FR-044, NFR-005]
epic_refs: [D-03-01]
version: 1
---

# US-00-16-web — Fit the delivered pages at 320 px

**As** a user on a small phone **I want** every page I can already open to fit a 320 px screen
**so that** I never have to scroll sideways.

- **AC-1** Given every page of EPIC-01 — Login, Create Account, Forgot Password, Check Your Inbox,
  Reset Password, Verify Email, Session Expired, Terms, Privacy, Welcome, Dashboard, Account — in
  each of its states (errors, alerts, banners, the Google button), when the viewport is 320 px
  wide, then the page has no horizontal page scroll, and Login and the Dashboard are fully
  usable. _(NFR-006 D33)_
- **AC-2** Given every page of EPIC-02 — Projects List, Create Project, Project Details, Edit
  Project — in each of its states, including the Archive and Unsaved Changes dialogs and an
  error toast, at 320 px, then there is no horizontal page scroll and every action can be
  reached. _(NFR-006)_
- **AC-3** Given the system pages Not Found, Access Denied and Error, in and outside the app shell,
  at 320 px, then there is no horizontal page scroll. _(NFR-006)_
- **AC-4** Given the same pages in `uk`, whose texts are longer, then AC-1…AC-3 hold as well.
  _(FR-044: layouts do not clip in either language)_
- **AC-5** Given a page this story changes, then it still matches its mockup at 360, 640, 1024 and
  1440 px. _(design README → Foundations "Mobile")_

UI: `docs/design/README.md` → Foundations "Mobile" (one column below `sm`, a table that does not
fit hides columns); EPIC-02 HTML mockups; EPIC-01 PNG mockups (content only). Strings: none
expected.

Notes: layout only. The header is owned by US-00-13-web and comes before this story; it is
checked here, not changed. The keyboard behaviour of the EPIC-01 screens is not changed here
(EPIC-10 HARD-11, HARD-09 item 7). Justified size exception: one pass over many pages; a page
that needs more than a class change is reported and split off by a backlog amend. The widths are
checked by hand at acceptance (manual check rows in the plan), with automated assertions where a
class decides the layout. "Add Contribution" and "Reflection" of NFR-006 do not exist yet.
