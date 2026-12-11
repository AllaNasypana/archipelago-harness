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
version: 2
---

# US-04-09-web — Filter the Contributions List through the URL

**As** a signed-in user **I want** to narrow the list by dates, Project and Goal **so that** I can
review one period or one Goal.

- **AC-1** Given From and To (shared DatePickers with no day after today and no Clear), the
  Project select and the Goal select (Goals of the selected Project, or every Goal; archived ones
  marked "(archived)"), when I change one, then the URL gets `from`, `to`, `projectId` or `goalId`
  and the list updates without a full reload; From and To show the current week when the URL has
  no dates; picking one date then writes both shown dates to the URL (C1); a shown value after
  today stays shown and dimmed and cannot be chosen (C4); one of them alone is allowed.
  _(CON-AC-35, CON-AC-36, D-04-04)_
- **AC-2** Given a From later than To, then both fields are marked, "From can't be later than To."
  is shown under them, the URL and rows keep the last valid range and no request is sent; the
  rejected date is a local draft dropped by a valid pick or any navigation (C2); a URL opened
  with such a pair shows the message and a block instead of rows ("Choose a valid date range"
  with Clear filters, C5); the check uses the shared vectors. _(D-04-02, ADR-004)_
- **AC-3** Given Refresh, Back or Forward, then the filters and rows of that URL return; the query
  key holds the normalized filters. _(CON-AC-37, CON-AC-39)_
- **AC-4** Given a filter in the URL, then Clear filters is shown; activating it removes every
  filter parameter and moves the focus to the first filter control (D-03-48); filters with no
  result show "No contributions match these filters" with Clear filters; with a filter and no
  rows this block is shown even when no Goal can receive a Contribution (C6). _(CON-AC-38,
  CON-AC-42, D-03-48)_
- **AC-5** Given a `goalId` not of the selected `projectId`, or an unknown ID, then the value
  stays in the URL, the list is empty with the filtered block, the Select shows the Goal of
  another Project by its name and a value with no option as "Unknown project" / "Unknown goal",
  and choosing a Project drops a `goalId` not of it (C3); a malformed value is dropped by the
  page and by the BFF `GET`, which refuses a reversed pair with `400` (C7); 320 px has no
  horizontal page scroll. _(D-04-06, epic §5, NFR-006)_

UI: `docs/design/mockups/epic-04-contributions/01-contributions-list.html` — states Filtered,
Only To, Range error, Date calendar, Empty · filtered. Corrections: design README → EPIC-04 →
Filters ("Last 7 days" preset superseded, D15). Strings: `en` + `uk`.

Notes: feature `contributions`; DatePicker of US-00-25-web, `Select` of US-03-18-web, the Clear
filters focus of US-00-24-web, URL parsing by one Zod schema (web pattern 04). The DatePickers'
last day is today from US-04-02-api. Project options from the Projects list, Goal options from the
Goals list (`view=all`), both delivered. This story extends the shared DatePicker for a value
after `max` (C4).
