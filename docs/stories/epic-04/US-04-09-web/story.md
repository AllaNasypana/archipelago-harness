---
id: US-04-09-web
epic: EPIC-04
layer: web
title: Filter the Contributions List through the URL
risk: normal
depends_on: US-04-05-api
brd_refs: [FR-023, NFR-005, NFR-006, BR-032]
epic_refs:
  [
    CON-AC-35,
    CON-AC-36,
    CON-AC-37,
    CON-AC-38,
    CON-AC-39,
    CON-AC-42,
    CF-03,
    D-03-48,
    D-04-02,
    D-04-04,
    D-04-06,
  ]
version: 1
---

# US-04-09-web — Filter the Contributions List through the URL

**As** a signed-in user **I want** to narrow the list by dates, Project and Goal **so that** I can
review one period or one Goal.

- **AC-1** Given From and To (shared DatePickers with no day after today and no Clear), the
  Project select and the Goal select (Goals of the selected Project, or every Goal; archived ones
  marked "(archived)"), when I change one, then the URL gets `from`, `to`, `projectId` or `goalId`
  and the list updates without a full reload; From and To show the current week when the URL has
  no dates; one of them alone is allowed. _(CON-AC-35, CON-AC-36, D-04-04)_
- **AC-2** Given a From later than To, then both fields are marked, "From can't be later than To."
  is shown under them, the URL and rows keep the last valid range and no request is sent; a URL
  opened with such a pair shows the message and a block instead of rows; the check uses the
  shared vectors. _(D-04-02, ADR-004)_
- **AC-3** Given Refresh, Back or Forward, then the filters and rows of that URL return; the query
  key holds the normalized filters. _(CON-AC-37, CON-AC-39)_
- **AC-4** Given a filter in the URL, then Clear filters is shown; activating it removes every
  filter parameter and moves the focus to the first filter control (D-03-48); filters with no
  result show "No contributions match these filters" with Clear filters. _(CON-AC-38,
  CON-AC-42, D-03-48)_
- **AC-5** Given a `goalId` not of the selected `projectId`, or a malformed value, then the list
  follows the answers of D-04-06 and the US-04-05-api policy; 320 px has no horizontal page
  scroll. _(D-04-06, epic §5, NFR-006)_

UI: `docs/design/mockups/epic-04-contributions/01-contributions-list.html` — states Filtered,
Only To, Range error, Date calendar, Empty · filtered. Corrections: design README → EPIC-04 →
Filters ("Last 7 days" preset superseded, D15). Strings: `en` + `uk`.

Notes: feature `contributions`; DatePicker of US-00-25-web, `Select` of US-03-18-web, the Clear
filters focus of US-00-24-web, URL parsing by one Zod schema (web pattern 04). The DatePickers'
last day is today from US-04-02-api. Project options from the Projects list, Goal options from the
Goals list (`view=all`), both delivered.
