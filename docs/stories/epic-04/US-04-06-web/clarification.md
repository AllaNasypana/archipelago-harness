---
artifact_type: clarification
story: US-04-06-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-10T11:45:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-06-web/story.md, version: 2 }
---

# US-04-06-web — Clarification

## Questions

### Q1 [states, copy] — What the line shows when the total read fails

- **Status:** answered
- **Question:** AC-4: what does the line show when the total read fails (`5xx`, timeout,
  network), and is there a Try again?
- **Why it matters:** The story leaves the copy to CLARIFICATION, and the mockup draws no such
  state. FR-049's toast is for a failed action. A banner or a state block would replace more than
  one value (Foundations → Messages). Reads never retry on their own (D-03-42, ADR-016 §6).
- **Recommended:** Keep the range and put a muted "Total unavailable" / "Загальний час
  недоступний" where the total stands. No toast and no Try again.
- **Answer:** "Muted text, no retry (Recommended)"
- **Decision:** C1. On a failed total read (not `session_*`), the range stays. A muted "Total
  unavailable" / "Загальний час недоступний" takes the total's place. No toast, no Try again. The
  total is read again on the next filter change, on a save on the page, or on reload.

### Q2 [copy] — The text for `from` alone

- **Status:** answered
- **Question:** AC-2 says `from` alone "names that range", but the mockup draws no such state.
  What is the text?
- **Why it matters:** It needs an `en`/`uk` key and a spec vector.
- **Recommended:** "From Nov 9, 2026" / "З 9 лист. 2026 р.", the mirror of "Up to".
- **Answer:** "\"From Nov 9, 2026\" (Recommended)"
- **Decision:** C2. With `from` alone the line reads "From <date>" / "З <date>". The date is in
  the `medium` calendar-date style, and the text doesn't depend on today.

### Q3 [states, bff] — Where the range text comes from

- **Status:** answered
- **Question:** Is the range built from the URL dates (or the api's week when the URL has none),
  or from the echo in the total response?
- **Why it matters:** AC-4 needs the range to survive a failed total, and the default week needs
  dates while the total loads.
- **Recommended:** Build it from the parsed URL dates, or from the api's week the filter gate
  already reads; read only the total from the new route.
- **Answer:** "Accept all (Recommended)"
- **Decision:** C3. The range text comes from the parsed URL dates. With no date it comes from
  the api's week (`requireTodayWeek`) that the filter gate already reads. The line renders with
  the bar, so when the week read fails there is no line either. The new BFF route provides only
  the total.

### Q4 [states] — The total when nothing matches

- **Status:** answered
- **Question:** With `count: 0`, show "Total: 0 min" or hide the total?
- **Why it matters:** AC-1 says the line shows the total, but the mockup hides it on empty states.
- **Recommended:** Follow the mockup: show the range alone when `count` is 0.
- **Answer:** "Accept all (Recommended)"
- **Decision:** C4. When `count` is 0, the line shows the range alone, with no total.

### Q5 [states] — The line for a reversed pair in the URL

- **Status:** answered
- **Question:** When the URL has `from` later than `to` (D-04-02 block), what does the line show?
- **Recommended:** No line.
- **Answer:** "Accept all (Recommended)"
- **Decision:** C5. A URL with a reversed pair shows no line and sends no total request. A pair
  chosen in the bar is not applied, so the line keeps the last valid range and its total.

### Q6 [states, a11y] — The total while it reloads

- **Status:** answered
- **Question:** While the total reloads, what does it show? Is the line announced?
- **Recommended:** Keep the previous total dimmed with `aria-busy`. On the first load, show the
  range only. Not a live region.
- **Answer:** "Accept all (Recommended)"
- **Decision:** C6. During a refetch, the previous total stays dimmed with `aria-busy="true"`
  (`keepPreviousData`). On the first load, the line shows the range only. The line is not a live
  region.

## Decisions

- C1 (Q1): a failed total shows a muted "Total unavailable" / "Загальний час недоступний"; the
  range stays; no toast, no retry control.
- C2 (Q2): `from` alone reads "From <date>" / "З <date>".
- C3 (Q3): the range comes from the URL dates or the api's week in the filter gate; the new route
  provides only the total.
- C4 (Q4): `count: 0` shows the range alone.
- C5 (Q5): a reversed pair in the URL shows no line and sends no request.
- C6 (Q6): during a refetch the previous total stays dimmed with `aria-busy`; the first load shows
  the range only; the line is not a live region.

## Assumptions

- None.

## Out of scope

- A retry control for the total.
- `excludeId` and any other use of the total endpoint (US-04-10-web, US-04-18-web).
- Edit and Delete refreshing the total: their own stories (US-04-07-web, US-04-08-web) do it by
  invalidating `CONTRIBUTIONS_QUERY_KEY` (context R3).

## Needs an ADR

- None.

## Spec checklist

- The BFF route `GET /api/contributions/total`: parses `contributionFiltersSchema` and forwards
  only `from`, `to`, `projectId` and `goalId`. A reversed pair gets `400 date_range_order` before
  NestJS. It sets `no-store`, uses `bffErrorResponse` and the session handling of patterns 07/11,
  and calls a `lib/api` adapter that never throws.
- The query: a key under `['contributions', …]` (outside `'list'`) with the normalized filters,
  `enabled: isDateRangeOrdered`, `keepPreviousData`, and `useSessionClearRedirect`.
- The component: where it sits (in the filter gate, under the bar) and how it wraps at 320 px.
  States: default week ("This week · <range>"), both dates, `from` alone (C2), `to` alone ("Up to
  <date>"), first load, refetch (C6), `count: 0` (C4), failure (C1), reversed pair (C5).
- `features/i18n`: a new date-range style with fixed `en`/`uk` expectations (same month, across
  months, across years). `en`/`uk` keys: This week, Up to, From, Total, Total unavailable. The
  `intl-scan` spec stays green.
- AC-3: Add invalidates `['contributions']`, which refreshes the total; a test for it.
- AC → test mapping: BFF route handler tests, hook tests, component tests, range style vectors.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 becomes: Given no date in the URL, then the line under the filters reads "This week · Nov
  23 – 29, 2026" (the api's week) and the total time of every matching row, not only of the rows
  loaded. With no matching row (`count` 0) it shows the range alone. _(D15, design README → Range
  and total, C4)_
- AC-2 becomes: Given `to` alone, then the line reads "Up to <date>"; given `from` alone it reads
  "From <date>"; given both, it names that range; Project and Goal filters narrow the total; a URL
  with `from` later than `to` shows no line. _(D-04-04, CON-AC-35, D-04-02, C2, C5)_
- AC-4 becomes: Given the total fails to load, then the range stays and a muted "Total
  unavailable" / "Загальний час недоступний" takes the total's place, with no toast and no retry
  control, and the rows stay usable; while the total reloads, the previous one stays dimmed with
  `aria-busy`; ranges and durations follow ADR-020 in `en` and `uk`. _(BR-032, ADR-020, C1, C6)_
- Notes: "The failure copy of AC-4 is settled at CLARIFICATION" becomes "The failure copy of AC-4
  was settled at CLARIFICATION (C1)".
