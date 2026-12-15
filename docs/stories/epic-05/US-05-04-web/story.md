---
id: US-05-04-web
epic: EPIC-05
layer: web
title: Show the Progress History on Goal Details
risk: normal
depends_on: US-05-04-api
brd_refs: [FR-027, BR-017, BR-018, BR-032, NFR-005, NFR-006]
epic_refs:
  [
    PRG-AC-18,
    PRG-AC-19,
    PRG-AC-20,
    PRG-AC-29,
    PRG-AC-30,
    D-03-39,
    D-03-41,
    D-03-42,
    D-03-44,
    D-05-03,
  ]
version: 2
---

# US-05-04-web — Show the Progress History on Goal Details

**As** a signed-in user **I want** to see how my Goal's progress changed, newest first, on its
page **so that** I can follow the outcome over time without another page.

- **AC-1** Given a Goal with Progress Events, then Goal Details has a Progress History section (a
  card after Progress, not a tab or page) with a table — Date and time, Progress ("65% → 72%"),
  Change ("+7%", "-5%" with no warning color), Note — newest first, no row actions; the date and
  time is the server's save time shown in the timezone of the Event's week (ADR-020 "a date with
  time"). _(PRG-AC-18, 19, 20; §6 rows 01, 04; ADR-014)_
- **AC-2** Given more than 10 Events, then the first 10 show, "Showing 10 of 14" in the heading
  row counts the rows actually shown against the total of the last loaded page and is announced
  politely when it changes, and **Load more** adds the next 10 and is absent after the last page;
  its pending and error behaviour are those of D-03-44, and when it goes away the focus moves to
  the date and time cell of the first new row. _(PRG-AC-20; §6 correction "Showing X of Y";
  D-03-39, D-03-44)_
- **AC-3** Given Events of finalized (seeded) and open weeks, then each Event of a finalized week
  has the "Finalized" badge under its date and the others none; there is no label for the whole
  history; the badge is the one shared with the Contribution rows. _(PRG-AC-29, 30; §2.3.7; §6
  row 12; D-05-03)_
- **AC-4** Given a Goal with no Event, then the section says "No progress updates yet" (no action
  yet: US-05-02-web adds it). While the history loads it shows skeleton rows; when it fails, an
  inline Error block with Try again, and the rest of Goal Details stays usable. An ended session
  and retries follow D-03-41, D-03-42. _(§6 row 13; mockup History loading, History error;
  ADR-019)_
- **AC-5** Given a Completed, Archived or archived-Project Goal, then the history is shown the same
  way; below `sm` the table keeps Date and time (Note under it) and Progress (Change under it),
  with no horizontal page scroll at 320 px; every string in `en` and `uk`. _(QA "history viewable
  under lifecycle restrictions"; NFR-005, NFR-006, BR-032)_

UI: `docs/design/mockups/epic-05-progress/01-goal-details.html` — states Active, Progress
History, Load More (loading, error, all loaded), Completed, Archived goal, Project archived, Goal
and Project archived, Finalized history, Empty history (read-only), History loading, History
error. Corrections: design README → EPIC-05 → Progress History, Empty history; EPIC-05 §6
corrections (section not tab, accurate counts, per-Event Finalized). Strings: `en` + `uk`.

Notes: feature `goals` (module map: Progress History). A TanStack `useInfiniteQuery` over a new
BFF `GET` route, read apart from the Goal (ADR-019, ADR-013); the paged-list hook of US-00-26-web
and the Load More control of D-03-39 are reused. `features/i18n` gains a date-with-time style (and
the signed percentage, if no style fits) with `en`/`uk` expectations (ADR-020). Justified size
exception: one section with all its states. Shared changes: `totalCount` in the paged-list type
and hook, the row-header fallback of `focusRowLink`, `FinalizedBadge` in `components/ui` with a
`common` string.
