---
artifact_type: context
story: US-04-19-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T12:49:20Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-19-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/05-context.md, commit: 2c0112f21d41 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 608e095458ef }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 608e095458ef }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 949331ff96fb }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 8857df1c5fcb }
---

# US-04-19-web — Context

## Story in one line

On the Contributions List, after Add Contribution succeeds (no notification, FR-049), show one
inline `role="status"` line under the filters only when the saved entry falls outside the list as
shown (its date outside the dates, or its Goal/Project outside the filters); the line names the
date and links to that entry's Monday–Sunday (taken from the api, ADR-014) with the other filters
removed, has Close, and goes away on the next filter change or on leaving the page (CON-AC-11,
D-04-09).

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-022 — success path

> - Given an eligible Goal, when Goal/Date/Duration are entered in the dialog (from `/contributions` or Goal Details), then it is saved, the dialog closes, and aggregates refresh; no success notification (FR-049).

#### FR-049 — success and inline status

> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).
> - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### D31

> - **Decision:** D31 — A toast is shown only for an error and disappears after 10 seconds (pause on hover/focus, Close stays); a success shows no notification. Adds FR-049. Affects FR-015, FR-022, EPIC-02…EPIC-05, design README.

#### FR-050 — after a save

> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.

#### NFR-005 — Requirement

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — Dialogs

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### NFR-006 — Devices

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007 — Visual direction

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### BR-032 — Localization

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### BR-018 — Week

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### D15

> - **Decision:** D15 — `/contributions` without date parameters shows the current week (Mon–Sun, profile timezone); 25 rows per page. Affects FR-023.

### docs/epics/EPIC-04_Contributions_Management.md

#### CON-AC-11

> - **CON-AC-11:** Successful Create stays on the originating page; no success notification is shown (BRD FR-049). When the saved Contribution is not in the list as shown (its date or Goal is outside the current filters), an inline status on the page says it was saved and links to its week (owner, 2026-12-08).

#### CF-01 step 5

> 5. Save; remain on List; no success notification (BRD FR-049).

#### CF-06 step 1

> 1. Choose an earlier date, including a prior week or a date before Goal creation.

#### §6 Create dialog — on success

> - On success: close dialog, remain on originating page, refresh relevant data; no success notification (BRD FR-049).

#### §5 Filtering contract

> - URL query parameters are the source of truth for filter state.
> - Update filters client-side without a full reload; Refresh and Back/Forward restore them.

#### §5 Current-week default

> - Without date parameters the list shows the **current week** (Monday–Sunday in that week's fixed timezone, BR-018); 25 rows per page (D15). The mockup preset "Last 7 days" is superseded.

### docs/stories/epic-04/decisions.md

#### D-04-09

> - **Decision:** A successful Create shows no success notification (BRD FR-049, D31): the dialog closes, the page stays and its data refresh. On the Contributions List, when the Contribution just added is not in the list as shown (its date outside the dates, or its Goal or Project outside the filters), one inline status line under the filters says it was saved and links to its week ("Show that week"), with Close; it disappears on the next change of a filter. An entry that is in the list gets no line. The line is an inline status of the page, which FR-049 does not count as a notification. Built by US-04-19-web.

#### D-04-08 — the web computes no week

> The web never computes "today" or a week (ADR-014 → Web, ADR-017), so an api read returns today, the current week and the week of a given date (US-04-02-api); the Add dialog, the DatePicker limit, the default range line, the Goal Details link and the cross-week status line use it.

#### D-04-04 — a lone date

> Only `to` means everything up to that day, so the list shows every Contribution of the Goal and the line under the filters says "Up to <date>". `to` alone (and `from` alone) is a valid filter on the api and in the web.

#### D-04-06 — Project and Goal

> - **Decision:** An empty result. `projectId` and `goalId` are a plain AND (CON-AC-35): a `goalId` whose Goal is in another Project than `projectId` answers `200` with an empty page (`items: []`, `nextCursor: null`), the same as a foreign or unknown `goalId`; it is not a validation error and the Goal filter is not cleared by the api.

#### D-04-02 — reversed range

> - **Decision:** A From later than To is not applied: both date fields are marked, one message under them ("From can't be later than To."), the URL and the rows keep the last valid range and no request is sent; a URL opened with such a pair shows the same message and a block instead of rows.

#### D-04-15 — focus after a control removes itself

> - **Decision:** Every Clear filters of a list moves the focus to the first filter control of the bar (D-03-48): the bar's control and the one in an empty block ("No archived goals", "No goals match these filters") alike. When the destination renders no filter bar (e.g. "No goals yet"), the focus lands on the page title (`focusPageTitle()`, web pattern 9a).

#### D-04-24 — a repeat answers the stored entry

> - **Decision:** A Create Contribution whose `requestId` already created a Contribution in the caller's Workspace answers `200` with that stored Contribution before any of Create's refusals (D-04-23 order, D-04-20 codes): only `400 validation_failed` comes first.

#### D-04-24 — web

> Web stories treat `200` and `201` alike.

### docs/adr/ADR-014-weeks-module.md

#### Web

> The browser and the BFF never compute week boundaries or "today". They send local dates (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-020-locale-aware-formatting.md

#### One place

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves.

#### Calendar dates

> - **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday) are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local time.

#### Named styles

> - **Named styles, not free options.** The functions offer a closed set of styles, so the same kind of value looks the same on every page: a date (`medium`: "Nov 23, 2026" / "23 лист. 2026 р."), a date range, a date with time, an integer, a percentage.

### docs/adr/ADR-019-list-reads.md

#### TanStack Query lists

> - **TanStack Query** — a list that is paged (Load More), or that must change in place after a mutation made on the same page without a navigation (a dialog that adds, edits or deletes a row): Contributions (EPIC-04), Progress History (EPIC-05). The parsed filters go into the query key, a filter change runs in `useTransition`, and a mutation invalidates the list's keys.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
> - components with behavior (validation messages, disabled states, empty/error states), queried by role and accessible name, not by CSS class;
> - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/design/README.md

#### EPIC-04 → Saved outside the list

> - **Saved outside the list** (owner, 2026-12-08; CON-AC-11). A success shows no notification (BRD FR-049). When the Contribution just added is not in the list as shown (its date outside the dates, its Goal or Project outside the filters), one inline status line under the filters says it was saved and links to its week ("Show that week"); it has Close and disappears on the next change of a filter. An entry that is in the list gets no line.

#### EPIC-04 → Range and total

> - **Range and total.** From and To show the current week although the URL has no dates (D15). The line under the filters names the range ("This week · Nov 23 – 29, 2026") and the total time of every row that matches the filters, not only of the rows loaded.

#### EPIC-04 → Filters (dates)

> From and To are shared DatePickers with no day after today and no Clear (Clear filters removes the dates); one of them alone is allowed.

#### Foundations → Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a success shows no toast and no mockup draws one (BRD FR-049).

#### Foundations → Messages (banner)

> A banner reports a lasting state of the page and may carry one link under its text;

#### Foundations → Dialogs (focus on close)

> On close the focus returns to the control that opened the dialog, or to the page title when the action removed that control;

## Not applicable cross-cutting rules

- FR-051 (Enter in forms) and NFR-005 Forms: the story adds no field and does not change the Add
  form's keys; it only consumes the form's success. FR-050 applies only through the bullet quoted
  above (a just-saved form asks nothing — already built, US-04-04-web).
- NFR-005 Menus / Tables: no menu or table is added.
- ADR-021 (browser checks) is `Proposed`, not binding: the 320 px and keyboard checks of this story
  stay manual checks (`stage-contract.md` → Manual checks).

## Existing code

| What                                                                                                                                                              | Where                                                                                                                                                                                                | Use                                                                                                                              |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| NestJS Create answer `ContributionResponseDto` (`id`, `date`, `goalId`, `projectId`, `note`, `durationMinutes`, `version`), `200` repeat = stored entry (D-04-24) | `packages/api-client` `CreateContributionResponses`                                                                                                                                                  | the saved values the line must use (not the form's)                                                                              |
| NestJS `GET /api/v1/weeks/of?date=` → `WeekResponseDto { weekStart, weekEnd }`, `400 validation_failed`, `401 session_*`                                          | US-04-02-api spec (AC-2, AC-3, AC-5); `GetWeekOfDateData`                                                                                                                                            | the entry's Monday–Sunday; **no `lib/api` adapter and no BFF route yet**                                                         |
| `createContribution` adapter → `Result<{ id }>` only                                                                                                              | `apps/web/src/lib/api/create-contribution.ts`                                                                                                                                                        | extend to return the saved fields                                                                                                |
| BFF `POST /api/contributions` → `201 { id }` (200 and 201 collapsed), `withSameOrigin`                                                                            | `apps/web/src/app/api/contributions/route.ts`                                                                                                                                                        | answer changes shape (pattern 07, 11)                                                                                            |
| `postCreateContribution` → `{ kind: 'created' }` with no data                                                                                                     | `features/contributions/requests/post-create-contribution.ts`                                                                                                                                        | carry the saved entry to the hook                                                                                                |
| `useContributionForm` (success: `leave()`, `close()`, invalidates `['contributions']` in `onSettled`)                                                             | `features/contributions/hooks/use-contribution-form.ts`                                                                                                                                              | where the success is known                                                                                                       |
| `AddContribution` (client owner of `FormDialog`, wraps header, page slot and list)                                                                                | `features/contributions/components/add-contribution.tsx`; `(list)/layout.tsx`                                                                                                                        | common client ancestor of the dialog and the line's place                                                                        |
| `(list)/layout.tsx`: `{children}` (filter bar slot) then `ContributionRangeTotalGate`; the layout does not remount on a filter navigation (its comment)           | `app/[locale]/(protected)/contributions/(list)/layout.tsx`                                                                                                                                           | line goes between `{children}` and the range line (mockup order filters → saved → summary)                                       |
| `FormDialog` restores focus to the opener (`restoreFocus(openerRef)`)                                                                                             | `components/ui/form-dialog.tsx`, `hooks/use-form-dialog-content.ts`, `use-form-dialog-state.ts`                                                                                                      | AC-4 focus after save: existing                                                                                                  |
| `requireTodayWeek(locale)` → `Today { today, weekStart, weekEnd }`                                                                                                | `features/goals` (`utils/require-today.ts`)                                                                                                                                                          | the current week when the URL has no dates                                                                                       |
| `contributionFiltersSchema`, `shownDates`, `contributionListHref`, `hasContributionFilters`                                                                       | `features/contributions/schemas/…`, `utils/contribution-filters.ts`                                                                                                                                  | parse the URL; build the "Show that week" href                                                                                   |
| `isDateRangeOrdered`                                                                                                                                              | `features/contributions/utils/is-date-range-ordered.ts`                                                                                                                                              | reversed-pair state (Q5)                                                                                                         |
| Filter-change draft cleared during render when `search` changes                                                                                                   | `hooks/use-contribution-filters.ts` (pattern 04, D-04-02)                                                                                                                                            | precedent for "disappears on the next filter change"                                                                             |
| `markFilterFocus`/`takeFilterFocus`, `useFilterFocus(href)`, `ClearFiltersLink`, `focusPageTitle()`                                                               | `lib/utils/pending-filter-focus.ts`, `hooks/use-filter-focus.ts`, `components/ui/clear-filters-link.tsx`, `lib/utils/focus-page-title.ts`                                                            | focus after the line's controls (Q4)                                                                                             |
| `formatCalendarDate` (medium)                                                                                                                                     | `features/i18n`                                                                                                                                                                                      | the date in the line (ADR-020)                                                                                                   |
| `Banner` (tones info/warning/destructive, `h2` title, no Close)                                                                                                   | `components/ui/banner.tsx`                                                                                                                                                                           | does not match the mockup's one-line success status; tokens `--color-success`, `--color-success-soft` exist (`styles/theme.css`) |
| `Button` `ghost` / `iconSm`, `X` icon                                                                                                                             | `components/ui/button.tsx`                                                                                                                                                                           | Close control as in the mockup                                                                                                   |
| Message key `contributions.form.close` = "Close"                                                                                                                  | `features/i18n/messages/en.json`                                                                                                                                                                     | Close label reuse; new keys go under `contributions.list`                                                                        |
| Next.js `useSearchParams`, `useRouter`, `Link`                                                                                                                    | `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-search-params.md`, `…/use-router.md`, `…/02-components/link.md`; layout persistence `…/03-file-conventions/layout.md` | read the URL, navigate to the week                                                                                               |

## Answered by the repository

| #   | Question                                              | Answer                                                                                                                                                                                                                                                  | Source                                                                                        |
| --- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| R1  | Is "in the list as shown" judged by loaded rows?      | No, by the filters: date within From/To (or the api's current week when the URL has no dates), Goal and Project equal to the filters when set. An entry inside them but past the loaded 25 rows gets no line (Load More reaches it; the total changes). | CON-AC-11, D-04-09 "(its date outside the dates, or its Goal or Project outside the filters)" |
| R2  | A lone `from` or `to`?                                | Bounds one side only; the other is open.                                                                                                                                                                                                                | D-04-04                                                                                       |
| R3  | `projectId` and `goalId` that disagree?               | Plain AND: the list is empty, so every saved entry is outside.                                                                                                                                                                                          | D-04-06                                                                                       |
| R4  | Which values are compared — the form's or the api's?  | The api's answer (`date`, `goalId`, `projectId`); a repeat answers the stored entry and `200` = `201`.                                                                                                                                                  | D-04-24                                                                                       |
| R5  | May the web compare dates?                            | Yes, lexical `YYYY-MM-DD` comparison against bounds it was given; it may not compute a week or "today" — the entry's week comes from `GET /weeks/of`.                                                                                                   | ADR-014 → Web, D-04-08                                                                        |
| R6  | Notification on success?                              | None; the line is a page status, `role="status"`, not a toast.                                                                                                                                                                                          | FR-049, D31, D-04-09                                                                          |
| R7  | Focus after the save?                                 | Returns to the Add Contribution control that opened the dialog (existing `FormDialog`).                                                                                                                                                                 | NFR-005 Dialogs, AC-4                                                                         |
| R8  | Goal Details and Edit?                                | No line (story Notes; CON-AC-11 is Create). The shared form hook must not show it outside the list.                                                                                                                                                     | story.md Notes                                                                                |
| R9  | Date format in the line?                              | `formatCalendarDate` medium: "Nov 19, 2026" / "19 лист. 2026 р."                                                                                                                                                                                        | ADR-020, mockup                                                                               |
| R10 | "Show that week" href?                                | `contributionListHref(locale, { from: weekStart, to: weekEnd })`, no `projectId`/`goalId` (see Q3 for the current week).                                                                                                                                | AC-3, `utils/contribution-filters.ts`                                                         |
| R11 | Does the line clear by itself on a filter navigation? | No: the `(list)` layout keeps its state across filter navigations, so the line must be tied to the URL search it was shown on (pattern 04 draft precedent).                                                                                             | `(list)/layout.tsx` comment, pattern 04                                                       |
| R12 | Where may shared state between dialog and line live?  | In the feature's client owner (`AddContribution`); pattern 05 allows a Provider only for cross-cutting state and no server data in Context — a spec choice.                                                                                             | pattern 05                                                                                    |

## Questions for the human

### Q1 [bff] — blocking

- **Question:** Where does the web get the saved entry's week for "Show that week"? (a) The BFF
  `POST /api/contributions`, after a successful create, calls NestJS `GET /weeks/of?date=<saved
date>` and answers `{ id, date, goalId, projectId, weekStart, weekEnd }`; or (b) a new BFF
  `GET /api/weeks/of?date=` that the browser calls after the save when the entry is outside.
  And if the week read fails after the Contribution was saved?
- **Why it matters:** ADR-014 → Web forbids computing the Monday; neither an adapter nor a BFF
  route for `weeks/of` exists. (a) changes the mutating handler and its tests; (b) adds a route,
  a loading moment and a second failure path. The save must never look failed once committed.
- **Recommended:** (a) with a reusable `lib/api/get-week-of.ts` adapter (US-04-13-web's
  cross-week line can reuse it): the line appears together with the closing dialog, one request.
  If the week read fails, the BFF still answers success with the saved fields and no week, and
  the line shows "saved" and its date without "Show that week" (rare; the save stays confirmed).

### Q2 [copy] — blocking

- **Question:** The mockup gives only the dates case ("Contribution for {date} saved. It is
  outside the dates shown." / "Внесок за {date} збережено. Він поза показаними датами."). What
  does the line say when the date is inside the dates but the Goal or Project is outside the
  filters (AC-1, D-04-09)?
- **Why it matters:** fixes the `en`/`uk` keys and the test texts.
- **Recommended:** date outside (with or without a filter mismatch) → the mockup text; date
  inside, Goal/Project outside → "Contribution for {date} saved. It is outside the filters
  shown." / "Внесок за {date} збережено. Він поза вибраними фільтрами." Link "Show that week" /
  "Показати той тиждень"; Close reuses "Close" / "Закрити".

### Q3 [navigation]

- **Question:** When the saved entry is in the current week (outside only by Project/Goal, or a
  To-only/From-only range), does "Show that week" open `/contributions` with no parameters (the
  default current-week view, "This week · …", no Clear filters) or `?from=<Mon>&to=<Sun>`?
- **Why it matters:** different URL, range line wording and Clear filters visibility.
- **Recommended:** no parameters for the current week (epic §5 default; the To picker's
  "no day after today" is then not stretched by a URL Sunday); `?from=&to=` for any other week.

### Q4 [a11y]

- **Question:** "Show that week" and Close both remove the line, and the focused control with it.
  Where does the focus land after each?
- **Why it matters:** NFR-005 visible focus; focus on a removed node falls to `body` — the defect
  class EPIC-03 rejected at acceptance.
- **Recommended:** "Show that week" → the From filter, as Clear filters (D-04-15, `markFilterFocus`
  with the target href); Close → the control that opened the Add dialog, or the page title when it
  no longer exists (Foundations → Dialogs rule applied to the status).

### Q5 [states]

- **Question:** (1) A second save while the line is shown; (2) a save while the URL holds a
  reversed range (D-04-02: no rows, a block); (3) what counts as "the next change of a filter".
- **Why it matters:** fixes the state machine of the line and its tests.
- **Recommended:** (1) the line speaks of the latest save only: a new outside save replaces it, an
  inside save removes it; (2) the line is shown (nothing shows the entry) and "Show that week"
  replaces the pair; (3) any change of the URL search — a filter control, Clear filters,
  Back/Forward, "Show that week" — removes it, as does leaving the page (locale switch included).

### Q6 [a11y]

- **Question:** Is the `role="status"` container kept mounted (empty) while no line is shown, so
  the text added into it is announced, or is the whole line inserted on save as drawn?
- **Why it matters:** a live region inserted together with its text is not announced reliably by
  every screen reader; only a manual check in a browser shows it.
- **Recommended:** keep an empty `role="status"` region in place under the filters and render the
  line's content into it; a manual check (VoiceOver/NVDA) at acceptance.

## Needs an ADR

None.

## Drift

- `BRD D15` ("current week (Mon–Sun, profile timezone)") vs `BR-018 D22`, BRD v1.7, epic §5 and
  D-04-14: the current week is in the timezone of the current week. Wording only; the api's
  `weeks/today` answers it, the web compares only.
- Mockup `01-contributions-list.html` draws the line only for a date outside the dates; D-04-09
  and AC-1 also cover Goal/Project (Q2).

## Mockups (web)

- `docs/design/mockups/epic-04-contributions/01-contributions-list.html` — state **Saved outside
  the list** (the line: success tone, check icon, text with "Show that week" link, ghost `iconSm`
  Close; its annotation note), and **Default** / **Filtered** / **Only To** / **Range error** for
  the list around it.
