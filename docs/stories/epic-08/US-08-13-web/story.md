---
id: US-08-13-web
epic: EPIC-08
layer: web
title: Keep the Updated notice right after an account change and a late save
risk: normal
depends_on: US-08-09-web
brd_refs: [FR-039, FR-049, NFR-005]
epic_refs: [EPIC-07 AD-AC-47, EPIC-07 AD-10, D56, D75, D-07-11, D-08-03]
version: 1
---

# US-08-13-web — Keep the Updated notice right after an account change and a late save

**As** a signed-in user **I want** Updated to appear only after my own save changed what I see **so
that** I can trust the notice.

- **AC-1** Given a user saved and saw the Dashboard, when another user signs in in the same tab
  without a new page load, then that user's first open of the Dashboard shows no Updated notice.
  _(D-07-11 item 2; FR-039; D56)_
- **AC-2** Given a save that ends between the press on the Dashboard link and the first view of the
  Dashboard, then the Dashboard shows the new values and the Updated notice. _(D-07-11 item 3;
  AD-AC-47)_
- **AC-3** Given a week finalized on the Reflection page and no other change, when the user returns
  to the Dashboard, then the status is Finalized and there is no Updated notice. _(D-08-03; D75)_

UI: `docs/design/mockups/epic-07-alignment-dashboard/01-dashboard.html` — Updated. No new string.

Notes:

- Feature `analytics` and its two stores (`features/analytics/utils/dashboard-read-store.ts`,
  `lib/utils/dashboard-save-store.ts`). The finding of AC-1 was read from the code, not reproduced
  (D-07-11): if a test shows that it cannot happen, the test stays and no code changes.
- It repairs a delivered story, so its commit names it (AGENTS.md §8, Fixes after acceptance):
  US-07-08-web.
