---
artifact_type: specification
story: US-07-01-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-23T12:14:36Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-07/US-07-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-web/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-23T12:13:28Z, from: SPEC_REVIEW, key: changes_required }
---

# US-07-01-web — Show the chosen week and its Summary Cards

## Summary

`/<locale>/dashboard` stops being a placeholder. It opens on the current week, switches to the
previous one through the URL, and shows Tracked Time, Focus and Unplanned Attention of the Current
Plan, with truthful states for no plan, no data, loading and a failed read. The later stories of
the epic add their sections below the cards.

## Acceptance criteria

- **AC-1** Given a signed-in user, when `/dashboard` opens, then the placeholder is gone; the page
  title reads "Alignment Dashboard" and the browser tab "Alignment Dashboard · Archipelago"; the Current Week is shown with its badge,
  its date range under the title and the pill Current Week selected. When a pill is followed, then
  the URL has its `?period=`, the page shows that week, and refresh, Back and Forward keep it. The
  Previous Week has no badge. _(AD-AC-01…03; FR-034; decision 32; D-07-07; C3)_
- **AC-2** Given a confirmed plan and tracked time, then the cards show Tracked Time as a duration,
  and Focus and Unplanned Attention of the Current Plan with one decimal and the time behind each;
  a share above zero that rounds to 0.0% reads "<0.1%", and a real zero reads "0.0%" with "0 min".
  The Tracked Time line says "this week" or, on the Previous Week, "that week". There is no score.
  _(AD-AC-05, 10, 14, 16, 19; FR-035; BR-024, BR-026; D70; C4)_
- **AC-3** Given no confirmed plan, then Focus and Unplanned show "—" with "No confirmed plan",
  also when no time is tracked; given a plan and no Contributions, then "—" with "No actual data".
  Tracked Time is shown in both cases ("0 min" for none); no card shows 0%.
  _(AD-AC-26, 30, 49; BR-025)_
- **AC-4** Given an Unverified account, then the delivered Unverified-email banner stands above the
  page header, on both periods, and is dismissed as before, with the focus on the page title.
  _(EV-05, UI-12; FR-005; D-01-02, D-01-31; C1)_
- **AC-5** Given the read is running, on the first load or after a change of the period, then the
  title is shown, a skeleton line stands for the date range and three skeleton cards for the cards,
  and no figure or range of the other week is visible. On a first load two skeleton pills stand for
  the pills until the URL is read; after a change of the period the pills themselves stay.
  _(epic §5, §11; C2; D-07-06)_
- **AC-6** Given the read fails, then the Load error with Try again replaces the cards; there is no
  date range, no value and no "No actual data", and no toast; the pills stay. Try again reads the
  page again. _(epic §11; README → Messages; FR-049; C2)_
- **AC-7** Given an invalid `period` (any other value, empty or repeated), then the Current Week is
  shown at `/<locale>/dashboard` without the parameter, Back does not return to the invalid URL, and
  the value is never sent to the api. _(D71; epic §3, §10 case 16)_

AC-6 and AC-7 are the failure half of the story's AC-5 and the last sentence of its AC-1.

## Out of scope

| Not here | Where, or why |
| --- | --- |
| Comparison, version choice, rounding tooltip, Edit / View Plan (AD-AC-11 and 12 for the Original) | US-07-02-web; the api classifies the time, here only `current` is shown |
| Focus Goals; Insights | US-07-03-web; US-07-05-web |
| "No weekly plan" block, Empty Dashboard and its actions | US-07-06-web |
| Badges, banners and lines of a past week | US-07-07-web (D-07-07) |
| Updated notice; Review Week | US-07-08-web; EPIC-08 (D-07-02) |
| Skeletons of sections not delivered yet | each story adds its own (D-07-06) |
| Arrows, bell, help, "Your Projects" / "Next Steps" | A6, A7 |
| Measuring NFR-010 / D67 | EPIC-11; here the page makes one Dashboard read per render |
| Re-read on return and on a revision change (D-05-18) | delivered: `PageRereadListener` in `(protected)/layout.tsx` |

## Design — web

### Route

| Item | Design |
| --- | --- |
| `(protected)/dashboard/layout.tsx` (new) | Server. `.page-column` with `UnverifiedBannerGate` in `<Suspense fallback={null}>`, then `children` |
| `(protected)/dashboard/page.tsx` | Server. Awaits `params` only; passes `searchParams` on unawaited (pattern 06). `generateMetadata` gives the tab title. No `instant` export, no `loading.tsx` |
| Order in the page | `PageHeader` (title, badge, date range) → period pills → cards. Later sections follow the cards (AD-AC-04) |
| Period | `current` \| `previous`; missing = `current`. Pills link to the explicit `?period=current` / `?period=previous` (R3) |
| Invalid period | the read helper calls `redirect('/<locale>/dashboard', RedirectType.replace)` before any api call (`03-api-reference/04-functions/redirect.md`). No other parameter exists on this page |
| Sign-in | already lands on `/<locale>/dashboard`; nothing changes |

**Why the banner is in the layout.** A layout is not rendered again when only the query changes
(`03-api-reference/03-file-conventions/layout.md` → Query params), so a period change neither
re-reads the account nor waits for it, and a dismissed banner stays dismissed. `router.refresh()`
still re-reads it, and so does each new visit from another page: the account read is `no-store`
(`lib/api/get-account.ts`), and in the app described below a layout was read again on every visit.
The `revalidatePath(…, 'page')` call in `app/api/auth/verify-email/route.ts` stays as it is.

**Change of the period.** The page is the same instance: search params do not remount it
(`template.md` → Behavior). A `<Suspense>` already on screen then keeps its old content until the
new one is ready, and one such boundary holds back the whole navigation. This was observed on
Weekly Focus in the dev server and in a separate Next.js 16.4.5 app with this app's
`cacheComponents` and `partialPrefetching` (dev and production build); keyed boundaries showed
their skeletons at once there. So AC-5 needs this rule:

> Every part of the page that waits for the Dashboard read sits in `PeriodBoundary`, which keys its
> `<Suspense>` by the period.

- A boundary that waits only for the URL needs no key: the pills (fallback `PillLinkSkeletonRow`,
  `count` 2) and the badge (fallback `null`).
- Missing, invalid and `current` share the key `current`.
- `router.refresh()` keeps the key, so a re-read or Try again shows no skeleton.
- The pills are outside the boundary, stay mounted and keep the focus; `useFilterFocus` is not used.
- Back and Forward may show at once the view the router kept for that period: the right week, as last
  read. It is read again at the next trigger of `PageRereadListener`; fresh values after a save are
  US-07-08-web (AD-AC-33, AD-AC-47).

### Components

`features/analytics/` (first code of the feature; `index.ts` exports what the page uses):

| File | Role |
| --- | --- |
| `types.ts`, `constants.ts` | `DashboardPeriod`, the gate props `{ locale, searchParams }`; `DASHBOARD_PERIODS` |
| `schemas/dashboard-query-schema.ts` | `period`: `undefined` when missing, the value when valid, `null` when invalid (as `weekly-focus-query-schema.ts`); used by the gates, the boundary, the badge and the pills, which take `null` as `current` |
| `utils/dashboard-href.ts` | `dashboardHref(locale, period?)` |
| `utils/require-dashboard.ts` | `server-only`, `React.cache`: `requireDashboard(locale, period)` → `DashboardWeek \| null`. One read for all gates of a render; redirects an invalid period and an ended session itself; `null` = Load error |
| `hooks/use-dashboard-retry.ts` | `useRetryLoad` plus the Try again rules of Accessibility |
| `components/period-boundary/` | Server. Props `searchParams`, `fallback`, `children`. `index.tsx`: an outer `<Suspense>` for the URL read around `keyed-by-period.tsx` (same folder, async), which awaits it and returns `<Suspense key={period}>`; both show `fallback` |
| `components/current-week-badge/` | Server. From the URL's period only, with no api read, so once the URL is read it stands also while loading and on the Load error, as the mockup draws it: `badge badge-success whitespace-nowrap`, or nothing on `previous`. The page wraps it in a plain `<Suspense fallback={null}>` |
| `components/week-range-gate/` | Server gate: `p.page-subtitle.numeric` with `formatCalendarRange(locale, weekStart, weekEnd)`, or nothing on a Load error |
| `components/week-range-fallback/` | `aria-hidden` skeleton line, as high as the subtitle |
| `components/period-pills/` | Client: `nav` with two `PillLink`s, selected from `useSearchParams`; its hook `hooks/use-period-pills.ts` follows `use-project-status-filter.ts` |
| `components/summary-gate/` | Server gate: the cards, or `DashboardLoadError` |
| `components/summary-fallback/` | Client: three skeleton cards in the grid of the cards, `aria-busy`, `role="status"` with `common.loading` |
| `components/dashboard-load-error/` | Client: `StateBlock` (not `inline`), `CircleAlert`, `bg-muted text-destructive`, Try again |

Changes outside the feature:

| File | Change |
| --- | --- |
| `components/ui/page-header` | new optional `subtitleSlot?: ReactNode`, rendered under the `h1` as it is; `subtitle` stays a string. The gate brings its own `<p>`, so a Load error leaves no empty one |
| `components/ui/pill-link-skeleton-row` | optional `count` (default 3); the Dashboard passes 2 |
| `unverified-banner.tsx` | loses its `mt-4`: `.page-column` gives the spacing. Nothing else changes (R10) |
| `component-folders.spec.ts` | `features/analytics/components` joins `GUARDED_ROOTS` |

### Summary Cards

`section` named "Summary" > `dl` (`grid gap-4 md:grid-cols-3`) > three `div.card`, each `dt` label,
`dd` value, `dd` line. Only `dt` and `dd` may stand in that `div`, so the decorative icon
(`aria-hidden`, 40 px tinted circle, top right) sits inside the `dt`; the texts keep clear of it.

| Card | Icon, tone | Value | Line |
| --- | --- | --- | --- |
| Tracked Time | `Clock`, `bg-primary-soft text-accent-foreground` | `formatDuration(trackedMinutes)` | by the answer's `period` |
| Focus Attention | `Target`, `bg-info-soft text-info` | `formatShare(current.focus)` | `focusMinutes` as a duration in the text |
| Unplanned Attention | `Zap`, `bg-muted text-muted-foreground` | `formatShare(current.unplanned)` | `unplannedMinutes` as a duration in the text |

Focus and Unplanned, first match wins: `current` is `null` → "—", "No confirmed plan";
`trackedMinutes` is 0 → "—", "No actual data"; else the values. "—" is `aria-hidden` beside an
`sr-only` copy of the reason, and the line shows the reason.

### UI states

| State | Title, pills | Badge | Date range | Below the pills |
| --- | --- | --- | --- | --- |
| Loading, first load | title; two skeleton pills until the URL is read, then the pills | none until the URL is read, then by period | skeleton line | three skeleton cards |
| Loading, period changed | shown | by period | skeleton line | three skeleton cards |
| Loaded | shown | by period | range | cards |
| Load error | shown | by period | none | error block |
| Try again pending | shown | by period | none | the block stays, its button busy |
| Period changed on a Load error | shown | by period | skeleton line | three skeleton cards |
| Session ended | redirect by `redirectIfSessionEnded`; no Dashboard data | | | |

The banner has its own gate: shown or absent in every state by its own read.

### Design

- Mockups: `01-dashboard.html` (Default header, pills and cards, Unverified, Loading, Load error);
  `05-dashboard-empty.html` (the cards of No Weekly Plan, Empty Dashboard, Plan + No Actual Data).
- Corrections and decisions over the mockup: pill links, no arrows (README → EPIC-07); the banner as
  delivered (R10); no date range on Loading and Load error (C2); no section skeletons (D-07-06); no
  header actions (US-07-02-web); Try again `outline` with `RefreshCw` (R11), in the delivered uk
  words «Спробувати ще раз», not «Спробувати знову»; the loading text is `common.loading`.
- Reused classes: `.page-column`, `.page-subtitle`, `.card`, `.badge`, `.skeleton`, `.numeric`. No new
  token or shared class. Light theme only (NFR-007).

### Strings

Namespace `dashboard` (BR-032); `placeholder` is removed. The sidebar item (`appShell.nav.dashboard`) stays
"Dashboard" / «Дашборд» (D-01-18).

| Key | en | uk |
| --- | --- | --- |
| `pageTitle` | Alignment Dashboard · Archipelago | Дашборд узгодженості · Archipelago |
| `heading` | Alignment Dashboard | Дашборд узгодженості |
| `currentWeekBadge` | Current week | Поточний тиждень |
| `period.label` | Period | Період |
| `period.current` | Current Week | Поточний тиждень |
| `period.previous` | Previous Week | Попередній тиждень |
| `summary.label` | Summary | Підсумок |
| `summary.tracked` | Tracked Time | Записаний час |
| `summary.trackedLine.current` | All time recorded this week, planned or not | Увесь час, записаний цього тижня, запланований чи ні |
| `summary.trackedLine.previous` | All time recorded that week, planned or not | Увесь час, записаний того тижня, запланований чи ні |
| `summary.focus` | Focus Attention | Увага на фокусі |
| `summary.focusLine` | {duration} on the goals of the plan | {duration} на цілі плану |
| `summary.unplanned` | Unplanned Attention | Незапланована увага |
| `summary.unplannedLine` | {duration} outside the plan | {duration} поза планом |
| `summary.noPlan` | No confirmed plan | Немає підтвердженого плану |
| `summary.noActual` | No actual data | Немає фактичних даних |
| `loadError.title` | The dashboard could not be loaded | Не вдалося завантажити дашборд |
| `loadError.text` | Nothing is shown, so that no outdated value is taken for a current one. | Нічого не показано, щоб застаріле значення не було сприйняте як поточне. |
| `loadError.retry` | Try again | Спробувати ще раз |

### BFF and data

- No BFF route and no TanStack Query: a server gate read (ADR-019).
- `lib/api/get-dashboard.ts` (`server-only`): `getDashboard(period): Promise<Result<DashboardWeek>>`
  calls `GET /api/v1/analytics/dashboard?period=<period>`, always with the period applied. Token,
  timeout, `no-store` and failures as in `get-week-attention.ts`.
- `DashboardWeek`: `period`, `weekStart`, `weekEnd`, `trackedMinutes`, `current` (`focus`,
  `focusMinutes`, `unplanned`, `unplannedMinutes`) or `null`. No other field of the answer is returned.
- Body check: `period` is the one asked; both dates pass `isCalendarDate`; minutes are counts; a share
  is a finite number with tracked time and `null` without. Otherwise `unexpectedFailure`.
- `isCount` and `isShare`, private to `get-week-attention.ts` today, move to one shared file in
  `lib/api`, used by both adapters.
- The web computes no week, share or sum (ADR-014, BR-026) and formats with `@/features/i18n` only
  (ADR-020).

| Api answer | Shown |
| --- | --- |
| `401 session_invalid`, `session_expired`; no session cookie | redirect by `redirectIfSessionEnded` |
| any other failure, a timeout, a body of another shape | Load error |

### Accessibility

| Topic | Rule |
| --- | --- |
| Tab order | banner link, Dismiss, Current Week, Previous Week, Try again (when shown) |
| Period pill, Enter | the focus stays on the pill, through the skeleton and after it |
| Try again | `keepFocus`: the focus stays on it while pending and after another failure; a press while pending does nothing. When the cards replace it and it still had the focus, the focus goes to the page title (`focusPageTitle`, pattern 09a); a focus moved elsewhere is left alone |
| Names | `nav` "Period"; `aria-current="page"` on the selected pill; `section` "Summary"; the `h1` keeps `PAGE_TITLE_ID` and `tabIndex={-1}` |
| Not colour alone | the badge, the pills and "—" carry text or weight (NFR-005) |
| 320 px | cards in one column, pills wrap, no horizontal page scroll (NFR-006) |

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1: header | component (page) | `h1` and tab title in both locales; no placeholder; order header, pills, cards |
| AC-1: badge | component | missing, `current` and an invalid period → the badge in both locales; `previous` → none; no api read in any case |
| AC-1: date range | component | the answer's week in both locales |
| AC-1: pills | component | both hrefs; selected for a missing, `current`, `previous` and invalid period |
| AC-1: period kept | browser | Previous Week, refresh, Back, Forward: URL, selected pill, badge and range agree each time |
| AC-1, AC-4, Accessibility: keyboard path | browser | Unverified account, focus after each step: Tab from the last control of the app shell reaches the banner link, then Dismiss; Enter there removes the banner and puts the focus on the page's `h1`; Tab reaches Current Week, then Previous Week; Enter leaves the focus on Previous Week after the cards arrive |
| AC-1: sign-in lands on `/dashboard` | component, existing | `sign-in-form/index.spec.tsx`, "replaces the URL with %s dashboard on 204 and stays loading (AC-2)" |
| AC-2: values | component | duration, shares and the time behind each in both locales; "this week" / "that week" by period; three cards and no other figure |
| AC-2: 0 focus minutes with tracked time; a share under 0.05 | component | "0.0%" with "0 min" beside "100.0%"; "<0.1%" |
| AC-3: no plan with time; no plan and no time; plan and no time | component | reason, "—" with its `sr-only` text, Tracked Time; no "%" in the section |
| AC-4: place | component (layout) | the banner gate, with the locale, in its own `<Suspense>` before the page |
| AC-4: dismiss | component, existing | `unverified-banner.spec.tsx`, "moves focus to the page heading after dismiss instead of losing it (AC-4)" |
| AC-4: both periods | browser | the banner is above the `h1`; dismissed on one period, it stays away after a change of the period |
| AC-5: `PeriodBoundary` (its keyed part) | component | a new period applied in a transition with content that never settles → the fallback, not the old content; the same period in a transition → the old content stays; so it does when a missing, an invalid and a `current` period replace one another |
| AC-5: every read in a boundary | component (page) | the range gate and the summary gate are each inside a `PeriodBoundary` with their fallback |
| AC-5: fallbacks | component | three skeleton cards, busy, "Loading…" as status in both locales; the range line hidden from assistive technology |
| AC-5: frame first | component (page) | the page resolves while the reads never settle; the pills sit in a `<Suspense>` whose fallback is two skeleton pills, the badge in one with a `null` fallback |
| AC-6: failed read | component | the block's texts in both locales; no card, no range, no toast |
| AC-6: Try again | component | one refresh per press; busy while pending, when a second press sends none; the focus rules of Accessibility: pending, failed again, cards back, focus elsewhere |
| AC-7: schema | unit | missing, both values, another value, empty, repeated, other case |
| AC-7: `requireDashboard` | unit | invalid → replace redirect to the bare path and no api call |
| AC-7: in the browser | browser | `?period=next` ends on the bare URL with the current week; Back leaves to the page before it |
| BFF: `requireDashboard` | unit | missing → `current` is read; session codes → `redirectIfSessionEnded`; other failure → `null` |
| BFF: `getDashboard` | unit | URL, bearer, `no-store`; only the listed fields; each Body check refusal; `401` codes, another status, a network failure, no session |
| `PageHeader` slot, skeleton row `count` | component | the slot as given and no `p` without a subtitle; 3 by default, 2 on request |
| Strings | unit | `app-shell-messages.spec.ts` with the texts above |
| 320 px, `en` and `uk` | browser | `scrollWidth <= clientWidth` for: new account with banner; plan and time; plan and no time; Previous Week; Loading (see Open points) |
| 320 px and keyboard on the Load error, `en` and `uk` | manual, deferred | api stopped, page reloaded: no horizontal scroll; Try again fails and keeps the focus; api started, Try again: cards, focus on the title |

"One read per render" rests on `React.cache`, which works only in a server render: a Design note, not
a case. `formatShare`, `formatDuration` and `formatCalendarRange` have their own specs.

## Feedback addressed

Round of 2026-12-23T12:13:28Z (`spec-review.md`).

| Finding | Change |
| --- | --- |
| F1 | the browser row of the pills now walks the whole path: banner link, Dismiss, page title, both pills |
| F2 | the `PeriodBoundary` row also covers missing, invalid and `current` replacing one another |
| F3 | AC-5, Route and UI states say the same: skeleton pills on a first load until the URL is read, the pills themselves after a change; the row "AC-5: frame first" names both fallbacks |
| F4, F5 | non-blocking, no change; F5 stays under Open points |

## Open points

- **Tab in the WebKit project.** Default Safari skips links and buttons on Tab, Option+Tab reaches
  them (pattern 09a). Not checked for Playwright's WebKit: if it does the same, the check presses
  Alt+Tab there; no `tabindex` is added.
- **Deferred row.** The Dashboard read runs between two servers, so a browser check cannot make it
  fail; R14 named Try again as a browser check. The logic is covered by component tests.
- **Loading at 320 px:** without JavaScript the streamed content is never put in place, so the
  skeletons stay on screen (seen in the separate app). The check opens the page in a second context
  with `javaScriptEnabled: false` and the cookies of the signed-in one; no `storageState`.
- **Existing tests that change:** `dashboard/page.spec.tsx` (heading, placeholder, tab title, the
  banner, the number of Suspense boundaries), `app-shell-messages.spec.ts`. PLANNING lists them.
- **Browser data** comes from BFF calls (`POST /api/projects`, `/api/goals`,
  `/api/focus/plans/[week]`, `/api/contributions`), as in `e2e/archived-contribution.ts`.
- **For acceptance (Promote):** pattern 06 → Transitions says that a `Link` filter change shows the
  `<Suspense>` fallback; that holds only for a boundary keyed by the filter. Weekly Focus keeps the
  old week until the new one is ready; not changed here. The `analytics` row of the module map
  becomes delivered.
