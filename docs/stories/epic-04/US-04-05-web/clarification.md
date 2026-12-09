---
artifact_type: clarification
story: US-04-05-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-09T21:12:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-05-web/story.md, version: 2 }
---

# US-04-05-web — Clarification

## Questions

### Q1 [scope] — Does this story read the URL filters?

- **Status:** answered
- **Question:** Does this story read `from`, `to`, `projectId`, `goalId` from the URL, or does
  US-04-09-web add them? (a) no filter parsed — the key holds a fixed empty filters object and the
  BFF forwards no filter; (b) page and BFF already parse the four params with one Zod schema.
- **Why it matters:** with (b) an opened URL with `from` > `to` gets `400` → Error state until
  US-04-09-web adds the range check, and a filtered URL with no row shows "No contributions this
  week". Both change the spec's ACs and tests.
- **Recommended:** (a). Every view is the current week, matching AC-3's single empty state; the key
  shape stays stable for US-04-09-web; no invalid value reaches the api before the web has its
  rules (D-04-25). CON-AC-39 is completed by US-04-09-web.
- **Answer:** "(a) No filters (Recommended)"
- **Decision:** No URL filter is parsed or forwarded; the query key is the list prefix plus a
  fixed empty filters object; US-04-09-web adds parsing, validation and forwarding.

### Q2 [copy] — Empty-state text naming Add and dates

- **Status:** answered
- **Question:** The mockup's empty text "Add the time you spent on a goal, or change the dates to
  see earlier weeks." / "Додайте час, витрачений на ціль, або змініть дати, щоб побачити попередні
  тижні." names Add (US-04-04-web) and dates (US-04-09-web). Keep it?
- **Why it matters:** the `en`/`uk` keys and the empty-state test.
- **Recommended:** keep the mockup copy; both stories follow soon in the same epic.
- **Answer:** "Keep mockup copy (Recommended)"
- **Decision:** The empty block shows the title "No contributions this week" / "Цього тижня
  внесків немає" and the mockup text, with no Add action.

## Decisions

- C1 (Q1): No URL filters in this story; the TanStack key is `[contributions-list prefix, {}]`
  (fixed empty filters object) and the BFF `GET` forwards only `cursor` with `limit` 25.
  CON-AC-39 is completed by US-04-09-web.
- C2 (Q2): Empty state uses the mockup title and text in `en` and `uk`; no Add Contribution action
  until US-04-04-web.

## Assumptions

- None.

## Out of scope

- Parsing, validating or forwarding `from`, `to`, `projectId`, `goalId` (US-04-09-web).
- The range/total line, Empty · filtered, Range error (US-04-09-web, US-04-06-web).
- Add, Edit, Delete, Restore and the Archived badges (US-04-04/07/08/14-web).

## Needs an ADR

- None.

## Spec checklist

- Route `/[locale]/contributions` in a `(list)` route-group layout; sidebar link already present.
- BFF `GET /api/contributions`: session, `limit` 25, `cursor` (empty or repeated → `400 cursor`),
  shape check of the 200 body, trimmed response (R9), error mapping via `bffErrorResponse`,
  `Cache-Control: no-store`; `lib/api` adapter with type-only api-client imports.
- Feature hook on `usePagedList`; query key prefix constant plus `{}`; `retry: false`.
- Table semantics (R10), responsive columns (R11), Goal link to Goal Details, Finalized badge and
  no actions (R12), empty Actions cells (R15).
- Duration as a new named style in `features/i18n` with `en`/`uk` expectations incl. zero parts
  (R13); date `medium` style.
- States: Loading (skeleton, `aria-busy`, status), Error + Try again, Empty (C2), Load more with
  pending, failure line and focus (R7); ended session → `/api/session/clear`.
- All strings in `en` + `uk` (R14, C2); 320 px with no horizontal page scroll.
- Tests per ADR-001: BFF route handler, request function, hook, components, duration formatter.

## Story changes

- Notes: replace "the query key holds the normalized filters (CON-AC-39, ADR-019)" with "the query
  key is the list prefix plus a fixed empty filters object; parsing and forwarding filters, and
  so CON-AC-39, come with US-04-09-web (ADR-019)".
- AC-3: the empty state reads "No contributions this week" with the mockup's text ("Add the time
  you spent on a goal, or change the dates to see earlier weeks.") and no action.
