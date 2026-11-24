---
id: US-00-04-web
epic: EPIC-00
layer: web
title: App shell
risk: high
depends_on: US-01-13-api
brd_refs: [FR-045, NFR-005, NFR-007]
epic_refs: ['§8 shared visual language', 'UF-04 step 1']
version: 2
---

# US-00-04-web — App shell

**As** a signed-in user **I want** one header and sidebar on every app page **so that** I can
reach every section and see who is signed in.

- **AC-1** Given a signed-in user on an app page, then the header shows the logo, the EN / УКР
  toggle and a profile button with the initials (C6) and the Full Name from the account; below
  `md` the button shows the initials only. _(FR-045, D17)_
- **AC-2** Given the sidebar, then it lists Dashboard, Projects, Goals, Contributions, Weekly
  Focus, Reflection, then a Workspace group with Settings and Account, each a link to its final
  path, the current one marked; Collapse collapses and expands it and the choice survives
  navigation and reload; below `md` the sidebar opens as a drawer from a menu button and no page
  scrolls horizontally at 360 px. _(FR-045, NFR-006, C1–C3)_
- **AC-3** Given the profile button is activated by mouse or keyboard, then a menu opens with the
  Full Name and "Personal Workspace". _(FR-045, D-01-07)_
- **AC-4** Given `/<locale>/dashboard`, then a placeholder with the heading "Dashboard" /
  "Дашборд" and one line of text renders inside the shell. _(D-01-02, C5)_
- **AC-5** Given the account read answers `session_invalid`, then no app content is shown and the
  user is sent to sign in; given it fails for any other reason, then the shell and page render
  with a neutral profile button and the user stays signed in. _(SES-04, web-patterns §7, C4)_

UI: `docs/design/mockups/general/alignment-dashboard.png`, `alignment-dashboard-profile-menu.png`
(the only correct shell). Corrections: toggle EN / УКР (A4); the menu holds only Log out in
EPIC-01, added by US-01-05-web (D-01-07). Strings: `en` + `uk`.

Notes: `components/layout`; the name comes from the signed-in account (US-01-13-api) through a
server-side adapter, never from the cookie. This story introduces the authenticated `lib/api` path that attaches the access credential from the BFF store; US-01-15-web adds renewal on top of it. Sidebar items other than Dashboard and Account lead to
pages of later epics. Session renewal and Session Expired are US-01-15-web / US-01-04-web.
Navigation terms en/uk: D-01-18. Decisions: `clarification.md` C1–C6.

Out of scope: Log out item (US-01-05-web); EPIC-09 menu items; session renewal (US-01-15-web) and
Session Expired (US-01-04-web); Unverified banner (US-01-07-web).
