---
id: US-07-08-web
epic: EPIC-07
layer: web
title: Say Updated when the user returns to recalculated values
risk: normal
depends_on: US-07-07-web
brd_refs: [FR-039, FR-049, NFR-005]
epic_refs: [AD-AC-06, AD-AC-33, AD-AC-42, AD-AC-47, AD-10, D56, D-05-18, D-05-22]
version: 1
---

# US-07-08-web — Say Updated when the user returns to recalculated values

**As** a signed-in user **I want** the Dashboard to be fresh and to say so after I saved something
**so that** I trust the figures I see.

- **AC-1** Given a Contribution, a plan or progress was saved, when the user comes back to the
  Dashboard by a link, Back or the tab, then every section shows the new values without a manual
  refresh. _(AD-AC-06, 33, 42)_
- **AC-2** Given such a save in the same browser session, when the user returns to the Dashboard
  and its values were recalculated, then a status line Updated appears under the period switch, is
  announced to assistive technology, and disappears by itself after 5 seconds; it has no Close
  control. _(AD-AC-47; AD-10; D56; README → EPIC-07)_
- **AC-3** Given the first open, a reload, a change of period or a return with nothing saved, then
  no Updated notice appears; and one save gives at most one notice. _(AD-AC-47; epic §10 case 15)_
- **AC-4** Given the read on the return after such a save fails, then the Load error of the page
  is shown, with no Updated notice and no toast; given nothing was saved in this tab and a
  background re-read fails, then the values already shown stay. _(D-05-22; FR-049; epic §5)_

UI: `docs/design/mockups/epic-07-alignment-dashboard/01-dashboard.html` — Updated;
`09-dashboard-previous.html` — Updated Actual. Corrections: README → EPIC-07 (status line, 5
seconds, no Close). Strings: `en` + `uk`.

Notes: feature `analytics`. Size exception: the saves live in `contributions`, `focus` and
`goals`, so the story touches their success paths with one shared signal, nothing else there. The
Workspace revision is not that signal: it also rises on a rename or an archive (D-05-20). AD-10
counts deleting a Contribution as a save. Whether a save in another tab of the browser counts is
D-07-05, asked at CLARIFICATION.
