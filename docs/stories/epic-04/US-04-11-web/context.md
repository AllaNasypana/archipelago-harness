---
artifact_type: context
story: US-04-11-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T14:22:25Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-11-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: e24705e4c579 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: e24705e4c579 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 608e095458ef }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 949331ff96fb }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
---

# US-04-11-web — Context

## Story in one line

Replace the empty Contributions section of Goal Details (US-03-02-web) with a section read in the
browser (TanStack, ADR-019) that shows the Goal's total time and number of entries up to the api's
today (D-04-26), its five newest entries (Date, Duration, Note; no row actions) and a link to
`/contributions?goalId=<id>&to=<today>` (D-04-04); "No contributions yet" when there is none, and
a section-only Error with Try again. No Add Contribution (US-04-12-web).

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-022 — AC 1 (Goal Details, aggregates refresh)

> - Given an eligible Goal, when Goal/Date/Duration are entered in the dialog (from `/contributions` or Goal Details), then it is saved, the dialog closes, and aggregates refresh; no success notification (FR-049).

#### FR-023 — AC

> - **Acceptance criteria:** Columns Date/Goal/Project/Duration/Note/Actions; URL filters `from`,`to`,`projectId`,`goalId`; newest first; finalized rows marked read-only; default range = current week; 25 rows per page.

#### BR-010

> - **Rule:** Status (Active/Completed) and Archived are independent. **Mark as Completed** only for an Active, non-archived Goal at 100% with confirmation; reaching 100% never completes automatically. Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event. Completed Goals may still have metadata edited.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-049 — errors, success, inline status

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

> - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### NFR-005 — requirement and Tables

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-04_Contributions_Management.md

#### §5 Routes — Goal Details

> - `/goals/[id]` — Goal Details; **Add Contribution** opens a dialog with Goal preselected.

#### §5 — IDs and locale prefix

> `123` and `456` are illustrative: real IDs are UUIDs (ADR-005). Routes are written without the locale prefix; every UI route lives under `/<locale>/` (`apps/web/docs/web-patterns.md` §10).

#### §5 — no dates means the current week

> - Without date parameters the list shows the **current week** (Monday–Sunday in that week's fixed timezone, BR-018); 25 rows per page (D15). The mockup preset "Last 7 days" is superseded.

#### CF-02

> ### CF-02 — Create from Goal Details
>
> 1. Open `/goals/[id]`.
> 2. Select **Add Contribution**.
> 3. Dialog opens with Goal preselected.
> 4. Enter remaining fields and Save.
> 5. Remain on Goal Details; refresh relevant aggregates.

#### CON-AC-15

> - **CON-AC-15:** Currently Completed Goal must be Reopened before new historical or current Contributions.

#### CON-AC-16

> - **CON-AC-16:** Currently Archived Goal or Project blocks creation.

#### CON-AC-33

> - **CON-AC-33:** List shows Date, Goal, Project, Duration, Note, Actions.

#### Localization release gate

> User-authored Project/Goal names and Contribution descriptions are not translated automatically.

### docs/stories/epic-04/decisions.md

#### D-04-04

> - **Decision:** The Contributions section of Goal Details links to
>   `/contributions?goalId=…&to=<today>` with no `from`. Only `to` means everything up to that day,
>   so the list shows every Contribution of the Goal and the line under the filters says "Up to
>   <date>". `to` alone (and `from` alone) is a valid filter on the api and in the web.

#### D-04-08 — the web never computes "today"

> The web never computes "today" or a week (ADR-014 →
> Web, ADR-017), so an api read returns today, the current week and the week of a given date
> (US-04-02-api); the Add dialog, the DatePicker limit, the default range line, the Goal Details
> link and the cross-week status line use it.

#### D-04-16 — today through US-04-20-web

> The BFF read of today is its own web story, US-04-20-web (`depends_on: US-04-02-api`); the
> Goal pages and every later Contributions story read today through that route and its server
> adapter.

#### D-04-26

> - **Decision:** The Contributions section of Goal Details asks for its total time and number of
>   entries with `goalId` and `to=<today>` and no `from`, the same range as its link to the list
>   (D-04-04), so the section and the list it links to agree. The total (US-04-06-api) has no "all
>   dates" mode: with no date it is the current week, as the list.

### docs/design/README.md

#### EPIC-04 — From Goal Details

> - **From Goal Details.** The Contributions section shows the total time and the number of
>   entries, the five newest entries (Date, Duration, Note) with no row actions, and a link to
>   the Contributions List with the Goal and To = today, no From (`?goalId=…&to=<today>`): only
>   To means everything up to that day, so the list shows every Contribution of the Goal and the
>   line under the filters says "Up to Nov 28, 2026". Add Contribution is an `outline` button in the section heading; in its dialog the
>   Goal is text that cannot be changed. A Completed Goal has no Add Contribution and one muted
>   line that says Reopen unlocks it; an archived Goal or Project has none.

#### EPIC-04 — formats

> Numbers 01–16 follow EPIC-04 §9. Dates, ranges and durations follow
> [ADR-020](../adr/ADR-020-locale-aware-formatting.md): "Nov 23 – 29, 2026", "2 h 30 min" /
> "2 год 30 хв".

#### EPIC-03 — Details (sections; §6.1 correction 8)

> Sections: Details
> (Project as a link, Description, Priority, Status, Deadline), Progress (the value only; the hint
> for 100% and for a locked Completed Goal) and an empty Contributions section — EPIC-04 fills
> Contributions, EPIC-05 adds Update Progress and the Progress History; no tabs, no Activity feed
> (§6.1 correction 8).

#### Foundations — Tables

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole. `table`, `tr`, `th` and `td` keep their table
>   `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table
>   semantics.

#### Foundations — Messages (load Error)

> A banner reports a lasting state of the page and may carry one link
> under its text; a state block (icon, title, text, optional action) replaces the content for
> Empty and load Error, and skeleton rows for Loading.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### Foundations — Actions (one primary)

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;

### docs/adr/ADR-019-list-reads.md

#### Decision — TanStack Query

> - **TanStack Query** — a list that is paged (Load More), or that must change in place after a
>   mutation made on the same page without a navigation (a dialog that adds, edits or deletes a
>   row): Contributions (EPIC-04), Progress History (EPIC-05). The parsed filters go into the
>   query key, a filter change runs in `useTransition`, and a mutation invalidates the list's keys.

#### Decision — one list, one place

> - **One list, one place.** A list is never read in both; a page may hold a gate-read part and a
>   TanStack part when they are different data.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — one place

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves.

#### Decision — calendar dates

> - **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday)
>   are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and
>   formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local
>   time.

#### Decision — numbers and duration

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag. A
>   duration ("2 h 30 min") is a message with two numbers, not a number format.

#### Decision — plurals

> - **Plurals.** A message that depends on a count is an object under its usual key, with the CLDR
>   categories as keys: `en` has `one` and `other`; `uk` has `one`, `few`, `many` and `other`.

#### Decision — what the web does not do

> - **What the web still does not do.** It computes no week boundary, no "today" and no Overdue
>   state: those come from the api (ADR-014). Formatting is display only.

### docs/adr/ADR-014-weeks-module.md

#### Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-013-pagination.md

#### Decision — request

> - **Request.** `limit` (integer, 1–100; the default is the epic's page size, or 100 where the
>   epic sets none) and `cursor` (optional opaque string). Filters and sorting are separate
>   parameters defined by the epic.

#### Decision — order

> (Contributions: `date` descending, then `id` descending).

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>   - components with behavior (validation messages, disabled states, empty/error states),
>     queried by role and accessible name, not by CSS class;
>   - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/adr/ADR-008-api-error-format.md

#### Decision — 401 split by code

> `apps/web` maps `ApiError` to `BffError` in `lib/api` and keys on
> `code`: only `session_invalid` means "session ended"

## Existing code

| What                                   | Where                                                                                                                                                                                                                                                                                                                                      | Use                                                                                                                                           |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Goal Details page and gate             | `app/[locale]/(protected)/goals/[id]/page.tsx`; `features/goals/components/goal-details-gate.tsx` (`requireGoal` → `GoalDetails` or `GoalLoadError`)                                                                                                                                                                                       | the Goal is loaded (404/403 handled) before any section renders                                                                               |
| Empty Contributions section to replace | `features/goals/components/goal-details.tsx` (last `<section aria-labelledby="contributions-title" className="card p-6">`, `StateBlock inline` with `goals.details.contributionsEmptyTitle/Text`)                                                                                                                                          | keep the heading id and the empty texts (AC-3)                                                                                                |
| Page Loading                           | `features/goals/components/goal-details-fallback.tsx` (`DetailsSkeleton`, two cards: Details, Progress)                                                                                                                                                                                                                                    | no Contributions card today (Q4)                                                                                                              |
| Today on the server                    | `requireToday(locale)` / `requireTodayWeek(locale)` in `features/goals/utils/require-today.ts` (exported by `@/features/goals`; React `cache`d `getToday`, `null` when unreadable, redirect on `session_*`); BFF `GET /api/weeks/today` (US-04-20-web)                                                                                     | the `to=<today>` of the total and the link (D-04-04, D-04-16, D-04-26)                                                                        |
| Total read                             | BFF `GET /api/contributions/total` (four filters, `400 date_range_order`, `no-store`); `lib/api/get-contribution-total.ts`; browser `features/contributions/requests/get-contribution-total.ts`; `contributionTotalQueryOptions(filters, redirectIfEnded)` key `['contributions','total',<filters>]` (`utils/contribution-total-query.ts`) | reuse for `{ goalId, to: today }`; `count` is the api's count, never the number of rows loaded (the mockup's `entries.length` is sample code) |
| List page read                         | BFF `GET /api/contributions` (`limit` fixed 25 in `lib/api/list-contributions.ts` `PAGE_SIZE`; `parseListCursor`); browser `requests/get-contribution-list-page.ts`; rows `ContributionRow` (`id, date, durationMinutes, note, weekFinalized, goal, project`)                                                                              | the five newest entries (Q2)                                                                                                                  |
| Query prefixes                         | `CONTRIBUTIONS_QUERY_KEY = ['contributions']` (`features/contributions/constants.ts`); Add (US-04-04-web) invalidates it                                                                                                                                                                                                                   | every query of the section lies under `['contributions']` so US-04-12-web's Add refreshes it (ADR-019, pattern 04)                            |
| Ended session on a GET read            | `useSessionClearRedirect` (`src/hooks`), pattern 07                                                                                                                                                                                                                                                                                        | the section's reads redirect like the list's                                                                                                  |
| Inline load Error precedent            | `GoalListError inline retry={{ onRetry, isPending }}` (`features/goals/components/goal-list-error.tsx`) inside `ProjectGoalsGate`                                                                                                                                                                                                          | the section Error state (AC-4)                                                                                                                |
| Formatters                             | `formatCalendarDate`, `formatDuration`, `formatPlural(locale, messages, count)` (built order; ADR-020's prose writes `(messages, count, locale)`), `formatMessage` from `@/features/i18n`                                                                                                                                                  | Date, Duration, total, plural count                                                                                                           |
| Table and links                        | `data-table`, `data-table-card` (`components.css`), `GuardedLink` (`components/ui`), `ButtonLink`                                                                                                                                                                                                                                          | Foundations → Tables; the link to the list                                                                                                    |
| Messages already present               | `contributions.list.columns.date/duration/note`, `contributions.list.loadError.{title,text,retry}`, `goals.details.contributionsTitle`, `goals.details.contributionsEmptyTitle/Text`                                                                                                                                                       | reuse; new keys in `en` + `uk`                                                                                                                |
| Dependency contract                    | US-04-06-api spec: `GET /api/v1/contributions/total` (`from`, `to`, `projectId`, `goalId`, `excludeId`) → `{ from, to, totalMinutes, count }`; `400 validation_failed`, `401`; rows of finalized weeks and archived Goals/Projects count (its AC-1); a foreign/unknown `goalId` → `0/0`                                                    | the total of AC-1                                                                                                                             |
| List contract (US-04-05-api)           | `GET /api/v1/contributions` `limit` 1–100, `goalId`, `to`; order `date desc, id desc`                                                                                                                                                                                                                                                      | five newest = first page of `limit=5`                                                                                                         |
| Feature imports                        | `features/contributions` imports `@/features/goals` (`require-contribution-form.ts`, `contribution-filter-gate.tsx`, `contribution-range-total-gate.tsx`, `contribution-saved-gate.tsx`); `features/goals` imports no other feature; `projects` → `goals` is one-way (`ProjectGoalsGate`)                                                  | Q1                                                                                                                                            |

## Answered by the repository

| #   | Question                                                                                    | Answer                                                                                                                                                                                          | Source                                                                                               |
| --- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| R1  | Does the section count Contributions of finalized weeks and of a Goal/Project archived now? | Yes; the api total counts them; the section shows them like any other                                                                                                                           | US-04-06-api spec AC-1                                                                               |
| R2  | Which columns, which row header, what hides at 320 px?                                      | Date (`th scope="row"`), Duration, Note; Note hidden below `sm` (`hidden sm:table-cell`); table named by the section heading (`aria-labelledby="contributions-title"`); no row actions          | mockup 07 Active with contributions; Foundations → Tables, Mobile; design README → From Goal Details |
| R3  | Summary line copy and plural forms?                                                         | "Total time: <duration> · <count>" with `{count} contribution(s)` / `uk` `one` `{count} внесок`, `few` `{count} внески`, `many` `{count} внесків`, `other` `{count} внеску`; `uk` "Усього часу" | mockup 07 `COUNT` and render; ADR-020 Plurals; pattern 10                                            |
| R4  | Link text and href?                                                                         | "View all in Contributions" / "Переглянути всі у Внесках" with an arrow icon, `/<locale>/contributions?goalId=<id>&to=<today>`, no `from`                                                       | mockup 07; D-04-04; epic §5 locale line                                                              |
| R5  | Is the link shown in the empty state?                                                       | No: the empty state is the EPIC-03 block ("No contributions yet", "Time you invest in this goal will appear here.") with no link                                                                | mockup 07 No contributions (veto at CLARIFICATION if AC-2 "Given the section" meant always)          |
| R6  | Note cell: empty and long?                                                                  | Empty note → muted "—" (`aria-hidden`); a long note is clamped to two lines and wraps anywhere; never translated                                                                                | mockup 07 `entryRow`; epic localization gate; pattern 09 `wrap-anywhere`                             |
| R7  | Which "today"?                                                                              | The api's today, read on the server (`requireToday`), never the browser clock                                                                                                                   | D-04-08, D-04-16, ADR-014 Web, ADR-020                                                               |
| R8  | Does the section differ for Completed / Archived / Project archived?                        | The entries, total and link are the same in every state; the EPIC-03 banners already say the Goal is read-only; only the lock line (Q5) differs                                                 | mockup 07 states notes                                                                               |
| R9  | A `session_*` answer of a section read?                                                     | Redirect through `/api/session/clear` (`useSessionClearRedirect`), as the list's reads                                                                                                          | pattern 07                                                                                           |
| R10 | Toast on a load failure?                                                                    | No: a load failure is a state block in the section (Foundations → Messages); FR-049 toasts are for actions                                                                                      | design README Messages; FR-049                                                                       |
| R11 | Real-browser checks?                                                                        | ADR-021 is `Proposed`, not binding: 320 px and keyboard stay manual checks under the stage contract                                                                                             | ADR-021 status                                                                                       |

## Questions for the human

### Q1 [dependencies] — blocking

- **Question:** How does Goal Details (`features/goals`) get the section of `features/contributions`
  without a cycle? `contributions` already imports `@/features/goals` (`requireToday`,
  `requireTodayWeek`, `requireGoals`, `requireAllProjects`); `GoalDetails` importing
  `@/features/contributions` makes goals ↔ contributions. Root AGENTS.md §6 forbids circular
  dependencies; no lint rule catches one in `apps/web`.
- **Why it matters:** decides which files change (page, gate, `GoalDetails` props) and the import
  direction every later Goal Details story (US-04-12-web, EPIC-05) follows.
- **Options:** (a) the `app/` page (or `GoalDetailsGate`) passes the section into `GoalDetails` as
  a slot prop, rendered after Progress only when the Goal loaded; `goals` never imports
  `contributions`. (b) Move `requireToday`/`requireTodayWeek` out of `goals` so `contributions`
  stops importing it — touches four delivered files and still leaves `requireGoals`. (c) Accept
  the cycle — not allowed.
- **Recommended:** (a), the one-way direction `projects` → `goals` already has; the slot keeps the
  section in the Goal Details card order of mockup 07.

### Q2 [bff] — blocking

- **Question:** How are the five newest entries read? The BFF list route fixes `limit=25`
  (`PAGE_SIZE`, pattern 04: "the BFF `GET` fixes `limit`"); the story says "limit 5".
- **Why it matters:** a new or changed BFF route, its `lib/api` adapter, its route spec, the query
  key and how many rows cross the wire.
- **Options:** (a) a new BFF `GET` read for the section that fixes `limit=5` (e.g.
  `GET /api/contributions/latest?goalId=&to=`), the `lib/api` list adapter taking the page size as
  a parameter; key `['contributions','latest',{ goalId, to }]`. (b) Reuse the list route's first
  page (25 rows) and show the first five; key shared with the list for the same filters.
  (c) One BFF route answering entries and total together (two NestJS calls).
- **Recommended:** (a) with the existing total read (`contributionTotalQueryOptions({ goalId, to })`)
  beside it: each read stays one NestJS call as built, `limit` stays fixed per route, both keys sit
  under `['contributions']`.

### Q3 [states] — blocking

- **Question:** What does the section show when a part fails: (i) the total read fails but the
  entries load (or the reverse), (ii) the api's today cannot be read (no `to`, no link)?
- **Why it matters:** AC-4 names one section Error; the list shows "Total unavailable" for a failed
  total and no line without a week (`ContributionRangeTotalGate`).
- **Recommended:** both are the section Error with Try again (AC-4): the summary line and the link
  are part of what the section promises, and Try again repeats every failed read (today re-read by
  re-rendering the gate, the queries refetched). The rest of Goal Details stays usable.

### Q4 [states] — non-blocking

- **Question:** What does the section show while it loads? Mockup 07 draws no Loading state, and
  `GoalDetailsFallback` has two skeleton cards (Details, Progress).
- **Recommended:** the section card with its heading and skeleton rows (Foundations → Messages:
  "skeleton rows for Loading"); `GoalDetailsFallback` gains a third card so the page Loading
  matches.

### Q5 [scope] — non-blocking

- **Question:** Is the muted lock line of a Completed Goal ("A completed goal takes no new
  contributions. Reopen the goal to add one." / "До виконаної цілі не можна додавати нові внески.
  Відкрийте ціль знову, щоб додати внесок.") in this story or in US-04-12-web? Design README → From
  Goal Details ties it to Add Contribution; the story lists the Completed state "the section only;
  no Add Contribution yet".
- **Recommended:** US-04-12-web: the line explains the absent Add, and both follow one rule
  (CON-AC-15, CON-AC-16, BR-010, BR-011); this story renders the section the same in every Goal
  state.

### Q6 [copy] — non-blocking

- **Question:** The section Error copy (`en`/`uk`); mockup 07 has none (the story leaves it to
  CLARIFICATION).
- **Recommended:** reuse `contributions.list.loadError` — "Couldn't load contributions" / "Check
  your connection and try again." / "Try again" with their existing `uk` texts — in an inline
  `StateBlock` like `GoalListError inline`; no new keys.

## Needs an ADR

None.

## Drift

None that changes behaviour. CON-AC-33 and FR-023 name the List's columns; the Goal Details section
shows Date, Duration, Note only, as the design README (From Goal Details) decides where the epic is
silent about the section.

## Mockups (web)

- `docs/design/mockups/epic-04-contributions/07-goal-details.html` — states **Active with
  contributions** (summary line, table of five, link), **No contributions** (EPIC-03 empty block),
  **Completed goal** (lock line, Q5), **Archived goal**, **Project archived** (EPIC-03 banners;
  section unchanged). The state **Add Contribution** is US-04-12-web.
- `docs/design/mockups/epic-04-contributions/01-contributions-list.html` state **Only To** — where
  the link lands ("Up to <date>").
