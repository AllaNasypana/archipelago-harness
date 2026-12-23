---
id: US-07-07-web
epic: EPIC-07
layer: web
title: Show the Previous Week by its status
risk: normal
depends_on: US-07-01-api
brd_refs: [FR-034, FR-038, BR-020, BR-025, BR-028, BR-029, NFR-005, NFR-006]
epic_refs: [AD-AC-08, AD-AC-31, AD-AC-32, AD-AC-34, AD-AC-53, AD-AC-54, AD-09, D61, D69]
version: 3
---

# US-07-07-web — Show the Previous Week by its status

**As** a signed-in user **I want** the previous week shown with its status **so that** I know
whether its data can still change.

- **AC-1** Given a previous week that is not finalized, then the page has the badge Past week ·
  Not finalized and a banner that its Contributions can still change and its plan cannot; the
  comparison, Goals and insights are as for the current week, with no link that edits. _(AD-AC-32;
  AD-09; BR-020)_
- **AC-2** Given a finalized previous week, then the badge reads Past week · Finalized with a lock
  and the banner says only that the week's plan and recorded time are locked, not that the values
  of the page no longer change. _(AD-AC-32, 34, 54; BR-029; README → EPIC-07)_
- **AC-3** Given a previous week without a confirmed plan, finalized or not, then its Tracked Time
  is shown with No Confirmed Plan and there is no Create Weekly Plan; when the week has recorded
  time, then the block links to that week's Contributions, and with 0 min it has no link.
  _(AD-AC-31; BR-020)_
- **AC-4** Given a previous week before the first week of use, then its Tracked Time is shown with
  neither a finalization status nor a Review Week, and a line says why. _(AD-AC-53; D69)_

UI: `docs/design/mockups/epic-07-alignment-dashboard/09-dashboard-previous.html` — Not Finalized,
Finalized, No Confirmed Plan, Previous Week before the first week of use, Finalized without a
confirmed plan. Corrections: README → EPIC-07 (View Plan, finalized banner), EPIC-06 → Past weeks,
Foundations → Badges, Messages. Strings: `en` + `uk`.

Notes: feature `analytics`; builds on the sections and states of US-07-01-web to US-07-06-web.
Review Week is not drawn here in any state: it comes with EPIC-08 (D-07-02). The Finalized states
are proven in component tests, because no user can finalize a week before EPIC-08.
The Finalized badge is `LockBadge` with the Weekly Focus label; `FinalizedBadge` says only
Finalized.

Test cleanup (finding F2 of the US-07-06-web review; owner, 2026-12-23): in
`apps/web/e2e/dashboard.browser-spec.ts` and `apps/web/e2e/no-horizontal-scroll.browser-spec.ts`
`TEST_FIRST` removes every comment about the red run (the tests load "before the keys exist",
"asserted before use" or "first") and every `toBeDefined()` on message keys, those of earlier
stories included. The plan lists it; no other expectation of the two files changes.
