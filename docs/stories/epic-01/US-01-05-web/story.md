---
id: US-01-05-web
epic: EPIC-01
layer: web
title: Log out from the profile menu
risk: high
depends_on: US-01-05-api
brd_refs: [FR-004, FR-045]
epic_refs: [SES-AC-05, SES-AC-06, SES-AC-07, UI-04, UF-04]
version: 1
---

# US-01-05-web — Log out from the profile menu

**As** a signed-in user **I want** to log out from the profile menu **so that** my session ends
in every tab.

- **AC-1** Given the profile menu, then it offers **Log out** as its only action. _(FR-045,
  D-01-07)_
- **AC-2** Given Log out, then the BFF deletes its session, clears the cookie and asks NestJS to
  revoke the credentials, and sign-in opens with "You have been signed out". _(SES-AC-05,
  SES-AC-07, SES-03, UI-04)_
- **AC-3** Given NestJS cannot be reached during logout, then the BFF session is still deleted and
  the user is still signed out. _(UF-04, fail closed)_
- **AC-4** Given other tabs of the same browser are open, then they show the signed-out state; if
  that notice does not arrive, their next protected request is still refused. _(SES-AC-06, §7.7)_

UI: `docs/design/mockups/general/alignment-dashboard-profile-menu.png`; signed-out state on
`docs/design/mockups/epic-01-auth/sign-in-states.png`. Corrections: menu items other than Log out
come with their EPIC-09 pages (D-01-07). Strings: `en` + `uk`.

Notes: `features/auth`; menu from US-00-04-web, session store from US-00-02-web.
