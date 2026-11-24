---
id: US-01-05-web
epic: EPIC-01
layer: web
title: Log out from the profile menu
risk: high
depends_on: US-01-05-api
brd_refs: [FR-004, FR-045]
epic_refs: [SES-AC-05, SES-AC-06, SES-AC-07, UI-04, UF-04]
version: 2
---

# US-01-05-web — Log out from the profile menu

**As** a signed-in user **I want** to log out from the profile menu **so that** my session ends
in every tab.

- **AC-1** Given the profile menu, then it offers **Log out** as its only action. _(FR-045,
  D-01-07)_
- **AC-2** Given a signed-in user, when Log out is selected, then the BFF locks the session row,
  deletes it and clears the cookie, then asks NestJS to revoke the credentials with the refresh
  token it held, and the tab opens `/<locale>/login?signed-out=1` showing "You have been signed
  out". A refresh in flight finishes first, so its rotated token is the one revoked.
  _(SES-AC-05, SES-AC-07, SES-03, UI-04; C1, C2)_
- **AC-3** Given NestJS cannot be reached or fails during logout, or the BFF's own row delete
  fails, then the cookie is still cleared and the user is still signed out; only when the BFF
  gives no response does the tab show an error toast and keep Log out available. _(UF-04, fail
  closed; C4)_
- **AC-4** Given other tabs of the same browser show protected pages, then they receive a
  BroadcastChannel notice and open their own Login with the signed-out notice; if the notice does
  not arrive, their next protected request is still refused. _(SES-AC-06, §7.7; C3)_

UI: `docs/design/mockups/general/alignment-dashboard-profile-menu.png`; signed-out state on
`docs/design/mockups/epic-01-auth/sign-in-states.png`. Corrections: menu items other than Log out
come with their EPIC-09 pages (D-01-07). Strings: `en` "Log out" / "You have been signed out.", `uk` «Вийти» / «Ви вийшли з системи.» (C5).

Notes: `features/auth`; menu from US-00-04-web, session store from US-00-02-web. Closes US-01-05-api review F1 (C1).
