---
artifact_type: context
story: US-04-09-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T08:23:17Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-09-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: 608e095458ef }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: d5360a13d18e }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 608e095458ef }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 608e095458ef }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/10-localization.md, commit: d5360a13d18e }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 608e095458ef }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 949331ff96fb }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 8857df1c5fcb }
---

# US-04-09-web — Context

## Story in one line

The delivered `/contributions` list (US-04-05-web, current week only, key `[..., {}]`) gets its
filter bar in the empty `page.tsx` slot. The bar has From and To (shared DatePickers, no day after
today, no Clear) and Project and Goal (shared Selects). The URL `from`, `to`, `projectId` and
`goalId` are the only filter state. They are parsed by one Zod schema, normalized into the
TanStack key and forwarded by the BFF `GET` to `GET /api/v1/contributions` (US-04-05-api).

- A From later than To is not applied. The fields show the error, and the URL, the rows and the
  request stay as they were.
- Clear filters returns to the current week and moves the focus to From.
- A filter with no result shows "No contributions match these filters".

Not in this story:

- the range/total line (US-04-06-web);
- the "Saved outside the list" status (US-04-19-web);
- Edit, Delete and Restore.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-023 — Browse and filter Contributions

> - **Acceptance criteria:** Columns Date/Goal/Project/Duration/Note/Actions; URL filters `from`,`to`,`projectId`,`goalId`; newest first; finalized rows marked read-only; default range = current week; 25 rows per page.

#### BR-018 — Week definition and timezone

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### BR-032 — Localization

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-049 — Notifications of action results (field errors)

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

#### NFR-005 — Accessibility

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — Dialogs, Tables, Browsers

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.
> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.
> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### NFR-006 — Devices

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007 — Visual direction

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-04_Contributions_Management.md

#### §5 URL query parameters

> | `from` | Start date, inclusive | `2026-11-01` |
> | `to` | End date, inclusive | `2026-11-09` |
> | `projectId` | Project filter | `123` |
> | `goalId` | Goal filter | `456` |

#### §5 IDs are UUIDs

> `123` and `456` are illustrative: real IDs are UUIDs (ADR-005). Routes are written without the locale prefix; every UI route lives under `/<locale>/` (`apps/web/docs/web-patterns.md` §10).

#### §5 Filtering contract

> - Date Range, Project, and Goal filters are combinable.
> - URL query parameters are the source of truth for filter state.
> - Update filters client-side without a full reload; Refresh and Back/Forward restore them.
> - **Clear Filters** removes filter parameters.
> - Handle invalid or inconsistent parameters gracefully.
> - TanStack Query keys include normalized filters.
> - Default sort is Contribution Date descending (newest first). A deterministic tie-breaker is an implementation choice.
> - Without date parameters the list shows the **current week** (Monday–Sunday in that week's fixed timezone, BR-018); 25 rows per page (D15). The mockup preset "Last 7 days" is superseded.

#### §5 Pagination — normalization

> **Implementation detail to finalize:** exact normalization of invalid values.

#### §6 Contributions List (states)

> Provide Empty, Loading, and Server Error states, with retry on load error.

#### CF-03 — Browse and Filter

> 2. Apply Date Range, Project, and/or Goal.
> 3. Update URL and list without full reload.
> 4. Support browser history, refresh, and Clear Filters.

#### CON-AC-35

> - **CON-AC-35:** Date Range, Project, and Goal filters are combinable.

#### CON-AC-36

> - **CON-AC-36:** Filters are represented by URL query parameters.

#### CON-AC-37

> - **CON-AC-37:** Refresh and Back/Forward restore filters.

#### CON-AC-38

> - **CON-AC-38:** Clear Filters removes filtering parameters.

#### CON-AC-39

> - **CON-AC-39:** TanStack Query cache keys include normalized filters.

#### CON-AC-42

> - **CON-AC-42:** Empty, Loading, and Server Error list states are supported.

#### §13 question 2

> 2. Exact handling/normalization of malformed query parameters. ~~`from > to`~~ — resolved (owner, 2026-12-07): `from` later than `to` is a validation error; the list does not apply it and shows the error at the date fields, and the API refuses the pair.

#### Mobile release gate

> Responsive web, no native app. Add Contribution (dialog and save) must be fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### Localization release gate

> UI text must be externalized/localization-ready from initial implementation. User-authored Project/Goal names and Contribution descriptions are not translated automatically.

### docs/stories/epic-04/decisions.md

#### D-04-02 — `from` later than `to` is a validation error

> - **Decision:** A From later than To is not applied: both date fields are marked, one message
>   under them ("From can't be later than To."), the URL and the rows keep the last valid range and
>   no request is sent; a URL opened with such a pair shows the same message and a block instead of
>   rows. The api refuses the pair too. The rule is implemented on both sides, so it has shared
>   validation vectors (ADR-004), written by US-04-05-api.

#### D-04-04 — The link from Goal Details opens the list up to today

> - **Decision:** The Contributions section of Goal Details links to
>   `/contributions?goalId=…&to=<today>` with no `from`. Only `to` means everything up to that day,
>   so the list shows every Contribution of the Goal and the line under the filters says "Up to
>   <date>". `to` alone (and `from` alone) is a valid filter on the api and in the web.

#### D-04-06 — A `goalId` that is not of the selected `projectId`

> - **Decision:** An empty result. `projectId` and `goalId` are a plain AND (CON-AC-35): a `goalId`
>   whose Goal is in another Project than `projectId` answers `200` with an empty page
>   (`items: []`, `nextCursor: null`), the same as a foreign or unknown `goalId`; it is not a
>   validation error and the Goal filter is not cleared by the api.

#### D-04-15 — Focus after Clear filters (both controls, fallback, scroll, where the code lives)

> - **Decision:** Every Clear filters of a list moves the focus to the first filter control of the
>   bar (D-03-48): the bar's control and the one in an empty block ("No archived goals", "No goals
>   match these filters") alike. When the destination renders no filter bar (e.g. "No goals yet"),
>   the focus lands on the page title (`focusPageTitle()`, web pattern 9a). The Clear link does not
>   scroll the route (`scroll={false}`); the landing uses a plain `.focus()` so the control comes
>   into view. The mechanism stays in `features/goals` in US-00-24-web; US-04-09-web, its second
>   user, moves it to `src/hooks/` and applies the same rule to the Contributions filters.

#### D-04-25 — Malformed list query values are refused by the api

> - **Decision:** The api does not normalize or ignore a malformed query value of the Contributions
>   list: a `from` / `to` that is not a calendar date, a `projectId` / `goalId` that is not a UUID,
>   a `limit` outside 1–100 or an undecodable `cursor` is `400 validation_failed` with
>   `fieldErrors` for that field, as the Goals list does (api pattern 07). "Handle invalid or
>   inconsistent parameters gracefully" (epic §5) is done in the web: it parses the URL and never
>   sends an invalid value. Closes the rest of EPIC-04 §13 question 2.

#### D-04-19 — A paged list's view while rows are pending

> - **Decision:** The shared paged-list hook (D-04-07) has one rule for every paged list, the one
>   the Projects List has today (D-03-45): a first page with no row shown only as placeholder data
>   during a filter change is `loading` (skeleton rows), never Empty or nothing; after an ended
>   session, a list with no row is `loading` until `/api/session/clear` replaces the page.

#### D-04-08 — Where the week and "today" come from (web side)

> The web never computes "today" or a week (ADR-014 → Web, ADR-017), so an api read returns today, the current week and the week of a given date (US-04-02-api); the Add dialog, the DatePicker limit, the default range line, the Goal Details link and the cross-week status line use it.

#### D-04-16 — The DatePicker's "today" comes from the api

> The shared `DatePicker` marks today and opens an empty date on today's month only from the api's today (D-04-08), never the browser clock, including in Create Goal and Edit Goal.

#### D-04-16 — later stories read today through the route

> the Goal pages and every later Contributions story read today through that route and its server adapter.

### docs/adr/ADR-004-shared-validation-vectors.md

#### Decision — ownership

> - Ownership: the **api** story that owns the rule writes the set (at `TEST_FIRST`, as a test
>   fixture with its hash in `tests.md`); the **web** story only imports it. A missing set is an api
>   contract gap (`stage-map.yaml` → `web_depends_on_api`).

### docs/adr/ADR-005-id-strategy.md

#### Decision — IDs on the wire

> - On the wire and in logs an ID is the canonical lowercase hyphenated string. Clients treat it as
>   opaque; no ordering or time semantics are promised.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — lists

> - **Lists and searches** always filter by `workspace_id`. They never return a row of another
>   Workspace and never answer `403`.

### docs/adr/ADR-013-pagination.md

#### Decision — cursor

> It is opaque to clients, valid only with the same filters and sort, and carries nothing secret.

#### Decision — Web

> - **Web.** A paged list is a TanStack `useInfiniteQuery`; the cursor is query state, not a URL
>   parameter. Filters and sorting stay in the URL (web-patterns §4), and a filter change starts
>   from the first page. The control is **Load More** (or Next), without page numbers. Rows are
>   not loaded on scroll and a list is not virtualized (owner, 2026-12-05).

### docs/adr/ADR-014-weeks-module.md

#### Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-017-date-library.md

#### Decision — `apps/web`

> - **`apps/web`** does not get the dependency. It never computes a week boundary or "today"
>   (ADR-014) and formats dates for display with the built-in `Intl` through the i18n layer.

### docs/adr/ADR-018-name-ordering.md

#### Decision — Web

> - **Web.** The web shows the API order and never sorts again.

### docs/adr/ADR-019-list-reads.md

#### Decision — TanStack Query

> - **TanStack Query** — a list that is paged (Load More), or that must change in place after a
>   mutation made on the same page without a navigation (a dialog that adds, edits or deletes a
>   row): Contributions (EPIC-04), Progress History (EPIC-05). The parsed filters go into the
>   query key, a filter change runs in `useTransition`, and a mutation invalidates the list's keys.
> - **One list, one place.** A list is never read in both; a page may hold a gate-read part and a
>   TanStack part when they are different data.

#### Amendment — filter options stay server reads

> - **Still a server gate:** the Goals section of Project Details, the Project select of Create
>   Goal and the Project filter options of the Goals List (every row, changed only by navigation).

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — one place

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves.

#### Decision — calendar dates

> - **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday)
>   are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and
>   formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local
>   time.

### docs/design/README.md

#### Foundations — Dates (options and today)

> Options of the one component: the first and last day that can be chosen ("today" is the
> date the server gives, in the timezone of the current week — BRD BR-013 — never the browser clock); Clear for an optional date; a
> month and a year Select in the caption for a date that may be far away (Deadline).

#### Foundations — Forms (Select)

> A choice from a list is the shared `Select`, a listbox on
> `@radix-ui/react-select` (D-03-46), with the field surface.

#### Foundations — Messages (state blocks)

> a state block (icon, title, text, optional action) replaces the content for
> Empty and load Error, and skeleton rows for Loading.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen.

#### EPIC-04 — Range and total (first sentence)

> - **Range and total.** From and To show the current week although the URL has no dates (D15).

#### EPIC-04 — Filters

> - **Filters.** From and To are shared DatePickers with no day after today and no Clear (Clear
>   filters removes the dates); one of them alone is allowed. Below `sm` every filter takes the
>   full width, so a date is never cut. Project and Goal are Selects; the
>   Goal filter lists the Goals of the selected Project, or every Goal; archived ones are marked
>   "(archived)". Clear filters appears when the URL has a filter parameter. A From later than
>   To is an error and is not applied (owner, 2026-12-07): both fields are marked, one message
>   under them says "From can't be later than To.", the URL and the rows keep the last valid
>   range and no request is sent; the api refuses such a pair too. A URL opened with such a pair
>   shows the same message and a block instead of rows. Open for the story: a Goal that is not of
>   the selected Project (EPIC-04 §13 question 2).

#### EPIC-04 — Empty states

> - **Empty states.** Current week with no row: "No contributions this week" with Add
>   Contribution, filters kept; filters with no result: "No contributions match these filters"
>   with Clear filters; no Goal that can receive a Contribution (Active, not archived, in an
>   Active Project): a block that says so, and Add Contribution is not offered.

## Existing code

Paths under `apps/web/src/` unless stated.

- **List page and slot.** `app/[locale]/(protected)/contributions/(list)/layout.tsx` holds the
  header, `AddContribution` and `ContributionList`; `(list)/page.tsx` returns `null`, "the slot of
  the filter bar of a later story". The layout gets no `searchParams`, so the list reads the URL
  in its client hook (`useSearchParams`; Next docs
  `01-app/03-api-reference/03-file-conventions/layout.md` → Query params).
- **List read.** `features/contributions/hooks/use-contribution-list.ts` (`usePagedList`,
  `focusKey: JSON.stringify({})`); `utils/contribution-list-query.ts`
  (`contributionListQueryKey()` = `['contributions','list',{}]`); `requests/get-contribution-list-page.ts`
  (`/api/contributions?cursor=`). Extend all three with the parsed filters. `usePagedList`
  (`src/hooks/use-paged-list.ts`) spreads `queryOptions`, so `enabled` can be set (a disabled query
  with no data has view `loading`); it keeps previous rows (`isDimmed`), and
  `ContributionTableFrame` already takes `busy`.
- **BFF `GET /api/contributions`** (`app/api/contributions/route.ts`) reads only `cursor`
  (`parseListCursor`); "every other key is ignored". **Adapter** `lib/api/list-contributions.ts`
  `listContributionPage(cursor?)` sends `limit=25` + `cursor`; `apiFailure` `fields: ['cursor']`.
  Both must carry the four filters.
- **Today and the week.** `lib/api/get-today.ts` `getToday()` → `{ today, weekStart, weekEnd }`;
  BFF `GET /api/weeks/today`; `features/goals` exports `requireToday(locale)`, which keeps only
  `today`. Default From/To need `weekStart`/`weekEnd` (D-04-08).
- **Options.** `features/goals` exports `requireGoals(locale, filters)` (`Goal` has `archived` and
  `project { id, name, archived }`): Goal options = `{ view: 'all' }`. `requireAllProjects` is
  internal to `goals` (not in `index.ts`); `lib/api/list-projects.ts` `listProjects('all')`
  exists. The plan picks an export or a `contributions` helper (imports only through `index.ts`).
- **Model bar.** `features/goals/components/goal-filter-bar.tsx`, `hooks/use-goal-filters.ts`:
  Zod parse of `searchParamsRecord(useSearchParams())`, `router.push(href, { scroll: false })`
  in `startTransition`, focus kept on the used control (`data-filter` + pending mark). Do not
  reuse `normalizeGoalFilters`: it drops an unknown `projectId` (Q3).
- **Clear-filters focus** (`features/goals/utils/pending-goal-filter-focus.ts`,
  `components/goal-clear-filters-link.tsx`, the effect in `use-goal-filters.ts`,
  `hooks/use-no-goals-yet-focus.ts`): moved to `src/hooks/` by this story, the Goals List then
  uses it from there with no visible change (D-04-15).
- **Shared controls.** `components/ui/date-picker.tsx` + `hooks/use-date-picker.ts` (`value`,
  `today`, `min`, `max`, `clearable`; a value before `min` stays shown and dimmed; nothing for a
  value after `max`, Q4); `components/ui/select.tsx` (`""` is a real "All …" choice, search above
  8 options); `components/ui/label.tsx`; `lib/utils/is-calendar-date.ts`,
  `search-params-record.ts`.
- **Empty blocks.** `contribution-list-empty.tsx` ("No contributions this week"),
  `contribution-list-empty-gate.tsx` (Add, no-Goal block, or no action), `contribution-no-goal.tsx`,
  `components/ui/state-block.tsx`; model `features/goals/components/goal-list-filtered-empty.tsx`.
- **Messages.** `features/i18n/messages/{en,uk}.json` → `contributions.list` has no filter keys;
  `formatCalendarDate` for dates.
- **Dependency (US-04-05-api spec).** `GET /api/v1/contributions?from&to&projectId&goalId&limit&cursor`.
  Malformed → `400 validation_failed` (`calendar_date`, `is_uuid`, `invalid_cursor`,
  `whitelist_validation`); `from > to` → `date_range_order` under both; unknown, foreign or
  mismatched IDs → `200` empty page; a future date is accepted; never `403`.
- **Vectors.** `dateRangeVectors` (`packages/shared/src/validation-vectors/date-range.ts`,
  `{ from, to }` pairs incl. `null`) from `@archipelago/shared/validation-vectors`; format cases
  are `deadlineVectors`.

## Answered by the repository

- **R1** Read and key: TanStack `useInfiniteQuery` via `usePagedList`, key
  `['contributions','list', <schema-parsed filters>]`, cursor not in the URL, a filter change starts
  at page 1 (ADR-019, ADR-013, pattern 04, CON-AC-39).
- **R2** A change is `router.push(href, { scroll: false })` in `startTransition`: one history
  entry each, so Back/Forward step through filters, no full reload (pattern 04, CON-AC-37, CF-03).
- **R3** A malformed value (`from=2026-02-30`, `projectId=abc`, a repeated key) is dropped by the
  schema's `.catch(undefined)` and never sent; UUIDs are lower-cased (pattern 04, D-04-25, ADR-005).
- **R4** `from` alone or `to` alone is valid; with only `to`, From shows its placeholder (D-04-04,
  mockup Only To).
- **R5** A reversed URL pair: no request, both fields marked with the message, a block instead of
  rows; the check iterates `dateRangeVectors` (D-04-02, ADR-004).
- **R6** A From picked after To: not applied, both fields marked, message under them
  (`role="alert"`; fields `aria-invalid`, described by it), URL and rows unchanged; a valid pick in
  either field removes it and navigates (D-04-02, mockup Range error).
- **R7** No date in the URL: From and To show the api's `weekStart` and `weekEnd` (D-04-08,
  ADR-014 → Web, README Range and total).
- **R8** DatePickers: `max` and `today` = the api's today, not `clearable` (README Filters,
  D-04-16, pattern 10a).
- **R9** Options: "All projects" + every Project; "All goals" + the selected Project's Goals or
  every Goal (`view: 'all'`); archived ones marked; API order, never re-sorted; read on the server
  in a gate (README Filters, ADR-018, ADR-019 amendment).
- **R10** A `goalId` of another Project, or an unknown or foreign ID, is an empty page, not an
  error (D-04-06, ADR-011, US-04-05-api AC-5). How the bar shows it is Q3.
- **R11** Empty: no filter param → "No contributions this week" with Add (as built); any filter
  param → "No contributions match these filters" / "Немає внесків за цими фільтрами", "Change or
  clear the filters to see more contributions." / "Змініть або скиньте фільтри, щоб побачити більше
  внесків.", with Clear filters; Add stays in the header (README Empty states, mockup).
- **R12** Clear filters: shown when the URL has a filter param; a `Link` to `/contributions` with
  `scroll={false}`; then the focus goes to From; the same from the empty block; Back moves no
  focus (CON-AC-38, D-04-15, pattern 04).
- **R13** During a change the rows stay dimmed (`aria-busy`); a placeholder with no row shows
  skeleton rows, never Empty (pattern 04, D-04-19).
- **R14** Copy (mockup `contributions.js`): visible labels From/Від, To/До, Project/Проєкт,
  Goal/Ціль; "All projects"/"Усі проєкти", "All goals"/"Усі цілі"; "(archived)" → "(архівний)"
  for a Project, "(архівна)" for a Goal; "Clear filters"/"Скинути фільтри"; "From can't be later
  than To." / "«Від» не може бути пізніше за «До».".
- **R15** 320 px: every filter full width below `sm` (2-column grid, `col-span-2`, `sm:flex`); To's
  calendar opens at its right edge (README Filters, Mobile; mockup Date calendar).
- **R16** After a Select or date change the focus stays on that control, as on the Goals List; the
  DatePicker returns it to its field (pattern 04, README Dates).
- **R17** Out of scope: the range/total line (US-04-06-web), Saved outside the list (US-04-19-web).
- **R18** Loading and Error as built; the filters stay usable while rows load (CON-AC-42, mockup
  Loading).

## Questions for the human

### Q1 [navigation] — blocking

- **Question:** With no date in the URL, From and To show the current week (R7). When the user
  picks one date, does the URL get only that date (`?from=2026-11-10`; To then falls back to its
  placeholder, "up to today"), or both shown dates (`?from=2026-11-10&to=<week Sunday>`)?
- **Why it matters:** The answer changes what the fields show after the first change, when the
  range error can occur (a From after the shown Sunday), the URL tests, and the AC-1 wording.
- **Recommended:** Write both shown dates. The fields keep what the user saw, and the range check
  compares with the visible counterpart. A filter date has no Clear, so a URL with one date then
  comes only from a link (Goal Details, D-04-04).

### Q2 [states] — blocking

- **Question:** A rejected pick (From after To) is shown in its field while the URL keeps the
  last valid range. Pattern 04 forbids copying filters into `useState`. May the bar hold the
  rejected pick as local draft state (not a filter)? What clears it: a valid pick in either field,
  Clear filters, a change of Project or Goal, Back/Forward?
- **Why it matters:** Pattern 04 is binding. The spec must name the state and every event that
  drops it, or review will flag it.
- **Recommended:** Yes. A local draft of the one rejected date, keyed to the current URL, is
  dropped by any navigation (a new URL, including Back/Forward and Clear) and by a valid pick. A
  change of Project or Goal navigates with the last valid range, so it drops the error.

### Q3 [states] — blocking

- **Question:** How does the bar show a URL `goalId` or `projectId` that has no option? Three
  cases: a Goal of another Project, an unknown or foreign ID, a Goal hidden by the Project
  filter. Does choosing a Project in the bar drop a `goalId` that is not of that Project?
- **Why it matters:** D-04-06 only says the api answers an empty page. The Goal Select lists only
  the selected Project's Goals, so a showing "All goals" would misstate the filter. The Goals
  List precedent (`normalizeGoalFilters`) drops an unknown `projectId`, which would contradict
  story AC-5.
- **Recommended:**
  - Keep every UUID-valid value in the URL and the key, and forward it (plain AND, empty result,
    filtered empty block with Clear filters; AC-5).
  - The Goal Select also lists the URL's Goal when it exists in another Project.
  - A value with no matching option shows the Select's placeholder "Unknown project" / "Unknown
    goal" rather than "All …" (new en/uk keys).
  - Choosing a Project in the bar removes a `goalId` that is not of that Project in the same
    navigation, so the bar never builds the mismatch itself.

### Q4 [design] — non-blocking

- **Question:** By default To shows the current week's Sunday, which is after today (`max`) on
  every day but Sunday (mockup: To "Nov 29" with today Nov 28). The shared `DatePicker` handles
  only a value before `min`. May this story extend the shared component symmetrically? A value
  after `max` stays shown and dimmed, cannot be chosen, and the calendar opens on `max`'s month.
- **Why it matters:** It touches `components/ui/date-picker` and `hooks/use-date-picker`, which
  are shared with the Goal forms (their tests). Without the change, To opens on a month it cannot
  leave correctly.
- **Recommended:** Yes, extend it symmetrically to `min`, with its spec cases. A URL `to` after
  today (accepted by the api) shows the same way.

### Q5 [copy] — non-blocking

- **Question:** For a URL opened with From later than To, the mockup draws the block "Choose a
  valid date range" with no text, no action and no Ukrainian. What are the en/uk title and text,
  and does it offer Clear filters?
- **Why it matters:** Strings in `en` + `uk` (BR-032) and the block's action are spec content.
- **Recommended:**
  - Title "Choose a valid date range" / "Виберіть правильний діапазон дат".
  - Text "Change one of the dates, or clear the filters." / "Змініть одну з дат або скиньте
    фільтри.".
  - Action: Clear filters, with the focus rule of R12.

### Q6 [states] — non-blocking

- **Question:** With a filter in the URL, no rows, and no Goal that can receive a Contribution:
  does the page show "No contributions match these filters" (with Clear filters) or the no-Goal
  block?
- **Why it matters:** The empty gate today picks between "this week" and no-Goal. The spec needs
  one order.
- **Recommended:** With any filter param, the filtered block (the rows may exist outside the
  filters). The no-Goal block only for the default range, as built.

### Q7 [bff] — non-blocking

- **Question:** What does the BFF `GET` do with a hand-made malformed or reversed query?
- **Why it matters:** The BFF is a server boundary (AGENTS.md §5). Today it ignores every key but
  `cursor`, so it needs a rule.
- **Recommended:** Parse with the page's Zod schema (malformed value dropped, as the page does).
  A reversed pair answers `400 validation_failed` with `date_range_order` under `from` and `to`
  without calling NestJS, as `parseListCursor` refuses a bad cursor. A NestJS `400` maps to the
  failed outcome.

## Needs an ADR

None. ADR-021 (browser checks) is `Proposed`, not binding. The 320 px and keyboard rows stay
manual checks per `stage-contract.md` → Manual checks.

## Drift

- `docs/design/README.md` EPIC-04 → Filters: "Open for the story: a Goal that is not of the
  selected Project". D-04-06 has decided it (an empty result). The display is Q3.
- `story.md` UI line cites "design README → EPIC-04 → Filters" for the superseded "Last 7 days".
  That sentence is in epic §5 (quoted), not in the README bullet. No effect.
- BRD D15 (Q16) says the current week is in the "profile timezone". BR-018 (D22), BR-013 v1.7,
  epic §5 and D-04-14 say the week's own fixed timezone. The higher, newer wording wins, and the
  api decides the week anyway (ADR-014), so D15 is not quoted.
- Story AC-1 "no day after today" vs the default To = the week's Sunday (after today): Q4.

## Mockups (web)

- `docs/design/mockups/epic-04-contributions/01-contributions-list.html`:
  - Default: From and To show the current week with no URL dates.
  - Filtered: dates + Project, Clear filters.
  - Date calendar: From open; To opens at its right edge.
  - Only To · from Goal Details: From placeholder, `goalId` + `to`.
  - Range error: From Nov 25 vs To Nov 20, both marked, message under them.
  - Empty · filtered: "No contributions match these filters" + Clear filters.
  - Loading: filters stay usable.
  - The render code for the bar and its copy is `contributions.js` (`labelled`, `date`,
    `filters`).
- `docs/design/mockups/foundations/index.html` → Date picker (today ring, dimmed days, keys).
