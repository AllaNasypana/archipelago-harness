---
artifact_type: context
story: US-04-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T11:32:28Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-06-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: 0c5ecc808d0a }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: 0c5ecc808d0a }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 608e095458ef }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 608e095458ef }
  - { path: apps/web/docs/patterns/10-localization.md, commit: d5360a13d18e }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 949331ff96fb }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
---

# US-04-06-web — Context

## Story in one line

The delivered `/contributions` list (US-04-05-web) with its URL filter bar (US-04-09-web) gets one
line under the filters. It names the applied range and shows the total time of **every**
Contribution that matches the filters, read from `GET /api/v1/contributions/total`
(US-04-06-api), not summed from the loaded rows.

- No date in the URL: "This week · Nov 23 – 29, 2026" (the api's week). Only `to`: "Up to
  <date>". Only `from` or both: that range.
- Project and Goal filters narrow the total.
- The total refreshes with the list after a mutation on the page.
- A failed total read leaves the range and the rows usable.
- Ranges and durations are formatted by `features/i18n` (ADR-020) in `en` and `uk`.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-023 — Browse and filter Contributions

> - **Acceptance criteria:** Columns Date/Goal/Project/Duration/Note/Actions; URL filters `from`,`to`,`projectId`,`goalId`; newest first; finalized rows marked read-only; default range = current week; 25 rows per page.

#### D15 — Contributions default date range

> - **Decision:** D15 — `/contributions` without date parameters shows the current week (Mon–Sun, profile timezone); 25 rows per page. Affects FR-023.

#### BR-018 — Week definition and timezone

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### BR-032 — Localization

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-049 — A failed action

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

#### FR-049 — Success and inline status

> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).
> - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### NFR-005 — Accessibility

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-006 — Devices

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007 — Visual direction

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-04_Contributions_Management.md

#### §5 Current week by default

> - Without date parameters the list shows the **current week** (Monday–Sunday in that week's fixed timezone, BR-018); 25 rows per page (D15). The mockup preset "Last 7 days" is superseded.

#### §5 Combinable filters, URL as source

> - Date Range, Project, and Goal filters are combinable.
> - URL query parameters are the source of truth for filter state.

#### §5 Query keys

> - TanStack Query keys include normalized filters.

#### §6 Contributions List (states)

> Provide Empty, Loading, and Server Error states, with retry on load error.

#### CON-AC-30

> - **CON-AC-30:** Successful Delete updates affected time aggregates.

#### CON-AC-35

> - **CON-AC-35:** Date Range, Project, and Goal filters are combinable.

#### CON-AC-39

> - **CON-AC-39:** TanStack Query cache keys include normalized filters.

#### CON-AC-42

> - **CON-AC-42:** Empty, Loading, and Server Error list states are supported.

#### Mobile release gate

> Responsive web, no native app. Add Contribution (dialog and save) must be fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### Localization release gate

> UI text must be externalized/localization-ready from initial implementation.

### docs/stories/epic-04/decisions.md

#### D-04-02 — `from` later than `to` is a validation error

> - **Decision:** A From later than To is not applied: both date fields are marked, one message
>   under them ("From can't be later than To."), the URL and the rows keep the last valid range and
>   no request is sent; a URL opened with such a pair shows the same message and a block instead of
>   rows.

#### D-04-04 — The link from Goal Details opens the list up to today

> - **Decision:** The Contributions section of Goal Details links to
>   `/contributions?goalId=…&to=<today>` with no `from`. Only `to` means everything up to that day,
>   so the list shows every Contribution of the Goal and the line under the filters says "Up to
>   <date>". `to` alone (and `from` alone) is a valid filter on the api and in the web.

#### D-04-06 — A `goalId` that is not of the selected `projectId`

> - **Decision:** An empty result. `projectId` and `goalId` are a plain AND (CON-AC-35): a `goalId`
>   whose Goal is in another Project than `projectId` answers `200` with an empty page

#### D-04-08 — Where the week and "today" come from (web side)

> The web never computes "today" or a week (ADR-014 → Web, ADR-017), so an api read returns today, the current week and the week of a given date (US-04-02-api); the Add dialog, the DatePicker limit, the default range line, the Goal Details link and the cross-week status line use it.

#### D-04-14 — "Today" is the date in the timezone of the current week

> - **Decision:** BR-013 vs ADR-014 is settled by wording only: "Today" (the default Create date and
>   the limit of "not in the future") and the current week are the date and the week in the
>   timezone of the current week, as ADR-014 and the delivered US-03-11-api already do.

#### D-04-25 — Malformed list query values are refused by the api

> "Handle invalid or inconsistent parameters gracefully" (epic §5) is done in the web: it parses the URL and never sends an invalid value.

#### D-04-26 — Goal Details totals a Goal up to today

> The total (US-04-06-api) has no "all dates" mode: with no date it is the current week, as the list.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — lists

> - **Lists and searches** always filter by `workspace_id`. They never return a row of another
>   Workspace and never answer `403`.

### docs/adr/ADR-014-weeks-module.md

#### Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-016-idempotent-mutations.md

#### §6 Web: no automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.

### docs/adr/ADR-017-date-library.md

#### Decision — `apps/web`

> - **`apps/web`** does not get the dependency. It never computes a week boundary or "today"
>   (ADR-014) and formats dates for display with the built-in `Intl` through the i18n layer.

### docs/adr/ADR-019-list-reads.md

#### Decision — TanStack Query

> - **TanStack Query** — a list that is paged (Load More), or that must change in place after a
>   mutation made on the same page without a navigation (a dialog that adds, edits or deletes a
>   row): Contributions (EPIC-04), Progress History (EPIC-05). The parsed filters go into the
>   query key, a filter change runs in `useTransition`, and a mutation invalidates the list's keys.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — one place

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans
>   `src/` for those calls outside `features/i18n`. _(detail)_

#### Decision — calendar dates

> - **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday)
>   are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and
>   formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local
>   time.

#### Decision — named styles

> - **Named styles, not free options.** The functions offer a closed set of styles, so the same
>   kind of value looks the same on every page: a date (`medium`: "Nov 23, 2026" / "23 лист. 2026
>   р."), a date range, a date with time, an integer, a percentage. A story that needs a new style
>   adds it there with its `en` and `uk` expectation in the spec. _(detail)_

#### Decision — numbers and durations

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag. A
>   duration ("2 h 30 min") is a message with two numbers, not a number format.

#### Decision — what the web does not do

> - **What the web still does not do.** It computes no week boundary, no "today" and no Overdue
>   state: those come from the api (ADR-014). Formatting is display only.

#### Consequences — whitespace in expectations

> - The first EPIC-03 web story that shows a Deadline adds the functions, their spec (fixed `en`
>   and `uk` expectations; the output of `Intl` may contain no-break spaces, so the spec compares
>   normalized whitespace) and the scan. It is a normal-risk web story.

### docs/design/README.md

#### Foundations — Messages (banner, state block)

> A banner reports a lasting state of the page and may carry one link
> under its text; a state block (icon, title, text, optional action) replaces the content for
> Empty and load Error, and skeleton rows for Loading.

#### EPIC-04 — formats

> Numbers 01–16 follow EPIC-04 §9. Dates, ranges and durations follow
> [ADR-020](../adr/ADR-020-locale-aware-formatting.md): "Nov 23 – 29, 2026", "2 h 30 min" /
> "2 год 30 хв".

#### EPIC-04 — Range and total

> - **Range and total.** From and To show the current week although the URL has no dates (D15).
>   The line under the filters names the range ("This week · Nov 23 – 29, 2026") and the total
>   time of every row that matches the filters, not only of the rows loaded.

#### EPIC-04 — Filters (one date alone)

> one of them alone is allowed.

#### EPIC-04 — Filters (reversed pair in the URL)

> A URL opened with such a pair
> shows the same message and a block instead of rows.

#### EPIC-04 — From Goal Details (Only To)

> only
> To means everything up to that day, so the list shows every Contribution of the Goal and the
> line under the filters says "Up to Nov 28, 2026".

## Existing code

| What                                                                                                       | Where                                                                                                | Use                                                                                                                                                                     |
| ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/v1/contributions/total` (US-04-06-api, DONE)                                                     | `docs/stories/epic-04/US-04-06-api/spec.md`                                                          | the dependency contract: AC-1 applied range echo, AC-4 empty → `0/0`, AC-5 `400` refusals, AC-6 `401`; read it whole                                                    |
| `GetContributionTotalData`, `ContributionTotalResponseDto` (`from`/`to` nullable, `totalMinutes`, `count`) | `packages/api-client/src/generated/types.gen.ts`                                                     | type-only imports in the new `lib/api` adapter                                                                                                                          |
| `listContributionPage` adapter                                                                             | `apps/web/src/lib/api/list-contributions.ts`                                                         | shape to follow (token, timeout, `apiFailure`, never throws); **not** its `limit=25`: the total DTO refuses `limit`/`cursor` as unknown keys (`400`, US-04-06-api AC-5) |
| BFF `GET /api/contributions`                                                                               | `apps/web/src/app/api/contributions/route.ts`                                                        | pattern for the new total `GET` route: `contributionFiltersSchema` parse, reversed pair → `400 date_range_order` before NestJS, `no-store`, `bffErrorResponse`          |
| `contributionFiltersSchema`, `isDateRangeOrdered`, `hasContributionFilters`                                | `features/contributions/schemas/`, `utils/` (exported via `index.ts`, `server.ts`)                   | parse the URL once; `enabled: isDateRangeOrdered(filters)` as `contributionListQueryOptions` does                                                                       |
| `CONTRIBUTIONS_QUERY_KEY = ['contributions']`, `CONTRIBUTION_LIST_QUERY_KEY`                               | `features/contributions/constants.ts`                                                                | Add invalidates `['contributions']` in `onSettled` (`use-contribution-form.ts`); a total key under that prefix but outside `'list'` refreshes with it                   |
| `useSessionClearRedirect`, `ContributionListReadError`                                                     | `src/hooks/use-session-clear-redirect.ts`, `features/contributions/utils/contribution-list-query.ts` | how a TanStack read leaves on `session_*` (pattern 07)                                                                                                                  |
| Query defaults `retry: false`, `refetchOnWindowFocus: false`                                               | `src/providers/query-provider.tsx` (D-03-42)                                                         | a failed total is not retried on its own                                                                                                                                |
| `ContributionFilterGate` → `ContributionFilterBar`; `requireTodayWeek` (`@/features/goals`)                | `features/contributions/components/contribution-filter-gate.tsx`                                     | the page slot under the header already reads the api's week (`Today` = `{ today, weekStart, weekEnd }`); when that read fails it renders no bar                         |
| `(list)` group layout and page slot                                                                        | `app/[locale]/(protected)/contributions/(list)/layout.tsx`, `page.tsx`                               | header, filter slot (`children`), list; the line sits under the filters                                                                                                 |
| `formatCalendarDate`, `formatDuration` (0 → "0 min", hours unbounded), `formatMessage`                     | `features/i18n/utils/format-date.ts`, `format-duration.ts`                                           | reuse for "Up to <date>" and the total                                                                                                                                  |
| No date-range style                                                                                        | `features/i18n/utils/format-date.ts`                                                                 | add one (ADR-020 named style) with fixed `en`/`uk` expectations in its spec; `intl-scan.spec.ts` keeps `Intl` inside `features/i18n`                                    |
| `contributions.list.*` messages (`invalidRange`, `filters`, …)                                             | `features/i18n/messages/en.json`, `uk.json`                                                          | new keys go in both files (parity test)                                                                                                                                 |

## Answered by the repository

| #   | Question                                   | Answer                                                                                                                                                                                                                                                                                                                           | Source                                    |
| --- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| R1  | Sum the loaded rows or read the total?     | Read `GET /contributions/total`; the mockup's `total(rows)` is sample code only                                                                                                                                                                                                                                                  | README Range and total, US-04-06-api AC-1 |
| R2  | Where is the total read?                   | TanStack `useQuery` over a new BFF `GET /api/contributions/total`, keyed by the parsed filters under `['contributions', …]` (not under `'list'`); it changes in place after a dialog mutation                                                                                                                                    | ADR-019, CON-AC-39, pattern 04            |
| R3  | Does Add refresh the total (AC-3)?         | Yes: Add invalidates `['contributions']`. Edit and Delete refresh it in their own stories (US-04-07-web AC-3, US-04-08-web) and must invalidate `CONTRIBUTIONS_QUERY_KEY` as Add does, not only `CONTRIBUTION_LIST_QUERY_KEY` (pattern 04 says "the list prefix"); a Promote candidate for pattern 04 at this story's acceptance | `use-contribution-form.ts`, those stories |
| R4  | Which query params does the BFF forward?   | `from`, `to`, `projectId`, `goalId` only, as parsed; no `limit`/`cursor` (the api refuses them); `excludeId` is not exposed (US-04-10-web, US-04-18-web need it)                                                                                                                                                                 | US-04-06-api AC-5, D-04-13, D-04-25       |
| R5  | A reversed pair?                           | No total request (`enabled: false`); the BFF answers `400 date_range_order` before NestJS. A pair chosen in the bar keeps the last valid URL, so the line keeps that range and total                                                                                                                                             | D-04-02, pattern 04                       |
| R6  | Session ended on the total read?           | BFF `bffErrorResponse` (`401 { code }`), client `useSessionClearRedirect`; the line shows no Error                                                                                                                                                                                                                               | pattern 07, 11                            |
| R7  | When is "This week" shown?                 | Only when the URL has no `from` and no `to` (Project/Goal filters keep it): mockup `inUrl ? '' : …`                                                                                                                                                                                                                              | mockup `contributions.js` `listPage`      |
| R8  | A Goal of another Project, or foreign IDs? | The total is `0` with `count: 0`, `200` (plain AND)                                                                                                                                                                                                                                                                              | D-04-06, US-04-06-api AC-4, ADR-011       |
| R9  | Strings drawn in the mockup                | "This week" / "Цей тиждень", "Up to {date}" / "До {date}", "Total" / "Разом"; the range in `medium` style ("Nov 23 – 29, 2026" / "23–29 лист. 2026 р." per the mockup's `formatRange`)                                                                                                                                           | mockup `contributions.js`                 |
| R10 | Who computes the default week?             | The api (`requireTodayWeek`, already read by the filter gate); the web computes no date                                                                                                                                                                                                                                          | ADR-014 Web, ADR-017, D-04-08             |
| R11 | Width                                      | The line wraps (`flex-wrap`, range left, total right from the first row that fits); no horizontal scroll at 320 px                                                                                                                                                                                                               | mockup `listPage` summary, NFR-006        |

## Questions for the human

### Q1 [states, copy] — blocking

- **Question:** AC-4: what does the line show when the total read fails (`5xx`, timeout, network),
  and is there a Try again?
- **Why it matters:** the story leaves the copy to CLARIFICATION and the mockup draws no such
  state. FR-049's toast is for a failed action, and a banner or a state block would replace more
  than one value (Foundations → Messages). §6 asks for a retry on a _list_ load error. Reads
  never retry on their own (D-03-42, ADR-016 §6).
- **Recommended:** keep the range and put a muted "Total unavailable" / "Загальний час
  недоступний" where the total stands. No toast and no Try again: the total is read again on the
  next filter change, on a save on the page, or on reload, and the rows are untouched. A Try
  again link would add a focusable control (pattern 9a joins the rules).

### Q2 [copy] — blocking

- **Question:** AC-2 says `from` alone "names that range", but the mockup draws no such state. The
  api answers `to: null`, and the Filtered note reads it as "only From: up to today". What is the
  text?
- **Why it matters:** an `en`/`uk` key and its spec vector.
- **Recommended:** "From Nov 9, 2026" / "З 9 лист. 2026 р.", the mirror of "Up to". The
  alternative, "Nov 9 – Dec 10, 2026" ending at the api's today, makes the text depend on today,
  and then the line and the To field (empty) say different things.

### Q3 [states, bff] — non-blocking

- **Question:** where does the range text come from?
- **Why it matters:** the total response echoes the applied range. But AC-4 needs the range to
  survive a failed total, and the default week needs dates while the total loads.
- **Recommended:** build the range from the parsed URL dates, and with no date from the api's
  week that the filter gate already reads. Render the line with the bar, in the same gate, and
  read only the total from the new route. When the week read fails the gate renders no bar, and
  then no line either.

### Q4 [states] — non-blocking

- **Question:** with no matching row (`count: 0`), show "Total: 0 min" or hide the total?
- **Why it matters:** AC-1 says the line reads the total, but the mockup hides it on every empty
  state (`rows.length ? … : ''`). The empty blocks already say there is nothing.
- **Recommended:** follow the mockup and keep the range alone when `count` is 0.

### Q5 [states] — non-blocking

- **Question:** a URL opened with `from` later than `to`: no request is sent and the block
  "Choose a valid date range" replaces the rows (D-04-02). What does the line show?
- **Recommended:** no line. No range is applied, and the message under the fields already says
  why.

### Q6 [states, a11y] — non-blocking

- **Question:** while a filter change or a save re-reads the total, what does the total show? Is
  the line announced?
- **Recommended:** keep the previous total dimmed with `aria-busy`, as the rows do
  (`keepPreviousData`, pattern 04). On the first load show the range only, with no total yet. The
  line is not a live region: the rows' change is not announced either, and every filter change
  would speak.

## Needs an ADR

None. ADR-020 covers the new range style ("a story that needs a new style adds it there").
ADR-021 (real-browser checks) is `Proposed`, so it does not bind: manual checks follow
`stage-contract.md` → Manual checks.

## Drift

- `BRD D15 vs BR-013 v1.7, BR-018 D22, D-04-14`: D15 says the current week is in the "profile
  timezone". The higher, later wording makes it the week in the timezone of the current week, as
  the api answers it. Wording only, and nothing changes for the web, which shows the api's week.
- `PRD CT-02` ("profile timezone"): superseded by the same rules. The PRD loses to the BRD.
- The mockup hides the total on empty states, while story AC-1 says the line reads the total of
  every matching row. This is Q4, not a rule conflict.

## Mockups (web)

`docs/design/mockups/epic-04-contributions/01-contributions-list.html` (script `contributions.js`,
`listPage` → `summary`). Open these states and read the range line under the filters:

- **Default:** "This week · Nov 23 – 29, 2026", total right.
- **Filtered:** both dates, Project; no "This week".
- **Only To · from Goal Details:** "Up to Nov 28, 2026".
- **Range error:** the last valid range stays.
- **Empty · this week / Empty · filtered / Loading:** range only, no total.

Check each at 320 px in `en` and `uk`.
