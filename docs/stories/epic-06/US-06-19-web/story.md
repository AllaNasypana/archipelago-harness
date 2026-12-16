---
id: US-06-19-web
epic: EPIC-06
layer: web
title: Open a week on Weekly Focus
risk: normal
depends_on: US-06-18-api
brd_refs: [FR-032, BR-018, BR-020, BR-032, NFR-005, NFR-006]
epic_refs: [WF-AC-02, WF-AC-27, WF-AC-28, D-06-06, D-06-24]
version: 2
---

# US-06-19-web — Open a week on Weekly Focus

**As** a signed-in user **I want** to open any week on `/weekly-focus` and move between weeks
**so that** I plan and review the week I mean.

- **AC-1** Given `/weekly-focus` with no `week`, then the current week opens; with
  `?week=<Monday>` that week opens; the URL, the week control and the title badge always name the
  same week, and refresh and browser Back / Forward keep it. A `week` that is not a Monday opens
  the week that contains it; one that is not a date, or that the api refuses, opens the current
  week; the URL is replaced (that Monday; `/weekly-focus`) and a valid `tab` is kept. _(FR-032;
  epic §7 Navigation, decision 32; D-06-06; C3)_
- **AC-2** Given the week control, then Previous week and Next week navigate by URL, "Go to the
  current week" appears on any other week and opens `?week=<current Monday>`, and on the last
  plannable week Next week is `aria-disabled`. _(BR-020 D40; README → EPIC-06 → Week control; C2)_
- **AC-3** Given the range button, then a week calendar on the shared DatePicker opens: a day
  chooses its whole week, the caption has the month and year Selects, weeks after the last
  plannable one are dimmed with the limit stated, every past week can be opened, and This week in
  the footer opens the current week. _(FR-032; README → Week control; US-06-01-web C6; C2)_
- **AC-4** Given a past week, then a banner above the tabs and the title badge tell Not finalized
  from Finalized; given a later week than the plannable range opened by its URL, then "This week
  is not open for planning yet" is shown, not the Not Found page. _(WF-AC-27, 28; README → Past
  weeks, Week control)_
- **AC-5** Given the page, then Plan, Comparison and History are tabs under the header, kept in
  the URL as `&tab=` beside `?week=` (Plan by default), so refresh, Back and a week change keep
  the tab; each tab shows its section card with the heading only; the page has Loading and Load
  error states. _(README → Tabs; epic §7; US-06-01-web C2, C4)_

UI: `docs/design/mockups/epic-06-weekly-focus/01-plan-draft.html` — states Empty, Week calendar,
Future week, Loading, Load error; `11-history-comparison.html` — Past week (not finalized,
finalized). Corrections: README → EPIC-06 → Tabs, Week control, Past weeks; Foundations → Page
header, Dates, Mobile. Strings: `en` + `uk`.

Notes: feature `focus`, route `/weekly-focus` under `(protected)` (today the catch-all). The
week, its kind and the plannable range come from US-06-01-api; the previous and next Mondays and
the last plannable Sunday from US-06-18-api (D-06-24): the web computes no week and only renders
these dates (ADR-014 → Web). The week mode of the calendar extends the shared `DatePicker`. A
`week` that is not a Monday: D-06-06. The tab contents are later stories. Replaces US-06-01-web
(contract gap, D-06-24) with the same ACs; the owner's answers to its CLARIFICATION, Q1–Q6 and
C1–C6 in `docs/stories/epic-06/US-06-01-web/clarification.md`, are reused, not asked again.
Justified size exception: one page frame with its week control.
