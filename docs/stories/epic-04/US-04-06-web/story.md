---
id: US-04-06-web
epic: EPIC-04
layer: web
title: Show the range and total time of the list
risk: normal
depends_on: US-04-06-api
brd_refs: [FR-023, BR-032, NFR-005]
epic_refs: [CON-AC-30, CON-AC-35, epic §5, D15, D-04-04, D-04-08]
version: 1
---

# US-04-06-web — Show the range and total time of the list

**As** a signed-in user **I want** a line that names the period and its total time **so that** I
know what the list covers and how much time it holds.

- **AC-1** Given no date in the URL, then the line under the filters reads "This week · Nov 23 –
  29, 2026" and the total time of every matching row, not only of the rows loaded.
  _(D15, design README → Range and total)_
- **AC-2** Given `to` alone, then the line reads "Up to <date>"; given `from` alone or both, it
  names that range; Project and Goal filters narrow the total. _(D-04-04, CON-AC-35)_
- **AC-3** Given a Contribution is added, edited or deleted on the page, then the total refreshes
  with the list. _(CON-AC-30)_
- **AC-4** Given the total fails to load, then the line shows that the total is unavailable and
  the rows stay usable; ranges and durations follow ADR-020 in `en` and `uk`. _(BR-032, ADR-020)_

UI: `docs/design/mockups/epic-04-contributions/01-contributions-list.html` — the range line of
Default, Filtered, Only To. Corrections: none. Strings: `en` + `uk` (a date range style added to
`features/i18n` if missing, ADR-020).

Notes: feature `contributions`; the applied range and today come from the api (US-04-06-api,
US-04-02-api; ADR-014 → Web). The failure copy of AC-4 is settled at CLARIFICATION (the mockup
draws no such state).
