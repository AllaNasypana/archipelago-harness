---
artifact_type: implementation_plan
story: US-04-09-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T09:30:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-09-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-09-web/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-09-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-05-api/spec.md, version: 1 }
---

# US-04-09-web — Plan

## Approach

One Zod schema (`contributionFiltersSchema`) parses the URL in the list hook, the bar and the BFF
`GET`; its output is the TanStack key, the request and the bar state, so no filter is copied into
state. The bar is a client component in the empty `page.tsx` slot, fed by a server gate (today and
week, Projects, Goals). A change is one `router.push` in `useTransition`. The only local state is
the rejected-date draft (C2). The Clear-filters focus code of the Goals List moves to shared homes
(D-04-15). `DatePicker` and `Select` get the extensions the spec names (C4, C3.3, `align`).

## Changes

Paths under `apps/web/src/`; `F/` = `features/contributions/`.

1. **`lib/utils/pending-filter-focus.ts`** (create, replaces `features/goals/utils/pending-goal-filter-focus.ts`):
   `markFilterFocus(target: { control: string; href: string }): void`,
   `takeFilterFocus(href: string): string | null`. Spec moves with it. AC-6a
2. **`hooks/use-filter-focus.ts`** (create): `useFilterFocus(href): RefObject<HTMLDivElement | null>`;
   effect on `[href]` takes the mark and focuses `[data-filter=X][aria-current]` in the root, else
   `[data-filter=X]` (keeps the Goals pill target). AC-1, AC-6a
3. **`hooks/use-page-title-focus.ts`** (create, replaces `goals/hooks/use-no-goals-yet-focus.ts`):
   `usePageTitleFocus(href: string, key?: string): void`; `useEffect` on `[href, key]`: if
   `takeFilterFocus(href)` then `focusPageTitle()`. Goals passes no key. AC-6c
4. **`components/ui/clear-filters-link.tsx`** (create, replaces `goals/components/goal-clear-filters-link.tsx`):
   `ClearFiltersLink({ href, variant, className?, focusControl, children })`; `ButtonLink`
   `scroll={false}`, marks focus on an unmodified click. Spec moves. AC-6a
5. **Goals importers** (modify: `use-goal-filters.ts`, `goal-filter-bar.tsx`,
   `goal-list-filtered-empty.tsx`, `goal-list-empty-focus.tsx`, others): use #1–#4
   (`focusControl="status"`); no visible change. AC-6a
6. **`components/ui/select.tsx`** (modify): a non-empty `value` with no option shows `placeholder`
   muted; `''` unchanged. AC-7c
7. **`hooks/use-date-picker.ts`, `components/ui/date-picker.tsx`, `date-picker-calendar.tsx`**
   (modify): a value after `max` mirrors the `min` case (stays shown, dimmed, not choosable; opens
   on `max`'s month, focus on `max`; month reach stops at the value's month). New prop
   `align?: 'start' | 'end'` (default `start`). AC-2
8. **`features/goals/utils/require-today.ts`, `index.ts`** (modify):
   `requireTodayWeek(locale): Promise<{ today; weekStart; weekEnd } | null>` on the cached
   `readToday`; `index.ts` exports it and `requireAllProjects`. AC-2
9. **`F/schemas/contribution-filters-schema.ts`** (create): `contributionFiltersSchema`: `from`,
   `to` (`isCalendarDate`), `projectId`, `goalId` (`z.uuid()`, lower-cased),
   each `.optional().catch(undefined)`; absent keys stay absent; no order refine. AC-5, AC-7e
10. **`F/types.ts`** (modify): `ContributionFilters` (infer), `ContributionFilterControl`,
    `ContributionFilterWeek`; `UseContributionList` gains
    `filters`, `hasFilters`, `isRangeInvalid`.
11. **`F/utils/is-date-range-ordered.ts`** (create): `isDateRangeOrdered({ from?, to? }): boolean`,
    true when either is absent, else `from <= to`. AC-3, AC-4
12. **`F/utils/contribution-filters.ts`** (create, pure):
    `contributionListHref(locale, filters): string` (built from parsed filters, so a malformed
    param leaves on the next change, F9); `hasContributionFilters(filters)`;
    `shownDates(filters, week): { from; to }` (URL date, else `weekStart`/`weekEnd`; `''` for the
    absent counterpart when the other is in the URL); `filtersAfterDatePick(filters, week, field,
value): { ok: true; filters } | { ok: false }` (C1 both shown dates; a lone date keeps the
    other absent; order checked against the counterpart's shown value, F4);
    `filtersAfterProjectChoice(filters, projectId, goalIdsOfProject): ContributionFilters` (`''`
    keeps `goalId` (F8a); a Project keeps only its own Goal; no option → dropped (F8b)). AC-1–AC-4, AC-7d
13. **`F/utils/to-filter-options.ts`** (create): `toProjectOptions(projects, text)`,
    `toGoalOptions(goals, filters, text)` ("All …" first, `(archived)` suffix, Goals of the selected
    Project or every Goal, plus the URL Goal of another Project (C3.2), API order),
    `toGoalIdsOfProject(goals, projectId)`, `isKnownOption(options, value)`. AC-1, AC-7b, AC-7c
14. **`F/utils/contribution-list-query.ts`** (modify): `contributionListQueryKey(filters)`;
    `contributionListQueryOptions(filters, redirectIfEnded)` with
    `enabled: isDateRangeOrdered(filters)`. AC-3, AC-5
15. **`F/requests/get-contribution-list-page.ts`** (modify):
    `(filters, cursor, redirectIfEnded)`; sends present filters and cursor only. AC-1, AC-5
16. **`F/hooks/use-contribution-filters.ts`** (create): `useContributionFilters({ week, options })`:
    parses `searchParamsRecord(useSearchParams())`; `useTransition` `isPending`;
    `rootRef = useFilterFocus(href)`; draft `useState<{ search, field, value } | null>` valid only
    for the current search and reset in render on a search change; shown dates (draft wins for
    its field); `rangeError` (draft, or a reversed URL); `handleDatePick(field, value)`,
    `handleSelect('projectId' | 'goalId', value)` → `router.push(href, { scroll: false })` in
    `startTransition` (Selects also `markFilterFocus`); `clearHref`; option arrays. AC-1–AC-4,
    AC-7b–d
17. **`F/hooks/use-contribution-list.ts`** (modify): parse the URL with the schema, pass `filters`
    to #14, `focusKey: JSON.stringify(filters)`; return `filters`, `hasFilters`,
    `isRangeInvalid`. AC-3–AC-6
18. **`F/components/contribution-filter-grid.tsx`** (create): UI only, the one home of the grid set
    and four sized cells (spec → Design); slots `from`, `to`, `project`, `goal`, optional `clear`.
    AC-7g
19. **`F/components/contribution-clear-focus.tsx`** (create): client, renders `null`;
    `usePageTitleFocus(contributionListHref(locale, {}), search)`. AC-6c
20. **`F/components/contribution-filter-bar.tsx`** (create): UI only; `Label` + `DatePicker`
    (From, To: `max`/`today` = api today, not `clearable`, To `align="end"`, `data-filter`,
    `aria-invalid`, `aria-describedby`), Project and Goal `Select` (`placeholder` = Unknown …),
    `ClearFiltersLink focusControl="from"` when `hasFilters`, the `role="alert"` message,
    `aria-busy` while pending. AC-1–AC-4, AC-6a
21. **`F/components/contribution-filter-fallback.tsx`** (create): the grid with a `.skeleton h-10`
    per cell. AC-1
22. **`F/components/contribution-filter-gate.tsx`** (create, server):
    `ContributionFilterGate({ locale })`; reads `requireTodayWeek`, `requireAllProjects`,
    `requireGoals(locale, { view: 'all' })` together; today `null` → `ContributionClearFocus`;
    else the bar with `projects ?? []`, `goals ?? []`. AC-1, AC-2, AC-6c
23. **`F/components/contribution-list-filtered-empty.tsx`** (create): `StateBlock` (`SearchX`,
    `bg-muted text-muted-foreground`) + `ClearFiltersLink outline`. AC-6b
24. **`F/components/contribution-list-invalid-range.tsx`** (create): same with `CalendarX` and the
    `invalidRange` copy. AC-4
25. **`F/components/contribution-list.tsx`** (modify): `isRangeInvalid` → invalid block before
    `view`; `none` → filtered block if `hasFilters`, else `empty`; `isDimmed` → table `busy`
    (verify it is passed). AC-3–AC-6
26. **`F/index.ts`, `F/server.ts`** (modify): `index.ts` + `ContributionFilterGate`,
    `ContributionFilterFallback`; `server.ts` + `contributionFiltersSchema`, `isDateRangeOrdered`.
    AC-7f
27. **`app/[locale]/(protected)/contributions/(list)/page.tsx`** (modify): `<Suspense
fallback={<ContributionFilterFallback />}><ContributionFilterGate locale /></Suspense>`; no
    `searchParams`. AC-1
28. **`lib/api/list-contributions.ts`** (modify):
    `listContributionPage({ cursor?, from?, to?, projectId?, goalId? })`, `limit=25`, present keys
    only; `apiFailure` `fields` = `cursor`, `from`, `to`, `projectId`, `goalId`. AC-7f
29. **`app/api/contributions/route.ts`** (modify): one `searchParamsRecord` feeds `parseListCursor`
    and the schema; a reversed pair → `400 validation_failed` with `date_range_order` under `from`
    and `to`, no NestJS call; filters go to #28; doc comment updated. AC-7e, AC-7f
30. **`features/i18n/messages/en.json`, `uk.json`** (modify): the keys of spec → Strings
    (`contributions.list.filters.*`, `emptyFiltered`, `invalidRange`, `errors.date_range_order`).

## Impact

- Goals List: imports only (#1–#5); its moved specs keep every expectation.
- Goal forms and the Add dialog use `DatePicker` and `Select`: values inside the bounds behave as
  before; their specs are run to confirm.
- Key `['contributions','list',{}]` stays for no filter, so the Add dialog's prefix invalidation
  still matches.
- F9: "other parameters are kept" means the other parsed filters.
- F10: with the options read failed and a valid ID in the URL the Select shows "Unknown project" /
  "Unknown goal"; accepted, no new string, one component test.
- F11: today unreadable → no bar (the blocks keep their Clear); accepted, as for the Add action.

## Patterns

- §01: no `useMemo`/`useCallback`; the draft reset is a render-time update, no effect (#16).
- §04: one schema with `.catch`, its output in the key; the draft is a rejected date, not a filter
  copy; `push` in `startTransition`; `parseListCursor` kept; Clear is a `Link` `scroll={false}`
  (#9, #14, #16, #17, #29).
- §06: the gate sits in `<Suspense>` with a fallback; the page reads no `searchParams` (#22, #27).
- §07: reversed pair is a BFF `400` with `fieldErrors`; NestJS errors → `bffErrorResponse` (#28, #29).
- §08: UI-only components with one hook call; helpers in `utils/`; shared moves to `lib/utils`,
  `src/hooks`, `components/ui`; `server.ts` pure; imports through `index.ts` (#1–#4, #12, #22, #26).
- §09: grid and widths live once in `ContributionFilterGrid`; no new class (#18, #20, #21).
- §09a, §13: DOM = visual Tab order; `focusPageTitle()` fallback; one history entry per change;
  Back moves no focus (#1–#4, #16, #20).
- §10, §10a: `en` + `uk` for every string; shared `DatePicker`/`Select`, visible `Label` (#13, #20, #30).
- §11: the GET touches no cookie, no token to the client (#28, #29). §12: Select specs use
  `pointerEventsCheck: 0`; route specs stub `fetch`.

## Migration

None (no Prisma, no `bff` schema, no api change).

## Decisions

- No new library or ADR (lucide `SearchX`/`CalendarX` are installed).
- `requireTodayWeek` lives in `goals` to share the cached `getToday` (spec-review).
- `usePageTitleFocus(href, key?)` uses `useEffect` with deps, not `useMountEffect`: the no-bar
  component stays mounted across pushes and must retake the mark per URL.
- Next.js docs (`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/`):
  `04-functions/use-router.md`, `04-functions/use-search-params.md`, `03-file-conventions/layout.md`
  → Query params, `02-components/link.md`.

## AC → test matrix

Specs sit beside their files. `update` = an existing test whose expectation changes. Vectors:
`dateRangeVectors`, `deadlineVectors` from `@archipelago/shared/validation-vectors`.

- AC-3, AC-4 · unit · `F/utils/is-date-range-ordered.spec.ts`: every `dateRangeVectors` case
  (`null` → absent); equal days; one absent.
- AC-5, AC-7e · unit · `F/schemas/contribution-filters-schema.spec.ts`: empty → no keys; four
  valid; `deadlineVectors` accept/reject (`2026-02-30`, Unicode digits, `2026-1-1`);
  `projectId=abc` dropped; upper-case UUID lower-cased; repeated key dropped; reversed pair still
  parsed.
- AC-1, AC-2, AC-3, AC-7d · unit · `F/utils/contribution-filters.spec.ts`: href order and locale
  prefix; none → bare path; malformed leaves on next change (F9); `shownDates` default / URL / one
  alone; pick with no dates writes both shown (C1); lone date stays lone; From after To rejected
  against a URL date and against the default `weekEnd`; equal accepted; Project choice drops a
  foreign `goalId`, keeps its own, `''` keeps it (F8a), a `goalId` with no option is dropped (F8b).
- AC-1, AC-7b, AC-7c · unit · `F/utils/to-filter-options.spec.ts`: "All …" first; archived suffix;
  selected Project vs every Goal; URL Goal of another Project added once; API order; `isKnownOption`.
- AC-5 · unit · `F/utils/contribution-list-query.spec.ts` **update**: the fixed `{}` key becomes
  `contributionListQueryKey(filters)`: no filter → `{}`, filters and lower-cased IDs in the key, no
  cursor; `enabled` false for a reversed pair; the query function passes filters.
- AC-1, AC-5 · unit · `F/requests/get-contribution-list-page.spec.ts` **update**: new signature;
  no filter and no cursor → no query; filters + cursor → exactly those keys.
- AC-3, AC-5, AC-6b · hook · `F/hooks/use-contribution-list.spec.tsx` **update**: URL-driven setup;
  filter change starts at page 1, rows dimmed; reversed pair → no request, `isRangeInvalid`;
  `hasFilters`.
- AC-1–AC-3, AC-7b–d · hook · `F/hooks/use-contribution-filters.spec.tsx`: a pick pushes once with
  `{ scroll: false }`; `isPending` until commit; From after To → draft, no push; a valid pick drops
  the draft; a search change drops it, also on a return to the same URL (C2); the draft is never
  in the key.
- AC-1–AC-4, AC-6a, AC-7a–c · component · `F/components/contribution-filter-bar.spec.tsx`: labels
  and options; no Clear on the DatePickers; default week dates; value after today dimmed (C4);
  range error: both `aria-invalid`, one `role="alert"`; Clear only with a filter; "Unknown
  project"/"Unknown goal", also with the options read failed (F10); Goal of another Project
  listed; focus stays on a used Select; `aria-busy` while pending.
- AC-4, AC-6a, AC-6b · component · `F/components/contribution-list.spec.tsx` **update**: `none` with
  a filter → "No contributions match these filters" + Clear, also with no Goal able to receive
  (C6); without a filter → the built empty block; reversed URL → "Choose a valid date range" +
  Clear, no rows, no fetch; Clear focuses From; Back moves none.
- AC-4, AC-6b · component · `F/components/contribution-list-filtered-empty.spec.tsx`,
  `contribution-list-invalid-range.spec.tsx`: en/uk copy; Clear href and `scroll={false}`.
- AC-1, AC-2, AC-6c · component · `F/components/contribution-filter-gate.spec.tsx`: reads today,
  Projects, Goals (`view: 'all'`); today unreadable → no bar, `ContributionClearFocus`; Projects
  unreadable → only "All projects"; `session_*` redirects.
- AC-6c · component · `F/components/contribution-clear-focus.spec.tsx`: marked href → title
  focus; unmarked → none; retakes per search change.
- AC-1 · route · `app/[locale]/(protected)/contributions/(list)/page.spec.tsx` **update**: the
  page renders the Suspense gate, no longer `null`; title and unknown locale unchanged.
- AC-7e, AC-7f · route handler · `app/api/contributions/route.spec.ts` **update**: "forwards
  nothing else: from, to, goalId, projectId … ignored" becomes: the four filters forwarded, a
  browser `limit` still ignored; malformed and repeated values dropped; reversed pair → `400`
  `date_range_order` under both, NestJS not called.
- AC-7f · route handler · `app/api/contributions/route.int-spec.ts` **update**: same forwarding
  expectation; reversed pair `400` with a real session row and no `fetch` to NestJS.
- AC-7f · unit · `lib/api/list-contributions.spec.ts` **update**: object argument; only present
  keys with `limit=25`; `fields` include the four filters.
- AC-2 · unit/component · `hooks/use-date-picker.spec.tsx`, `components/ui/date-picker.spec.tsx`:
  value after `max` shown, dimmed, not choosable; opens on `max`'s month, focus on `max`; forward
  reach stops at the value's month; `align="end"`; `min` cases unchanged.
- AC-7c · component · `components/ui/select.spec.tsx`: a non-empty value with no option shows
  `placeholder`; `''` still "All …"; no placeholder → unchanged.
- AC-6a · unit/hook · `lib/utils/pending-filter-focus.spec.ts`, `hooks/use-filter-focus.spec.tsx`,
  `hooks/use-page-title-focus.spec.tsx`, `components/ui/clear-filters-link.spec.tsx`: the moved
  Goals cases pass unchanged (mark taken once, only for its href); pill target via
  `[aria-current]`; a modified click is not marked. The Goals specs that import the moved files
  change their import path only (not an expectation change).
- all · unit · `features/i18n/utils/messages.spec.ts` (existing): `en`/`uk` key parity.
- AC-7g · manual · `tests.md` row: at 320 px every state (default, filtered, range error, Only To,
  empty filtered, invalid-range block, both calendars) has no horizontal page scroll, filters are
  full width, To's calendar opens at its right edge. Evidence: screenshots.
- AC-1–AC-4 · manual · `tests.md` row: keyboard pass over the bar, both calendars, Clear and the
  blocks in Chrome, Safari, Firefox. Evidence: the keyboard-pass record.

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then `lint`, `typecheck`, `test`, `build`.
- `pnpm db:up`, `pnpm --filter @archipelago/web test:int` (also with
  `API_BASE_URL=http://localhost:3999`).
- `src/features/server-entries.spec.ts` and the Goals List specs (the moves changed nothing).
