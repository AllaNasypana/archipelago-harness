---
artifact_type: specification
story: US-08-02-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-27T08:48:39Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-08/US-08-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-02-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-27T08:47:31Z, from: SPEC_REVIEW, key: changes_required }
risk: normal
---

# US-08-02-web — Review the attention of a past week

## Summary

`/reflection?week=<Monday>` becomes the page of one past week: its dates as the title, its status, the
Summary cards and the Attention Comparison of the Dashboard, read from the review of the api. A value
the api refuses falls back to the overview. The cards and the comparison move out
of the feature `analytics` to `components/ui`; the Dashboard keeps its behaviour.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 | AC-7 names the condition; "AC-6: Try again" observes the focus while pending and after a second failure |
| F2 | AC-4, its UI state and its row keep "Not compared" for the Δ of the Unplanned row |
| F3 | the 320 px row has a page with both badges; the text under the table says why each other state is left out |

## Acceptance criteria

- **AC-1** Given `/reflection?week=<Monday>` of a past week, then the title is the week's dates from the
  api (`formatCalendarRange`, ADR-020), with the badge Pending Reflection or Finalized by the api's `status`, a back link
  "Weekly Reflection" to the overview and the subtitle of that status; the cards show Tracked Time,
  Focus and Unplanned Attention from the api, with the "that week" texts. A change of the week's
  Contributions shows after the page re-reads itself. _(WR-02; WR-AC-02, 04, 07, 17; FR-040; BR-024; C3, C5)_
- **AC-2** Given an Original and a Current Plan of different versions, then two pills choose between
  them, Current first; the choice changes the Goals shown with their Planned and Δ, and Focus and
  Unplanned, and Tracked Time stays. The Unplanned Attention row has "—" as Δ, with the
  reason Not compared. With one version there are no pills. The choice stays over a re-read that succeeds. _(WR-03; WR-AC-08, 10; D05; FR-041; BR-024, BR-027; R4, R5)_
- **AC-3** Given the shares, then they read as on the Dashboard: one decimal, "<0.1%" for a share that
  is not zero and rounds to 0.0%, no row adjusted, and the rounding info beside the Total.
  _(WR-AC-09, 51; BR-026)_
- **AC-4** Given no confirmed plan, then Focus and Unplanned read "—" with the reason, both pills are
  disabled and the comparison says No confirmed plan, with no Create action and, only with time, a link
  to the Contributions of that week. Given a plan and no Contributions, then Planned is shown, and every
  Actual and Δ is "—" with the reason No actual data, except the Δ of the Unplanned Attention row, which
  keeps its own reason, Not compared (AC-2). With neither, Tracked Time is "0 min" and the
  first case applies without the link. _(BR-025; D11, D12; Screens 08, 15; R6)_
- **AC-5** Given a `week` that is not one `YYYY-MM-DD` value, or one the api refuses with a `400` on `week`, then
  `/reflection` replaces the URL without a new history entry or a message, and the overview is shown. A
  value of another shape makes no api call. _(WR-AC-47, 48; D60; D-08-12; R2, R3)_
- **AC-6** Given a valid week, while it is read there are skeletons, also for the back link and the
  title, with no status badge; when a read fails, the first or a re-read of a shown week, then the back
  link, the title "Past week", no badge and no subtitle stand over the error block, and Try again reads
  the week again. No toast. _(C1, C2, C4; FR-049)_
- **AC-7** Given the keyboard, then every control of the page is reached and used in visual order, and
  a focus still on Try again when the week comes goes to the page title (while pending and after another
  failure it stays on the button); given a 320 px viewport in `en` and `uk`, then no
  state scrolls the page sideways. _(NFR-005, NFR-006, BR-032)_

## Out of scope

| What | Where it belongs |
| --- | --- |
| Goal Progress; Weekly Attention; the answers; Finalize Week (second half of D11 and D12) | US-08-03-web; US-08-04-web and US-08-05-web; US-08-06-web and US-08-07-web; US-08-09-web and US-08-10-web |
| The banner and time of finalization of a Finalized week (R8) | US-08-09-web |
| Links from the Dashboard ("Review Week", FR-040) and from Weekly Focus | US-08-11-web; US-08-12-web |
| Keeping the shown week over a failed background re-read (D-05-22) | not applied here (C2); asked again in US-08-06-web |
| Names and states kept for a finalized week (D-08-02) | the api; the page shows what it gets |
| Insights of BR-027, priority, current progress, all-time minutes | the Dashboard only |
| Which weeks are reviewable, their bounds and timezone (BR-018, BR-028, D25, D61) | the api; the web sends the value and shows the answer (ADR-014) |
| The Comparison tab of Weekly Focus | unchanged |
| The pass in real Safari (D-08-01 item 4) | US-08-01-ops |

`progress`, `weeklyAttention` and `reviewVersion` of the answer are not consumed.

## Design — web

### Route

| Topic | Decision |
| --- | --- |
| Page | `app/[locale]/(protected)/reflection/page.tsx`, composition only. It awaits `params` for the locale and passes `searchParams` on unawaited (§6; `01-app/03-api-reference/03-file-conventions/page.md` → searchParams). It no longer draws a header |
| Tab title | one fixed title for both views, the delivered `reflections.overview.pageTitle` (R10) |
| Boundaries | `<Suspense fallback={null}>` around `<Suspense fallback={<ReflectionFallback />}>` around `ReflectionView`. The outer one is there because the fallback reads the URL (`01-app/02-guides/instant-navigation.md`: such a fallback needs a `<Suspense>` further up) |
| `ReflectionFallback` | client; parses `searchParamsRecord(useSearchParams())` with the gate's schema. A date-shaped `week`: the week skeletons; none or another value: the overview header with `WeekTableFallback`, as today |
| `ReflectionView` | async server component; parses `searchParams`. No `week`: the overview. Another shape: `redirectToOverview`. A value: `WeekReviewGate` in a `<Suspense key={week}>` with the week skeletons (§6, as `KeyedByPeriod`), so that opening a week from the overview shows them |
| Redirect | `redirectToOverview(locale)`: `redirect('/<locale>/reflection', RedirectType.replace)`, as `requireDashboard`. `redirect.md` gives `type` no effect in a Server Component, where a redirect replaces the entry |
| Overview | mounted only without a `week`, so its list is not requested on a week page |

### Components

New or changed in `features/reflections/` (every component in its own folder, §8):

| File | Role |
| --- | --- |
| `components/reflection-view/`, `components/reflection-fallback/` | see Route; both exported from `index.ts` in place of `ReflectionOverview` and `WeekTableFallback` |
| `components/overview-header/` | the delivered overview `PageHeader`, used by the view and the fallback; draws in both (`useI18n`, `'use client'`) |
| `components/reflection-view/week-review-gate.tsx` | flat, as the next three: only this folder imports them. Reads the week; one `PageHeader` at one place of its output for both outcomes, and under it the content or the load error |
| `…/week-content.tsx` | server, synchronous: cards and comparison of each version, or cards and the no-plan section |
| `…/week-sections.tsx` | client: `useComparedVersion`, the shown version's cards, the section with the pills, its table. Props `current`, `original` (`null` when both have the same version number), each `{ number, summary, comparison }` |
| `…/week-load-error.tsx` | client: `useRetryLoad` + `ReflectionLoadError` |
| `components/reflection-load-error/` | `WeeksLoadError` with a `title` prop, used by the overview and the week; text and Try again are the same strings; keeps `useRetryButton` |
| `components/week-review-fallback/` | client: two bars (back link, title) and `SummarySkeleton` with one section |
| `components/week-status-badge/` | moved from `reflection-overview/`; gets `'use client'`, since a server gate renders it and it calls `useI18n` |
| `schemas/reflection-query-schema.ts` | `{ week }` |
| `utils/require-week-review.ts` | `server-only`: `requireWeekReview(locale, week): Promise<WeekReview \| null>`; `null` is the load error. One gate calls it, so no `React.cache` |
| `utils/redirect-to-overview.ts` | `server-only`: the one redirect, used by the view and by `requireWeekReview` |
| `utils/reflection-href.ts` | `/<locale>/reflection`, for the back link and the redirect |

Moved out of `features/analytics`, never copied; each gets its own folder in `components/ui` with its
spec:

| Shared part | From | Contract after the move |
| --- | --- | --- |
| `summary-cards` (with `summary-card`, `summary-shares`) | `dashboard-gate/`, `utils/` | `locale`, `isPast`, `trackedMinutes`, `version \| null` |
| `summary-grid`, `no-value` | `components/summary-grid`, `dashboard-gate/` | unchanged |
| `summary-skeleton` | the body of `DashboardFallback` | `sections`: number of section cards. One `role="status"` "Loading…". `DashboardFallback` passes 3 |
| `comparison-section` (with `COMPARISON_TITLE_ID`) | `dashboard-gate/`, `constants.ts` | unchanged |
| `comparison-table` (with `deviation-tone`) | `dashboard-gate/`, `utils/` | `locale`, `isPast`, `version`, `trackedMinutes` |
| `version-pills` | the pills inside `DashboardSections` | `current`, `original` (numbers), `isOriginal`, `onSelect` |
| `no-plan-comparison` | `dashboard-gate/` | `locale`, `isPast`, `contributionsHref \| null`, `step?: ReactNode`. Imports no feature but `i18n` (§8): the caller builds the link with `contributionListHref` and the Dashboard passes its next step |

- `isPast` replaces `period`: `true` takes the delivered `previous` ("that week") texts, `false` the
  `current` ones. The Dashboard passes `period === 'previous'`, the week page `true`.
- `version` is typed by `ComparedVersion` (BFF and data), which `DashboardVersion` extends; the shared
  parts know no priority, progress, all-time minutes or insights.
- `DashboardSections`, Focus Goals, Insights, the notices, `KeptContent` and the read stores stay in
  `analytics`. `reflections` does not import `analytics`, which will link to it (US-08-11-web).

### Form

None.

### UI states

| State | Shows |
| --- | --- |
| Review | header, cards, comparison with pills when the versions differ |
| Original chosen | the Original's rows and shares; Tracked Time as before |
| One version | no pills |
| No confirmed plan, time | cards with "—" and "No confirmed plan"; two disabled pills; the inline block: title "No confirmed plan", the delivered text of a past week, "View the contributions of that week" → `/contributions?from=<weekStart>&to=<weekEnd>` |
| No confirmed plan, no time | the same, Tracked Time "0 min", no link |
| No actual data | the table with Planned; "—" for Actual and Δ, with the reasons of AC-4; the "No time is recorded for that week" line |
| Planned total below 100% | Needs Review in the Total row (D-07-08, R7) |
| Completed or archived Goal or Project | its row stays, with its one state badge (epic §11) |
| Finalized | the badge Finalized and its subtitle; the rest as above; no banner |
| Loading | two bars in place of the back link and the title, three card skeletons, one section skeleton, one status "Loading…"; no badge, no subtitle |
| Load error | back link, "Past week", the error block; no cards, pills or table |
| Retrying | the block stays, Try again is busy and keeps the focus; a second press sends nothing |
| Re-read | the shown week stays while it is pending; success shows the new values and keeps the chosen version; failure is the Load error. After it the week opens at Current |
| Refused `week` | the week skeletons until the `400`, then the overview |

### Design

| Topic | Decision |
| --- | --- |
| Mockup | `02-reflection-week.html`, states `review`, `original`, `no-plan-no-data`, `no-actual`, `no-plan`, `loading`, `error`; only the header, the cards and the comparison of it (R9) |
| Where the mockup does not win | no dates while loading or on an error (ADR-014, C1); "that week" (C3); the overview's form of the error (C4); "Try again" / «Спробувати ще раз» |
| Header | `PageHeader` with the back link, title, badge as its child, subtitle (README → Page header, EPIC-08 title) |
| Layout | `.page-column`; cards above the comparison; no tabs |
| Styles | the delivered classes and tokens; no new one (NFR-007). Δ keeps its colours by sign (README → EPIC-07) |

### Strings

New, under `reflections.week`:

| Key | `en` | `uk` |
| --- | --- | --- |
| `subtitle.pending` | Compare the plan with the recorded time, look at the progress of the goals and write your reflection. | Порівняйте план із записаним часом, перегляньте прогрес цілей і запишіть рефлексію. |
| `subtitle.finalized` | The review of this week and your answers, as they were when it was finalized. | Огляд цього тижня та ваші відповіді — такими, якими вони були на момент фіналізації. |
| `loadErrorTitle` | Couldn't load the week | Не вдалося завантажити тиждень |

Reused: `reflections.overview.heading` (back link), `.pending`, `.loadError.text`, `.loadError.retry`;
`common.finalized`, `common.loading`; `dashboard.pastWeek.badge` (the title "Past week");
`dashboard.summary.*`, `dashboard.comparison.*`, `focus.comparison.*`, `focus.plan.*` as the shared
parts read them today. No key is renamed.

### BFF and data

No route handler: the gate reads on the server (R1).

| Part | Decision |
| --- | --- |
| Adapter | `src/lib/api/get-week-review.ts`: `getWeekReview(week): Promise<Result<WeekReview>>`. `GET /api/v1/reflections/weeks/{week}` (`GetWeekReviewData['url']`), the value encoded, bearer from `getLiveAccessToken`, `no-store`, `API_TIMEOUT_MS`. The one read of the week (D-08-11) |
| `WeekReview` | `weekStart`, `weekEnd`, `status` (`pending` or `finalized`, D-08-10), `trackedMinutes`, `original`, `current` (`ComparedVersion \| null`, both or neither) |
| `ComparedVersion` | `version-attention.ts`: `VersionAttention` with `focus`, `focusMinutes` and a `deviation` per planned Goal, read by `toComparedVersion(value, hasTime)`. `get-dashboard` uses it and adds its own fields |
| Week fields | the item check of `list-past-weeks` is exported and used by both |
| Shape check | a `200` with a missing or mistyped field, another `status`, only one version, or shares that do not fit `trackedMinutes` (BR-025) is `unexpected` |
| `week` value | `weekSchema` of `weekly-focus-query-schema.ts` moves to `src/lib/utils/` and both schemas use it: `undefined` no week, `null` any value that is not one `YYYY-MM-DD` string |

| Answer | The page |
| --- | --- |
| `400 validation_failed` with `fieldErrors.week` (E1–E3 of the api) | the redirect of AC-5, whatever the code in it. The contract has no other `400` (R2) |
| `session_invalid`, `session_expired`, no session | `redirectIfSessionEnded` |
| anything else: another status or `400` body (`apiFailure` makes it `unexpected`), network error, timeout, bad shape | Load error |

The page is kept fresh by `PageRereadListener` (`router.refresh()`, D-05-18); nothing is added.

### Accessibility

| Topic | Rule |
| --- | --- |
| Tab order in the page | back link, Current pill, Original pill, the links of the planned Goals, those of the outside Goals, the rounding info. Disabled pills are skipped; then the Contributions link |
| Enter or Space on a pill | changes the version; the focus stays on the pill |
| Rounding info | opens on focus, hover and tap, as delivered |
| Try again | the focus stays on it while pending and after another failure; when the week comes, a focus left on it goes to the page title (§9a). `useRetryButton` focuses the `h1` present when the block goes, so the `h1` must stay mounted: hence the one `PageHeader` of the gate |
| Names | cards: region "Summary"; table named by its `h2`, row headers per Goal; pills in a named group with `aria-pressed`; "—" has its reason for assistive technology |
| Status | icon and text, never colour alone |
| 320 px | one column; Planned and Δ stand under the Goal; long names wrap; the badge wraps under the title |

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| Adapter: request and body | unit | the path with the week, bearer, `no-store`; only the fields of `WeekReview`, unrounded; both versions `null` |
| Adapter: failures | unit | `session_*` and `400` on `week` keep their code; another status, a network error, an unknown `status`, one version only, a missing `focus` or `deviation`, a share without time are `unexpected` |
| `requireWeekReview` | unit | a `400` redirects to `/<locale>/reflection` in both locales with `replace`; `session_expired` goes to the clear route; another failure is `null` |
| `week` value | unit | the cases of `weekly-focus-query-schema.spec.ts` "keeps %s as it is, the api decides (AC-2)" and "turns %s into null, which is replaced with no api call (AC-2)" hold for the shared schema, a repeated key among them |
| AC-1: header | component | `en` and `uk`, pending and finalized: the `h1` with the dates, the badge, the subtitle, the back link to `/<locale>/reflection` |
| AC-1: cards | component | the values given, with the "that week" line |
| AC-2 | component | Original changes the rows, Planned, Δ, Focus and Unplanned and not Tracked Time; Δ of the Unplanned row is "—", Not compared; no pills when both versions have one number |
| AC-2: re-read | component | after new values Original is still chosen and shows them |
| AC-3 | component, existing | `comparison-table.spec.tsx`: "reads a share under 0.05 as less than 0.1 in %s (AC-1)", "reads three equal shares as thirds beside a whole Total in %s (AC-2)", "ends with the Planned sum, the whole of Tracked Time, the rounding button and no Δ in %s (AC-2)"; `dashboard-gate/index.spec.tsx`: "shows a share under 0.05 as %s %s (AC-2)" |
| AC-3: wiring | component | on the week page a share of 0.04 reads "<0.1%" in a card and in the table, and the rounding button is there |
| AC-4: no plan | component | with time: "—" and the reason in both cards, two disabled pills, the block, one link with the week's `from` and `to`; without time: "0 min" and no link; never a table or a Create link |
| AC-4: no actual data | component | Planned is shown; Actual, Focus, Unplanned and the Δ of the Goals and the Total are "—", No actual data; the Δ of the Unplanned row is "—", Not compared; never "0.0%" |
| Needs Review; Goal state badges | component, existing | `comparison-table.spec.tsx`: "a Planned sum %s (AC-2)"; "keeps the row of %s with one state badge (AC-1)" |
| AC-5: view | component | no `week`: the overview header and list, no week read; an empty, repeated or malformed value: the redirect, no week read; a date: the week, and no request for the list |
| AC-5: URL and history | browser | from another page, `?week=abc` and `?week=<Monday of the current week>` each end on `/en/reflection` with the overview; Back leaves to the page before |
| AC-6: fallback by URL | component | a date: the bars, three cards and one section, one status, no heading or badge; no `week` and a malformed one: the overview header and the table skeleton |
| AC-6: opened from the overview | component | the view gives its boundary the week skeletons and another key per week |
| AC-6: load error | component | `en` and `uk`: back link, "Past week", the texts of the block; no badge, subtitle, cards or pills; no toast |
| AC-6: failed re-read | component | a shown week, then a failed read in the same place: the error block replaces it; a success after it shows the week at Current |
| AC-6: Try again | component | on the failed gate output: one refresh for two presses; while pending the button is busy and focused; after a second failed output it is not busy, still focused, and a press refreshes again |
| AC-7: focus after Try again | component | the gate output goes from failed to read: a focus on Try again goes to the `h1`, which now has the dates; a focus elsewhere is not moved |
| Overview unchanged | component, existing | `reflection-overview/index.spec.tsx`: "shows the error block in %s, with no toast or line (AC-5)", "goes to the page title when %s replace the block (AC-7)" |
| Dashboard unchanged | component, existing | the specs of the moved parts, of `dashboard-gate/` and of `dashboard-fallback/` pass with the same expected values |
| Strings | unit, existing | `messages.spec.ts`: "en and uk have the same keys (AC-5)" |
| AC-1, AC-2, AC-7: keyboard, real data | browser | an account with two plan versions and time, moved back one week: Enter on the week in the overview opens it; from the back link Tab follows the order above; Enter on Original keeps the focus and Tracked Time and changes the rows; Enter on the back link shows the overview |
| AC-4, AC-7: keyboard without a plan | browser | a past week with time and no plan: Tab goes from the back link to the Contributions link, whose Enter opens `/contributions` with that week's dates |
| AC-1: late Contribution | browser | Original chosen; a Contribution added to that week through the BFF, then a window `focus`: Tracked Time is the new sum and Original is still chosen |
| AC-7: 320 px | browser | `en` and `uk`: Review and Original (the table also fits its card), No confirmed plan with and without time, No actual data, one page with Needs Review and the badge of an archived Project (planned below 100%, then archived), Loading (without JavaScript, as the Dashboard's check): no horizontal page scroll |

Browser checks run in Chromium, Firefox and WebKit (ADR-021), with data made through the application
and then moved (`dashboardData`, `moveBackWeeks`; D-08-04). At 320 px One version is Review
without its pills, Re-read is Review, Refused `week` is Loading and then the overview, and the
Completed and Archived badges take the place of the checked badge, with a shorter label. No browser
check, because the read is on the server and the web cannot finalize yet:

- **Finalized** at 320 px: US-08-01-ops AC-2 has rows for a finalized week.
- **Load error and Retrying**, 320 px and focus: component tests here. The overview has the same
  block in the browser: "Reflection loading, load error and
  retrying have no horizontal scroll at 320 px" and "keeps the focus on Try again of a failed first
  page, then moves it to the title (AC-7)".

## Open points

- Beside the story's move, the `week` schema and the two body checks move inside `src/lib`
  (§8: no second copy), with no change of behaviour.
- `ReflectionFallback` reads the URL: PLANNING includes `pnpm build`, since `next dev` does not show a
  missing `<Suspense>`, and confirms that the page without JavaScript shows the week skeletons, or
  chooses another way to hold the read.
- For the human (SPEC_REVIEW F4): a failed re-read that removes the focused pill or link drops the focus
  to the document. Proposed: decide it in US-08-06-web, which asks C2 again.
- Existing tests that change: `reflection/page.spec.tsx`, the specs of the moved parts (path,
  `isPast`), and the last step of "pages through a year of past weeks with the keyboard (AC-1, AC-7)" in
  `e2e/reflection-overview.browser-spec.ts`, which expects the table after a week is opened.
- At acceptance: the module map rows `reflections` (the week page, "`?week=` is not read yet" goes) and
  `analytics` (the shared parts).
