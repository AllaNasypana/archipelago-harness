---
artifact_type: context
story: US-05-04-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-12T15:39:17Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-05/US-05-04-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: 3bd01bc80b2e }
  - { path: docs/architecture/module-map.md, commit: af8c74a8eb06 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: 3eb6d211a450 }
  - { path: apps/web/docs/patterns/05-context.md, commit: 3bd01bc80b2e }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 7a400c55fabc }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: f8554d983c04 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: f8554d983c04 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: f8554d983c04 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 949331ff96fb }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
---

# US-05-04-web — Context

## Story in one line

Goal Details gains a read-only Progress History card (between Progress and Contributions): a
TanStack paged table of the Goal's Progress Events from a new BFF `GET`, newest first, 10 per
page with Load more and "Showing X of Y", each Event's save time shown in the timezone the api
returns with it, a per-Event Finalized badge, and its loading, empty and error states, in `en`
and `uk`, at 320 px.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-027

> - **Acceptance criteria:** Section on Goal Details (not a tab/page); newest first; 10 per page with Load More; signed change; per-event Finalized marker.

#### BR-017

> - **Rule:** Exactly one immutable event per successful change with previous %, new %, server timestamp, optional note ≤500. Events cannot be edited, deleted or backdated (no Effective Date); Contributions never create events; corrections append a new event. Event week = week containing its server timestamp.

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### BR-029 (Finalized locks Progress Events)

> - **Rule:** Manual, confirmed, atomic, idempotent, irreversible. Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-049 (inline status is not a notification)

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

> - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-05_Progress_Tracking.md

#### §2.2 History

> - Event history is ordered **newest first** and displays Date/Time, Previous %, New %, signed Change (+/−), and Note.
> - Progress History is a **section on Goal Details**, **not a separate tab or page**.
> - Initially display the **latest 10 Events**. **Load More** progressively retrieves older Events; any “Showing X of Y” count must match the actual displayed entries.

#### §2.3 rules 1, 2, 6, 7

> 1. Each Progress Event belongs to the week containing its actual server timestamp, interpreted using the timezone fixed for that week.
> 2. A finalized week's Events remain immutable and viewable. The only exception is self-service account deletion (BRD FR-046, BR-029), which removes all of the user's data.

> 6. Profile timezone changes do not reassign historical Events to other weeks.
> 7. Mark **only Events from finalized weeks** as `Finalized`; newer Events in open weeks are not marked finalized. Avoid an inaccurate global “Week finalized” label for a mixed history.

#### §3.1 Goal Details

> - Show **Progress History** as a section of Goal Details; it is not a dedicated navigation tab.
> - Empty history: explanatory empty state and Update Progress action when Goal is eligible.

#### PF-04

> 2. View Progress History section with latest 10 Events newest first.
> 3. Read timestamp, previous/new values, signed delta, Note and per-Event Finalized status.
> 4. Select **Load More** to fetch older Events.

#### PRG-AC-18, 19, 20, 29, 30

> - **PRG-AC-18:** History displays newest Events first.
> - **PRG-AC-19:** History displays Date/Time, Previous %, New %, signed Change and Note.
> - **PRG-AC-20:** Progress History is a section on Goal Details; initially show 10 Events with Load More.

> - **PRG-AC-29:** Events belong to the week containing their server timestamp under that week's fixed timezone.
> - **PRG-AC-30:** Finalized Progress Events remain immutable and viewable.

#### §6 rows 01, 04, 12, 13

> | 01 | Goal Details | Active Goal — Default | Current progress, Update action, History section |

> | 04 | Goal Details | Progress History | Section (not tab), newest 10, Load More, accurate counts |

> | 12 | Goal Details | Finalized History | Per-Event Finalized markers; mixed weeks supported |
> | 13 | Goal Details | Empty Progress History | Empty-state explanation and eligible Update action |

#### §6 corrections 1, 2, 5

> - Progress History is a **section** on Goal Details, never an independent tab.
> - “Showing X of Y” must reflect the rows actually displayed.

> - Finalized labels apply only to Events from finalized weeks.

#### §8 recommendations (order, timezone)

> - Order Event history newest first by timestamp, then by Event ID as the tie-breaker; page size 10.

> - Week attribution comes from the `weeks` contract; the web shows an Event's date and time in the timezone of the Event's week, which the API returns with the data (ADR-020). No client-clock authority.

#### §9 QA

> - [ ] Existing history is viewable under lifecycle restrictions.
> - [ ] Initial History page shows up to 10 Events; Load More retrieves older ones without duplicates.
> - [ ] History count matches visible rows and Finalized labels apply per Event.

#### §10 items 3, 5

> 3. ~~Cursor encoding, total-count availability, and loading-state handling for History~~ — resolved: a cursor list with Load More and `totalCount` (ADR-013), read with TanStack Query apart from the Goal (ADR-019); loading and error states as drawn in the approved mockups (design README → EPIC-05).

> 5. ~~Event timestamp precision and timezone formatting conventions~~ — resolved: a UTC instant with milliseconds (ADR-006), shown as "a date with time" in the timezone of the Event's week (ADR-020, ADR-014).

#### Mobile and localization gates

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width.

> UI text must be externalized/localization-ready from initial implementation. User-authored Project/Goal names and Contribution descriptions are not translated automatically.

### docs/stories/epic-05/decisions.md

#### D-05-01 item 5

> 5. Web: the history section (US-05-04-web), the dialog and its save (US-05-02-web), its
>    validation (US-05-06-web), its conflict and refused states (US-05-03-web).

#### D-05-03

> - **Decision:** Proposed placement, as D-04-10. Nothing can finalize a week before EPIC-08 and
>   nothing changes the profile timezone before EPIC-09. PRG-AC-30, PRG-AC-31, the defensive
>   refusal of C14 (§2.3.4) and the Finalized marker are proven with a week whose `finalized_at`
>   is set by the test or a seed; PRG-AC-29 and §2.3.6 with a second timezone-history entry written
>   by the test (D-03-33).

#### D-05-06

> - **Decision:** Proposed placement, as D-04-11. After the last web story, one recorded manual pass
>   (US-05-07-ops) adds the Progress rows to `docs/runbooks/keyboard-verification.md` and runs them
>   in Chrome, Firefox and Safari (NFR-005), with the 320 px rows (NFR-006). The web stories keep
>   their manual checks at acceptance. ADR-021 (Proposed) is not sliced until the owner accepts it.

#### D-05-07

> - **Decision:** "The week containing an instant" returns the local Monday of the instant in the
>   timezone of the entry that owns it (D-03-33), and that owning timezone. For a history of Kyiv
>   from 2026-10-26 and New York from 2026-11-02, `2026-11-02T02:00Z` is week 2026-11-02 with
>   `Europe/Kyiv`: the same week as `currentWeek` at that instant. The returned timezone differs
>   from the week's fixed timezone (ADR-014 "greatest ≤ W") only inside that gap; everywhere else
>   they are equal. US-05-02-api locks the returned week; US-05-04-api shows the Event in the
>   returned timezone.

### docs/stories/epic-03/decisions.md

#### D-03-39

> - **Decision:** The Projects List and the Goals List show their first 50 rows, then a Load More
>   control that adds the next 50; no virtualization and no infinite scroll.

> - **Affects:** US-03-16-web, US-03-17-web; later lists (EPIC-04 Contributions, EPIC-05 Progress
>   History) reuse the TanStack read of US-03-16-web

#### D-03-41

> - **Decision:** Settles the first ADR-019 open detail. A BFF `GET` read route that meets
>   `session_invalid`, `session_expired` or `session_missing` answers `401 { code }` and changes no
>   session state (pattern 11 unchanged: no new `GET` exception). The client query replaces the page
>   with `/api/session/clear?locale=<locale>&returnTo=<current internal path>`, which probes the
>   session, ends it only when NestJS or the session row says so, and redirects (Login, Session
>   Expired or back). `useSessionEndedRedirect` stays for mutations, whose routes already ended the
>   session.

#### D-03-42

> - **Decision:** Settles the second ADR-019 open detail. The web `QueryClient` defaults queries to
>   `retry: false` and `refetchOnWindowFocus: false`; refetch on invalidation and on mount stay as
>   TanStack has them. A failed read shows its failure at once and the user repeats it with Try
>   again. Mutations are unchanged (ADR-016 §6).

#### D-03-44

> - **Decision:** Settles the PROPOSAL of design README → EPIC-03 → Load More. Label "Load more" /
>   "Завантажити ще". While the next rows load, the button uses pattern 9a `Button isLoading` with
>   `keepFocus`: a spinner, the label stays, a hidden "Loading…" for screen readers, and the focus
>   is not lost; the mockup's swap of the label to "Loading…" is not used. On a failure, one line
>   "Couldn't load more goals." / "Не вдалося завантажити більше цілей." appears under the table and
>   the button becomes "Try again" / "Спробувати ще раз". After a page loads, the focus stays on the
>   button while it remains. When the button goes away after the last page, the focus moves to the
>   name link of the first new row. There is no "N more loaded" announcement. The Projects List
>   uses the same control with its own noun in the failure line.

### docs/design/README.md

#### Foundations — Tables, Messages, Mobile

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole. `table`, `tr`, `th` and `td` keep their table
>   `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table
>   semantics.

> A banner reports a lasting state of the page and may carry one link
> under its text; a state block (icon, title, text, optional action) replaces the content for
> Empty and load Error, and skeleton rows for Loading.

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### EPIC-05 — formats

> Numbers 01–16 follow EPIC-05 §6. Dates with time, percentages and the signed change follow
> [ADR-020](../adr/ADR-020-locale-aware-formatting.md): "Nov 27, 2026, 6:42 PM" / "27 лист. 2026 р.,
> 18:42". The time of an Event is the server's save time in the timezone of the Event's week
> (ADR-014).

#### EPIC-05 — Goal Details, Progress History, Empty history

> - **Goal Details.** The cards are Details, Progress, Progress History, Contributions.

> - **Progress History.** A card with a table: Date and time, Progress ("65% → 72%"), Change
>   ("+7%"), Note, newest first, no row actions. Below `sm` the table has Date and time (the Note
>   under it) and Progress (the Change under it); Change is a column from `sm`, Note from `lg`.
>   "Showing 10 of 14" stands in the heading row and counts the rows shown; **Load more** is the
>   control of EPIC-03 (D-03-39) and is absent after the last page. A decrease has no warning
>   color. An Event of a finalized week has the "Finalized" badge of a Contribution row under its
>   date; there is no label for the whole history. The history is read apart from the Goal:
>   skeleton rows while it loads, an inline Error block with Try again when it fails.
> - **Empty history.** "No progress updates yet" with a primary Update Progress when the Goal can
>   be updated, and without it otherwise.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> - pure functions and Zod schemas (valid and invalid cases, boundaries);
> - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;
> - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — web

> - `apps/web` formats instants for display in the user's locale and timezone; it sends and
>   receives the wire formats above.

### docs/adr/ADR-013-pagination.md

#### Decision — totalCount, Web

> An endpoint adds `totalCount` only when its epic shows a count (EPIC-05 "Showing X of Y").

> - **Web.** A paged list is a TanStack `useInfiniteQuery`; the cursor is query state, not a URL
>   parameter. Filters and sorting stay in the URL (web-patterns §4), and a filter change starts
>   from the first page. The control is **Load More** (or Next), without page numbers. Rows are
>   not loaded on scroll and a list is not virtualized (owner, 2026-12-05).

### docs/adr/ADR-014-weeks-module.md

#### Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-019-list-reads.md

#### Decision — TanStack Query

> - **TanStack Query** — a list that is paged (Load More), or that must change in place after a
>   mutation made on the same page without a navigation (a dialog that adds, edits or deletes a
>   row): Contributions (EPIC-04), Progress History (EPIC-05). The parsed filters go into the
>   query key, a filter change runs in `useTransition`, and a mutation invalidates the list's keys.
> - **One list, one place.** A list is never read in both; a page may hold a gate-read part and a
>   TanStack part when they are different data.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision bullets

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans
>   `src/` for those calls outside `features/i18n`. _(detail)_
> - **Locale tags.** The route locale maps to a fixed BCP 47 tag: `en` → `en-US`, `uk` → `uk-UA`.
>   The formatters always receive that tag, never the default locale of the runtime or the browser.

> - **Instants** (ISO 8601 UTC: created, updated, a Progress Event) are formatted in an IANA
>   timezone that comes from the server with the data — the timezone of the week or of the account
>   (BR-018, FR-008) — never in the timezone of the browser or of the Node process. An instant
>   without a timezone from the server is a contract gap, not a reason to guess. _(detail)_
> - **Named styles, not free options.** The functions offer a closed set of styles, so the same
>   kind of value looks the same on every page: a date (`medium`: "Nov 23, 2026" / "23 лист. 2026
>   р."), a date range, a date with time, an integer, a percentage. A story that needs a new style
>   adds it there with its `en` and `uk` expectation in the spec. _(detail)_
> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag. A
>   duration ("2 h 30 min") is a message with two numbers, not a number format.

> - **Server and client.** A value is formatted where it is rendered. Because the locale tag and
>   the timezone are always explicit, the server and the browser are given the same input; a
>   Client Component that renders a date during hydration uses the same function. Where the two
>   runtimes could still differ (the ICU data of an old browser), the value is formatted in a
>   Server Component and passed down as text. _(detail)_
> - **What the web still does not do.** It computes no week boundary, no "today" and no Overdue
>   state: those come from the api (ADR-014). Formatting is display only.

## Existing code

| What | Where | Use |
| --- | --- | --- |
| Dependency contract: `GET /api/v1/goals/:id/progress-events`, `limit` 1–100 (default 10), `cursor`; page `{ items, nextCursor, totalCount }`; item `id, previousProgress, newProgress, note, occurredAt, weekStart, timeZone, finalized`; `400 validation_failed` (`cursor`, `limit`), `401`, `403 forbidden`, `404 goal_not_found`; no signed change (web computes it) | `docs/stories/epic-05/US-05-04-api/spec.md` (read whole); generated `ListGoalProgressEventsData`, `GoalProgressEventPageResponseDto` in `packages/api-client` | type-only imports in a new `lib/api` adapter |
| List adapter model: fixed `limit`, shape check, `apiFailure` with `session_*` expected, never throws | `apps/web/src/lib/api/list-contributions.ts` | copy the shape for the new adapter |
| BFF `GET` list route model: `parseListCursor`, `bffErrorResponse` (no session end), `Cache-Control: no-store` | `apps/web/src/app/api/contributions/route.ts`; existing `app/api/goals/[id]/route.ts` is the sibling of the new `[id]/progress-events/route.ts` | reuse |
| `usePagedList` (`view`, `items`, `loadMore`, `retry`, `rootRef`, `isDimmed`); `PagedListPage<T>` = `{ items, nextCursor }` — **no `totalCount`** | `apps/web/src/hooks/use-paged-list.ts`, `src/types/paged-list.ts` | reuse; exposing `totalCount` is a change to the shared hook/type (Q2) |
| Client page read + session handling | `features/contributions/requests/get-contribution-list-page.ts`, `hooks/use-session-clear-redirect.ts`, `features/contributions/hooks/use-contribution-list.ts` | same pattern for the history |
| `LoadMore` (`state`, `onActivate`, `failed`); `common.loadMore.label/retry` | `components/ui/load-more/`, `messages/*.json` | reuse; add the list's `failed` line |
| `useLoadMoreFocus` → `focusRowLink` focuses the first `a` of row `index` | `hooks/use-load-more-focus.ts`, `lib/utils/focus-row-link.ts` | history rows have no link (Q1) |
| Formatters: `formatPercent`, `formatInteger`, `formatCalendarDate`…, `plainSpaces` (Node 24 emits U+202F; text must be plain spaces to hydrate); scan `intl-scan.spec.ts` | `features/i18n/utils/format-date.ts`, `format-number.ts` | add "date with time" (in a given `timeZone`) and the signed percentage here, exported from `features/i18n/index.ts` |
| Goal Details composition: `GoalDetails` renders `GoalProgress` then the `contributions` slot | `features/goals/components/goal-details-gate/goal-details.tsx`, `app/[locale]/(protected)/goals/[id]/page.tsx` | the history card goes between them |
| Section read in the browser with skeleton / inline error | `features/contributions/components/goal-contributions/*` (`GoalContributionsView`, skeleton body, `ContributionListError inline`), `components/ui/state-block` | same structure |
| Finalized badge: `badge badge-neutral whitespace-nowrap` + `Lock` icon + `contributions.list.finalized` | `features/contributions/components/contribution-list/contribution-row-restriction.tsx` | not importable across features (Q5) |
| Table classes `data-table`, `data-table-row`, `data-table-meta`, `data-table-tags`, `data-table-skeleton-row`; `card section-card`; `wrap-anywhere` | `src/styles/components.css`, pattern 09 | reuse |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Where is the history read? | Browser, TanStack `useInfiniteQuery` through `usePagedList`, over a new BFF `GET /api/goals/[id]/progress-events`; never also in the gate | ADR-019, ADR-013, pattern 04 |
| R2 | Page size? | 10, fixed in the BFF route (`limit` not taken from the browser); cursor checked by `parseListCursor` | epic §8, pattern 04 |
| R3 | Ended session in the read? | BFF answers `401 { code }` without ending the session; client uses `useSessionClearRedirect`; no Error state | D-03-41, pattern 07 |
| R4 | Retry / focus refetch? | None by default; Try again repeats (`usePagedList.retry`) | D-03-42, pattern 05 |
| R5 | Which timezone formats an Event? | The Event's own `timeZone` from the api (owning entry, D-05-07); never browser or Node | ADR-020, D-05-07 |
| R6 | Who computes the Change? | The web: `newProgress − previousProgress`; never 0 (unchanged values are not saved, BR-016) | api spec Open points |
| R7 | Is the Finalized marker computed? | No: the api's `finalized` per Event | ADR-014, D-05-03 |
| R8 | Lifecycle effect? | None: history shown alike for Active, Completed, Archived, archived-Project Goals; api answers `200` | api spec AC-4, §9 QA |
| R9 | Count shown when? | Whenever there is an Event, also when all fit page 1 ("Showing 3 of 3"); not while loading, not on error, not when empty | mockup 01 notes `all-loaded`, `history-loading` |
| R10 | Load more failure noun? | "progress updates" / "оновлень прогресу" (→ "Couldn't load more progress updates." per D-03-44 shape) | mockup `progress.js` `loadMore` kind |
| R11 | Copy? | Title "Progress History" / "Історія прогресу"; columns "Date and time"/"Дата й час", "Progress"/"Прогрес", "Change"/"Зміна", "Note"/"Нотатка"; "Showing {x} of {y}" / "Показано {x} з {y}"; empty "No progress updates yet" / "Оновлень прогресу ще немає" + "Each time you update the progress of this goal, the change is recorded here." / "Щоразу, коли ви оновлюєте прогрес цієї цілі, зміна записується тут."; error "Couldn't load the progress history" / "Не вдалося завантажити історію прогресу" + "Check your connection and try again." / "Перевірте зʼєднання та спробуйте ще раз."; sr-only "from"/"з", "to"/"до"; Finalized "Фіналізовано" | mockup `progress.js` |
| R12 | Empty-state action? | None in this story; US-05-02-web adds Update Progress | story AC-4 |
| R13 | Row header (item's name)? | The date and time cell (`th scope="row"`, `<time datetime>`); Note under it below `lg`, badge under it | mockup 01, pattern 9a |
| R14 | Shared code move? | A second feature needing the Finalized badge moves it to `components/ui` (and its string to one home) | apps/web/AGENTS.md (Feature-based), pattern 09 |
| R15 | Do Archive/Restore/Complete/Reopen refresh the history? | Not needed: they create no Event (BR-010, PRG-AC-25) | BRD BR-010 |
| R16 | Browser checks? | ADR-021 is Proposed, not binding: 320 px and keyboard stay manual checks at acceptance and in US-05-07-ops | D-05-06 |

## Questions for the human

### Q1 [a11y] — blocking

- **Question:** After the last page Load more disappears; D-03-44 / pattern 9a send the focus to
  "the name link of the first new row", but a history row has no link (no row actions; the row
  header is the date). Where does the focus go?
- **Why it matters:** `focusRowLink` finds no `a`, so the focus falls to `body` (WCAG 2.4.3). The
  fix touches the shared `useLoadMoreFocus`/`focusRowLink`, which pattern 9a says is never copied
  per list.
- **Recommended:** Focus the first new row's row header (`th scope="row"`, `tabIndex={-1}`, not in
  the Tab order) when the row has no link: one change to `focusRowLink`, the other lists keep
  their link. Alternative: the section heading.

### Q2 [states] — blocking

- **Question:** Y in "Showing X of Y": the api returns `totalCount` on every page and it can grow
  between pages (another tab saves). Which page's count is shown?
- **Why it matters:** `PagedListPage`/`usePagedList` drop `totalCount`; the spec must name the
  source and the plan the shared-hook change.
- **Recommended:** X = rows shown; Y = `totalCount` of the last loaded page (the newest snapshot).
  An own save (US-05-02-web) invalidates and refetches from page 1, so the counts realign.

### Q3 [copy] — blocking

- **Question:** The story writes a decrease as "−5%" (U+2212); `Intl.NumberFormat` with
  `signDisplay: 'exceptZero'` gives "-5%" (U+002D) in `en-US` and `uk-UA` on Node 24, and the
  mockup's `formatChange` uses that. Which glyph?
- **Why it matters:** The `en`/`uk` expectation of the new named style (ADR-020) is a literal.
- **Recommended:** The `Intl` output ("+7%", "-5%"), as the other named styles are; the story's
  "−" is read as "minus".

### Q4 [a11y]

- **Question:** The mockup makes "Showing X of Y" a `role="status"`, so Load more announces the
  new count; D-03-44 says "no 'N more loaded' announcement" (for lists without a count).
- **Recommended:** The mockup: a polite status for this list only; D-03-44 stands for the others.

### Q5 [copy]

- **Question:** The "Finalized" text lives at `contributions.list.finalized`. Move it (and the
  badge) to a shared home, or add a `goals` key?
- **Recommended:** One `FinalizedBadge` in `components/ui` with the string under `common`, used by
  both features (R14; one home for each string).

## Needs an ADR

None. ADR-020 lets the story add the "date with time" and signed-percentage styles to
`features/i18n` with their `en`/`uk` expectations.

## Drift

- Epic §2.3 rule 1 / BR-018 say "the timezone fixed for that week"; D-05-07 (the dependency's
  contract) returns the owning entry's timezone, which differs only inside a westward-change gap.
  Show `timeZone` as returned.
- The mockup formats its sample times with `timeZone: 'UTC'`; ADR-020 wins: the Event's
  `timeZone`.

## Mockups (web)

- `docs/design/mockups/epic-05-progress/01-goal-details.html` — states 04 Progress History, Load
  More · loading, Load More · error, All loaded, 09 Completed, 10 Archived goal, 11 Project
  archived, Goal and Project archived, 12 Finalized history, 13 Empty history (+ read-only), History
  loading, History error; 01 Active for the card order. Ignore Update Progress (US-05-02-web) and
  15 After a save.
- `docs/design/mockups/epic-05-progress/progress.js` — `historyTable`, `historySection`: columns,
  breakpoints, skeleton rows, copy in both languages.
