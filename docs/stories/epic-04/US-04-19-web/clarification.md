---
artifact_type: clarification
story: US-04-19-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-10T13:25:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-19-web/story.md, version: 2 }
---

# US-04-19-web — Clarification

## Questions

### Q1 [bff] — Where the saved entry's week comes from (blocking)

- **Status:** answered
- **Question:** Where does the web get the saved entry's week for "Show that week"? (a) The BFF
  `POST /api/contributions`, after a successful create, calls NestJS `GET /weeks/of?date=<saved
  date>` and answers `{ id, date, goalId, projectId, weekStart, weekEnd }`; or (b) a new BFF
  `GET /api/weeks/of?date=` that the browser calls after the save. And if the week read fails
  after the Contribution was saved?
- **Why it matters:** ADR-014 → Web forbids computing the Monday; neither an adapter nor a BFF
  route for `weeks/of` exists. (a) changes the mutating handler and its tests; (b) adds a route,
  a loading moment and a second failure path. The save must never look failed once committed.
- **Recommended:** (a) with a reusable `lib/api/get-week-of.ts` adapter; if the week read fails,
  the BFF still answers success with the saved fields and no week, and the line shows "saved" and
  its date without "Show that week".
- **Answer:** "BFF POST returns it (Recommended)"
- **Decision:** C1 — the BFF `POST /api/contributions` calls NestJS `GET /weeks/of` after a
  successful create (new reusable adapter `lib/api/get-week-of.ts`) and answers
  `{ id, date, goalId, projectId, weekStart, weekEnd }`; a failed week read still answers success
  without the week, and the line then shows no "Show that week".

### Q2 [copy] — Text when the Goal or Project is outside the filters (blocking)

- **Question:** What does the line say when the date is inside the dates but the Goal or Project
  is outside the filters? The mockup has only the dates case.
- **Why it matters:** fixes the `en`/`uk` keys and the test texts.
- **Recommended:** date outside → mockup text ("Contribution for {date} saved. It is outside the
  dates shown." / "Внесок за {date} збережено. Він поза показаними датами."); date inside,
  Goal/Project outside → "Contribution for {date} saved. It is outside the filters shown." /
  "Внесок за {date} збережено. Він поза вибраними фільтрами." Link "Show that week" / "Показати
  той тиждень"; Close reuses "Close" / "Закрити".
- **Status:** answered
- **Answer:** "Two texts (Recommended)"
- **Decision:** C2 — date outside the dates (with or without a filter mismatch) → "…It is outside
  the dates shown." / "…Він поза показаними датами."; date inside, Goal/Project outside → "…It is
  outside the filters shown." / "…Він поза вибраними фільтрами."; link "Show that week" /
  "Показати той тиждень"; Close reuses "Close" / "Закрити".

### Q3 [navigation] — URL of "Show that week" for the current week

- **Status:** answered
- **Question:** When the saved entry is in the current week, does "Show that week" open
  `/contributions` with no parameters or `?from=<Mon>&to=<Sun>`?
- **Why it matters:** different URL, range line wording and Clear filters visibility.
- **Recommended:** no parameters for the current week; `?from=&to=` for any other week.
- **Answer:** "No params for this week (Recommended)"
- **Decision:** C3 — the entry's `weekStart` equal to the api's current week (`requireTodayWeek`)
  → `/contributions` with no parameters; any other week → `?from=<weekStart>&to=<weekEnd>`; never
  `projectId`/`goalId`.

### Q4 [a11y] — Focus after "Show that week" and Close

- **Status:** answered
- **Question:** Both controls remove the line and the focused control with it. Where does the
  focus land after each?
- **Why it matters:** NFR-005 visible focus; focus on a removed node falls to `body`.
- **Recommended:** "Show that week" → the From filter (as Clear filters, D-04-15,
  `markFilterFocus`); Close → the Add Contribution control, or the page title when it no longer
  exists.
- **Answer:** "From filter / Add button (Recommended)"
- **Decision:** C4 — "Show that week" → the From filter (D-04-15 mechanism, `markFilterFocus`
  with the target href); Close → Add Contribution, or the page title (`focusPageTitle()`) when it
  no longer exists.

### Q5 [states] — Second save, reversed range, "next change of a filter"

- **Status:** answered
- **Question:** (1) A second save while the line is shown; (2) a save while the URL holds a
  reversed range; (3) what counts as "the next change of a filter".
- **Why it matters:** fixes the state machine of the line and its tests.
- **Recommended:** (1) the line speaks of the latest save only: a new outside save replaces it,
  an inside save removes it; (2) the line is shown and "Show that week" replaces the pair; (3) any
  change of the URL search (filter control, Clear filters, Back/Forward, "Show that week") removes
  it, as does leaving the page (locale switch included).
- **Answer:** "As recommended (Recommended)"
- **Decision:** C5 — as recommended: latest save only; shown over a reversed range; removed by any
  change of the URL search and on leaving the page (locale switch included).

### Q6 [a11y] — Live region kept mounted

- **Status:** answered
- **Question:** Is the `role="status"` container kept mounted (empty) while no line is shown, or
  inserted with its text on save?
- **Why it matters:** a live region inserted together with its text is not announced reliably.
- **Recommended:** keep an empty `role="status"` region under the filters and render the content
  into it; manual screen-reader check at acceptance.
- **Answer:** "Keep it mounted (Recommended)"
- **Decision:** C6 — an empty `role="status"` region stays mounted under the filters; the line
  renders into it; VoiceOver/NVDA announcement is a manual check at acceptance.

## Decisions

- C1 (Q1): BFF `POST /api/contributions` answers `{ id, date, goalId, projectId, weekStart?,
  weekEnd? }`, the week read via a new `lib/api/get-week-of.ts` adapter after the create; a failed
  week read keeps the success and drops the week (line without "Show that week").
- C2 (Q2): two texts — outside the dates / outside the filters (en + uk as in Q2).
- C3 (Q3): current week → `/contributions` without parameters; other weeks → `?from=&to=`.
- C4 (Q4): "Show that week" → From filter; Close → Add Contribution or the page title.
- C5 (Q5): latest save only; shown over a reversed range; removed by any URL search change or
  leaving the page.
- C6 (Q6): `role="status"` region always mounted, content rendered into it.

## Assumptions

- A1 (C1): the date the line names and the week come from the api's answer (R4), never the
  form's values.

## Out of scope

- Goal Details and Edit show no line (story Notes, context R8).

## Needs an ADR

- None.

## Spec checklist

- BFF `POST /api/contributions`: new answer shape (200 and 201 alike), the week read after the
  create, the week-read failure path (success without week), error mapping unchanged; adapter
  `lib/api/get-week-of.ts` and the extended `createContribution`; route-handler tests.
- Outside/inside rule: date vs From/To or the api's current week (lone bound open, R2), Goal and
  Project vs filters (R3), compared on the api's answer; pure function with unit tests.
- The line: place (under the filters, above the range line), mounted `role="status"` region, two
  texts, date via `formatCalendarDate` medium, link href rule (C3), Close, no toast.
- State: latest save only, cleared by any URL search change and on leaving the page; not shown
  on Goal Details or Edit (shared form hook).
- Focus: after save → Add Contribution (existing); "Show that week" → From filter; Close → Add
  Contribution or page title.
- `en`/`uk` keys under `contributions.list`; Close reuses the existing key.
- Tests per AC (component tests by role/name, hook tests, route-handler tests); manual checks:
  320 px, keyboard, screen-reader announcement.

## Story changes

- AC-1 adds: the text says "outside the dates shown" when the date is outside the dates, otherwise
  "outside the filters shown"; the date and week are the api's; if the week cannot be read, the
  line has no "Show that week".
- AC-3 changed to: Given the line, when I choose "Show that week", then the list opens the entry's
  Monday–Sunday (from the api) with the other filters removed: `/contributions` with no dates when
  it is the current week, `?from=<Mon>&to=<Sun>` otherwise; the focus moves to the From filter.
- AC-4 changed to: Given the line, then it is rendered in a `role="status"` region that stays
  under the filters (not a toast) and has Close; Close removes it and moves the focus to Add
  Contribution (the page title if it is gone); it also disappears on any change of the URL search
  and on leaving the page; a later save replaces it (or removes it when the entry is in the list);
  after a save the focus returns to Add Contribution.
