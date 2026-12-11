---
artifact_type: clarification
story: US-04-11-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-10T14:55:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-11-web/story.md, version: 2 }
---

# US-04-11-web — Clarification

## Questions

### Q1 [dependencies] — Goal Details composes the section without a goals ↔ contributions cycle

- **Status:** answered
- **Question:** How does Goal Details (`features/goals`) get the section of `features/contributions` without a cycle (`contributions` already imports `@/features/goals`)?
- **Why it matters:** Decides which files change (page, gate, `GoalDetails` props) and the import direction every later Goal Details story (US-04-12-web, EPIC-05) follows.
- **Recommended:** (a) the `app/` page (or `GoalDetailsGate`) passes the section into `GoalDetails` as a slot prop, rendered after Progress only when the Goal loaded; `goals` never imports `contributions`.
- **Answer:** "Slot prop (Recommended)"
- **Decision:** Slot prop from the `app/` page or `GoalDetailsGate`; `goals` never imports `contributions` (D-04-29).

### Q2 [bff] — How the five newest entries are read

- **Status:** answered
- **Question:** The BFF list route fixes `limit=25`; the story says "limit 5". How are the five newest entries read?
- **Why it matters:** A new or changed BFF route, its `lib/api` adapter, route spec, query key and the rows on the wire.
- **Recommended:** (a) a new BFF `GET` read fixing `limit=5` (e.g. `GET /api/contributions/latest?goalId=&to=`), the `lib/api` list adapter taking the page size as a parameter; key `['contributions','latest',{ goalId, to }]`; the existing total read beside it.
- **Answer:** "New 5-row BFF route (Recommended)"
- **Decision:** New BFF `GET` read fixing `limit=5` with `goalId` and `to` (one NestJS call, the api list of US-04-05-api); the `lib/api` list adapter takes the page size as a parameter; query key under `['contributions']`; the total read (`contributionTotalQueryOptions({ goalId, to })`) beside it.

### Q3 [states] — Partial failure and unreadable today

- **Status:** answered
- **Question:** What does the section show when (i) the total fails but the entries load (or the reverse), (ii) the api's today cannot be read?
- **Why it matters:** AC-4 names one section Error; the list shows "Total unavailable" for a failed total.
- **Recommended:** Both are the section Error with Try again; Try again repeats every failed read; the rest of Goal Details stays usable.
- **Answer:** "Whole-section Error (Recommended)"
- **Decision:** A failed total, a failed entries read or an unreadable today each show the one section Error with Try again, which repeats every failed read (today re-read, queries refetched); no partial "Total unavailable"; the rest of Goal Details stays usable.

### Q4 [states] — Loading state

- **Status:** answered
- **Question:** What does the section show while it loads? Mockup 07 draws none.
- **Why it matters:** The section's Loading and the page fallback.
- **Recommended:** The section card with its heading and skeleton rows; `GoalDetailsFallback` gains a third card.
- **Answer:** "Skeleton rows (Recommended)"
- **Decision:** Section Loading = the card with its heading and skeleton rows; `GoalDetailsFallback` gains a third (Contributions) card.

### Q5 [scope] — Lock line of a Completed Goal

- **Status:** answered
- **Question:** Is the muted lock line of a Completed Goal in this story or US-04-12-web?
- **Why it matters:** Scope of the Completed state.
- **Recommended:** US-04-12-web; this story renders the section the same in every Goal state.
- **Answer:** "US-04-12-web (Recommended)"
- **Decision:** The lock line ships with Add Contribution in US-04-12-web; this story renders the section the same in every Goal state.

### Q6 [copy] — Section Error copy

- **Status:** answered
- **Question:** The section Error copy (`en`/`uk`); mockup 07 has none.
- **Why it matters:** Message keys.
- **Recommended:** Reuse `contributions.list.loadError` in an inline `StateBlock` like `GoalListError inline`; no new keys.
- **Answer:** "Reuse list loadError (Recommended)"
- **Decision:** The section Error reuses `contributions.list.loadError.{title,text,retry}` (existing `en`/`uk`) in an inline `StateBlock`, as `GoalListError inline`; no new keys.

## Decisions

- D-04-29 (Q1): Goal Details takes the Contributions section as a slot prop from the `app/` page or `GoalDetailsGate`; `goals` never imports `contributions` — recorded in the epic's decisions.md.
- C1 (Q2): A new BFF `GET` read (e.g. `/api/contributions/latest`) with `goalId` and `to`, fixing `limit=5`; the `lib/api` list adapter takes the page size as a parameter; key under `['contributions']`; the existing total read with `{ goalId, to: today }` beside it.
- C2 (Q3): Any failed part (total, entries, today) is the one section Error with Try again repeating every failed read; the rest of Goal Details stays usable.
- C3 (Q4): Section Loading = card, heading, skeleton rows; `GoalDetailsFallback` gains a Contributions card.
- C4 (Q6): Section Error copy reuses `contributions.list.loadError`; no new keys.

## Assumptions

- A1 (R5): The link to the list is shown only when the Goal has Contributions; the empty state is the EPIC-03 block with no link (mockup 07 No contributions; not vetoed).

## Out of scope

- Add Contribution in the section and the Completed Goal's lock line (US-04-12-web, Q5).
- Any change to the list route (`/api/contributions`, 25 rows) or the api.

## Needs an ADR

- None.

## Spec checklist

- Route `/[locale]/goals/[id]`: how the `app/` page / `GoalDetailsGate` passes the section slot into `GoalDetails` (D-04-29); `features/goals` imports nothing from `features/contributions`.
- Server today via `requireToday` (D-04-08, D-04-16); its `null` → section Error.
- New BFF `GET` route for the five newest: path, query (`goalId`, `to`), fixed `limit=5`, `no-store`, error mapping (`400`, `401 session_*`, `5xx`), route spec; `lib/api` list adapter with page size parameter; browser request; query options and key under `['contributions']`.
- Total via existing `contributionTotalQueryOptions({ goalId, to })`; `count` from the api.
- Component states: Loading (skeleton rows; `GoalDetailsFallback` third card), Empty (EPIC-03 block, no link), Populated (summary line with plural `count`, table of five — Date as `th scope="row"`, Duration, Note hidden below `sm`, no row actions; link "View all in Contributions" to `/<locale>/contributions?goalId=<id>&to=<today>`), Error (inline `StateBlock` with `contributions.list.loadError`, Try again refetching every failed read).
- Ended session on the section reads → `useSessionClearRedirect` (pattern 07).
- Formatting through `@/features/i18n` (`formatCalendarDate`, `formatDuration`, `formatPlural`); new keys `en` + `uk` (summary line, plural count, link text).
- Accessibility: table named by `contributions-title`, keyboard reach of the link, 320 px without horizontal scroll (manual check).
- Tests: BFF route handler, `lib/api` adapter page size, query hook, section component per state (Vitest + Testing Library).

## Story changes

- AC-1 changed to: Given a Goal with Contributions, then the Contributions section of Goal Details shows the total time and the number of entries up to the api's today (D-04-26), and the five newest entries (Date, Duration, Note) with no row actions, read through a BFF route that fixes five rows. _(CF-02, design README → From Goal Details)_
- AC-2 changed to: Given a Goal with Contributions, then a link in the section opens `/contributions?goalId=<id>&to=<today>`, with today from the server, so the list shows every Contribution of the Goal. _(D-04-04)_
- AC-4 changed to: Given the total, the entries or today fails to load, then only the section shows an error ("Couldn't load contributions", Try again repeating every failed read) and the rest of Goal Details stays usable; while it loads the section shows skeleton rows; counts use plural messages in `en` and `uk`. _(NFR-005, BR-032, ADR-020)_
- Notes: add "Goal Details takes the section as a slot prop (D-04-29). Out of scope: the Completed Goal's lock line and Add Contribution (US-04-12-web)." and replace "The section's error copy is settled at CLARIFICATION if the mockup has none." with "The section's error reuses `contributions.list.loadError`."
