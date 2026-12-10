---
id: US-04-19-web
epic: EPIC-04
layer: web
title: Say when an added Contribution is outside the list
risk: normal
depends_on: US-04-02-api
brd_refs: [FR-022, FR-049, NFR-005, BR-032]
epic_refs: [CON-AC-11, CF-01, CF-06, D-04-09]
version: 2
---

# US-04-19-web — Say when an added Contribution is outside the list

**As** a signed-in user **I want** to be told where a Contribution I just added went when the list
does not show it **so that** I know it was saved and can open its week.

- **AC-1** Given the list as shown (From and To, or the current week when the URL has no dates;
  the Project and Goal filters), when a Contribution added from the list is saved and its date is
  outside the dates, or its Goal or Project outside the filters, then one inline status line under
  the filters says it was saved, names its date and offers "Show that week"; no notification is
  shown. The text says "outside the dates shown" when the date is outside the dates, otherwise
  "outside the filters shown"; the date and the week are the api's answer; if the week cannot be
  read, the line has no "Show that week". _(CON-AC-11, FR-049 inline status, D-04-09)_
- **AC-2** Given the saved Contribution is in the list as shown, then no line appears: the new row
  is the confirmation. _(CON-AC-11, FR-049)_
- **AC-3** Given the line, when I choose "Show that week", then the list opens the entry's
  Monday–Sunday (from the api) with the other filters removed: `/contributions` with no dates when
  it is the current week, `?from=<Mon>&to=<Sun>` otherwise; the focus moves to the From filter.
  _(CON-AC-11, ADR-014 → Web, D-04-15)_
- **AC-4** Given the line, then it is rendered in a `role="status"` region that stays under the
  filters (not a toast) and has Close; Close removes it and moves the focus to Add Contribution (the
  page title if it is gone); it also disappears on any change of the URL search and on leaving the
  page; a later save replaces it (or removes it when the entry is in the list); after a save the
  focus returns to Add Contribution. _(CON-AC-11, NFR-005, D-04-09)_

UI: `docs/design/mockups/epic-04-contributions/01-contributions-list.html` — state Saved outside
the list (and its note). Corrections: design README → EPIC-04 → Saved outside the list. Strings:
`en` + `uk`.

Notes: feature `contributions`; extends the success path of the Add dialog (US-04-04-web) on the
list with the filters of US-04-09-web; the entry's week and the current week from US-04-02-api
(the web computes no week, ADR-014 → Web). Goal Details (US-04-12-web) and Edit get no line: the
design places it under the list's filters and CON-AC-11 is about Create.
