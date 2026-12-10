---
artifact_type: specification
story: US-04-09-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-10T09:02:58Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-04/US-04-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-09-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-09-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-10T09:01:04Z, from: HUMAN_SPEC_APPROVAL, comment: 'виправити F1–F7' }
---

# US-04-09-web — Filter the Contributions List through the URL

## Summary

The `/contributions` list gets its filter bar: From, To, Project and Goal. The URL is the only
filter state; it is parsed by one Zod schema into the TanStack key and forwarded by the BFF `GET`
to `GET /api/v1/contributions` (US-04-05-api). A reversed range is never applied or sent; Clear
filters returns to the current week; an empty filtered list says so.

## Acceptance criteria

Sub-IDs (AC-6a…) are one test row each; scope is the story's AC-1…AC-5 plus C1–C7.

- **AC-1** Given the bar (From, To, Project, Goal), when I choose a value, then the URL gets
  `from`, `to`, `projectId` or `goalId` through one `router.push` (one history entry, no full
  reload), the other parameters are kept (except AC-7d), the bar root has `aria-busy` until the
  push commits, then the rows of the new filters replace the old ones (old rows dimmed with
  `aria-busy` meanwhile), and the focus stays on the used control. Project lists "All projects" +
  every Project; Goal lists "All goals" + the selected Project's Goals, or every Goal; archived
  ones carry "(archived)"; API order. _(CON-AC-35, CON-AC-36, CF-03, ADR-019, R9, R13, R16)_
- **AC-2** Given a URL with neither `from` nor `to`, then From and To show the api's `weekStart`
  and `weekEnd`; picking either date navigates with **both** shown dates (C1). With only one date in
  the URL the other field shows its placeholder; a pick in the present field keeps it absent, a
  pick in the absent field adds it (D-04-04, R4). Both DatePickers have `max` = the api's today
  and no Clear; a shown value after today (default To, a URL `to`) stays shown and dimmed and
  cannot be chosen (C4). _(D-04-04, D-04-08, D-04-16, ADR-014, ADR-017, C1, C4)_
- **AC-3** Given a pick that makes From later than To — compared with the value the other field
  shows for the current URL (its URL date, or the default week bound of AC-2; a draft never takes
  part) — then the picked date is shown as a local draft, both fields get `aria-invalid` and
  `aria-describedby` to one `role="alert"` message "From can't be later than To.", and the URL,
  rows and query stay unchanged (no request). The draft is dropped by a valid pick in either field
  (which navigates with the picked date and the other field's shown value) and by any change of
  the URL search (Back, Forward, Clear, Project or Goal), also on a later return to the same URL
  (C2). The order check passes every `dateRangeVectors` case. _(D-04-02, ADR-004, C2)_
- **AC-4** Given a URL opened with `from` later than `to`, then both fields show the URL dates
  marked with the message, no request is sent, and the block "Choose a valid date range" with
  Clear filters replaces the rows (C5). _(D-04-02, C5)_
- **AC-5** Given Refresh, Back or Forward, then the bar and the rows of that URL return; the query
  key is `['contributions','list', <schema-parsed filters>]` (no filter → `{}`, never the shown
  week; IDs lower-cased, ADR-005), and the cursor is never in the URL. _(CON-AC-37, CON-AC-39, ADR-013)_
- **AC-6** Clear filters _(CON-AC-38, CON-AC-42, D-03-48, D-04-15, R11, R12, C5, C6)_:
  - **AC-6a** Given a parsed filter, then Clear filters is shown in the bar; activating it (or the
    one in an empty block) opens `/<locale>/contributions` without scrolling and moves the focus
    to From; Back moves no focus.
  - **AC-6b** Given a parsed filter and no row, then "No contributions match these filters" with
    Clear filters is shown, also when no Goal can receive a Contribution (C6); with no filter the
    built blocks stay.
  - **AC-6c** Given today unreadable, then no bar is rendered and the list is unaffected; Clear in
    the filtered or the invalid-range block moves the focus to the page title (D-04-15 fallback).
- **AC-7** IDs and malformed values _(D-04-06, D-04-25, epic §5, NFR-006, C3, C7)_:
  - **AC-7a** A UUID-valid `projectId`/`goalId` with no option or of another Project stays in the
    URL and the key and is sent (empty page → AC-6b).
  - **AC-7b** The Goal Select also lists a URL Goal of another Project, by its name (C3.2).
  - **AC-7c** A value with no option shows "Unknown project" / "Unknown goal", never "All …" (C3.3).
  - **AC-7d** Choosing a Project drops, in the same navigation, a `goalId` that is not of it (C3.4).
  - **AC-7e** On the page a malformed value (not a calendar date, not a UUID, a repeated key) is no
    filter: not in the bar, the key or the request.
  - **AC-7f** The BFF `GET /api/contributions` drops the same malformed values and answers a
    reversed pair `400 validation_failed` with `date_range_order` under `from` and `to`, without
    calling NestJS (C7).
  - **AC-7g** (manual) At 320 px every filter is full width, no horizontal page scroll.

## Out of scope

- The range/total line (US-04-06-web), "Saved outside the list" (US-04-19-web), Edit, Delete,
  Restore (R17); any api change (clarification → Out of scope).
- Sources met as built, not changed: FR-023 columns, order, 25 rows; BR-018 (the api decides the
  week); FR-049 (no toast here: the range error is a field message); NFR-005 Dialogs/Tables
  (table and dialog unchanged); NFR-007 (error uses `destructive`, never orange); ADR-011,
  ADR-018, ADR-020 (dates via `formatCalendarDate`). NFR-005 Browsers and the visible focus ring:
  the epic's keyboard pass (pattern 12) plus the manual checks below.

## Design — web

### Route

- `/<locale>/contributions`, `(protected)/contributions/(list)/`. `page.tsx`:
  `<Suspense fallback={<ContributionFilterFallback />}><ContributionFilterGate locale /></Suspense>`;
  it never reads `searchParams` (pattern 6).
- `layout.tsx` keeps its structure. It gets no `searchParams` and does not re-render on a query
  change (`03-api-reference/03-file-conventions/layout.md` → Query params), so the client list
  chooses its blocks.
- Client URL reads: `useSearchParams` inside `<Suspense>`
  (`03-api-reference/04-functions/use-search-params.md` → Prerendering) →
  `searchParamsRecord` → the schema.
- A change: `router.push(href, { scroll: false })` (`03-api-reference/04-functions/use-router.md`
  → Disabling scroll to top) inside `useTransition` (ADR-019, pattern 06 → Transitions). Its
  `isPending` sets `aria-busy` on the bar root from the pick until the push commits; controls
  stay enabled (R18). The bar (page) and the list (layout) are separate components, so the rows
  are dimmed by `isDimmed` (placeholder data, pattern 04) once the URL commits. The slot gate's
  re-read on each push is accepted, as on the Goals List. Clear: `Link` with `scroll={false}`
  (`03-api-reference/02-components/link.md`).

### Components (`features/contributions/`, file roles §8)

- `schemas/contribution-filters-schema.ts` — `contributionFiltersSchema`: `from`, `to` (string +
  `isCalendarDate`), `projectId`, `goalId` (`z.uuid()`, lower-cased), each
  `.optional().catch(undefined)`; no order refine.
- `utils/is-date-range-ordered.ts` — `isDateRangeOrdered({ from?, to? })`: true when either is
  absent, else `from <= to`; its spec iterates `dateRangeVectors` (`null` → absent).
- `utils/contribution-filters.ts` — pure: `contributionListHref(locale, filters)`,
  `hasContributionFilters`, the shown dates (AC-2), the next filters of a date pick (AC-2/3) and
  of a Project choice (AC-7d).
- `utils/to-filter-options.ts` — Project and Goal options with suffixes; Goal list per C3.2.
- `utils/contribution-list-query.ts` — `contributionListQueryKey(filters)`,
  `contributionListQueryOptions(filters, redirectIfEnded)` with
  `enabled: isDateRangeOrdered(filters)`.
- `requests/get-contribution-list-page.ts` — `(filters, cursor, redirectIfEnded)`; sends only
  present filters and `cursor`.
- `hooks/use-contribution-filters.ts` — URL filters, shown dates, the draft, options, handlers,
  `isPending`, `clearHref`, `rootRef` (`useFilterFocus`).
- `hooks/use-contribution-list.ts` — parses the URL; returns `filters`, `hasFilters`,
  `isRangeInvalid`; `focusKey: JSON.stringify(filters)`.
- `components/contribution-filter-gate.tsx` (server) — today and week, every Project, every Goal;
  `ContributionFilterBar`, or with today unreadable `ContributionClearFocus` (AC-6c).
- `components/contribution-clear-focus.tsx` — client, renders nothing; `usePageTitleFocus(href)`
  with the cleared `href` (D-04-15 fallback).
- `components/contribution-filter-grid.tsx` — UI only, the one home of the bar layout (pattern 9):
  the grid set and the four sized cells (Design), slots `from`, `to`, `project`, `goal`, optional
  `clear`.
- `components/contribution-filter-bar.tsx` — UI only: `ContributionFilterGrid` with four labelled
  controls and Clear; the message under it.
- `components/contribution-filter-fallback.tsx` — `ContributionFilterGrid` with a `.skeleton` in
  each cell.
- `components/contribution-list-filtered-empty.tsx` — `StateBlock` (`SearchX`,
  `bg-muted text-muted-foreground`) + Clear filters `outline`.
- `components/contribution-list-invalid-range.tsx` — `StateBlock` (C5 copy, `CalendarX`, same
  tone) + Clear filters `outline`.
- `components/contribution-list.tsx` — `isRangeInvalid` → invalid block (before `view`); `none`
  → filtered block if `hasFilters`, else `empty`; `isDimmed` → table `busy`.
- `types.ts` `ContributionFilters = z.infer<…>`; `index.ts` + gate, fallback; `server.ts` + schema,
  `isDateRangeOrdered`.

The draft (C2) is `useState` of `{ search, field, value }`. It counts only while `search` is the
current search, and the hook clears it during render when the search changes (no effect), so a
return to the same URL never revives it. No filter is copied into state.

Shared code (Goals List and Goal forms keep their behavior and specs):

- `src/lib/utils/pending-filter-focus.ts` — moved from `goals/utils/pending-goal-filter-focus.ts`:
  `markFilterFocus({ control, href })`, `takeFilterFocus(href)`; `control` is a `data-filter` value
  (D-04-15).
- `src/hooks/use-filter-focus.ts` — the effect of `use-goal-filters`: takes the mark for `href`,
  focuses that control in `rootRef`; Goals keeps the selected pill for `view`.
- `components/ui/clear-filters-link.tsx` — from `GoalClearFiltersLink`, with `focusControl`
  (Goals `status`, Contributions `from`).
- `src/hooks/use-page-title-focus.ts` — `goals/hooks/use-no-goals-yet-focus.ts` made generic:
  takes the mark for `href`, then `focusPageTitle()`; Goals' "No goals yet" uses it unchanged.
- `components/ui/date-picker.tsx`, `hooks/use-date-picker.ts` — C4 mirrors `min`: a value after
  `max` stays shown, dimmed, not choosable; opens on `max`'s month, focus on `max`; Next and the
  Selects reach forward to the value's month, no further. New `align?: 'start' | 'end'` (default
  `start`, R15).
- `components/ui/select.tsx` — a non-empty `value` with no option shows `placeholder`, muted
  (C3.3); `''` unchanged. Side effect: the Goal and Contribution forms, which pass a placeholder,
  show it instead of a blank trigger if their value ever leaves the options.
- `features/goals/index.ts` — exports `requireAllProjects` and `requireTodayWeek(locale)` →
  `{ today, weekStart, weekEnd } | null`, on `requireToday`'s cached `getToday` (one call per
  render).

### Form (filter controls, no submit)

- From: `DatePicker` with `id`, `data-filter="from"`, `today` = `max` = api today, not
  `clearable`. To: the same, `data-filter="to"`, `align="end"`.
- Project: `Select`, `data-filter="projectId"`, `''` = All projects, `placeholder` = Unknown
  project. Goal: `data-filter="goalId"`, `''` = All goals, `placeholder` = Unknown goal.
- Mirrors the api (US-04-05-api Request DTO): ASCII `YYYY-MM-DD` (`isCalendarDate`, cases of
  `deadlineVectors`); order = `IsDateRangeOrdered` (`dateRangeVectors`). UUID: `z.uuid()` mirrors
  `@IsUUID()`; `validation-vectors` has no UUID set, as on the Goals List, and the web only drops
  the value (D-04-25), so there is no api gap.
- Search fields (over 8 options) use the default `fields.selectSearch`.

### UI states

- Bar loading: `ContributionFilterFallback`. List loading: skeleton rows as built, bar usable
  (R18); a placeholder with no row is `loading` (D-04-19). Change pending: AC-1.
- Error: list Error with Try again as built (CON-AC-42).
- Empty: AC-6b. Draft: AC-3. Reversed URL: AC-4. Today unreadable: AC-6c (as
  `ContributionAddAction` on a failed read).
- Projects or Goals unreadable: that Select has only "All …" (as the Goals List).
- `session_*` on a gate read: `redirectIfSessionEnded` through the `require*` helpers.

### Design

- Mockup `01-contributions-list.html` states Filtered, Only To, Range error, Date calendar, Empty ·
  filtered, Loading; copy and classes from `contributions.js` `listPage`.
- `ContributionFilterGrid`: `grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-end`; each cell
  `flex flex-col gap-1 col-span-2` + `sm:w-44` (From, To), `sm:w-52` (Project), `sm:w-56` (Goal);
  Clear cell `col-span-2`. Bar: visible `Label` `text-xs text-muted-foreground`, `htmlFor` the
  control, `id={fieldLabelId(id)}`; Clear `ghost` `px-3 text-muted-foreground` with `X`; message
  `text-sm text-destructive` under the grid.
- README EPIC-04 Filters and Range and total applied; "Last 7 days" superseded (epic §5). No shell
  change, no new token or class.

### Strings (`en` / `uk`, BR-032)

Under `contributions.list.filters`:

- `from` From / Від; `to` To / До; `project` Project / Проєкт; `goal` Goal / Ціль
- `allProjects` All projects / Усі проєкти; `allGoals` All goals / Усі цілі
- `projectArchived` (archived) / (архівний); `goalArchived` (archived) / (архівна)
- `unknownProject` Unknown project / Невідомий проєкт; `unknownGoal` Unknown goal / Невідома ціль
- `clear` Clear filters / Скинути фільтри

Others:

- `errors.date_range_order` From can't be later than To. / «Від» не може бути пізніше за «До».
- `contributions.list.emptyFiltered.title` No contributions match these filters / Немає внесків за
  цими фільтрами; `.text` Change or clear the filters to see more contributions. / Змініть або
  скиньте фільтри, щоб побачити більше внесків.
- `contributions.list.invalidRange.title` Choose a valid date range / Виберіть правильний діапазон
  дат; `.text` Change one of the dates, or clear the filters. / Змініть одну з дат або скиньте
  фільтри.

An option label is the name, a space and its suffix; names are never translated.

### BFF and data

- `GET /api/contributions`: one `searchParamsRecord(request.nextUrl.searchParams)` feeds
  `parseListCursor` (as now) and `contributionFiltersSchema` (via `contributions/server.ts`), so a
  repeated key parses as on the page (pattern 04); `!isDateRangeOrdered` → `400 { code:
'validation_failed', fieldErrors: { from: ['date_range_order'], to: ['date_range_order'] } }`
  with no NestJS call; other keys ignored; `Cache-Control: no-store` on success.
- `lib/api/list-contributions.ts`: `listContributionPage({ cursor?, from?, to?, projectId?,
goalId? })`, `limit=25`, only present keys sent; `apiFailure` fields `cursor`, `from`, `to`,
  `projectId`, `goalId`.
- NestJS `400`, `5xx`, timeout → `bffErrorResponse` → outcome `failed` → list Error (C7).
  `session_*` → `401 { code }` → `/api/session/clear` (pattern 07), unchanged. No session or
  cookie effect.
- Filter gate: `requireTodayWeek`, `requireAllProjects`, `requireGoals(locale, { view: 'all' })`
  together, React-cached per render.

### Accessibility

- Tab order From, To, Project, Goal, Clear (DOM = visual); visible labels; shared DatePicker and
  Select keys (10a, 9a).
- Range error (AC-3): border plus text, never color alone (NFR-005).
- 320 px: one column below `sm`; To's calendar at its right edge (R15).
- Manual checks (made at `HUMAN_ACCEPTANCE`): every state at 320 px without horizontal scroll
  (AC-7g); keyboard pass over the bar, both calendars, Clear and the blocks in Chrome, Safari,
  Firefox.

## Open points

- Planner: the names and split of the pure helpers in `utils/contribution-filters.ts`; how
  `useFilterFocus` keeps the Goals pill target; Goals specs move with the moved files.
- `CalendarX` for the C5 block is not drawn in the mockup (title-only there); the tone follows the
  filtered block.

## Feedback addressed

- F1 (Route, AC-1): `useTransition` (ADR-019); `isPending` → `aria-busy` on the bar root until commit; gate re-read accepted.
- F2 (Components, Design): `contribution-filter-grid.tsx` is the one home of the grid set.
- F3: sub-ACs AC-6a–c, AC-7a–g (BFF `GET` = AC-7f); scope unchanged.
- F4 (AC-3): the compared value is what the other field shows for the current URL.
- F5: today unreadable is AC-6c.
- F6 (Form): `z.uuid()` ↔ `@IsUUID()`, no UUID set, no api gap.
- F7 (BFF and data): one `searchParamsRecord` feeds cursor and filter parsing.
