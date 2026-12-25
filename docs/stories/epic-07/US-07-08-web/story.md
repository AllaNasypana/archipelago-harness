---
id: US-07-08-web
epic: EPIC-07
layer: web
title: Say Updated when the user returns to recalculated values
risk: normal
depends_on: US-07-07-web
brd_refs: [FR-039, FR-049, NFR-005]
epic_refs:
  [AD-AC-06, AD-AC-33, AD-AC-42, AD-AC-47, AD-10, D56, D-05-18, D-05-22, D-07-05, D-07-09, D-07-10]
version: 3
---

# US-07-08-web — Say Updated when the user returns to recalculated values

**As** a signed-in user **I want** the Dashboard to be fresh and to say so after I saved something
**so that** I trust the figures I see.

- **AC-1** Given a Contribution, a plan or progress was saved, when the user comes back to the
  Dashboard by a link, Back or the tab, then every section shows the new values without a manual
  refresh. _(AD-AC-06, 33, 42)_
- **AC-2** Given such a save in this same tab, when the user returns to the Dashboard and the
  re-read data of the shown week differ from those this tab last showed for the same week before the
  save, then a status line Updated appears under the period switch, is announced to assistive
  technology, and disappears by itself after 5 seconds; it has no Close control. The data of the
  week are everything the Dashboard shows for it, each Goal's time in all weeks, its progress, name,
  state and the order of the rows included. _(AD-AC-47; AD-10; D56; D-07-05; D-07-09; D-07-10;
  README → EPIC-07)_
- **AC-3** Given the first open, a reload, a change of period, a return with nothing saved in this
  tab (a save in another tab alone does not count), a save that changed nothing in the shown week,
  or a week this tab did not show before the save, then no Updated notice appears. One save gives at
  most one notice: the first successful read on the return uses the save up, with or without a
  notice, and a change of period removes a notice still shown. _(AD-AC-47; epic §10 case 15;
  D-07-05; D-07-09)_
- **AC-4** Given the read on the return after such a save fails, then the Load error of the page is
  shown, with no Updated notice and no toast, and Try again that brings differing values shows the
  notice; given nothing was saved in this tab and a background re-read fails, then the values
  already shown stay. _(D-05-22; FR-049; epic §5)_

UI: `docs/design/mockups/epic-07-alignment-dashboard/01-dashboard.html` — Updated;
`09-dashboard-previous.html` — Updated Actual. Corrections: README → EPIC-07 (status line, 5
seconds, no Close). Strings: `en` + `uk`.

Notes: feature `analytics`. Size exception: the saves live in `contributions`, `focus` and
`goals`, so the story touches their success paths with one shared signal, nothing else there. The
Workspace revision is not that signal: it also rises on a rename or an archive (D-05-20). AD-10
counts deleting a Contribution as a save. The notice needs both: a save in this tab (D-07-05) and
shown data that really differ after the re-read (D-07-09); without the notice the new values still
appear (AC-1). A change only in a Goal's time in all weeks counts (D-07-10). After a save here the
notice does not depend on whose change made the values differ.
