---
artifact_type: clarification
story: US-08-01-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-27T07:09:25Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-08/US-08-01-web/story.md, version: 2 }
---

# US-08-01-web — Clarification

## Questions

### Q1 [states] — When the "any order" line is shown

- **Status:** answered
- **Question:** When is the line "Weeks can be finalized in any order. A pending week does not block
  your current week." shown: whenever the table has rows, or only with several pending weeks?
- **Why it matters:** AC-4 says "given several pending weeks"; the approved mockup draws the line
  above every loaded table, also with Load more. The list is paged and the api gives no count of
  pending weeks, so the web knows only the loaded rows: a conditional line could appear after Load
  more, and exact knowledge would need an api change.
- **Recommended:** Whenever the table has rows, as the mockup draws it. It covers AC-4, is true for
  one pending week too, and needs no condition.
- **Answer:** "Whenever the table has rows (Recommended)"
- **Decision:** The line is shown above the table whenever the table has at least one row, with no
  condition on the number or the status of the loaded weeks; it is absent in the empty, loading and
  load-error states.

### Q2 [copy] — Mockup wording or the wording of the delivered lists

- **Status:** answered
- **Question:** Do the texts follow the mockup or the wording of the delivered lists where they
  differ? Load error: "The weeks could not be loaded" / "Не вдалося завантажити тижні" against the
  "Couldn't load …" pattern in `en`. Retry in `uk`: "Спробувати знову" against the delivered
  "Спробувати ще раз". Loading: "Loading the weeks" against the shared "Loading…".
- **Why it matters:** The spec fixes the `en` and `uk` strings, and tests assert them.
- **Recommended:** The delivered wording for these three ("Couldn't load the weeks", "Спробувати ще
  раз", the shared "Loading…"), so one situation reads the same on every list; every other text as
  in the mockup.
- **Answer:** "Delivered wording (Recommended)"
- **Decision:** Load error `en` "Couldn't load the weeks", `uk` in the delivered form of that
  pattern (ʼ apostrophe); Try again in `uk` "Спробувати ще раз"; loading uses the shared
  "Loading…". Every other text follows the mockup.

## Decisions

- C1 (Q1): The "any order" line is shown whenever the table has rows, as mockup 01 draws it.
- C2 (Q2): Where mockup 01 and the delivered lists differ (load error, Try again in `uk`, loading),
  the delivered wording is used; all other texts follow the mockup.

## Assumptions

- None.

## Out of scope

- The week page and the handling of `?week=` (US-08-02-web): here the parameter is ignored (R3).
- A filter, a count and figures of a week (R7).
- A count of pending weeks from the api (not needed after C1).

## Needs an ADR

- None.

## Spec checklist

What spec.md must cover: the route `/reflection` and its place under the protected layout; the BFF
`GET` (page size 25, `cursor` only, `no-store`) and its error mapping; the TanStack Query read with
`usePagedList`, and how `firstWeekEnd` reaches the empty state; the table (name by
`aria-labelledby` the page title, row header, columns, what moves under the week below 640 px and
768 px, "—" with hidden "Not finalized"); the Pending Reflection badge and the reused
`FinalizedBadge`; the time of finalization in the item's `timeZone`; the row link href and its
target until US-08-02-web; the "any order" line per C1; every UI state (overview, more, loading
more, more failed, empty, loading, load error) with its `en` and `uk` strings per C2; an ended
session in the read; the Accessibility row (keyboard path, focus after Load more) and the 320 px
browser checks (ADR-021), with past weeks made by `test-account:move-back` and stubbed answers for
a Finalized row, a slow page and a failed page.

## Story changes

Edits to story.md, applied after confirmation:

- AC-4 changed to: Given the table has at least one row, then one line above it says that weeks
  can be finalized in any order and that a pending week does not block the current week, and every
  row links to its week whatever the status of the weeks before it. _(WR-AC-36; Screen 16)_
- UI line: "Dates" removed from the Foundations corrections (that entry is about the `DatePicker`
  field; ADR-020 gives the display format).
