---
artifact_type: clarification
story: US-05-04-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-12T15:48:42Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-05/US-05-04-web/story.md, version: 2 }
---

# US-05-04-web — Clarification

## Questions

### Q1 [a11y] — Focus after the last Load more

- **Status:** answered
- **Question:** After the last page Load more disappears; D-03-44 / pattern 9a send the focus to
  "the name link of the first new row", but a history row has no link (no row actions; the row
  header is the date). Where does the focus go?
- **Why it matters:** `focusRowLink` finds no `a`, so the focus falls to `body` (WCAG 2.4.3). The
  fix touches the shared `useLoadMoreFocus`/`focusRowLink`, which pattern 9a says is never copied
  per list.
- **Recommended:** Focus the first new row's row header (`th scope="row"`, `tabIndex={-1}`, not in
  the Tab order) when the row has no link: one change to `focusRowLink`, the other lists keep
  their link. Alternative: the section heading.
- **Answer:** "First new row's date cell (Recommended)"
- **Decision:** When Load more goes away after the last page and the first new row has no link,
  the focus moves to that row's row header (`th scope="row"`, `tabIndex={-1}`, outside the Tab
  order); a change to the shared `focusRowLink`, lists with a name link keep it.

### Q2 [states] — Which `totalCount` is the Y of "Showing X of Y"

- **Status:** answered
- **Question:** The api returns `totalCount` on every page and it can grow between pages (another
  tab saves). Which page's count is shown?
- **Why it matters:** `PagedListPage`/`usePagedList` drop `totalCount`; the spec must name the
  source and the plan the shared-hook change.
- **Recommended:** X = rows shown; Y = `totalCount` of the last loaded page (the newest snapshot).
  An own save (US-05-02-web) invalidates and refetches from page 1, so the counts realign.
- **Answer:** "Latest loaded page (Recommended)"
- **Decision:** X = rows shown; Y = `totalCount` of the last loaded page. `PagedListPage` /
  `usePagedList` carry `totalCount` through.

### Q3 [copy] — Glyph of a decrease

- **Status:** answered
- **Question:** The story writes a decrease as "−5%" (U+2212); `Intl.NumberFormat` with
  `signDisplay: 'exceptZero'` gives "-5%" (U+002D) in `en-US` and `uk-UA` on Node 24, and the
  mockup's `formatChange` uses that. Which glyph?
- **Why it matters:** The `en`/`uk` expectation of the new named style (ADR-020) is a literal.
- **Recommended:** The `Intl` output ("+7%", "-5%"), as the other named styles are; the story's
  "−" is read as "minus".
- **Answer:** "Formatter output \"-5%\" (Recommended)"
- **Decision:** The signed-percentage style is the `Intl.NumberFormat` output with
  `signDisplay: 'exceptZero'`: "+7%", "-5%" (U+002D) in `en` and `uk`.

### Q4 [a11y] — Announcing the count

- **Status:** answered
- **Question:** The mockup makes "Showing X of Y" a `role="status"`, so Load more announces the
  new count; D-03-44 says "no 'N more loaded' announcement" (for lists without a count). Which?
- **Why it matters:** Decides whether the count is a live region and what the component test
  asserts.
- **Recommended:** The mockup: a polite status for this list only; D-03-44 stands for the others.
- **Answer:** "Yes, polite status (Recommended)"
- **Decision:** "Showing X of Y" is a polite `role="status"` in Progress History only; the lists
  without a count keep D-03-44 (no announcement).

### Q5 [copy] — Home of the Finalized badge and its string

- **Status:** answered
- **Question:** The "Finalized" text lives at `contributions.list.finalized`. Move it (and the
  badge) to a shared home, or add a `goals` key?
- **Why it matters:** A feature may not import another feature's component; the choice sets the
  files the plan touches in `features/contributions`.
- **Recommended:** One `FinalizedBadge` in `components/ui` with the string under `common`, used by
  both features (context R14; one home for each string).
- **Answer:** "Shared badge (Recommended)"
- **Decision:** One `FinalizedBadge` in `components/ui`, its string under `common` in `en` and
  `uk`; the Contribution row and the history row both use it, and `contributions.list.finalized`
  is removed.

## Decisions

- C1 (Q1): after the last page the focus goes to the first new row's link, or, when the row has
  none, to its row header (`tabIndex={-1}`); changed once in the shared `focusRowLink`.
- C2 (Q2): "Showing X of Y" — X = rows shown, Y = `totalCount` of the last loaded page; the shared
  paged-list type and hook carry `totalCount`.
- C3 (Q3): a decrease reads "-5%" (U+002D), the `Intl` output; no glyph replacement.
- C4 (Q4): the count is a polite `role="status"` for this list only.
- C5 (Q5): one shared `FinalizedBadge` in `components/ui` with a `common` string; Contributions
  switches to it.

## Assumptions

- None.

## Out of scope

- Update Progress in the section and in the empty state, and the refresh of the history after a
  save (US-05-02-web).
- Browser-automated 320 px and keyboard checks: manual at acceptance and in US-05-07-ops (D-05-06;
  ADR-021 is Proposed).
- Any change of the look or behaviour of the Contribution row beyond taking the badge from its
  shared home.

## Needs an ADR

- None.

## Spec checklist

- Route and composition: the Progress History card between Progress and Contributions on Goal
  Details; read in the browser apart from the Goal (R1), never in the gate.
- BFF `GET /api/goals/[id]/progress-events`: fixed `limit` 10, cursor check, error mapping,
  `401 { code }` without ending the session, `Cache-Control: no-store` (R2, R3).
- `lib/api` adapter over the dependency contract; shape check including `totalCount`.
- Shared changes: `PagedListPage` / `usePagedList` expose `totalCount` (C2); `focusRowLink` falls
  back to the row header (C1); `FinalizedBadge` in `components/ui` and the `common` string, with
  the Contribution row switched to it (C5). Name the pattern 9a text to promote for C1.
- Table: semantic table named by the section heading; row header = date and time with
  `<time datetime>`; columns and breakpoints (`sm`, `lg`) of the design README; sr-only "from" /
  "to"; no row actions; no warning color on a decrease.
- Formatting in `features/i18n`: "date with time" in the Event's `timeZone` (R5) and the signed
  percentage (C3), each with `en` / `uk` expectations; Change = `newProgress − previousProgress`
  (R6).
- States: loading (skeleton rows, no count), empty (no action), inline error with Try again, Load
  more pending / failed / all loaded, count as polite status (C4, R9), ended session (R3), no
  automatic retry (R4).
- Finalized badge per Event from `finalized` (R7); same view for every lifecycle state (R8).
- Strings: every key in `en` and `uk` (R10, R11).
- Tests: adapter, BFF route, hook, formatters, component states by role and name; manual checks
  at 320 px and by keyboard.

## Story changes

Edits to story.md, applied after confirmation (the human: "yes"):

- AC-1: the decrease example `"−5%"` becomes `"-5%"` (C3).
- AC-2 changed to: Given more than 10 Events, then the first 10 show, "Showing 10 of 14" in the
  heading row counts the rows actually shown against the total of the last loaded page and is
  announced politely when it changes, and **Load more** adds the next 10 and is absent after the
  last page; its pending and error behaviour are those of D-03-44, and when it goes away the
  focus moves to the date and time cell of the first new row. _(PRG-AC-20; §6 correction "Showing
  X of Y"; D-03-39, D-03-44)_
- AC-3: add at its end: the badge is the one shared with the Contribution rows.
- Notes: add "Shared changes: `totalCount` in the paged-list type and hook, the row-header
  fallback of `focusRowLink`, `FinalizedBadge` in `components/ui` with a `common` string."
