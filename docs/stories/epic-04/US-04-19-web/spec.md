---
artifact_type: specification
story: US-04-19-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-10T13:08:55Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-04/US-04-19-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-19-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-19-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-02-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-10T13:07:15Z, from: SPEC_REVIEW, key: changes_required }
---

# US-04-19-web — Say when an added Contribution is outside the list

## Summary

After Add Contribution succeeds on the Contributions List, the page shows no notification. If the
saved entry is not in the list as shown, one inline status line under the filters says it was
saved, gives its date and offers "Show that week". The BFF Create answer now carries the saved
fields and the entry's week from the api (C1), so the web computes no week (ADR-014 → Web, D-04-08).

## Acceptance criteria

- **AC-1** Given the list as shown (URL `from`/`to`, or the api's current week when neither is
  set; a lone bound leaves the other side open; `projectId`/`goalId` when set), when a
  Contribution added from the list is saved and the BFF answer's `date` is outside those dates,
  then one line appears in the region under the filters: "Contribution for {date} saved. It is
  outside the dates shown." When `date` is inside but `goalId` or `projectId` differs from a set
  filter, the line ends "It is outside the filters shown." instead. `{date}` is the answer's
  `date`, formatted by `formatCalendarDate` (medium). No toast is shown. A URL with a reversed
  pair (D-04-02) counts every date as outside the dates. When the api's current week cannot be
  read, no line is shown (the bounds are unknown). _(CON-AC-11, FR-049, D-04-09, CF-06 step 1,
  epic §5 current-week default, D15, BR-018, D-04-04, D-04-06, R1–R5, C2, C5, A1, ADR-020
  Calendar dates)_
- **AC-2** Given the saved entry is inside the list as shown, then no line is shown, and a line
  from an earlier save is removed: the line describes the latest save only. _(CON-AC-11, FR-049,
  D-04-09, C5)_
- **AC-3** Given the line and an answer with a week, when I choose "Show that week" (a link), then
  the list opens `/<locale>/contributions` with no parameters when `weekStart` equals the api's
  current week, or `?from=<weekStart>&to=<weekEnd>` otherwise. The new URL has no
  `projectId`/`goalId`, and after it renders the focus is on the From filter. An answer without a
  week gives a line with no link. _(CON-AC-11, ADR-014 → Web, D-04-15, C1, C3, C4)_
- **AC-4** Given the Contributions List, then an empty `role="status"` region is mounted under the
  filter bar and above the range line, even with no line in it. The line renders into it, never as
  a toast, and has Close. Close removes the line and focuses the control that opened the Add
  dialog, or the page title when that control is gone. After a save the focus returns to the
  opener, as today: the dialog closes and the page stays. _(CON-AC-11, FR-022, CF-01 step 5, epic
  §6 on success, NFR-005 Dialogs, README Foundations → Dialogs, D-04-09, C4, C6)_
- **AC-5** Given the line, when the URL search changes in any way (a filter control, Clear filters,
  "Show that week", Back/Forward) or the page is left (another page, a locale switch), then the
  line is removed. Coming back does not bring it back: Back to the search it was shown on, a link
  to the same URL, Back to the page after leaving it, or switching the locale back. A later
  outside save replaces it. _(D-04-09, design README → Saved outside the list, epic §5 filtering
  contract, C5)_
- **AC-6** Given a valid Create, when NestJS answers `201` or `200` (a repeat, D-04-24), then BFF
  `POST /api/contributions` reads `GET /api/v1/weeks/of?date=<saved date>` and answers
  `201 { id, date, goalId, projectId, weekStart, weekEnd }`. If that week read fails in any way
  (timeout, `5xx`, malformed body, `400`, `401 session_*`), it still answers `201`, without
  `weekStart`/`weekEnd`; it never ends the session or clears the cookie (no
  `sessionFailureResponse`). Create failures are mapped as before.
  _(C1, D-04-24, US-04-02-api AC-2/3/5, pattern 07)_

## Out of scope

- Goal Details (US-04-12-web) and Edit: no line (story Notes, R8). A page that reuses the form must
  render it under `AddContribution` (it provides the context); only a page that renders
  `ContributionSavedRegion` shows a line.
- Notifications for a success (FR-049, D31, README Foundations → Messages). Failure toasts are
  unchanged (US-04-04-web).
- `Banner`: not used. A banner is a lasting page state (README Foundations → Messages (banner)),
  with an `h2` and no Close; this line is transient and has Close.
- The range line and the date filters (README → Range and total, Filters (dates)) are unchanged.
  The list keeps its invalidation of `['contributions']` (ADR-019).
- An entry inside the filters but past the loaded 25 rows: no line (R1).
- FR-050: met already (US-04-04-web).

## Design — web

### Route

- `/[locale]/contributions`, `(protected)/contributions/(list)/layout.tsx`. The layout persists
  across filter navigations (`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/layout.md`
  → Query params). Under `cacheComponents` a left route is hidden by Activity, not unmounted
  (`01-app/02-guides/preserving-ui-state.md`).
- New child between `{children}` (the filter bar) and the range-total `<Suspense>`, inside
  `AddContribution`: `<ContributionSavedRegion locale={locale} />`.
- `ContributionSavedRegion` (server) renders `<div role="status">` outside any `<Suspense>`, so the
  region node never swaps (C6). Inside it is
  `<Suspense fallback={null}><ContributionSavedGate locale /></Suspense>`.
- `ContributionSavedGate` (async) calls `requireTodayWeek(locale)` (React `cache`, no extra NestJS
  read) and renders `<ContributionSavedLine currentWeek={week} />` (`Today | null`).
- `ContributionSavedLine` (client) reads `useSearchParams` and `usePathname` inside that Suspense
  (pattern 06; `04-functions/use-search-params.md`, `use-pathname.md`). The link is `next/link`
  with `scroll={false}` (`02-components/link.md` → scroll). No redirect.

### State — where the saved entry lives

The form renders in a server-rendered `dialog` slot, so no prop can reach it. Their common client
owner is `AddContribution`, which provides a feature-local context, as `FormDialogContext` does
(Compound Components, apps/web AGENTS.md). The value is the page's transient status after the
user's own save, not server data (pattern 05). `useMutationState` is rejected: a mutation outlives
leaving the page. The stamp's `search` only identifies the save; the filters are always parsed
from `useSearchParams`, never copied or synced (pattern 04).

- `types.ts`:
  - `SavedContribution = { date; goalId; projectId; week: { weekStart; weekEnd } | null }`;
  - `SavedContributionStamp = { entry; pathname; search }`;
  - `SavedContributionValue = { stamp: SavedContributionStamp | null; report(entry: SavedContribution | null): void; clear(): void }`.
- `components/saved-contribution-context.ts`:
  `createContext<SavedContributionValue | null>(null)`, next to its components as
  `components/ui/toast-pause-context.ts`.
- `hooks/use-saved-contribution-state.ts` owns the stamp:
  - `report` stamps `window.location.pathname` and
    `new URLSearchParams(window.location.search).toString()` (read in the handler, pattern 13);
    `report(null)` clears it;
  - **clears it on every hide or unmount**: `useLayoutEffect(() => () => clear(), [])`, no guard
    (`preserving-ui-state.md` → Resetting stale status messages; pattern 10a → Forms under
    Activity). It lives in the owner, outside any Suspense, so a Suspense re-reveal cannot clear
    it. Activity hides the owner on leaving `contributions` and on a locale switch; filter
    navigations keep the `(list)` layout visible.
- `hooks/use-saved-contribution.ts`: `use(context)`, which throws without the Provider (pattern 05).
- `components/add-contribution.tsx`: one hook call. It wraps `FormDialog` in the Provider.
- `hooks/use-contribution-form.ts`: on `created`, calls `report(outcome.saved)` after `await leave()`
  and before `close()`, so the stamp is the page URL. Every created outcome is reported (AC-2).
- `hooks/use-contribution-saved-line.ts` returns
  `{ text: string; href: string | null; handleShowWeek; handleClose } | null`. It returns `null`
  when:
  - there is no stamp;
  - the stamp's search (or, as a fallback, pathname) differs from the current one; an effect then
    calls `clear()` so Back cannot revive it (AC-5);
  - `currentWeek` is `null` (AC-1);
  - `savedOutsideReason` is `null`.
- `handleShowWeek(event)`: unless `isModifiedClick`, calls
  `markFilterFocus({ control: 'from', href })`. The bar's `data-filter="from"` takes the mark
  (D-04-15).
- `handleClose()`: `clear()`, then `restoreFocus(useFormDialogValue().openerRef.current)`. When the
  opener is gone, `restoreFocus` falls back to `main h1`.

### Components (`features/contributions/`, pattern 08)

- `components/contribution-saved-region.tsx`: server, markup only. Exported from `index.ts`.
- `components/contribution-saved-gate.tsx`: async gate.
- `components/contribution-saved-line.tsx`: `'use client'`, UI only, one hook call; renders the
  box or `null`.
- `utils/saved-outside-reason.ts`:
  `savedOutsideReason(entry, filters: ContributionFilters, currentWeek: Today): 'dates' | 'filters' | null`.
  - Bounds are `from`/`to`, or `currentWeek.weekStart`/`weekEnd` when both are absent; a lone
    bound leaves the other side open.
  - Dates compare lexically, and `'dates'` is decided first.
  - Then a set `projectId`/`goalId` that differs, compared lowercase, gives `'filters'`.
- `utils/saved-week-href.ts`: `savedWeekHref(locale, entryWeek, currentWeek: Today): string`. It
  returns `contributionListHref(locale, {})` when the `weekStart`s are equal, otherwise
  `contributionListHref(locale, { from, to })`. That is the format `useFilterFocus(href)` matches.
- Reused: `Button` (`ghost`, `iconSm`), the `link` utility, `X`, `CircleCheck`, `markFilterFocus`,
  `isModifiedClick`, `restoreFocus`, `formatCalendarDate`, `formatMessage` (ADR-020 One place),
  `contributionFiltersSchema`, `searchParamsRecord`, `contributionListHref`.

### Form

No field, schema or validation change. The only change is the success hand-off (State).

### UI states

- No save, inside, stale stamp, gate loading or `currentWeek` `null`: the empty region takes no
  space. It cancels the column's `gap-6` while empty (e.g. `empty:-mt-6`), and is never `hidden`
  or `display:none`.
- Outside, week known: icon, text, "Show that week", Close.
- Outside, no week (AC-6): icon, text, Close.

### Design

- Mockup `01-contributions-list.html`, state "Saved outside the list" and its note. Design README →
  EPIC-04 → Saved outside the list. The `filters` wording comes from the epic text (C2). The
  mockup's `role="status"` on the box moves to the wrapper (C6).
- The box is used once, so its classes stay in JSX:
  `flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-success bg-success-soft px-3 py-2 text-sm`.
  - Icon: `CircleCheck` `size-4 text-success`, `aria-hidden`.
  - Text: `<p className="min-w-0 flex-1">` with the text, then a space and the link (`link`
    utility) inside the `<p>`, as in the mockup.
  - Close: `Button variant="ghost" size="iconSm"`, `text-muted-foreground`, `X` `aria-hidden`, and
    an `sr-only` label.
- Existing tokens `success` and `success-soft` (NFR-007). New pairs on `success-soft` asserted in
  `theme.spec.ts`:
  - `primary` (link text), 4.5; it measures 4.69;
  - `muted-foreground` (Close icon), 3.

### Strings

New keys under `contributions.list.saved` (BR-032); Close reuses `contributions.form.close` ("Close" /
"Закрити").

- `outsideDates`
  - en: "Contribution for {date} saved. It is outside the dates shown."
  - uk: "Внесок за {date} збережено. Він поза показаними датами."
- `outsideFilters`
  - en: "Contribution for {date} saved. It is outside the filters shown."
  - uk: "Внесок за {date} збережено. Він поза вибраними фільтрами."
- `showWeek`
  - en: "Show that week"
  - uk: "Показати той тиждень"

### BFF and data

- `lib/api/get-week-of.ts` (new, `server-only`), reusable by US-04-13-web:
  - signature `getWeekOf(date: string): Promise<Result<{ weekStart: string; weekEnd: string }>>`;
  - a GET to `'/api/v1/weeks/of' satisfies GetWeekOfDateData['url']` with `date` URL-encoded;
  - `getLiveAccessToken`, bearer, `cache: 'no-store'`, `AbortSignal.timeout(API_TIMEOUT_MS)`;
  - the `200` body is shape-checked as two `YYYY-MM-DD` strings;
  - expected failures are `400 validation_failed` and `401 session_invalid`/`session_expired`;
  - never throws, retries or logs (pattern 07, like `get-today.ts`).
- `lib/api/create-contribution.ts` now returns `Result<CreatedContribution>`:
  - `CreatedContribution = { id, date, goalId, projectId }`, read from `ContributionResponseDto`
    on `201` and `200` and shape-checked;
  - an unreadable body is `unexpectedFailure`, as for `id` today;
  - the failure mapping is unchanged.
- `app/api/contributions/route.ts` `POST`:
  - after `ok`, calls `getWeekOf(result.data.date)` with the api's date, never the submitted one
    (D-04-24);
  - answers `201 { ...result.data, ...(week.ok ? week.data : {}) }`;
  - a failed week read never reaches `sessionFailureResponse`;
  - it stays wrapped in `withSameOrigin`, and the failure paths are unchanged.
- `requests/post-create-contribution.ts`: a `200` or `201` answer gives
  `{ kind: 'created'; saved: SavedContribution | null }`.
  - `date`, `goalId` and `projectId` must be strings.
  - `week` is set only when both week strings are present.
  - A malformed body gives `saved: null`: the save stands and no line is shown.
- Session effects: none beyond the existing Create path.

### Accessibility

- The region is `role="status"` (polite, atomic) and always mounted (C6); its announcement is a
  manual check (VoiceOver/NVDA). The text carries the meaning; colour and icon are decorative
  (NFR-005).
- Keyboard: Tab reaches "Show that week", then Close; focus targets per AC-3/AC-4; states from the
  shared variants (9a).
- At 320 px the box wraps (`flex-wrap`, `min-w-0`) with no horizontal scroll (NFR-006): a manual
  check.

### Tests (for the AC → test matrix)

- AC-1/2:
  - `savedOutsideReason` unit cases: the week default, `from`+`to`, a lone `from` or `to`, a date
    equal to a bound, a reversed pair, a project or goal mismatch, D-04-06 disagreeing filters,
    upper-case IDs, and dates taking precedence over filters;
  - hook and component specs: the `en`/`uk` texts, no toast, and no line when `currentWeek` is
    `null`.
- AC-3: `savedWeekHref` for the current and another week. Component spec: the href,
  `markFilterFocus` on a plain click, and no link without a week.
- AC-4:
  - layout spec: the region sits after `{children}`, before the range gate, outside the Suspense;
  - component spec: Close focuses the opener, or the page title when the opener is gone;
  - the harness keeps the check that the focus returns after a save.
- AC-5:
  - a hook spec with mocked `next/navigation` covers a search change, Back to the stamped search,
    a pathname change, a second outside save, and an inside save;
  - an Activity spec: the Provider and the line inside `<Activity mode>` (wrapper as in
    `features/goals/components/edit-goal.spec.tsx`); report an outside save, toggle hidden →
    visible with the mocked URL unchanged, assert the region is empty (stands for leaving and
    returning, and a locale switch and back).
- AC-6: `get-week-of.spec.ts`, `create-contribution.spec.ts` and `route.spec.ts`/`route.int-spec.ts`:
  - 201 and 200 → 201 with the week;
  - each week failure → 201 without the week; the session is not ended and the cookie is not
    cleared;
  - `post-create-contribution.spec.ts` covers `saved`.
- Manual: 320 px (also: no gap flashes above the range line while the gate streams), the keyboard
  pass, and the screen-reader announcement.
- Levels follow ADR-001 Decision 2: hooks with `renderHook`, components by role and name, route
  handlers with NestJS mocked.

## Open points

- Existing specs whose expectations change (a contract change, not a repair):
  `route.spec.ts`/`route.int-spec.ts` (the answer is no longer `{ id }`),
  `create-contribution.spec.ts`, `post-create-contribution.spec.ts` (`created` carries `saved`),
  `(list)/layout.spec.tsx` (gains the region). `src/test/contribution-form-harness.tsx` is reused
  as is: `AddContribution` provides the context.
- The feature-local Provider is a pattern 05 candidate at acceptance (a Compound Components owner
  shared by a dialog slot and a page status, like `FormDialogContext`).
- Module map, web `contributions` row: at acceptance, add the saved-outside status line.
- Candidates for promotion at acceptance, if US-04-12/13-web reuse them: the `getWeekOf` adapter,
  and "a page status stamped to the URL search, cleared by an effect on a mismatch and by a
  `useLayoutEffect` cleanup on hide".

## Feedback addressed

- **F1** State: the owner clears the stamp in a `useLayoutEffect` cleanup on hide; AC-5 names the
  return paths; Tests → AC-5 adds the Activity spec.
- **F2** `currentWeek` everywhere; `href: string | null`.
- **F3** Moved into AC-1, with a test row.
- **F4** Out of scope, first bullet.
- **F5** Open points, second bullet.
- **F6** Design → Text: link inside the `<p>`.
- **F7** Tests → Manual.
- **F8** Line dropped.
